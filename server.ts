import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { 
  User, MasterProfile, Order, ChatMessage, 
  DashboardStats, Announcement 
} from "./src/types";

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "database.json");

// Firebase Admin setup
let dbFirestore: any = null;
let lastFirebaseError: string | null = null;

try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
    const firebaseApp = initializeApp({
      projectId: config.projectId,
    });
    dbFirestore = getFirestore(firebaseApp, config.firestoreDatabaseId || "(default)");
    console.log("Firebase initialized successfully with database id:", config.firestoreDatabaseId);
  }
} catch (err: any) {
  console.error("Firebase initialization failed:", err);
  lastFirebaseError = err?.message || String(err);
}

async function syncToFirestoreAll(db: StorageType) {
  if (!dbFirestore) return;
  try {
    const batch = dbFirestore.batch();

    // Set records in Firestore collections
    for (const [id, user] of Object.entries(db.users)) {
      const ref = dbFirestore.collection("users").doc(id);
      batch.set(ref, user);
    }
    for (const [id, master] of Object.entries(db.masters)) {
      const ref = dbFirestore.collection("masters").doc(id);
      batch.set(ref, master);
    }
    for (const [id, order] of Object.entries(db.orders)) {
      const ref = dbFirestore.collection("orders").doc(id);
      batch.set(ref, order);
    }
    for (const chat of db.chats) {
      const id = chat.id || `msg_${Math.random().toString(36).substring(2, 11)}`;
      const ref = dbFirestore.collection("chats").doc(id);
      batch.set(ref, { ...chat, id });
    }
    if (db.announcements) {
      for (const ann of db.announcements) {
        const ref = dbFirestore.collection("announcements").doc(ann.id);
        batch.set(ref, ann);
      }
    }

    await batch.commit();
    console.log("Successfully pushed all database state to Firestore.");
    lastFirebaseError = null;
  } catch (err: any) {
    console.error("Failed to push all database state to Firestore:", err);
    lastFirebaseError = err?.message || String(err);
  }
}

async function syncFromFirestore() {
  if (!dbFirestore) return;
  try {
    console.log("Syncing database state from Firestore...");
    const db: StorageType = {
      users: {},
      masters: {},
      orders: {},
      chats: [],
      announcements: []
    };

    // Load users
    const usersSnap = await dbFirestore.collection("users").get();
    usersSnap.forEach((doc: any) => {
      db.users[doc.id] = doc.data();
    });

    // Load masters
    const mastersSnap = await dbFirestore.collection("masters").get();
    mastersSnap.forEach((doc: any) => {
      db.masters[doc.id] = doc.data();
    });

    // Load orders
    const ordersSnap = await dbFirestore.collection("orders").get();
    ordersSnap.forEach((doc: any) => {
      db.orders[doc.id] = doc.data();
    });

    // Load chats
    const chatsSnap = await dbFirestore.collection("chats").orderBy("timestamp", "asc").get();
    chatsSnap.forEach((doc: any) => {
      db.chats.push(doc.data());
    });

    // Load announcements
    const announcementsSnap = await dbFirestore.collection("announcements").get();
    announcementsSnap.forEach((doc: any) => {
      if (!db.announcements) db.announcements = [];
      db.announcements.push(doc.data());
    });

    // If Firestore has data, overwrite local database.json
    if (Object.keys(db.users).length > 0) {
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
      console.log("Successfully restored database state from Firestore!");
    } else {
      // If Firestore is empty, upload our local seed/existing database.json
      console.log("Firestore is empty. Syncing local database state to Firestore...");
      const localDb = loadDB();
      await syncToFirestoreAll(localDb);
    }
    lastFirebaseError = null;
  } catch (err: any) {
    console.error("Failed to sync from Firestore on startup:", err);
    lastFirebaseError = err?.message || String(err);
  }
}

// Increase payload limit to support base64 image uploads for orders/chats
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Helper to write/load from DB_FILE
interface StorageType {
  users: Record<string, User>;
  masters: Record<string, MasterProfile>;
  orders: Record<string, Order>;
  chats: ChatMessage[];
  announcements?: Announcement[];
}

