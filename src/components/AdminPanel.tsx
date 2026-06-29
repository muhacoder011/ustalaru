import React, { useState, useEffect } from "react";
import { 
  BarChart, Users, Wrench, Flame, Sparkles, CheckCircle, AlertTriangle, 
  Trash2, X, MessageSquare, MapPin, Award, Eye, ClipboardCheck, ArrowLeft, RefreshCw,
  Megaphone, Plus, Shield, ToggleLeft, ToggleRight, FileText, Check, Edit
} from "lucide-react";
import { DashboardStats, Order, Announcement } from "../types";

interface AdminReviewItem {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    role: string;
    status: string;
    createdAt: string;
  };
  master: {
    userId: string;
    category: string;
    experience: number;
    region: string;
    district: string;
    bio: string;
    about: string;
    rating: number;
    status: string;
    jobsCount: number;
  };
}

interface AdminPanelProps {
  currentUserId: string;
  onClose: () => void;
  onRefreshGlobalData: () => void;
}

export default function AdminPanel({
  currentUserId,
  onClose,
  onRefreshGlobalData
}: AdminPanelProps) {
  const [stats, setStats] = useState<DashboardStats & { pendingMastersCount: number } | null>(null);
  const [regionStats, setRegionStats] = useState<Record<string, number>>({});
  const [categoryStats, setCategoryStats] = useState<Record<string, number>>({});
  const [reviewsList, setReviewsList] = useState<AdminReviewItem[]>([]);
  const [ordersList, setOrdersList] = useState<Order[]>([]);
  const [chatsList, setChatsList] = useState<any[]>([]);
  const [announcementsList, setAnnouncementsList] = useState<Announcement[]>([]);
  const [activeTab, setActiveTab] = useState<"dashboard" | "masters" | "orders" | "chats" | "reports" | "announcements">("dashboard");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [newAnnTitle, setNewAnnTitle] = useState("");
  const [newAnnContent, setNewAnnContent] = useState("");
  const [newAnnImageUrl, setNewAnnImageUrl] = useState("");
  const [newAnnActive, setNewAnnActive] = useState(true);
  const [isCreatingAnn, setIsCreatingAnn] = useState(false);

  const loadAdminMetrics = async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      // 1. Fetch dashboard stats
      const statsRes = await fetch("/api/admin/stats", {
        headers: { "x-user-id": currentUserId }
      });
      const statsData = await statsRes.json();
      if (statsRes.ok) {
        setStats({ ...statsData.stats, pendingMastersCount: statsData.pendingMastersCount });
        setRegionStats(statsData.regionStats || {});
        setCategoryStats(statsData.categoryStats || {});
      } else {
        throw new Error(statsData.error || "Metriklarni yuklashda xatolik");
      }

      // 2. Fetch master review structures
      const masterRes = await fetch("/api/admin/masters-review", {
        headers: { "x-user-id": currentUserId }
      });
      const masterData = await masterRes.json();
      if (masterRes.ok) {
        setReviewsList(masterData.reviews || []);
      }

      // 3. Fetch orders for supervision
      const orderRes = await fetch("/api/orders", {
        headers: { "x-user-id": currentUserId }
      });
      const orderData = await orderRes.json();
      if (orderRes.ok) {
        setOrdersList(orderData.orders || []);
      }

      // 4. Fetch ongoing chats agrupation
      const chatRes = await fetch("/api/admin/chats-review", {
        headers: { "x-user-id": currentUserId }
      });
      const chatData = await chatRes.json();
      if (chatRes.ok) {
        setChatsList(chatData.chats || []);
      }

      // 5. Fetch announcements/reklama
      const annRes = await fetch("/api/announcements");
      const annData = await annRes.json();
      if (annRes.ok) {
        setAnnouncementsList(annData.announcements || []);
      }

    } catch (err: any) {
      setErrorMessage(err.message || "Admin ma'lumotlarini yuklashda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminMetrics();
  }, [currentUserId]);

  // Master approval / block / delete lifecycle handler
  const handleUpdateMasterStatus = async (targetUserId: string, nextStatus: "active" | "blocked" | "deleted") => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await fetch(`/api/admin/masters/${targetUserId}/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUserId
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMessage(`Amal muvaffaqiyatli yakunlandi!`);
        loadAdminMetrics();
        onRefreshGlobalData();
      } else {
        setErrorMessage(data.error || "Status o'zgartirish muvaffaqiyatsiz bo'ldi");
      }
    } catch (err) {
      setErrorMessage("Ulanish xatosi!");
    }
  };

  // Block a static client account
  const handleToggleUserBlock = async (targetUserId: string, currentStatus: string) => {
    setErrorMessage("");
    setSuccessMessage("");
    const nextStatus = currentStatus === "blocked" ? "active" : "blocked";
    try {
      const res = await fetch(`/api/admin/users/${targetUserId}/block`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUserId
        },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        setSuccessMessage("Foydalanuvchi hisobi o'zgartirildi!");
        loadAdminMetrics();
        onRefreshGlobalData();
      }
    } catch (e) {
      setErrorMessage("Tizimda xatolik yuz berdi");
    }
  };

  // Turn in-progress to completed on Admin confirmation approval
  const handleApproveCompletion = async (orderId: string, action: "approve" | "reject") => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/approve-completion`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUserId
        },
        body: JSON.stringify({ action })
      });
      if (res.ok) {
        setSuccessMessage(action === "approve" ? "Ish muvaffaqiyatli tasdiqlandi!" : "Ish yakunlash so'rovi rad etildi.");
        loadAdminMetrics();
        onRefreshGlobalData();
      }
    } catch (err) {
      setErrorMessage("Server aloqasi uzildi.");
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    if (!newAnnTitle || !newAnnContent) {
      setErrorMessage("Iltimos, sarlavha va matnni to'ldiring!");
      return;
    }
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUserId
        },
        body: JSON.stringify({
          title: newAnnTitle,
          content: newAnnContent,
          imageUrl: newAnnImageUrl,
          active: newAnnActive
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMessage("Yangilik/Reklama muvaffaqiyatli qo'shildi!");
        setNewAnnTitle("");
        setNewAnnContent("");
        setNewAnnImageUrl("");
        setNewAnnActive(true);
        setIsCreatingAnn(false);
        loadAdminMetrics();
      } else {
        setErrorMessage(data.error || "Xatolik yuz berdi");
      }
    } catch (err) {
      setErrorMessage("Ulanish xatosi!");
    }
  };

  const handleToggleAnnouncement = async (id: string, currentActive: boolean) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await fetch(`/api/announcements/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUserId
        },
        body: JSON.stringify({ active: !currentActive })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMessage("E'lon holati yangilandi!");
        loadAdminMetrics();
      } else {
        setErrorMessage(data.error || "Xatolik yuz berdi");
      }
    } catch (err) {
      setErrorMessage("Ulanish xatosi!");
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!window.confirm("Haqiqatan ham ushbu e'lonni o'chirib tashlamoqchimisiz?")) {
      return;
    }
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const res = await fetch(`/api/announcements/${id}`, {
        method: "DELETE",
        headers: {
          "x-user-id": currentUserId
        }
      });
      if (res.ok) {
        setSuccessMessage("Yangilik/Reklama muvaffaqiyatli o'chirildi!");
        loadAdminMetrics();
      } else {
        const data = await res.json();
        setErrorMessage(data.error || "Xatolik yuz berdi");
      }
    } catch (err) {
      setErrorMessage("Ulanish xatosi!");
    }
  };

  return (
    <div className="fixed inset-0 z-130 bg-slate-100 overflow-y-auto font-sans flex flex-col justify-start">
      
      {/* Admin header */}
      <div className="bg-brand-dark text-white px-6 py-5 flex items-center justify-between shadow-lg shrink-0">
        <div className="flex items-center gap-3">
          <button 
            type="button" 
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-full transition-colors outline-none cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div>
            <h2 className="text-xl font-display font-bold leading-none tracking-tight">UstalarUZ • Admin Panel</h2>
            <p className="text-[10px] text-brand-accent font-bold mt-1 tracking-wider uppercase">Markaziy tizim boshqaruv konsoli</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadAdminMetrics}
            className="p-2.5 bg-white/10 hover:bg-white/15 rounded-full transition-all outline-none cursor-pointer"
            title="Yangilash"
          >
            <RefreshCw className={`w-4 h-4 text-white ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={onClose}
            className="bg-brand-accent/20 text-brand-accent border border-brand-accent/10 text-xs font-bold py-1.5 px-4 rounded-full hover:bg-brand-accent/30 transition-all cursor-pointer"
          >
            Saytga qaytish
          </button>
        </div>
      </div>

      {/* Admin Tabs Panel */}
      <div className="bg-white border-b border-slate-100 flex overflow-x-auto shrink-0 scrollbar-none shadow-sm font-semibold select-none">
        {[
          { id: "dashboard", label: "Dashboard", badge: stats?.pendingMastersCount ? stats.pendingMastersCount : 0 },
          { id: "masters", label: "Ustalarni Tasdiqlash", badge: reviewsList.filter(r => r.master.status === "pending").length },
          { id: "orders", label: "Buyurtmalar Nazorati", badge: ordersList.filter(o => o.completionRequested).length },
          { id: "chats", label: "Chat Monitoringi", badge: 0 },
          { id: "reports", label: "Tahlil / Hisobotlar", badge: 0 },
          { id: "announcements", label: "Reklama / Yangiliklar", badge: 0 }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id as any);
              setErrorMessage("");
              setSuccessMessage("");
            }}
            className={`py-4 px-6 text-xs whitespace-nowrap border-b-2 transition-all relative cursor-pointer ${
              activeTab === tab.id
                ? "border-brand-dark text-brand-dark font-bold bg-brand-bg/10"
                : "border-transparent text-slate-500 hover:text-brand-dark hover:bg-slate-50/50"
            }`}
          >
            {tab.label}
            {tab.badge > 0 && (
              <span className="absolute top-2 right-2.5 bg-red-500 text-white font-mono text-[9px] font-black h-4 min-w-4 px-1 rounded-full flex items-center justify-center animate-pulse">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Main Container Content */}
      <div className="flex-1 max-w-5xl w-full mx-auto p-6 space-y-6">
        
        {successMessage && (
          <div className="bg-green-50 border border-green-100 text-green-700 text-center rounded-premium text-xs py-3 px-4 font-semibold animate-fade-in">
            {successMessage}
          </div>
        )}

        {errorMessage && (
          <div className="bg-red-50 border border-red-100 text-red-700 text-center rounded-premium text-xs py-3 px-4 font-semibold animate-fade-in">
            {errorMessage}
          </div>
        )}

        {/* Tab 1: DASHBOARD COUNTERS */}
        {activeTab === "dashboard" && stats && (
          <div className="space-y-6 animate-fade-in">
            <h3 className="font-display font-medium text-slate-400 uppercase text-xs tracking-wider">Tizim holati datchiklari</h3>
            
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-premium border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-premium flex items-center justify-center shadow-inner shrink-0">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Mijozlar</span>
                  <p className="font-bold text-2xl text-slate-800">{stats.totalUsers}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-premium border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 bg-brand-bg text-brand-dark rounded-premium flex items-center justify-center shadow-inner shrink-0">
                  <Wrench className="w-6 h-6 text-brand-dark" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Faol Ustalar</span>
                  <p className="font-bold text-2xl text-slate-800">{stats.totalMasters}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-premium border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-premium flex items-center justify-center shadow-inner shrink-0">
                  <Flame className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Faol Ishlar</span>
                  <p className="font-bold text-2xl text-slate-800">{stats.activeOrders}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-premium border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 bg-green-50 text-green-600 rounded-premium flex items-center justify-center shadow-inner shrink-0">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Tugatildi</span>
                  <p className="font-bold text-2xl text-slate-800">{stats.completedOrders}</p>
                </div>
              </div>
            </div>

            {/* Quick Actions Alerts */}
            {stats.pendingMastersCount > 0 && (
              <div 
                onClick={() => setActiveTab("masters")}
                className="bg-yellow-50 border border-yellow-100/50 p-5 rounded-premium flex items-center justify-between cursor-pointer hover:bg-yellow-100/30 transition-colors select-none"
              >
                <div className="flex items-center gap-3">
                  <span className="p-2 bg-yellow-600/10 rounded-full">
                    <Sparkles className="w-5 h-5 text-yellow-600 animate-bounce" />
                  </span>
                  <div>
                    <h5 className="text-sm font-semibold text-yellow-800">Usta arizalari pendingda turibdi!</h5>
                    <p className="text-xs text-yellow-600 mt-0.5">Sizda ko'rib chiqish kutilayotgan {stats.pendingMastersCount} ta yangi usta arizasi mavjud.</p>
                  </div>
                </div>
                <span className="text-xs text-yellow-700 font-bold hover:underline">Arizalarni ochish &rarr;</span>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: MASTERS REVIEW APPLICATIONS */}
        {activeTab === "masters" && (
          <div className="space-y-6 animate-fade-in">
            <h3 className="font-display font-medium text-slate-400 uppercase text-xs tracking-wider">Ustalar tarkibi va arizalar</h3>

            {reviewsList.length === 0 ? (
              <div className="bg-white p-10 rounded-premium border border-slate-100 text-center text-slate-400 text-sm">
                Ayni paytda hech qanday usta kelib tushgan faol arizasi yo'q.
              </div>
            ) : (
              <div className="space-y-4">
                {reviewsList.map((item) => (
                  <div 
                    key={item.master.userId}
                    className={`bg-white p-5 rounded-premium border border-slate-100 shadow-sm flex flex-col justify-between md:flex-row md:items-center gap-4 ${
                      item.master.status === "pending" ? "border-l-4 border-l-yellow-500" : ""
                    }`}
                  >
                    {/* User profile details */}
                    <div className="space-y-2 max-w-xl">
                      <div className="flex items-center gap-2flex-wrap">
                        <span className="bg-brand-bg text-brand-dark text-[10px] font-extrabold py-0.5 px-2.5 rounded-full uppercase tracking-wider">
                          Kategoriya: {item.master.category}
                        </span>
                        
                        {item.master.status === "pending" ? (
                          <span className="bg-yellow-50 text-yellow-800 text-[10px] py-0.5 px-2.5 rounded-full font-bold">Kutilmoqda</span>
                        ) : item.master.status === "active" ? (
                          <span className="bg-green-50 text-green-700 text-[10px] py-0.5 px-2.5 rounded-full font-bold">Tasdiqlangan</span>
                        ) : (
                          <span className="bg-red-50 text-red-700 text-[10px] py-0.5 px-2.5 rounded-full font-bold">Bloklangan</span>
                        )}

                        {item.user.status === "blocked" && (
                          <span className="bg-red-100 text-red-800 text-[9px] py-0.5 px-2 rounded font-black">XID BLOKLANGAN</span>
                        )}
                      </div>

                      <h4 className="font-display font-semibold text-base text-slate-800">
                        {item.user.firstName} {item.user.lastName}
                      </h4>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                        <span className="font-mono">{item.user.phone}</span>
                        <span>•</span>
                        <span>Tajriba: {item.master.experience} yil</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 shrink-0" /> {item.master.region}, {item.master.district}</span>
                      </div>

                      {/* Bio Details */}
                      <div className="p-3 bg-slate-50 rounded-lg text-xs font-sans text-slate-600 border border-slate-50">
                        <p className="font-semibold text-slate-700 mb-0.5">Usta haqida batafsil:</p>
                        <p className="italic">{item.master.about}</p>
                      </div>
                    </div>

                    {/* Admin Action triggers */}
                    <div className="flex gap-2 shrink-0 md:flex-col justify-end">
                      {item.master.status === "pending" && (
                        <button
                          onClick={() => handleUpdateMasterStatus(item.master.userId, "active")}
                          className="py-2 px-3.5 bg-green-600 hover:bg-green-700 text-white font-semibold text-xs rounded-premium shadow-md transition-colors cursor-pointer outline-none flex items-center justify-center gap-1"
                        >
                          Tasdiqlash
                        </button>
                      )}

                      {item.master.status === "active" ? (
                        <button
                          onClick={() => handleUpdateMasterStatus(item.master.userId, "blocked")}
                          className="py-2 px-3.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-premium transition-colors cursor-pointer outline-none"
                        >
                          Bloklash
                        </button>
                      ) : (
                        item.master.status === "blocked" && (
                          <button
                            onClick={() => handleUpdateMasterStatus(item.master.userId, "active")}
                            className="py-2 px-3.5 bg-brand-dark hover:bg-brand-medium text-white font-semibold text-xs rounded-premium transition-colors cursor-pointer outline-none"
                          >
                            Faollashtirish
                          </button>
                        )
                      )}

                      <button
                        onClick={() => handleUpdateMasterStatus(item.master.userId, "deleted")}
                        className="py-2 px-3 bg-red-50 hover:bg-red-100 text-red-600 text-xs rounded-premium transition-colors outline-none cursor-pointer flex items-center justify-center"
                        title="O'chirish"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" />
                      </button>

                      {/* Toggle global blockage for ID */}
                      <button
                        onClick={() => handleToggleUserBlock(item.user.id, item.user.status)}
                        className={`py-1.5 px-3 border text-[10px] font-bold rounded-full transition-all outline-none ${
                          item.user.status === "blocked" 
                            ? "bg-purple-50 text-purple-700 border-purple-100" 
                            : "bg-slate-50 text-slate-600 border-slate-100"
                        }`}
                      >
                        {item.user.status === "blocked" ? "ID Blokdan olish" : "Mijoz ID Bloklash"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: ORDERS COMPLETED REVIEW */}
        {activeTab === "orders" && (
          <div className="space-y-6 animate-fade-in">
            <h3 className="font-display font-medium text-slate-400 uppercase text-xs tracking-wider">Buyurtmalar monitoringi va ish topshirish</h3>

            {ordersList.length === 0 ? (
              <div className="bg-white p-10 rounded-premium border border-slate-100 text-center text-slate-400 text-sm">
                Saytda hozircha hech qanday foydalanuvchi buyurtma bermagan.
              </div>
            ) : (
              <div className="space-y-4">
                {ordersList.map((order) => (
                  <div 
                    key={order.id} 
                    className={`bg-white p-5 rounded-premium border border-slate-100 shadow-sm flex flex-col justify-between gap-4 md:flex-row md:items-center ${
                      order.completionRequested ? "border-l-4 border-l-green-600 bg-green-50/5" : ""
                    }`}
                  >
                    <div className="space-y-2 max-w-xl">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="bg-brand-bg text-brand-dark text-[10px] font-extrabold py-0.5 px-2.5 rounded-full uppercase tracking-wider">
                          {order.category}
                        </span>
                        
                        {order.status === "new" ? (
                          <span className="bg-slate-100 text-slate-500 text-[10px] py-0.5 px-2 rounded-full font-bold">Arizalar ochiq</span>
                        ) : order.status === "in_progress" ? (
                          <span className="bg-blue-50 text-blue-700 text-[10px] py-0.5 px-2 rounded-full font-bold">Jarayonda</span>
                        ) : (
                          <span className="bg-green-50 text-green-700 text-[10px] py-0.5 px-2 rounded-full font-bold">Bitgan ish</span>
                        )}

                        {order.completionRequested && (
                          <span className="bg-green-600 text-white text-[9px] py-0.5 px-2 rounded-full font-black animate-pulse">BITDI: TASDIQLASH KUTILMOQDA</span>
                        )}
                      </div>

                      <h4 className="font-display font-semibold text-sm text-slate-800 line-clamp-3">
                        {order.description}
                      </h4>

                      <div className="space-y-1 text-xs text-slate-500 font-medium">
                        <p className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 shrink-0" /> {order.address}</p>
                        <p className="text-slate-600 text-[11px] font-medium">Mijoz: <span className="font-bold text-slate-800">{order.customerName}</span> • Usta: <span className="font-bold text-emerald-700">{order.masterName || (order.masterId ? `ID: ${order.masterId}` : "Yo'q")}</span></p>
                      </div>
                    </div>

                    {/* Completion actions */}
                    {order.completionRequested && (
                      <div className="flex gap-2 shrink-0 md:flex-col justify-end">
                        <button
                          onClick={() => handleApproveCompletion(order.id, "approve")}
                          className="py-2 px-3.5 bg-green-600 hover:bg-green-700 text-white font-semibold text-xs rounded-premium shadow-md transition-colors cursor-pointer outline-none flex items-center justify-center gap-1"
                        >
                          <CheckCircle className="w-4 h-4 text-brand-accent shrink-0" />
                          Ishni qabul qilish
                        </button>
                        <button
                          onClick={() => handleApproveCompletion(order.id, "reject")}
                          className="py-2 px-3.5 border border-red-200 hover:bg-red-50 text-red-600 font-semibold text-xs rounded-premium transition-colors outline-none cursor-pointer"
                        >
                          Arizani rad etish
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: CHATS MONITORING */}
        {activeTab === "chats" && (
          <div className="space-y-6 animate-fade-in">
            <h3 className="font-display font-medium text-slate-400 uppercase text-xs tracking-wider">Muloqotlar monitoringi va shikoyat tahlili</h3>

            {chatsList.length === 0 ? (
              <div className="bg-white p-10 rounded-premium border border-slate-100 text-center text-slate-400 text-sm">
                Saytda hozircha muloqotlar (chatlar) boshlanmagan.
              </div>
            ) : (
              <div className="space-y-4">
                {chatsList.map((chat, idx) => (
                  <div key={idx} className="bg-white p-5 rounded-premium border border-slate-100 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-brand-bg text-brand-dark text-[9px] font-black px-2 py-0.5 rounded uppercase">
                          Buyurtma ID: {chat.order.id}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">Kasb: {chat.order.category}</span>
                      </div>
                      
                      <h5 className="font-semibold text-sm text-slate-800 line-clamp-1">Buyurtma: {chat.order.description}</h5>
                      <p className="text-xs text-slate-500 leading-relaxed font-sans mt-1 bg-slate-50 p-3 rounded-premium border border-slate-100">
                        <span className="font-bold text-slate-600 block">Oxirgi xabar:</span>
                        <span className="italic">"{chat.lastMessage}"</span>
                      </p>
                    </div>

                    <div className="text-xs font-mono text-slate-400 text-right shrink-0">
                      <p className="font-bold text-brand-dark">{chat.messagesCount} ta xabar</p>
                      <p className="text-[10px] mt-1">{new Date(chat.timestamp).toLocaleTimeString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: GRAPHIC REPORTS BY REGION AND CATEGORY */}
        {activeTab === "reports" && (
          <div className="space-y-8 animate-fade-in">
            <h3 className="font-display font-medium text-slate-400 uppercase text-xs tracking-wider">Tizim statistik hisobotlar</h3>

            {/* Row containing charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Report 1: Region-based master density */}
              <div className="bg-white p-6 rounded-premium border border-slate-100 shadow-sm space-y-4">
                <div>
                  <h4 className="font-semibold text-base text-slate-800">Viloyatlar bo'yicha ustalar zichligi</h4>
                  <p className="text-[10px] text-slate-400">Nisbiy hisobda platformada ro'yxatga olingan mutaxassislar haqida ma'lumot</p>
                </div>

                {Object.keys(regionStats).length === 0 ? (
                  <div className="h-48 flex items-center justify-center text-xs text-slate-400 italic">Ma'lumotlar yetarli emas</div>
                ) : (
                  <div className="space-y-3.5 pt-4">
                    {(() => {
                      const maxRegionCount = Math.max(...(Object.values(regionStats) as number[])) || 1;
                      return Object.entries(regionStats).map(([region, count]) => {
                        const numericCount = count as number;
                        return (
                          <div key={region} className="space-y-1.5">
                            <div className="flex justify-between text-xs font-semibold text-slate-600">
                              <span>{region}</span>
                              <span className="font-mono text-brand-dark font-bold">{numericCount} ta usta</span>
                            </div>
                            <div className="w-full bg-slate-50 rounded-full h-2.5 overflow-hidden border border-slate-100">
                              <div 
                                className="bg-brand-dark h-full rounded-full transition-all duration-500" 
                                style={{ width: `${Math.min((numericCount / maxRegionCount) * 100, 100)}%` }}
                              />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}
              </div>

              {/* Report 2: Specialty trade categorization */}
              <div className="bg-white p-6 rounded-premium border border-slate-100 shadow-sm space-y-4">
                <div>
                  <h4 className="font-semibold text-base text-slate-800">Kasb/Kategoriyalar bo'yicha taqsimot</h4>
                  <p className="text-[10px] text-slate-400">Mutaxassis kasblarining platformadagi ulushi</p>
                </div>

                {Object.keys(categoryStats).length === 0 ? (
                  <div className="h-48 flex items-center justify-center text-xs text-slate-400 italic">Ma'lumotlar yetarli emas</div>
                ) : (
                  <div className="space-y-3.5 pt-4">
                    {(() => {
                      const maxCategoryCount = Math.max(...(Object.values(categoryStats) as number[])) || 1;
                      return Object.entries(categoryStats).map(([cat, count]) => {
                        const numericCount = count as number;
                        return (
                          <div key={cat} className="space-y-1.5">
                            <div className="flex justify-between text-xs font-semibold text-slate-600">
                              <span>{cat}</span>
                              <span className="font-mono text-brand-dark font-bold">{numericCount} ta</span>
                            </div>
                            <div className="w-full bg-slate-50 rounded-full h-2.5 overflow-hidden border border-slate-100">
                              <div 
                                className="bg-brand-accent h-full rounded-full transition-all duration-500" 
                                style={{ width: `${Math.min((numericCount / maxCategoryCount) * 100, 100)}%` }}
                              />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* Tab 6: ANNOUNCEMENTS / REKLAMA MANAGEMENT */}
        {activeTab === "announcements" && (
          <div className="space-y-6 animate-fade-in text-slate-800">
            <div className="flex justify-between items-center flex-wrap gap-3 bg-white p-4 rounded-premium border border-slate-100 shadow-sm">
              <div>
                <h3 className="font-semibold text-base text-slate-800 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-brand-dark" />
                  Reklama va Majburiy E'lonlar
                </h3>
                <p className="text-[10.5px] text-slate-400 mt-1">
                  Yaratilgan e'lonlar foydalanuvchilar kirganda majburiy ravishda 5 sekund ko'rsatiladi.
                </p>
              </div>
              <button
                onClick={() => setIsCreatingAnn(!isCreatingAnn)}
                className="bg-brand-dark hover:bg-brand-dark/95 text-white font-bold text-xs py-2 px-4 rounded-premium flex items-center gap-1.5 transition-all outline-none cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Yangi e'lon qo'shish
              </button>
            </div>

            {/* Create Announcement Form */}
            {isCreatingAnn && (
              <form onSubmit={handleCreateAnnouncement} className="bg-white p-6 rounded-premium border border-slate-200 shadow-md space-y-4 animate-fade-in">
                <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wider">Yangi E'lon/Reklama loyihasi</h4>
                
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500">E'lon Sarlavhasi</label>
                    <input
                      type="text"
                      required
                      value={newAnnTitle}
                      onChange={(e) => setNewAnnTitle(e.target.value)}
                      placeholder="Masalan: Yangi dastur versiyasi, yoki chegirma aksiyasi..."
                      className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl focus:border-brand-dark/60 outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500">Rasm manzili (URL - ixtiyoriy)</label>
                    <input
                      type="text"
                      value={newAnnImageUrl}
                      onChange={(e) => setNewAnnImageUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/... yoki bo'sh qoldiring"
                      className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl focus:border-brand-dark/60 outline-none transition-all font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500">Batafsil matn / Reklama mazmuni</label>
                    <textarea
                      required
                      rows={4}
                      value={newAnnContent}
                      onChange={(e) => setNewAnnContent(e.target.value)}
                      placeholder="E'lon mazmuni va to'liq ma'lumoti. Bu matnni foydalanuvchilar o'qimasdan va 5 sekund o'tmasdan skip qila olishmaydi..."
                      className="w-full text-xs font-medium p-3 border border-slate-200 rounded-xl focus:border-brand-dark/60 outline-none transition-all leading-relaxed"
                    />
                  </div>

                  <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <input
                      type="checkbox"
                      id="annActive"
                      checked={newAnnActive}
                      onChange={(e) => setNewAnnActive(e.target.checked)}
                      className="w-4 h-4 accent-brand-dark cursor-pointer"
                    />
                    <label htmlFor="annActive" className="text-xs font-bold text-slate-600 cursor-pointer select-none">
                      E'lonni hoziroq faollashtirish (Faol bo'lgan e'lon foydalanuvchilar kirishida darhol ko'rinadi)
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreatingAnn(false)}
                    className="py-2.5 px-4 rounded-premium border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-500 transition-all outline-none"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    className="py-2.5 px-5 rounded-premium bg-brand-dark text-white hover:bg-brand-dark/95 text-xs font-bold transition-all outline-none shadow-sm flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    E'lonni chop etish
                  </button>
                </div>
              </form>
            )}

            {/* List of Announcements */}
            <div className="space-y-4">
              <h4 className="font-display font-medium text-slate-400 uppercase text-xs tracking-wider">Mavjud e'lonlar va reklamalar ro'yxati</h4>
              
              {announcementsList.length === 0 ? (
                <div className="bg-white border border-slate-100 rounded-premium p-12 text-center text-xs text-slate-400 italic">
                  Tizimda hozircha hech qanday e'lon yoki reklama yaratilmagan.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {announcementsList.map((ann) => (
                    <div key={ann.id} className="bg-white rounded-premium border border-slate-100 shadow-sm p-5 space-y-4 flex flex-col justify-between hover:shadow-md transition-all">
                      <div className="flex justify-between items-start gap-4">
                        <div className="space-y-1.5 flex-1">
                          <div className="flex items-center gap-2">
                            <span className={`text-[9px] font-black py-0.5 px-2 rounded-full uppercase ${ann.active ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-slate-100 text-slate-400'}`}>
                              {ann.active ? "Faol" : "Noaktiv"}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">{new Date(ann.createdAt).toLocaleString()}</span>
                          </div>
                          <h4 className="font-bold text-slate-800 text-base">{ann.title}</h4>
                          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{ann.content}</p>
                          {ann.imageUrl && (
                            <div className="mt-3 max-h-48 overflow-hidden rounded-xl border border-slate-100">
                              <img src={ann.imageUrl} alt={ann.title} className="max-w-full max-h-48 object-contain" referrerPolicy="no-referrer" />
                            </div>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex flex-col gap-2 shrink-0">
                          <button
                            onClick={() => handleToggleAnnouncement(ann.id, ann.active)}
                            title={ann.active ? "Faolsizlantirish" : "Faollashtirish"}
                            className={`p-2 rounded-lg border text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${ann.active ? 'bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100'}`}
                          >
                            {ann.active ? "Pause" : "Active"}
                          </button>
                          <button
                            onClick={() => handleDeleteAnnouncement(ann.id)}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer"
                            title="O'chirish"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
