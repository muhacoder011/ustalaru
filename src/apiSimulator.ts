import { User, MasterProfile, Order, ChatMessage, Announcement } from "./types";

interface StorageType {
  users: Record<string, User>;
  masters: Record<string, MasterProfile>;
  orders: Record<string, Order>;
  chats: ChatMessage[];
  announcements: Announcement[];
}

const STORAGE_KEY = "ustalaruz_db";

function getLocalDB(): StorageType {
  const defaultDB: StorageType = {
    users: {
      "admin_id": {
        id: "admin_id",
        firstName: "Admin",
        lastName: "UstalarUZ",
        phone: "+998 90 999 99 99",
        password: "UstalarUzGoldAdmin2026!",
        role: "admin",
        status: "active",
        createdAt: new Date().toISOString()
      }
    },
    masters: {},
    orders: {},
    chats: [],
    announcements: []
  };

  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (!parsed.users) parsed.users = defaultDB.users;
      if (!parsed.masters) parsed.masters = defaultDB.masters;
      if (!parsed.orders) parsed.orders = defaultDB.orders;
      if (!parsed.chats) parsed.chats = defaultDB.chats;
      if (!parsed.announcements) parsed.announcements = defaultDB.announcements;
      return parsed;
    }
  } catch (e) {
    console.error("Failed to load local DB, using default", e);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultDB));
  return defaultDB;
}

function saveLocalDB(db: StorageType) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    console.error("Failed to save local DB", e);
  }
}

// Utility to create a Response object
function createMockResponse(data: any, status: number = 200, statusText: string = "OK") {
  return new Response(JSON.stringify(data), {
    status,
    statusText,
    headers: { "Content-Type": "application/json" }
  });
}