function loadDB(): StorageType {
  if (fs.existsSync(DB_FILE)) {
    try {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      if (!data || data.trim() === "") {
        throw new Error("Database file is empty");
      }
      const db = JSON.parse(data);
      // Auto-filter out legacy fake seed entries to ensure clean database
      let cleaned = false;
      const cleanUsers: Record<string, User> = {};
      const cleanMasters: Record<string, MasterProfile> = {};
      const cleanOrders: Record<string, Order> = {};
      
      for (const [key, val] of Object.entries(db.users || {})) {
        const u = val as User;
        if (!key.startsWith("master_seed_") && key !== "customer_seed_1") {
          cleanUsers[key] = u;
        } else {
          cleaned = true;
        }
      }
      
      for (const [key, val] of Object.entries(db.masters || {})) {
        const m = val as MasterProfile;
        if (!key.startsWith("master_seed_")) {
          cleanMasters[key] = m;
        } else {
          cleaned = true;
        }
      }
      
      for (const [key, val] of Object.entries(db.orders || {})) {
        const o = val as Order;
        if (!key.startsWith("order_seed_") && !o.customerId?.startsWith("customer_seed_") && !o.masterId?.startsWith("master_seed_")) {
          cleanOrders[key] = o;
        } else {
          cleaned = true;
        }
      }
      
      const cleanChats = (db.chats || []).filter((c: ChatMessage) => 
        !c.id?.startsWith("chat_seed_") && 
        !c.senderId?.startsWith("master_seed_") && 
        !c.senderId?.startsWith("customer_seed_") &&
        !c.receiverId?.startsWith("master_seed_") &&
        !c.receiverId?.startsWith("customer_seed_")
      );
      if (cleanChats.length !== (db.chats || []).length) {
        cleaned = true;
      }

      if (!db.announcements) {
        db.announcements = [];
        cleaned = true;
      }

      if (cleaned || !db.users || !db.masters || !db.orders || !db.chats || !db.announcements) {
        db.users = cleanUsers;
        db.masters = cleanMasters;
        db.orders = cleanOrders;
        db.chats = cleanChats;
        if (!db.announcements) {
          db.announcements = [];
        }
        saveDB(db);
      } else {
        // Guarantee fields are set on returned object even if file was already fully clean
        db.users = cleanUsers;
        db.masters = cleanMasters;
        db.orders = cleanOrders;
        db.chats = cleanChats;
      }
      return db;
    } catch (e) {
      console.error("Failed to load local DB, fallback to clean initialize.", e);
    }
  }

  // Fresh clean initialize with no fake/mock seed masters
  const seedUsers: Record<string, User> = {
    "admin_id": {
      id: "admin_id",
      firstName: "Admin",
      lastName: "UstalarUZ",
      phone: "+998 90 999 99 99",
      role: "admin",
      status: "active",
      createdAt: new Date().toISOString()
    }
  };

  const db = {
    users: seedUsers,
    masters: {},
    orders: {},
    chats: [],
    announcements: []
  };

  saveDB(db);
  return db;
}

function saveDB(db: StorageType) {
  try {
    // Clean all undefined values to ensure Firestore compatibility
    const cleanDb = JSON.parse(JSON.stringify(db, (key, val) => val === undefined ? null : val));
    
    // Write directly to DB_FILE to preserve file inode for editor file-system watchers
    fs.writeFileSync(DB_FILE, JSON.stringify(cleanDb, null, 2), "utf-8");

    if (dbFirestore) {
      syncToFirestoreAll(cleanDb).catch(err => {
        console.error("Background Firestore sync failed:", err);
      });
    }
  } catch (e) {
    console.error("Failed to persist database state", e);
  }
}

// REST endpoints
// -------------------------------------------------------------

// API - check if phone number exists (makes registration step flow perfect)
app.post("/api/auth/check-phone", (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ error: "Telefon raqami kiritilmagan!" });
  }

  const db = loadDB();
  const matchedUser = Object.values(db.users).find(u => u.phone.trim() === phone.trim());

  if (matchedUser) {
    return res.json({ exists: true, firstName: matchedUser.firstName, lastName: matchedUser.lastName });
  }
  return res.json({ exists: false });
});

// API - Register with username, password, name
app.post("/api/auth/register", (req, res) => {
  const { phone, firstName, lastName, password } = req.body;

  if (!phone || !firstName || !password) {
    return res.status(400).json({ error: "Ism, telefon raqam va parol talab qilinadi!" });
  }

  const db = loadDB();
  const existingUser = Object.values(db.users).find(u => u.phone.trim() === phone.trim());

  if (existingUser) {
    return res.status(400).json({ error: "Ushbu telefon raqami bilan ro'yxatdan o'tilgan!" });
  }

  const newUserId = "user_" + Math.random().toString(36).substring(2, 11);
  const newUser: User = {
    id: newUserId,
    firstName: firstName.trim(),
    lastName: (lastName || "").trim(),
    phone: phone.trim(),
    password: password.trim(),
    role: "customer",
    status: "active",
    createdAt: new Date().toISOString()
  };

  db.users[newUserId] = newUser;
  saveDB(db);

  return res.json({ success: true, user: newUser });
});

