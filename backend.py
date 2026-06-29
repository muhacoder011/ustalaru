import os
import json
import random
import string
from datetime import datetime
from typing import Dict, List, Optional, Any
from fastapi import FastAPI, HTTPException, Header, Query, Body, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# -----------------------------------------------------------------------------
# PYDANTIC MODEL TA'RIFLARI (Pydantic Models matching TypeScript types)
# -----------------------------------------------------------------------------

class User(BaseModel):
    id: str
    firstName: str
    lastName: str
    phone: str
    role: str  # "customer", "master", "admin"
    status: str  # "active", "blocked"
    createdAt: str

class MasterProfile(BaseModel):
    userId: str
    category: str
    experience: int
    region: str
    district: str
    bio: str
    about: str
    rating: float = 5.0
    status: str  # "pending", "active", "blocked"
    jobsCount: int = 0
    portfolio: List[str] = []

class Order(BaseModel):
    id: str
    customerId: str
    customerName: str
    description: str
    address: str
    image: Optional[str] = None
    status: str  # "new", "in_progress", "completed", "rejected"
    category: str
    completionRequested: bool = False
    createdAt: str
    bookingDate: Optional[str] = None
    directInvite: bool = False
    masterId: Optional[str] = None
    masterName: Optional[str] = None
    rescheduledDate: Optional[str] = None

class ChatMessage(BaseModel):
    id: str
    orderId: str
    senderId: str
    receiverId: str
    message: str
    image: Optional[str] = None
    timestamp: str
    read: bool = False

class Announcement(BaseModel):
    id: str
    title: str
    content: str
    imageUrl: Optional[str] = None
    active: bool = True
    createdAt: str

class DashboardStats(BaseModel):
    totalUsers: int
    totalMasters: int
    activeOrders: int
    completedOrders: int

class DatabaseSchema(BaseModel):
    users: Dict[str, User] = {}
    masters: Dict[str, MasterProfile] = {}
    orders: Dict[str, Order] = {}
    chats: List[ChatMessage] = []
    announcements: List[Announcement] = []


# -----------------------------------------------------------------------------
# MA'LUMOTLAR BAZASI BILAN ISHLASH (JSON Database Handler)
# -----------------------------------------------------------------------------

DB_FILE = "database.json"