export function initApiSimulator() {
  const originalFetch = window.fetch;

  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const urlStr = typeof input === "string" ? input : (input instanceof URL ? input.toString() : input.url);
    
    // Only intercept requests starting with /api/
    if (urlStr.startsWith("/api/")) {
      const parsedUrl = new URL(urlStr, window.location.origin);
      const pathname = parsedUrl.pathname;
      const method = (init?.method || "GET").toUpperCase();
      let bodyData: any = {};

      if (init?.body) {
        try {
          if (typeof init.body === "string") {
            bodyData = JSON.parse(init.body);
          }
        } catch (e) {
          // ignore parsing error
        }
      }

      // Headers extraction
      const headersObj: Record<string, string> = {};
      if (init?.headers) {
        if (init.headers instanceof Headers) {
          init.headers.forEach((val, key) => {
            headersObj[key.toLowerCase()] = val;
          });
        } else if (Array.isArray(init.headers)) {
          init.headers.forEach(([key, val]) => {
            headersObj[key.toLowerCase()] = val;
          });
        } else {
          Object.entries(init.headers).forEach(([key, val]) => {
            headersObj[key.toLowerCase()] = val;
          });
        }
      }

      const userIdHeader = headersObj["x-user-id"];

      console.log(`[PWA SIMULATOR] Intercepted ${method} ${pathname}`, bodyData);

      const db = getLocalDB();

      // 1. ANNOUNCEMENTS ENDPOINTS
      if (pathname === "/api/announcements") {
        if (method === "GET") {
          return createMockResponse(db.announcements || []);
        }
        if (method === "POST") {
          const { title, content, imageUrl, active } = bodyData;
          const newAnn: Announcement = {
            id: "ann_" + Math.random().toString(36).substring(2, 11),
            title: title || "",
            content: content || "",
            imageUrl,
            active: active !== false,
            createdAt: new Date().toISOString()
          };
          if (!db.announcements) db.announcements = [];
          db.announcements.unshift(newAnn);
          saveLocalDB(db);
          return createMockResponse(newAnn);
        }
      }

      if (pathname.startsWith("/api/announcements/")) {
        const id = pathname.split("/").pop();
        if (method === "DELETE") {
          db.announcements = (db.announcements || []).filter(a => a.id !== id);
          saveLocalDB(db);
          return createMockResponse({ success: true });
        }
        if (method === "PATCH") {
          const ann = (db.announcements || []).find(a => a.id === id);
          if (ann) {
            const { title, content, imageUrl, active } = bodyData;
            if (title !== undefined) ann.title = title;
            if (content !== undefined) ann.content = content;
            if (imageUrl !== undefined) ann.imageUrl = imageUrl;
            if (active !== undefined) ann.active = active;
            saveLocalDB(db);
            return createMockResponse(ann);
          }
          return createMockResponse({ error: "E'lon topilmadi!" }, 404);
        }
      }

      // 2. AUTH ENDPOINTS
      if (pathname === "/api/auth/check-phone") {
        const { phone } = bodyData;
        const matched = Object.values(db.users).find(u => u.phone.trim() === (phone || "").trim());
        if (matched) {
          return createMockResponse({ exists: true, firstName: matched.firstName, lastName: matched.lastName });
        }
        return createMockResponse({ exists: false });
      }

      if (pathname === "/api/auth/register") {
        const { phone, firstName, lastName, password } = bodyData;
        const cleanPhone = (phone || "").trim();
        const existing = Object.values(db.users).find(u => u.phone.trim() === cleanPhone);

        if (existing) {
          return createMockResponse({ error: "Ushbu telefon raqami bilan ro'yxatdan o'tilgan!" }, 400);
        }

        const newUserId = "user_" + Math.random().toString(36).substring(2, 11);
        const newUser: User = {
          id: newUserId,
          firstName: firstName || "",
          lastName: lastName || "",
          phone: cleanPhone,
          password: password || "1234",
          role: "customer",
          status: "active",
          createdAt: new Date().toISOString()
        };

        db.users[newUserId] = newUser;
        saveLocalDB(db);
        return createMockResponse({ success: true, user: newUser });
      }

      if (pathname === "/api/auth/login") {
        const { phone, password } = bodyData;
        const cleanPhone = (phone || "").trim();
        const user = Object.values(db.users).find(u => u.phone.trim() === cleanPhone);

        if (!user) {
          return createMockResponse({ error: "Foydalanuvchi topilmadi! Iltimos, ro'yxatdan o'ting." }, 404);
        }

        if (user.status === "blocked") {
          return createMockResponse({ error: "Sizning hisobingiz admin tomonidan bloklangan!" }, 403);
        }

        const storedPassword = user.password || "1234";
        if ((password || "").trim() !== storedPassword.trim()) {
          return createMockResponse({ error: "Noto'g'ri parol! Iltimos, qaytadan urinib ko'ring." }, 400);
        }

        return createMockResponse({ success: true, user });
      }

      if (pathname === "/api/auth/recover") {
        const { phone, firstName, password } = bodyData;
        const cleanPhone = (phone || "").trim();
        const user = Object.values(db.users).find(u => u.phone.trim() === cleanPhone);

        if (!user) {
          return createMockResponse({ error: "Foydalanuvchi topilmadi!" }, 404);
        }

        if (user.firstName.trim().toLowerCase() !== (firstName || "").trim().toLowerCase()) {
          return createMockResponse({ error: "Ism mos kelmadi! Iltimos, profilingizdagi ismni to'g'ri kiriting." }, 400);
        }

        user.password = (password || "").trim();
        db.users[user.id] = user;
        saveLocalDB(db);

        return createMockResponse({ success: true, user, message: "Parol muvaffaqiyatli yangilandi!" });
      }

      if (pathname === "/api/auth/verify") {
        // Mock fallback verify
        const { phone, code, firstName, lastName } = bodyData;
        if (code === "1456") {
          let user = Object.values(db.users).find(u => u.phone.trim() === (phone || "").trim());
          if (!user) {
            const newUserId = "user_" + Math.random().toString(36).substring(2, 11);
            user = {
              id: newUserId,
              firstName: firstName || "Usta",
              lastName: lastName || "",
              phone: (phone || "").trim(),
              password: "1234",
              role: "customer",
              status: "active",
              createdAt: new Date().toISOString()
            };
            db.users[newUserId] = user;
            saveLocalDB(db);
          }
          return createMockResponse({ success: true, user });
        }
        return createMockResponse({ error: "Noto'g'ri kod" }, 400);
      }

      // 3. USERS ENDPOINTS
      if (pathname === "/api/users/me") {
        const user = userIdHeader ? db.users[userIdHeader] : null;
        if (!user) {
          return createMockResponse({ error: "Tizimga kirilmagan!" }, 401);
        }
        return createMockResponse({ success: true, user });
      }

      // 4. MASTERS ENDPOINTS
      if (pathname === "/api/masters") {
        const category = parsedUrl.searchParams.get("category");
        const region = parsedUrl.searchParams.get("region");
        const district = parsedUrl.searchParams.get("district");

        let activeMasters = Object.values(db.masters)
          .filter(m => m.status === "active")
          .map(m => ({
            user: db.users[m.userId],
            master: m
          }))
          .filter(item => item.user && item.user.status === "active");

        if (category) {
          activeMasters = activeMasters.filter(item => item.master.category === category);
        }
        if (region) {
          activeMasters = activeMasters.filter(item => item.master.region === region);
        }
        if (district) {
          activeMasters = activeMasters.filter(item => item.master.district === district);
        }

        return createMockResponse(activeMasters);
      }

      if (pathname.startsWith("/api/masters/")) {
        const id = pathname.split("/").pop();
        if (id && pathname.endsWith(`/masters/${id}`)) {
          const user = db.users[id];
          const master = db.masters[id];
          if (user) {
            return createMockResponse({ user, master: master || null });
          }
          return createMockResponse({ error: "Usta topilmadi!" }, 404);
        }
      }

      if (pathname === "/api/masters/apply") {
        if (!userIdHeader || !db.users[userIdHeader]) {
          return createMockResponse({ error: "Tizimga kirilmagan!" }, 401);
        }
        const { category, experience, region, district, bio, about } = bodyData;
        
        db.users[userIdHeader].role = "master";
        db.masters[userIdHeader] = {
          userId: userIdHeader,
          category: category || "",
          experience: Number(experience) || 0,
          region: region || "",
          district: district || "",
          bio: bio || "",
          about: about || "",
          rating: 5,
          status: "pending",
          jobsCount: 0,
          portfolio: db.masters[userIdHeader]?.portfolio || []
        };

        saveLocalDB(db);
        return createMockResponse({ success: true, user: db.users[userIdHeader], master: db.masters[userIdHeader] });
      }

      if (pathname === "/api/masters/portfolio") {
        if (!userIdHeader || !db.masters[userIdHeader]) {
          return createMockResponse({ error: "Usta profili topilmadi!" }, 404);
        }
        const { image } = bodyData;
        if (image) {
          if (!db.masters[userIdHeader].portfolio) db.masters[userIdHeader].portfolio = [];
          db.masters[userIdHeader].portfolio.push(image);
          saveLocalDB(db);
        }
        return createMockResponse({ success: true, master: db.masters[userIdHeader] });
      }

      if (pathname === "/api/masters/portfolio/delete") {
        if (!userIdHeader || !db.masters[userIdHeader]) {
          return createMockResponse({ error: "Usta profili topilmadi!" }, 404);
        }
        const { imageUrl } = bodyData;
        if (imageUrl && db.masters[userIdHeader].portfolio) {
          db.masters[userIdHeader].portfolio = db.masters[userIdHeader].portfolio.filter(url => url !== imageUrl);
          saveLocalDB(db);
        }
        return createMockResponse({ success: true, master: db.masters[userIdHeader] });
      }

      // 5. ORDERS ENDPOINTS
      if (pathname === "/api/orders") {
        const customerId = parsedUrl.searchParams.get("customerId");
        const masterId = parsedUrl.searchParams.get("masterId");

        let ordersList = Object.values(db.orders);
        if (customerId) {
          ordersList = ordersList.filter(o => o.customerId === customerId);
        }
        if (masterId) {
          ordersList = ordersList.filter(o => o.masterId === masterId);
        }

        // Sort descending by createdAt
        ordersList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return createMockResponse({ orders: ordersList });
      }

      if (pathname === "/api/orders/create") {
        if (!userIdHeader || !db.users[userIdHeader]) {
          return createMockResponse({ error: "Tizimga kirilmagan!" }, 401);
        }
        const { description, address, category, image, masterId, bookingDate, directInvite } = bodyData;
        const newOrderId = "order_" + Math.random().toString(36).substring(2, 11);
        
        let appointedMasterName = "";
        if (masterId && db.users[masterId]) {
          appointedMasterName = `${db.users[masterId].firstName} ${db.users[masterId].lastName}`.trim();
        }

        const newOrder: Order = {
          id: newOrderId,
          customerId: userIdHeader,
          customerName: `${db.users[userIdHeader].firstName} ${db.users[userIdHeader].lastName}`.trim(),
          description: description || "",
          address: address || "",
          category: category || "",
          image,
          status: "new",
          masterId,
          masterName: appointedMasterName || undefined,
          bookingDate,
          directInvite: !!directInvite,
          completionRequested: false,
          createdAt: new Date().toISOString()
        };

        db.orders[newOrderId] = newOrder;
        saveLocalDB(db);
        return createMockResponse({ success: true, order: newOrder });
      }

      if (pathname.startsWith("/api/orders/") && pathname.endsWith("/action")) {
        const orderId = pathname.split("/")[3];
        const { action, masterId, masterName } = bodyData;
        const order = db.orders[orderId];

        if (order) {
          if (action === "accept" && userIdHeader) {
            order.status = "in_progress";
            order.masterId = userIdHeader;
            order.masterName = masterName || `${db.users[userIdHeader]?.firstName} ${db.users[userIdHeader]?.lastName}`.trim();
          } else if (action === "reject") {
            order.status = "rejected";
          } else if (action === "request_completion") {
            order.completionRequested = true;
          } else if (action === "cancel") {
            order.status = "rejected";
          }
          saveLocalDB(db);
          return createMockResponse({ success: true, order });
        }
        return createMockResponse({ error: "Buyurtma topilmadi!" }, 404);
      }

      if (pathname.startsWith("/api/orders/") && pathname.endsWith("/postpone")) {
        const orderId = pathname.split("/")[3];
        const { rescheduledDate } = bodyData;
        const order = db.orders[orderId];

        if (order) {
          order.rescheduledDate = rescheduledDate;
          saveLocalDB(db);
          return createMockResponse({ success: true, order });
        }
        return createMockResponse({ error: "Buyurtma topilmadi!" }, 404);
      }

      if (pathname.startsWith("/api/orders/") && pathname.endsWith("/formalize")) {
        const orderId = pathname.split("/")[3];
        const order = db.orders[orderId];

        if (order) {
          order.isFormalized = true;
          order.status = "in_progress";
          saveLocalDB(db);
          return createMockResponse({ success: true, order });
        }
        return createMockResponse({ error: "Buyurtma topilmadi!" }, 404);
      }

      // 6. CHATS ENDPOINTS
      if (pathname === "/api/chats-summary") {
        if (!userIdHeader) {
          return createMockResponse({ error: "Tizimga kirilmagan!" }, 401);
        }

        // Group chats by orderId
        const activeChats = db.chats.filter(c => c.senderId === userIdHeader || c.receiverId === userIdHeader);
        const grouped: Record<string, { order: Order; partner: User; lastMessage: string; timestamp: string; unreadCount: number }> = {};

        for (const msg of activeChats) {
          const order = db.orders[msg.orderId];
          if (!order) continue;

          const partnerId = msg.senderId === userIdHeader ? msg.receiverId : msg.senderId;
          const partner = db.users[partnerId];
          if (!partner) continue;

          if (!grouped[msg.orderId] || new Date(msg.timestamp).getTime() > new Date(grouped[msg.orderId].timestamp).getTime()) {
            const currentUnread = grouped[msg.orderId]?.unreadCount || 0;
            const newUnread = (msg.receiverId === userIdHeader && !msg.read) ? 1 : 0;
            
            grouped[msg.orderId] = {
              order,
              partner,
              lastMessage: msg.message,
              timestamp: msg.timestamp,
              unreadCount: currentUnread + newUnread
            };
          } else if (msg.receiverId === userIdHeader && !msg.read) {
            grouped[msg.orderId].unreadCount += 1;
          }
        }

        return createMockResponse(Object.values(grouped));
      }

      if (pathname.startsWith("/api/chats/")) {
        const orderId = pathname.split("/").pop();
        if (orderId) {
          if (method === "GET") {
            const messages = db.chats.filter(c => c.orderId === orderId);
            // Mark received messages as read
            if (userIdHeader) {
              let updated = false;
              for (const msg of messages) {
                if (msg.receiverId === userIdHeader && !msg.read) {
                  msg.read = true;
                  updated = true;
                }
              }
              if (updated) saveLocalDB(db);
            }
            return createMockResponse(messages);
          }
          if (method === "POST") {
            const { message, image, receiverId } = bodyData;
            if (!userIdHeader || !receiverId) {
              return createMockResponse({ error: "Xabar jo'natuvchi va qabul qiluvchi aniqlanmadi" }, 400);
            }
            const newMsg: ChatMessage = {
              id: "msg_" + Math.random().toString(36).substring(2, 11),
              orderId,
              senderId: userIdHeader,
              receiverId,
              message: message || "",
              image,
              timestamp: new Date().toISOString(),
              read: false
            };
            db.chats.push(newMsg);
            saveLocalDB(db);
            return createMockResponse(newMsg);
          }
        }
      }

      // 7. ADMIN ENDPOINTS
      if (pathname === "/api/admin/stats") {
        const totalUsers = Object.keys(db.users).length;
        const totalMasters = Object.keys(db.masters).length;
        const activeOrders = Object.values(db.orders).filter(o => o.status === "in_progress" || o.status === "new").length;
        const completedOrders = Object.values(db.orders).filter(o => o.status === "completed").length;

        return createMockResponse({
          totalUsers,
          totalMasters,
          activeOrders,
          completedOrders
        });
      }

      if (pathname === "/api/admin/masters-review") {
        const list = Object.values(db.masters).map(m => ({
          user: db.users[m.userId],
          master: m
        })).filter(item => item.user);
        return createMockResponse(list);
      }

      if (pathname === "/api/admin/chats-review") {
        // Group all messages by orderId
        const sessions: Record<string, { order: Order; client: User; master: User; messageCount: number }> = {};
        for (const msg of db.chats) {
          const order = db.orders[msg.orderId];
          if (!order) continue;
          if (!sessions[msg.orderId]) {
            const client = db.users[order.customerId];
            const master = order.masterId ? db.users[order.masterId] : null;
            sessions[msg.orderId] = {
              order,
              client,
              master: master || { id: "unknown", firstName: "Noma'lum", lastName: "", phone: "", role: "master", status: "active", createdAt: "" },
              messageCount: 0
            };
          }
          sessions[msg.orderId].messageCount += 1;
        }
        return createMockResponse(Object.values(sessions));
      }

      if (pathname.startsWith("/api/admin/masters/") && pathname.endsWith("/status")) {
        const mId = pathname.split("/")[4];
        const { status } = bodyData;
        const master = db.masters[mId];
        if (master) {
          master.status = status;
          saveLocalDB(db);
          return createMockResponse({ success: true, master });
        }
        return createMockResponse({ error: "Usta topilmadi" }, 404);
      }

      if (pathname.startsWith("/api/admin/users/") && pathname.endsWith("/block")) {
        const uId = pathname.split("/")[4];
        const { status } = bodyData;
        const user = db.users[uId];
        if (user) {
          user.status = status;
          saveLocalDB(db);
          return createMockResponse({ success: true, user });
        }
        return createMockResponse({ error: "Foydalanuvchi topilmadi" }, 404);
      }

      if (pathname.startsWith("/api/admin/orders/") && pathname.endsWith("/approve-completion")) {
        const orderId = pathname.split("/")[4];
        const order = db.orders[orderId];
        if (order) {
          order.status = "completed";
          order.completionRequested = false;
          
          if (order.masterId && db.masters[order.masterId]) {
            db.masters[order.masterId].jobsCount += 1;
          }
          saveLocalDB(db);
          return createMockResponse({ success: true, order });
        }
        return createMockResponse({ error: "Buyurtma topilmadi" }, 404);
      }

      if (pathname === "/api/admin/verify-password") {
        const { password } = bodyData;
        if (password === "UstalarUzGoldAdmin2026!") {
          return createMockResponse({ success: true });
        }
        return createMockResponse({ error: "Maxfiy parol xato!" }, 400);
      }

      return createMockResponse({ error: "Endpoint not simulated: " + pathname }, 404);
    }

    return originalFetch(input, init);
  };

  console.log("[PWA SIMULATOR] Interceptor initialized and running successfully!");
}