// API - Login with phone & password
app.post("/api/auth/login", (req, res) => {
  const { phone, password } = req.body;

  if (!phone || !password) {
    return res.status(400).json({ error: "Telefon raqam va parol kiritilishi shart!" });
  }

  const db = loadDB();
  const user = Object.values(db.users).find(u => u.phone.trim() === phone.trim());

  if (!user) {
    return res.status(404).json({ error: "Foydalanuvchi topilmadi! Iltimos, ro'yxatdan o'ting." });
  }

  if (user.status === "blocked") {
    return res.status(403).json({ error: "Sizning hisobingiz admin tomonidan bloklangan!" });
  }

  const storedPassword = user.password || "1234"; // Default fallback for pre-existing accounts
  if (password.trim() !== storedPassword.trim()) {
    return res.status(400).json({ error: "Noto'g'ri parol! Iltimos, qaytadan urinib ko'ring." });
  }

  return res.json({ success: true, user });
});

// API - Recover / Reset password
app.post("/api/auth/recover", (req, res) => {
  const { phone, firstName, password } = req.body;

  if (!phone || !firstName || !password) {
    return res.status(400).json({ error: "Telefon, ism va yangi parol talab qilinadi!" });
  }

  const db = loadDB();
  const user = Object.values(db.users).find(u => u.phone.trim() === phone.trim());

  if (!user) {
    return res.status(404).json({ error: "Foydalanuvchi topilmadi!" });
  }

  // Verify first name matches for security
  if (user.firstName.trim().toLowerCase() !== firstName.trim().toLowerCase()) {
    return res.status(400).json({ error: "Ism mos kelmadi! Iltimos, profilingizdagi ismni to'g'ri kiriting." });
  }

  user.password = password.trim();
  db.users[user.id] = user;
  saveDB(db);

  return res.json({ success: true, user, message: "Parol muvaffaqiyatli yangilandi!" });
});

// Keep legacy endpoints and simulate OTP requests for backward compatibility
app.post("/api/auth/otp", (req, res) => {
  return res.json({ success: true, message: "OTP rejim o'chirildi." });
});

app.post("/api/auth/verify", (req, res) => {
  const { phone, code, firstName, lastName, isRegistering } = req.body;
  const db = loadDB();

  if (code === "1456") {
    let user = Object.values(db.users).find(u => u.phone.trim() === phone.trim());
    if (!user) {
      const newUserId = "user_" + Math.random().toString(36).substring(2, 11);
      user = {
        id: newUserId,
        firstName: firstName || "Usta",
        lastName: lastName || "",
        phone: phone.trim(),
        password: "1234",
        role: "customer",
        status: "active",
        createdAt: new Date().toISOString()
      };
      db.users[newUserId] = user;
      saveDB(db);
    }
    return res.json({ success: true, user });
  }

  return res.status(400).json({ error: "Noto'g'ri bir martalik OTP kod!" });
});

// API - check Firebase connection and sync status
app.get("/api/firebase-status", (req, res) => {
  res.json({
    initialized: dbFirestore !== null,
    lastError: lastFirebaseError,
    databaseId: dbFirestore ? dbFirestore._databaseId || "(custom)" : null
  });
});

// API - fetch current user
app.get("/api/users/me", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Tizimga kirilmagan!" });
  }

  const db = loadDB();
  const user = db.users[userId];
  if (!user) {
    return res.status(404).json({ error: "Foydalanuvchi profili topilmadi!" });
  }

  if (user.status === "blocked") {
    return res.status(403).json({ error: "Ushbu profil bloklangan!" });
  }

  return res.json({ user });
});

// GET /api/masters - list active, filterable masters
app.get("/api/masters", (req, res) => {
  const { category, region, district, search } = req.query;
  const db = loadDB();

  let mastersList = Object.values(db.masters)
    .filter(m => m.status === "active")
    .map(m => ({
      master: m,
      user: db.users[m.userId]
    }))
    .filter(item => item.user !== undefined && item.user.status === "active");

  // Apply filters
  if (category) {
    mastersList = mastersList.filter(m => m.master.category.toLowerCase() === (category as string).toLowerCase());
  }

  if (region) {
    mastersList = mastersList.filter(m => m.master.region.toLowerCase() === (region as string).toLowerCase());
  }

  if (district) {
    mastersList = mastersList.filter(m => m.master.district.toLowerCase() === (district as string).toLowerCase());
  }

  if (search) {
    const s = (search as string).toLowerCase();
    mastersList = mastersList.filter(m => 
      m.user.firstName.toLowerCase().includes(s) || 
      m.user.lastName.toLowerCase().includes(s) ||
      m.master.bio.toLowerCase().includes(s) ||
      m.master.about.toLowerCase().includes(s)
    );
  }

  return res.json({ masters: mastersList });
});