def load_db() -> DatabaseSchema:
    if os.path.exists(DB_FILE):
        try:
            with open(DB_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                
                # Tozalash va migratsiya jarayoni (Node.js kabi mock datalarni tozalash)
                users = {}
                masters = {}
                orders = {}
                chats = []
                announcements = []
                
                for k, v in data.get("users", {}).items():
                    if not k.startswith("master_seed_") and k != "customer_seed_1":
                        users[k] = User(**v)
                
                for k, v in data.get("masters", {}).items():
                    if not k.startswith("master_seed_"):
                        masters[k] = MasterProfile(**v)
                        
                for k, v in data.get("orders", {}).items():
                    o_cid = v.get("customerId", "")
                    o_mid = v.get("masterId", "")
                    if (not k.startswith("order_seed_") and 
                        not o_cid.startswith("customer_seed_") and 
                        not (o_mid and o_mid.startswith("master_seed_"))):
                        orders[k] = Order(**v)
                        
                for c in data.get("chats", []):
                    c_id = c.get("id", "")
                    c_sid = c.get("senderId", "")
                    c_rid = c.get("receiverId", "")
                    if (not c_id.startswith("chat_seed_") and
                        not c_sid.startswith("master_seed_") and
                        not c_sid.startswith("customer_seed_") and
                        not c_rid.startswith("master_seed_") and
                        not c_rid.startswith("customer_seed_")):
                        chats.append(ChatMessage(**c))
                        
                for a in data.get("announcements", []):
                    announcements.append(Announcement(**a))
                
                return DatabaseSchema(
                    users=users,
                    masters=masters,
                    orders=orders,
                    chats=chats,
                    announcements=announcements
                )
        except Exception as e:
            print(f"Baza yuklanishida xatolik yuz berdi, yangitdan yaratiladi: {e}")
            
    # Fresh database initialization (Baza bo'sh bo'lganda dastlabki adminni yaratish)
    admin_user = User(
        id="admin_id",
        firstName="Admin",
        lastName="UstalarUZ",
        phone="+998 90 999 99 99",
        role="admin",
        status="active",
        createdAt=datetime.utcnow().isoformat() + "Z"
    )
    
    db = DatabaseSchema(
        users={"admin_id": admin_user},
        masters={},
        orders={},
        chats=[],
        announcements=[]
    )
    save_db(db)
    return db

def save_db(db: DatabaseSchema):
    try:
        with open(DB_FILE, "w", encoding="utf-8") as f:
            f.write(db.json(indent=2, ensure_ascii=False))
    except Exception as e:
        print(f"Bazani saqlashda xatolik yuz berdi: {e}")

def generate_random_id(prefix: str) -> str:
    suffix = "".join(random.choices(string.ascii_lowercase + string.digits, k=9))
    return f"{prefix}_{suffix}"


# -----------------------------------------------------------------------------
# FASTAPI ILOVASI VA CORS SOZLAMALARI
# -----------------------------------------------------------------------------

app = FastAPI(
    title="UstalarUZ Python API",
    description="UstalarUZ platformasining to'liq FastAPI backend API xizmati",
    version="1.0.0"
)

# CORS sozlamalari (Tashqi so'rovlar uchun ruxsatlar)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -----------------------------------------------------------------------------
# AUTHENTICATION API (Kirish va ro'yxatdan o'tish)
# -----------------------------------------------------------------------------

class PhoneCheckRequest(BaseModel):
    phone: str

@app.post("/api/auth/check-phone")
async def check_phone(payload: PhoneCheckRequest):
    if not payload.phone:
        raise HTTPException(status_code=400, detail="Telefon raqami kiritilmagan!")
        
    db = load_db()
    matched_user = None
    for user in db.users.values():
        if user.phone.strip() == payload.phone.strip():
            matched_user = user
            break
            
    if matched_user:
        return {
            "exists": True,
            "firstName": matched_user.firstName,
            "lastName": matched_user.lastName
        }
    return {"exists": False}

@app.post("/api/auth/otp")
async def send_otp(payload: PhoneCheckRequest):
    if not payload.phone:
        raise HTTPException(status_code=400, detail="Telefon raqami talab etiladi!")
    return {
        "success": True,
        "message": "Telefoningizga SMS kod yuborildi. Ishlab chiqish test kodi: 1456"
    }

class VerifyRequest(BaseModel):
    phone: str
    code: str
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    isRegistering: Optional[bool] = False

@app.post("/api/auth/verify")
async def verify_otp(payload: VerifyRequest):
    if not payload.phone or not payload.code:
        raise HTTPException(status_code=400, detail="Telefon raqam yoki OTP kod yetishmayapti!")
        
    if payload.code != "1456":
        raise HTTPException(status_code=400, detail="Noto'g'ri bir martalik OTP kod!")
        
    db = load_db()
    matched_user = None
    for u in db.users.values():
        if u.phone.strip() == payload.phone.strip():
            matched_user = u
            break
            
    if not matched_user:
        if payload.isRegistering and payload.firstName:
            # Yangi foydalanuvchi yaratish
            new_id = generate_random_id("user")
            matched_user = User(
                id=new_id,
                firstName=payload.firstName,
                lastName=payload.lastName or "",
                phone=payload.phone.strip(),
                role="customer",
                status="active",
                createdAt=datetime.utcnow().isoformat() + "Z"
            )
            db.users[new_id] = matched_user
            save_db(db)
        else:
            raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi, iltimos avval ro'yxatdan o'ting!")
    else:
        if matched_user.status == "blocked":
            raise HTTPException(status_code=403, detail="Sizning hisobingiz admin tomonidan bloklangan!")
            
        # Profilni qayta tiklash / ism familiyani yangilash
        if payload.firstName:
            matched_user.firstName = payload.firstName.strip()
            matched_user.lastName = (payload.lastName or "").strip()
            db.users[matched_user.id] = matched_user
            save_db(db)
            
    return {"success": True, "user": matched_user}

@app.get("/api/users/me")
async def get_me(x_user_id: Optional[str] = Header(None)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Tizimga kirilmagan!")
        
    db = load_db()
    user = db.users.get(x_user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Foydalanuvchi profili topilmadi!")
        
    if user.status == "blocked":
        raise HTTPException(status_code=403, detail="Ushbu profil bloklangan!")
        
    return {"user": user}


# -----------------------------------------------------------------------------
# USTALAR PROFILE API (Masters Profiles API)
# -----------------------------------------------------------------------------

@app.get("/api/masters")
async def get_masters(
    category: Optional[str] = None,
    region: Optional[str] = None,
    district: Optional[str] = None,
    search: Optional[str] = None
):
    db = load_db()
    result = []
    
    for m in db.masters.values():
        if m.status != "active":
            continue
            
        u = db.users.get(m.userId)
        if not u or u.status != "active":
            continue
            
        # Filtrlar
        if category and m.category.lower() != category.lower():
            continue
        if region and m.region.lower() != region.lower():
            continue
        if district and m.district.lower() != district.lower():
            continue
            
        if search:
            s = search.lower()
            in_name = s in u.firstName.lower() or s in u.lastName.lower()
            in_bio = s in m.bio.lower() or s in m.about.lower()
            if not (in_name or in_bio):
                continue
                
        result.append({
            "master": m,
            "user": u
        })
        
    return {"masters": result}

@app.get("/api/masters/{master_id}")
async def get_master_by_id(master_id: str):
    db = load_db()
    master = db.masters.get(master_id)
    user = db.users.get(master_id)
    
    if not master or not user:
        raise HTTPException(status_code=404, detail="Usta topilmadi!")
        
    return {"master": master, "user": user}

class ApplyMasterRequest(BaseModel):
    category: str
    experience: int
    region: str
    district: str
    bio: Optional[str] = None
    about: Optional[str] = None

@app.post("/api/masters/apply")
async def apply_master(payload: ApplyMasterRequest, x_user_id: Optional[str] = Header(None)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Tizimga kiring!")
        
    db = load_db()
    user = db.users.get(x_user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi!")
        
    # Yangi usta arizasi
    bio_text = payload.bio or f"{payload.category} ustasi xizmatlari"
    about_text = payload.about or f"Salom, men {user.firstName} {user.lastName}, professional {payload.category} ustasiman."
    
    new_profile = MasterProfile(
        userId=x_user_id,
        category=payload.category,
        experience=payload.experience,
        region=payload.region,
        district=payload.district,
        bio=bio_text,
        about=about_text,
        rating=5.0,
        status="pending",  # kutilayotgan holat
        jobsCount=0,
        portfolio=[]
    )
    
    db.masters[x_user_id] = new_profile
    save_db(db)
    
    return {"success": True, "message": "Arizangiz qabul qilindi. Admin tasdiqlashini kuting!"}


# -----------------------------------------------------------------------------
# BUYURTMALAR BARCHA BOSHQARUVI (Orders Lifecycle API)
# -----------------------------------------------------------------------------

@app.get("/api/orders")
async def get_orders(x_user_id: Optional[str] = Header(None)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Ruxsat etilmagan!")
        
    db = load_db()
    user = db.users.get(x_user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi!")
        
    all_orders = []
    for o in db.orders.values():
        master_name = None
        if o.masterId:
            m_user = db.users.get(o.masterId)
            if m_user:
                master_name = f"{m_user.firstName} {m_user.lastName}"
        
        o_dict = o.dict()
        o_dict["masterName"] = master_name
        all_orders.append(o_dict)
        
    if user.role == "admin":
        return {"orders": all_orders}
        
    if user.role == "master":
        m_profile = db.masters.get(x_user_id)
        if not m_profile:
            return {"orders": []}
            
        relevant = [
            o for o in all_orders 
            if (o["category"] == m_profile.category and o["status"] == "new") or o["masterId"] == x_user_id
        ]
        return {"orders": relevant}
        
    # Mijozlar faqat o'zlari yaratgan buyurtmalarni ko'rishadi
    customer_orders = [o for o in all_orders if o["customerId"] == x_user_id]
    return {"orders": customer_orders}

class CreateOrderRequest(BaseModel):
    description: str
    address: str
    image: Optional[str] = None
    category: str
    bookingDate: Optional[str] = None
    directInvite: Optional[bool] = False
    masterId: Optional[str] = None

@app.post("/api/orders/create")
async def create_order(payload: CreateOrderRequest, x_user_id: Optional[str] = Header(None)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Tizimga kirish talab qilinadi!")
        
    db = load_db()
    user = db.users.get(x_user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Xaridor topilmadi!")
        
    order_id = generate_random_id("order")
    new_order = Order(
        id=order_id,
        customerId=x_user_id,
        customerName=f"{user.firstName} {user.lastName}",
        description=payload.description,
        address=payload.address,
        image=payload.image,
        status="in_progress" if payload.masterId else "new",
        category=payload.category,
        completionRequested=False,
        createdAt=datetime.utcnow().isoformat() + "Z",
        bookingDate=payload.bookingDate,
        directInvite=bool(payload.directInvite),
        masterId=payload.masterId
    )
    
    db.orders[order_id] = new_order
    save_db(db)
    
    return {"success": True, "order": new_order}

class OrderActionRequest(BaseModel):
    action: str  # "accept", "reject", "complete-request", "postpone"
    postponedDate: Optional[str] = None

@app.post("/api/orders/{order_id}/action")
async def manage_order_action(order_id: str, payload: OrderActionRequest, x_user_id: Optional[str] = Header(None)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Mualliflik noto'g'ri!")
        
    db = load_db()
    order = db.orders.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Buyurtma topilmadi!")
        
    action = payload.action
    
    if action == "accept":
        order.status = "in_progress"
        order.masterId = x_user_id
    elif action == "reject":
        if order.directInvite and order.masterId == x_user_id:
            order.status = "rejected"
        elif order.masterId == x_user_id:
            order.status = "new"
            order.masterId = None
        else:
            raise HTTPException(status_code=403, detail="Siz bu buyurtmaga biriktirilmagansiz.")
    elif action == "postpone":
        if order.masterId != x_user_id:
            raise HTTPException(status_code=403, detail="Faqat biriktirilgan usta buyurtmani kechiktirishi mumkin!")
        if not payload.postponedDate:
            raise HTTPException(status_code=400, detail="Kechiktirish uchun yangi sana ko'rsatilmadi!")
            
        order.rescheduledDate = payload.postponedDate
        
        # Avtomatik bildirishnoma xabarini chatga yuborish
        notify_id = generate_random_id("msg_notify")
        db.chats.append(ChatMessage(
            id=notify_id,
            orderId=order.id,
            senderId=x_user_id,
            receiverId=order.customerId,
            message=f"🔔 Buyurtmani {payload.postponedDate} sanasiga kechiktirdim. Iltimos buni inobatga oling!",
            timestamp=datetime.utcnow().isoformat() + "Z",
            read=False
        ))
    elif action == "complete-request":
        if order.masterId != x_user_id:
            raise HTTPException(status_code=403, detail="Faqat biriktirilgan usta yakunlashni so'ray oladi!")
        order.completionRequested = True
    else:
        raise HTTPException(status_code=400, detail="Noto'g'ri buyruq!")
        
    db.orders[order_id] = order
    save_db(db)
    
    return {"success": True, "order": order}


# -----------------------------------------------------------------------------
# CHAT VA MUASHORAT API (Messaging System API)
# -----------------------------------------------------------------------------

@app.get("/api/chats/{order_id}")
async def get_chats(order_id: str, x_user_id: Optional[str] = Header(None)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Chatni ko'rish ruxsati yo'q!")
        
    db = load_db()
    messages = [c for c in db.chats if c.orderId == order_id]
    
    changed = False
    for msg in messages:
        if msg.receiverId == x_user_id and not msg.read:
            msg.read = True
            changed = True
            
    if changed:
        save_db(db)
        
    # Suhbatdosh ma'lumotlarini olish
    order = db.orders.get(order_id)
    other_user = None
    if order:
        other_id = order.masterId if order.customerId == x_user_id else order.customerId
        if other_id:
            other_user = db.users.get(other_id)
            
    return {"messages": messages, "counterparty": other_user}

class SendMessageRequest(BaseModel):
    message: Optional[str] = ""
    image: Optional[str] = None

@app.post("/api/chats/{order_id}")
async def send_message(order_id: str, payload: SendMessageRequest, x_user_id: Optional[str] = Header(None)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Sessiya muddati tugadi!")
        
    db = load_db()
    order = db.orders.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Buyurtma topilmadi!")
        
    receiver_id = order.masterId if order.customerId == x_user_id else order.customerId
    if not receiver_id:
        raise HTTPException(status_code=400, detail="Suhbatdosh hali buyurtmaga biriktirilmagan!")
        
    new_message = ChatMessage(
        id=generate_random_id("msg"),
        orderId=order_id,
        senderId=x_user_id,
        receiverId=receiver_id,
        message=payload.message or "",
        image=payload.image,
        timestamp=datetime.utcnow().isoformat() + "Z",
        read=False
    )
    
    db.chats.append(new_message)
    save_db(db)
    
    return {"success": True, "message": new_message}

@app.get("/api/chats-summary")
async def get_chats_summary(x_user_id: Optional[str] = Header(None)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Sessiya muddati tugadi!")
        
    db = load_db()
    user = db.users.get(x_user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi!")
        
    # Foydalanuvchi ishtirokidagi xabarlar
    user_msgs = [c for c in db.chats if c.senderId == x_user_id or c.receiverId == x_user_id]
    user_msgs.sort(key=lambda x: x.timestamp)
    
    summary_map = {}
    
    for c in user_msgs:
        order = db.orders.get(c.orderId)
        if not order:
            continue
            
        other_id = c.receiverId if c.senderId == x_user_id else c.senderId
        other_user = db.users.get(other_id)
        if not other_user:
            continue
            
        if c.orderId not in summary_map:
            summary_map[c.orderId] = {
                "orderId": c.orderId,
                "orderTitle": order.category,
                "description": order.description,
                "counterpartyName": f"{other_user.firstName} {other_user.lastName}",
                "counterpartyPhone": other_user.phone,
                "counterpartyId": other_id,
                "lastMessage": "",
                "lastSenderId": "",
                "timestamp": "",
                "unreadCount": 0,
                "status": order.status
            }
            
        summary_map[c.orderId]["lastMessage"] = c.message if c.message else "[Rasm yuborilgan]"
        summary_map[c.orderId]["lastSenderId"] = c.senderId
        summary_map[c.orderId]["timestamp"] = c.timestamp
        
        if c.receiverId == x_user_id and not c.read:
            summary_map[c.orderId]["unreadCount"] += 1
            
    # Xabari yo'q bo'lsa ham buyurtmachi va usta o'rtasidagi muloqot boshlang'ich kanalini kiritish
    for order in db.orders.values():
        if order.customerId == x_user_id or order.masterId == x_user_id:
            if order.id not in summary_map:
                other_id = order.masterId if order.customerId == x_user_id else order.customerId
                if other_id:
                    other_user = db.users.get(other_id)
                    if other_user:
                        summary_map[order.id] = {
                            "orderId": order.id,
                            "orderTitle": order.category,
                            "description": order.description,
                            "counterpartyName": f"{other_user.firstName} {other_user.lastName}",
                            "counterpartyPhone": other_user.phone,
                            "counterpartyId": other_id,
                            "lastMessage": "Xabarlar mavjud emas. Suhbatni boshlang!",
                            "lastSenderId": "",
                            "timestamp": order.createdAt,
                            "unreadCount": 0,
                            "status": order.status
                        }
                        
    channels = list(summary_map.values())
    channels.sort(key=lambda x: x["timestamp"], reverse=True)
    
    return {"channels": channels}


# -----------------------------------------------------------------------------
# ADMIN DASHBOARD API (Admin Panel endpoints)
# -----------------------------------------------------------------------------

@app.get("/api/admin/stats")
async def get_admin_stats(x_user_id: Optional[str] = Header(None)):
    db = load_db()
    current_user = db.users.get(x_user_id) if x_user_id else None
    
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin ruxsati talab qilinadi!")
        
    users_list = list(db.users.values())
    masters_list = list(db.masters.values())
    orders_list = list(db.orders.values())
    
    stats = {
        "totalUsers": len([u for u in users_list if u.role in ["customer", "master"]]),
        "totalMasters": len([m for m in masters_list if m.status == "active"]),
        "activeOrders": len([o for o in orders_list if o.status in ["new", "in_progress"]]),
        "completedOrders": len([o for o in orders_list if o.status == "completed"])
    }
    
    region_stats = {}
    for m in masters_list:
        if m.status == "active":
            region_stats[m.region] = region_stats.get(m.region, 0) + 1
            
    category_stats = {}
    for m in masters_list:
        if m.status == "active":
            category_stats[m.category] = category_stats.get(m.category, 0) + 1
            
    return {
        "stats": stats,
        "regionStats": region_stats,
        "categoryStats": category_stats,
        "pendingMastersCount": len([m for m in masters_list if m.status == "pending"])
    }

@app.get("/api/admin/masters-review")
async def get_masters_review(x_user_id: Optional[str] = Header(None)):
    db = load_db()
    current_user = db.users.get(x_user_id) if x_user_id else None
    
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Kirish taqiqlangan!")
        
    review_list = []
    for m in db.masters.values():
        u = db.users.get(m.userId)
        if u:
            review_list.append({
                "master": m,
                "user": u
            })
            
    return {"reviews": review_list}

class UpdateMasterStatusRequest(BaseModel):
    status: str  # "active", "blocked", "deleted"

@app.post("/api/admin/masters/{target_id}/status")
async def update_master_status(target_id: str, payload: UpdateMasterStatusRequest, x_user_id: Optional[str] = Header(None)):
    db = load_db()
    current_user = db.users.get(x_user_id) if x_user_id else None
    
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Faqat administrator amalga oshira oladi!")
        
    m_profile = db.masters.get(target_id)
    target_user = db.users.get(target_id)
    
    if not m_profile or not target_user:
        raise HTTPException(status_code=404, detail="Usta profili topilmadi!")
        
    if payload.status == "deleted":
        target_user.role = "customer"
        db.masters.pop(target_id, None)
    else:
        m_profile.status = payload.status
        if payload.status == "active":
            target_user.role = "master"
            
    save_db(db)
    return {"success": True, "message": "Status yangilandi!"}

class BlockUserRequest(BaseModel):
    status: str  # "active", "blocked"

@app.post("/api/admin/users/{target_id}/block")
async def block_user(target_id: str, payload: BlockUserRequest, x_user_id: Optional[str] = Header(None)):
    db = load_db()
    current_user = db.users.get(x_user_id) if x_user_id else None
    
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin huquqi talab yetiladi!")
        
    user = db.users.get(target_id)
    if not user:
        raise HTTPException(status_code=404, detail="Mijoz topilmadi!")
        
    user.status = payload.status
    save_db(db)
    
    return {"success": True, "status": user.status}

class ApproveCompletionRequest(BaseModel):
    action: str  # "approve", "reject"

@app.post("/api/admin/orders/{order_id}/approve-completion")
async def approve_completion(order_id: str, payload: ApproveCompletionRequest, x_user_id: Optional[str] = Header(None)):
    db = load_db()
    current_user = db.users.get(x_user_id) if x_user_id else None
    
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin ruxsati kerak!")
        
    order = db.orders.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Buyurtma topilmadi!")
        
    if payload.action == "approve":
        order.status = "completed"
        order.completionRequested = False
        
        # Ustaning ish sonini oshirish
        if order.masterId and order.masterId in db.masters:
            db.masters[order.masterId].jobsCount += 1
    else:
        order.completionRequested = False
        
    db.orders[order_id] = order
    save_db(db)
    
    return {"success": True, "order": order}

@app.get("/api/admin/chats-review")
async def get_chats_review_admin(x_user_id: Optional[str] = Header(None)):
    db = load_db()
    current_user = db.users.get(x_user_id) if x_user_id else None
    
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Ruxsat yo'q!")
        
    grouped_chats = {}
    for c in db.chats:
        order = db.orders.get(c.orderId)
        if not order:
            continue
            
        if c.orderId not in grouped_chats:
            grouped_chats[c.orderId] = {
                "order": order,
                "messagesCount": 0,
                "lastMessage": "",
                "timestamp": ""
            }
            
        grouped_chats[c.orderId]["messagesCount"] += 1
        grouped_chats[c.orderId]["lastMessage"] = c.message if c.message else "[Rasm yuborildi]"
        grouped_chats[c.orderId]["timestamp"] = c.timestamp
        
    return {"chats": list(grouped_chats.values())}


# -----------------------------------------------------------------------------
# E'LONLAR VA YANGILIKLAR API (Announcements API)
# -----------------------------------------------------------------------------

@app.get("/api/announcements")
async def get_announcements():
    db = load_db()
    return {"announcements": db.announcements}

class AnnouncementCreateRequest(BaseModel):
    title: str
    content: str
    imageUrl: Optional[str] = None
    active: Optional[bool] = True

@app.post("/api/announcements")
async def create_announcement(payload: AnnouncementCreateRequest, x_user_id: Optional[str] = Header(None)):
    db = load_db()
    current_user = db.users.get(x_user_id) if x_user_id else None
    
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin ruxsati kerak!")
        
    new_ann = Announcement(
        id=generate_random_id("ann"),
        title=payload.title,
        content=payload.content,
        imageUrl=payload.imageUrl,
        active=payload.active if payload.active is not None else True,
        createdAt=datetime.utcnow().isoformat() + "Z"
    )
    
    db.announcements.append(new_ann)
    save_db(db)
    
    return {"success": True, "announcement": new_ann}

class AnnouncementUpdateRequest(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    imageUrl: Optional[str] = None
    active: Optional[bool] = None

@app.put("/api/announcements/{ann_id}")
async def update_announcement(ann_id: str, payload: AnnouncementUpdateRequest, x_user_id: Optional[str] = Header(None)):
    db = load_db()
    current_user = db.users.get(x_user_id) if x_user_id else None
    
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin ruxsati kerak!")
        
    found_idx = -1
    for idx, ann in enumerate(db.announcements):
        if ann.id == ann_id:
            found_idx = idx
            break
            
    if found_idx == -1:
        raise HTTPException(status_code=404, detail="E'lon topilmadi!")
        
    existing = db.announcements[found_idx]
    
    updated_ann = Announcement(
        id=existing.id,
        title=payload.title if payload.title is not None else existing.title,
        content=payload.content if payload.content is not None else existing.content,
        imageUrl=payload.imageUrl if payload.imageUrl is not None else existing.imageUrl,
        active=payload.active if payload.active is not None else existing.active,
        createdAt=existing.createdAt
    )
    
    db.announcements[found_idx] = updated_ann
    save_db(db)
    
    return {"success": True, "announcement": updated_ann}

@app.delete("/api/announcements/{ann_id}")
async def delete_announcement(ann_id: str, x_user_id: Optional[str] = Header(None)):
    db = load_db()
    current_user = db.users.get(x_user_id) if x_user_id else None
    
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin ruxsati kerak!")
        
    db.announcements = [a for a in db.announcements if a.id != ann_id]
    save_db(db)
    
    return {"success": True}


# -----------------------------------------------------------------------------
# QO'SHIMCHA KO'RSATMALAR (Run Instructions)
# -----------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn
    # Ishga tushirish uchun quyidagi buyruqdan foydalaning:
    # uvicorn backend:app --host 0.0.0.0 --port 3000 --reload
    uvicorn.run("backend:app", host="0.0.0.0", port=3000, reload=True)