// GET /api/masters/:id - fetch master profile
app.get("/api/masters/:id", (req, res) => {
  const masterId = req.params.id;
  const db = loadDB();

  const master = db.masters[masterId];
  const user = db.users[masterId];

  if (!master || !user) {
    return res.status(404).json({ error: "Usta topilmadi!" });
  }

  return res.json({ master, user });
});

// POST /api/masters/apply - customer applies to become master
app.post("/api/masters/apply", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Tizimga kiring!" });
  }

  const { category, experience, region, district, bio, about } = req.body;
  if (!category || !experience || !region || !district) {
    return res.status(400).json({ error: "Majburiy maydonlar to'ldirilmagan!" });
  }

  const db = loadDB();
  const user = db.users[userId];
  if (!user) {
    return res.status(404).json({ error: "Foydalanuvchi topilmadi!" });
  }

  // Create or Update Master profile
  const newProfile: MasterProfile = {
    userId,
    category,
    experience: Number(experience),
    region,
    district,
    bio: bio || `${category} ustasi xizmatlari`,
    about: about || `Salom, men ${user.firstName} ${user.lastName}, professional ${category} ustasiman.`,
    rating: 5.0,
    status: "pending", // starts as pending for Admin review!
    jobsCount: 0,
    portfolio: []
  };

  db.masters[userId] = newProfile;
  saveDB(db);

  return res.json({ success: true, message: "Arizangiz qabul qilindi. Admin tasdiqlashini kuting!" });
});

// POST /api/masters/portfolio - upload a portfolio image (up to 3)
app.post("/api/masters/portfolio", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Tizimga kirish talab qilinadi!" });
  }

  const { image } = req.body;
  if (!image) {
    return res.status(400).json({ error: "Rasm yuborilmadi!" });
  }

  const db = loadDB();
  const master = db.masters[userId];
  if (!master) {
    return res.status(404).json({ error: "Siz hali usta profilini yaratmagansiz!" });
  }

  if (!master.portfolio) {
    master.portfolio = [];
  }

  if (master.portfolio.length >= 3) {
    return res.status(400).json({ error: "Maksimal 3 ta rasm yuklashingiz mumkin!" });
  }

  master.portfolio.push(image);
  db.masters[userId] = master;
  saveDB(db);

  return res.json({ success: true, portfolio: master.portfolio });
});

// POST /api/masters/portfolio/delete - delete a portfolio image by index
app.post("/api/masters/portfolio/delete", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Tizimga kirish talab qilinadi!" });
  }

  const { index } = req.body;
  if (index === undefined || typeof index !== "number") {
    return res.status(400).json({ error: "Rasm indeksi yuborilmadi!" });
  }

  const db = loadDB();
  const master = db.masters[userId];
  if (!master) {
    return res.status(404).json({ error: "Sizda usta profili topilmadi!" });
  }

  if (!master.portfolio || index < 0 || index >= master.portfolio.length) {
    return res.status(400).json({ error: "Noto'g'ri rasm indeksi!" });
  }

  master.portfolio.splice(index, 1);
  db.masters[userId] = master;
  saveDB(db);

  return res.json({ success: true, portfolio: master.portfolio });
});

// GET /api/orders - get order list depending on who visits
app.get("/api/orders", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Ruxsat etilmagan!" });
  }

  const db = loadDB();
  const user = db.users[userId];
  if (!user) {
    return res.status(404).json({ error: "Foydalanuvchi topilmadi!" });
  }

  const allOrders = Object.values(db.orders).map(o => {
    let masterName = undefined;
    if (o.masterId) {
      const mUser = db.users[o.masterId];
      if (mUser) {
        masterName = `${mUser.firstName} ${mUser.lastName}`;
      }
    }
    return { ...o, masterName };
  });

  if (user.role === "admin") {
    return res.json({ orders: allOrders });
  }

  if (user.role === "master") {
    const masterProfile = db.masters[userId];
    if (!masterProfile) {
      return res.json({ orders: [] });
    }

    // Masters see:
    // 1. New orders matching their exact specialty category
    // 2. Orders that they themselves have accepted/working on/completed
    const relevantOrders = allOrders.filter(o => 
      (o.category === masterProfile.category && o.status === "new") || 
      o.masterId === userId
    );

    return res.json({ orders: relevantOrders });
  }

  // Customers see only orders they created
  const customerOrders = allOrders.filter(o => o.customerId === userId);
  return res.json({ orders: customerOrders });
});

// POST /api/orders/create - customer submits order
app.post("/api/orders/create", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Tizimga kirish talab qilinadi!" });
  }

  const { description, address, image, category, bookingDate, directInvite, masterId, isFormalized } = req.body;
  if (!description || !address || !category) {
    return res.status(400).json({ error: "Tavsif, manzil va kasb turini kiritishingiz zarur!" });
  }

  const db = loadDB();
  const user = db.users[userId];
  if (!user) {
    return res.status(404).json({ error: "Xaridor topilmadi!" });
  }

  const orderId = "order_" + Math.random().toString(36).substring(2, 11);
  const isActuallyFormalized = isFormalized !== undefined ? !!isFormalized : (description !== "UstalarUZ chati orqali bog'lanish");

  const newOrder: Order = {
    id: orderId,
    customerId: userId,
    customerName: `${user.firstName} ${user.lastName}`,
    description,
    address,
    image: image || undefined,
    status: masterId ? "in_progress" : "new",
    category,
    completionRequested: false,
    createdAt: new Date().toISOString(),
    bookingDate: bookingDate || undefined,
    directInvite: !!directInvite,
    masterId: masterId || undefined,
    isFormalized: isActuallyFormalized
  };

  db.orders[orderId] = newOrder;
  saveDB(db);

  return res.json({ success: true, order: newOrder });
});

// POST /api/orders/:id/formalize - Formalize draft chat channel order
app.post("/api/orders/:id/formalize", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Tizimga kirish talab qilinadi!" });
  }

  const { description, address, bookingDate, image } = req.body;
  if (!description || !address || !bookingDate) {
    return res.status(400).json({ error: "Ish tavsifi, manzil va kutilayotgan sana to'ldirilishi shart!" });
  }

  const db = loadDB();
  const order = db.orders[req.params.id];
  if (!order) {
    return res.status(404).json({ error: "Buyurtma topilmadi!" });
  }

  if (order.customerId !== userId) {
    return res.status(403).json({ error: "Faqat buyurtma bergan mijoz uni rasmiylashtira oladi!" });
  }

  order.description = description;
  order.address = address;
  order.bookingDate = bookingDate;
  if (image) {
    order.image = image;
  }
  order.isFormalized = true;
  order.status = "in_progress"; // make it active and in_progress!

  // Append a system message in chats to notify the master!
  const systemMsgId = "msg_sys_" + Math.random().toString(36).substring(2, 11);
  db.chats.push({
    id: systemMsgId,
    orderId: order.id,
    senderId: userId,
    receiverId: order.masterId || "",
    message: `[BUYURTMA RASMIYLASHTIRILDI]\n\n- Ish turi: ${order.category}\n- Ish tavsifi: ${description}\n- Manzil: ${address}\n- Kutilayotgan sana: ${bookingDate}`,
    timestamp: new Date().toISOString(),
    read: false
  });

  db.orders[order.id] = order;
  saveDB(db);

  return res.json({ success: true, order });
});

// POST /api/orders/:id/action - Manage order lifecycles by master
app.post("/api/orders/:id/action", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const { action, postponedDate } = req.body; // 'accept', 'reject', 'complete-request', 'postpone'

  if (!userId) {
    return res.status(401).json({ error: "Mualliflik noto'g'ri!" });
  }

  const db = loadDB();
  const order = db.orders[req.params.id];
  if (!order) {
    return res.status(404).json({ error: "Buyurtma topilmadi!" });
  }

  if (action === "accept") {
    order.status = "in_progress";
    order.masterId = userId;
  } else if (action === "reject") {
    if (order.directInvite && order.masterId === userId) {
      order.status = "rejected";
    } else if (order.masterId === userId) {
      order.status = "new";
      order.masterId = undefined;
    } else {
      return res.status(403).json({ error: "Siz bu buyurtmaga biriktirilmagansiz." });
    }
  } else if (action === "postpone") {
    if (order.masterId !== userId) {
      return res.status(403).json({ error: "Faqat biriktirilgan usta buyurtmani kechiktirishi mumkin!" });
    }
    if (!postponedDate) {
      return res.status(400).json({ error: "Kechiktirish uchun yangi sana ko'rsatilmadi!" });
    }
    order.rescheduledDate = postponedDate;
    
    // Auto-message to chat notify
    const notifyId = "msg_notify_" + Math.random().toString(36).substring(2, 11);
    db.chats.push({
      id: notifyId,
      orderId: order.id,
      senderId: userId,
      receiverId: order.customerId,
      message: `🔔 Buyurtmani ${postponedDate} sanasiga kechiktirdim. Iltimos buni inobatga oling!`,
      timestamp: new Date().toISOString(),
      read: false
    });
  } else if (action === "complete-request") {
    if (order.masterId !== userId) {
      return res.status(403).json({ error: "Faqat biriktirilgan usta yakunlashni so'ray oladi!" });
    }
    order.completionRequested = true;
  } else {
    return res.status(400).json({ error: "Noto'g'ri buyruq!" });
  }

  db.orders[order.id] = order;
  saveDB(db);

  return res.json({ success: true, order });
});

// GET /api/chats/:orderId - Fetch messages
app.get("/api/chats/:orderId", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Chatni ko'rish ruxsati yo'q!" });
  }

  const { orderId } = req.params;
  const db = loadDB();

  // Find messages related to this order
  const messages = db.chats.filter(c => c.orderId === orderId);

  // Mark other's messages as read
  let changed = false;
  messages.forEach(msg => {
    if (msg.receiverId === userId && !msg.read) {
      msg.read = true;
      changed = true;
    }
  });

  if (changed) {
    saveDB(db);
  }

  // Fetch counterparty details for chat window
  const order = db.orders[orderId];
  let otherUser: User | null = null;
  if (order) {
    const otherId = (order.customerId === userId) ? order.masterId : order.customerId;
    if (otherId) {
      otherUser = db.users[otherId] || null;
    }
  }

  return res.json({ messages, counterparty: otherUser, order });
});

// POST /api/chats/:orderId - send message (with support for rich Base64 image payload)
app.post("/api/chats/:orderId", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const { message, image } = req.body;

  if (!userId) {
    return res.status(401).json({ error: "Sessiya muddati tugadi!" });
  }

  const { orderId } = req.params;
  const db = loadDB();
  const order = db.orders[orderId];

  if (!order) {
    return res.status(404).json({ error: "Buyurtma topilmadi!" });
  }

  // Determine receiver
  const receiverId = (order.customerId === userId) ? order.masterId : order.customerId;
  if (!receiverId) {
    return res.status(400).json({ error: "Suhbatdosh hali buyurtmaga biriktirilmagan!" });
  }

  const newMessage: ChatMessage = {
    id: "msg_" + Math.random().toString(36).substring(2, 11),
    orderId,
    senderId: userId,
    receiverId,
    message: message || "",
    image: image || undefined,
    timestamp: new Date().toISOString(),
    read: false
  };

  db.chats.push(newMessage);
  saveDB(db);

  return res.json({ success: true, message: newMessage });
});

// GET /api/chats-summary - aggregate active chat logs grouped by order
app.get("/api/chats-summary", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  if (!userId) {
    return res.status(401).json({ error: "Sessiya muddati tugadi!" });
  }

  const db = loadDB();
  const user = db.users[userId];
  if (!user) {
    return res.status(404).json({ error: "Foydalanuvchi topilmadi!" });
  }

  // Filter messages for current user
  const userMessages = db.chats.filter(c => c.senderId === userId || c.receiverId === userId);

  // Group messages by orderId
  const summaryMap: Record<string, {
    orderId: string;
    orderTitle: string;
    description: string;
    counterpartyName: string;
    counterpartyPhone: string;
    counterpartyId: string;
    lastMessage: string;
    lastSenderId: string;
    timestamp: string;
    unreadCount: number;
    status: string;
  }> = {};

  // Sort messages chronologically
  userMessages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  // Aggregate message logs
  userMessages.forEach(c => {
    const order = db.orders[c.orderId];
    if (!order) return;

    const otherId = (c.senderId === userId) ? c.receiverId : c.senderId;
    const otherUser = db.users[otherId];
    if (!otherUser) return;

    if (!summaryMap[c.orderId]) {
      summaryMap[c.orderId] = {
        orderId: c.orderId,
        orderTitle: order.category,
        description: order.description,
        counterpartyName: `${otherUser.firstName} ${otherUser.lastName}`,
        counterpartyPhone: otherUser.phone,
        counterpartyId: otherId,
        lastMessage: "",
        lastSenderId: "",
        timestamp: "",
        unreadCount: 0,
        status: order.status
      };
    }

    summaryMap[c.orderId].lastMessage = c.message || "[Rasm yuborilgan]";
    summaryMap[c.orderId].lastSenderId = c.senderId;
    summaryMap[c.orderId].timestamp = c.timestamp;
    
    if (c.receiverId === userId && !c.read) {
      summaryMap[c.orderId].unreadCount += 1;
    }
  });

  // Pull in orders that have assigned master/customer interactions but don't have chat messages yet
  const allOrders = Object.values(db.orders);
  allOrders.forEach(order => {
    if (order.customerId === userId || order.masterId === userId) {
      if (!summaryMap[order.id]) {
        const otherId = (order.customerId === userId) ? order.masterId : order.customerId;
        if (otherId) {
          const otherUser = db.users[otherId];
          if (otherUser) {
            summaryMap[order.id] = {
              orderId: order.id,
              orderTitle: order.category,
              description: order.description,
              counterpartyName: `${otherUser.firstName} ${otherUser.lastName}`,
              counterpartyPhone: otherUser.phone,
              counterpartyId: otherId,
              lastMessage: "Xabarlar mavjud emas. Suhbatni boshlang!",
              lastSenderId: "",
              timestamp: order.createdAt,
              unreadCount: 0,
              status: order.status
            };
          }
        }
      }
    }
  });

  // Sort by latest activity timestamp descending
  const channels = Object.values(summaryMap).sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return res.json({ channels });
});

// ADMIN API ENDPOINTS
// -------------------------------------------------------------

// POST /api/admin/verify-password - Verify the admin password
app.post("/api/admin/verify-password", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const { password } = req.body;
  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Admin ruxsati talab qilinadi!" });
  }

  if (password === "UstalarUzGoldAdmin2026!") {
    return res.json({ success: true });
  } else {
    return res.status(401).json({ error: "Xato! Administrator paroli noto'g'ri." });
  }
});

// GET /api/admin/stats - Statistics report for dashboard
app.get("/api/admin/stats", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Admin ruxsati talab qilinadi!" });
  }

  const usersList = Object.values(db.users);
  const mastersList = Object.values(db.masters);
  const ordersList = Object.values(db.orders);

  const stats: DashboardStats = {
    totalUsers: usersList.filter(u => u.role === "customer" || u.role === "master").length,
    totalMasters: mastersList.filter(m => m.status === "active").length,
    activeOrders: ordersList.filter(o => o.status === "new" || o.status === "in_progress").length,
    completedOrders: ordersList.filter(o => o.status === "completed").length
  };

  // Region aggregation for reports
  const regionStats: Record<string, number> = {};
  mastersList.forEach(m => {
    if (m.status === "active") {
      regionStats[m.region] = (regionStats[m.region] || 0) + 1;
    }
  });

  // Specialty category aggregation for reports
  const categoryStats: Record<string, number> = {};
  mastersList.forEach(m => {
    if (m.status === "active") {
      categoryStats[m.category] = (categoryStats[m.category] || 0) + 1;
    }
  });

  return res.json({ stats, regionStats, categoryStats, pendingMastersCount: mastersList.filter(m => m.status === "pending").length });
});

// GET /api/admin/masters-review - Review all masters
app.get("/api/admin/masters-review", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Kirish taqiqlangan!" });
  }

  const reviewList = Object.values(db.masters).map(m => ({
    master: m,
    user: db.users[m.userId]
  })).filter(item => item.user !== undefined);

  return res.json({ reviews: reviewList });
});

// POST /api/admin/masters/:id/status - Approve or Block/Delete Masters
app.post("/api/admin/masters/:id/status", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const targetMasterId = req.params.id;
  const { status } = req.body; // 'active', 'blocked', 'deleted'

  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Faqat administrator amalga oshira oladi!" });
  }

  const masterProfile = db.masters[targetMasterId];
  const targetUser = db.users[targetMasterId];

  if (!masterProfile || !targetUser) {
    return res.status(404).json({ error: "Usta profili topilmadi!" });
  }

  if (status === "deleted") {
    // Revert user role back to 'customer', remove master profile
    targetUser.role = "customer";
    delete db.masters[targetMasterId];
  } else {
    masterProfile.status = status;
    if (status === "active") {
      targetUser.role = "master";
    }
  }

  saveDB(db);
  return res.json({ success: true, message: "Status yangilandi!" });
});

// POST /api/admin/users/:id/block - Block static User accounts
app.post("/api/admin/users/:id/block", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const targetId = req.params.id;
  const { status } = req.body; // 'active', 'blocked'

  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Admin huquqi talab yetiladi!" });
  }

  const user = db.users[targetId];
  if (!user) {
    return res.status(404).json({ error: "Mijoz topilmadi!" });
  }

  user.status = status;
  saveDB(db);

  return res.json({ success: true, status: user.status });
});

// POST /api/admin/orders/:id/approve-completion - Approve finished work
app.post("/api/admin/orders/:id/approve-completion", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const orderId = req.params.id;
  const { action } = req.body; // 'approve', 'reject'

  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Admin ruxsati kerak!" });
  }

  const order = db.orders[orderId];
  if (!order) {
    return res.status(404).json({ error: "Buyurtma topilmadi!" });
  }

  if (action === "approve") {
    order.status = "completed";
    order.completionRequested = false;

    // Increment master's job count
    if (order.masterId && db.masters[order.masterId]) {
      db.masters[order.masterId].jobsCount += 1;
    }
  } else {
    order.completionRequested = false; // rejects completion request, returns to in_progress
  }

  db.orders[orderId] = order;
  saveDB(db);

  return res.json({ success: true, order });
});

// GET /api/admin/chats - Monitor active communication
app.get("/api/admin/chats-review", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Ruxsat yo'q!" });
  }

  // Aggregate chats grouped by order/participants
  const groupedChats: Record<string, { order: Order; messagesCount: number; lastMessage: string; timestamp: string }> = {};

  db.chats.forEach(c => {
    const order = db.orders[c.orderId];
    if (!order) return;

    if (!groupedChats[c.orderId]) {
      groupedChats[c.orderId] = {
        order,
        messagesCount: 0,
        lastMessage: "",
        timestamp: ""
      };
    }
    groupedChats[c.orderId].messagesCount += 1;
    groupedChats[c.orderId].lastMessage = c.message || "[Rasm yuborildi]";
    groupedChats[c.orderId].timestamp = c.timestamp;
  });

  return res.json({ chats: Object.values(groupedChats) });
});

// GET /api/announcements - Fetch announcements
app.get("/api/announcements", (req, res) => {
  const db = loadDB();
  return res.json({ announcements: db.announcements || [] });
});

// POST /api/announcements - Create announcement (Admin only)
app.post("/api/announcements", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Admin ruxsati kerak!" });
  }

  const { title, content, imageUrl, active } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: "Sarlavha va kontent majburiy!" });
  }

  const newAnn: Announcement = {
    id: "ann_" + Math.random().toString(36).substring(2, 11),
    title,
    content,
    imageUrl,
    active: active ?? true,
    createdAt: new Date().toISOString()
  };

  if (!db.announcements) {
    db.announcements = [];
  }
  db.announcements.push(newAnn);
  saveDB(db);

  return res.json({ success: true, announcement: newAnn });
});

// PUT /api/announcements/:id - Update/Toggle announcement (Admin only)
app.put("/api/announcements/:id", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const annId = req.params.id;
  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Admin ruxsati kerak!" });
  }

  if (!db.announcements) db.announcements = [];
  const index = db.announcements.findIndex(a => a.id === annId);
  if (index === -1) {
    return res.status(404).json({ error: "E'lon topilmadi!" });
  }

  const { title, content, imageUrl, active } = req.body;
  const existing = db.announcements[index];

  db.announcements[index] = {
    ...existing,
    title: title !== undefined ? title : existing.title,
    content: content !== undefined ? content : existing.content,
    imageUrl: imageUrl !== undefined ? imageUrl : existing.imageUrl,
    active: active !== undefined ? active : existing.active,
  };

  saveDB(db);
  return res.json({ success: true, announcement: db.announcements[index] });
});

// DELETE /api/announcements/:id - Delete announcement (Admin only)
app.delete("/api/announcements/:id", (req, res) => {
  const userId = req.headers["x-user-id"] as string;
  const annId = req.params.id;
  const db = loadDB();
  const currentUser = db.users[userId];

  if (!currentUser || currentUser.role !== "admin") {
    return res.status(403).json({ error: "Admin ruxsati kerak!" });
  }

  if (!db.announcements) db.announcements = [];
  db.announcements = db.announcements.filter(a => a.id !== annId);
  saveDB(db);

  return res.json({ success: true });
});


// -------------------------------------------------------------
// Vite and Static Fallbacks

async function startServer() {
  // Ensure the public directory exists and has icons
  try {
    const publicDir = path.join(process.cwd(), "public");
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }
    const sourceIcon = path.join(process.cwd(), "src/assets/images/icon_512_1782642046247.jpg");
    const targetIcon512 = path.join(publicDir, "icon-512.png");
    const targetIcon192 = path.join(publicDir, "icon-192.png");
    
    if (fs.existsSync(sourceIcon)) {
      fs.copyFileSync(sourceIcon, targetIcon512);
      fs.copyFileSync(sourceIcon, targetIcon192);
      console.log("Successfully copied PWA icons to public directory.");
    } else {
      console.warn("Source PWA icon not found yet at:", sourceIcon);
    }
  } catch (err) {
    console.error("Error setting up PWA icons in public directory:", err);
  }

  // Setup standard db seeds on load
  loadDB();

  // Sync state from Firestore if configured
  if (dbFirestore) {
    await syncFromFirestore();
  }

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`UstalarUZ server running on http://localhost:${PORT}`);
  });
}

startServer();
