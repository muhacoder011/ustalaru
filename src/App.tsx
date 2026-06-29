/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { 
  Wrench, Eye, MessageCircle, User as UserIcon, 
  MapPin, ClipboardList, Shield, Search, Lock, LogOut,
  X, AlertCircle
} from "lucide-react";

import { User, Order, MasterProfile, Announcement } from "./types";
import Splash from "./components/Splash";
import Login from "./components/Login";
import Explore from "./components/Explore";
import ChatsTab from "./components/ChatsTab";
import OrdersTab from "./components/OrdersTab";
import ProfileTab from "./components/ProfileTab";
import ChatModal from "./components/ChatModal";
import AdminPanel from "./components/AdminPanel";
import AnnouncementModal from "./components/AnnouncementModal";
import UstaLogo from "./components/UstaLogo";

export default function App() {
  const [splashFinished, setSplashFinished] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [masterProfile, setMasterProfile] = useState<MasterProfile | undefined>(undefined);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<"explore" | "chats" | "orders" | "profile">("explore");
  const [activeChatOrderId, setActiveChatOrderId] = useState<string | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [showAdminPasswordPrompt, setShowAdminPasswordPrompt] = useState(false);
  const [adminPassAttempt, setAdminPassAttempt] = useState("");
  const [adminPassError, setAdminPassError] = useState("");
  const [adminPassLoading, setAdminPassLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      console.log("'beforeinstallprompt' event was stashed.");
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  // Check announcements whenever splash completes or user loads
  useEffect(() => {
    if (!currentUser || !splashFinished) return;

    const checkAnnouncements = async () => {
      try {
        const res = await fetch("/api/announcements");
        if (res.ok) {
          const data = await res.json();
          const list: Announcement[] = data.announcements || [];
          const activeList = list.filter((a) => a.active);
          
          if (activeList.length > 0) {
            const seenIdsStr = localStorage.getItem("ustalaruz_seen_announcements");
            const seenIds: string[] = seenIdsStr ? JSON.parse(seenIdsStr) : [];
            const unseen = activeList.find((a) => !seenIds.includes(a.id));
            if (unseen) {
              setActiveAnnouncement(unseen);
            }
          }
        }
      } catch (err) {
        console.error("Yangiliklarni yuklashda xatolik:", err);
      }
    };

    checkAnnouncements();
  }, [currentUser, splashFinished]);

  const handleCloseAnnouncement = () => {
    if (activeAnnouncement) {
      const seenIdsStr = localStorage.getItem("ustalaruz_seen_announcements");
      const seenIds: string[] = seenIdsStr ? JSON.parse(seenIdsStr) : [];
      if (!seenIds.includes(activeAnnouncement.id)) {
        seenIds.push(activeAnnouncement.id);
        localStorage.setItem("ustalaruz_seen_announcements", JSON.stringify(seenIds));
      }
      setActiveAnnouncement(null);
    }
  };

  // Sync session from localStorage to bypass splash on reloads
  useEffect(() => {
    const saved = localStorage.getItem("ustalaruz_user_session");
    if (saved) {
      try {
        const u = JSON.parse(saved);
        setCurrentUser(u);
      } catch (e) {
        localStorage.removeItem("ustalaruz_user_session");
      }
    }
  }, []);

  // Fetch orders and master profile whenever user updates
  const fetchUserData = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      // 1. Fetch profile to sync roles/statuses
      const userRes = await fetch("/api/users/me", {
        headers: { "x-user-id": currentUser.id }
      });
      const userData = await userRes.json();
      if (userRes.ok && userData.user) {
        setCurrentUser(userData.user);
        localStorage.setItem("ustalaruz_user_session", JSON.stringify(userData.user));
      } else if (userRes.status === 403 || userRes.status === 404 || userRes.status === 401) {
        // Blocked, not found (e.g. database reset) or unauthorized - force logout
        handleLogout();
        return;
      }

      // 2. Fetch orders list
      const ordersRes = await fetch("/api/orders", {
        headers: { "x-user-id": currentUser.id }
      });
      const ordersData = await ordersRes.json();
      if (ordersRes.ok) {
        setOrders(ordersData.orders || []);
      }

      // 3. Fetch Master Profile details if role is master or has applied
      const masterRes = await fetch(`/api/masters/${currentUser.id}`);
      const masterData = await masterRes.json();
      if (masterRes.ok && masterData.master) {
        setMasterProfile(masterData.master);
      } else {
        setMasterProfile(undefined);
      }

    } catch (err) {
      console.error("Foydalanuvchi ma'lumotlarini yuklashda xatolik:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchUserData();
    } else {
      setOrders([]);
      setMasterProfile(undefined);
    }
  }, [currentUser?.id, currentUser?.role]);

  // Auth triggers
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem("ustalaruz_user_session", JSON.stringify(user));
    if (user.role === "admin") {
      setIsAdminVerified(true);
      setShowAdminPanel(true);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setMasterProfile(undefined);
    setOrders([]);
    setShowAdminPanel(false);
    setIsAdminVerified(false);
    setActiveChatOrderId(null);
    localStorage.removeItem("ustalaruz_user_session");
  };

  if (!splashFinished) {
    return <Splash onComplete={() => setSplashFinished(true)} />;
  }

  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      
      {/* Desktop Responsive Wrapper */}
      <div className="w-full max-w-md md:max-w-4xl lg:max-w-5xl xl:max-w-6xl mx-auto bg-[#fafbfc] min-h-screen shadow-2xl relative flex flex-col justify-between border-x border-slate-200 pb-[74px]">
        
        {/* TOP STATUS HEADER WITH GLASSY METALLIC BLUE GLOW */}
        <header className="bg-brand-dark border-b border-brand-medium/20 text-white px-5 py-3.5 flex items-center justify-between shadow-md sticky top-0 z-50 select-none backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <UstaLogo size={36} />
            <h1 className="font-display font-black text-lg tracking-tight">
              Ustalar<span className="text-brand-accent">UZ</span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {currentUser.role === "admin" && (
              <button
                onClick={() => {
                  if (isAdminVerified) {
                    setShowAdminPanel(true);
                  } else {
                    setShowAdminPasswordPrompt(true);
                  }
                }}
                className="bg-orange-600/20 hover:bg-orange-600/35 border border-orange-500/20 text-orange-400 text-[10px] font-black py-1 px-3 rounded-full uppercase transition-all shrink-0 cursor-pointer flex items-center gap-1"
              >
                <Shield className="w-2.5 h-2.5" />
                <span>Panel</span>
              </button>
            )}

            {/* Role indicator badge */}
            <span className="bg-white/10 text-brand-accent text-[10px] py-1 px-3 rounded-full font-bold uppercase tracking-wider">
              {currentUser.role === "master" ? "Usta" : "Mijoz"}
            </span>

            <button 
              onClick={handleLogout}
              className="p-1.5 hover:bg-white/10 rounded-full text-white/70 hover:text-white transition-colors cursor-pointer outline-none"
              title="Tizimdan chiqish"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* CORE SCROLL VIEWPORT */}
        <main className="flex-1 px-5 py-4 overflow-y-auto">
          {activeTab === "explore" && (
            <Explore 
              currentUserId={currentUser.id}
              orders={orders}
              onOpenChat={(orderId) => setActiveChatOrderId(orderId)}
              onCreateOrderRedirect={() => setActiveTab("orders")}
            />
          )}

          {activeTab === "chats" && (
            <ChatsTab
              currentUserId={currentUser.id}
              onOpenChat={(orderId) => setActiveChatOrderId(orderId)}
            />
          )}

          {activeTab === "orders" && (
            <OrdersTab 
              currentUser={currentUser}
              masterProfile={masterProfile}
              orders={orders}
              onRefresh={fetchUserData}
              onOpenChat={(orderId) => setActiveChatOrderId(orderId)}
            />
          )}

          {activeTab === "profile" && (
            <ProfileTab 
              currentUser={currentUser}
              masterProfile={masterProfile}
              onLogout={handleLogout}
              onRefresh={fetchUserData}
              deferredPrompt={deferredPrompt}
              onClearPrompt={() => setDeferredPrompt(null)}
            />
          )}
        </main>

        {/* BOTTOM FIXED PERSISTENT NAVIGATION (OLX & KORZINKA COMBINATION STYLE) */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-4xl lg:max-w-5xl xl:max-w-6xl bg-white border-t border-slate-200/80 px-4 py-2.5 flex justify-between items-center z-50 shadow-lg font-semibold text-[10px]">
          
          {/* Option 1: Marketplace exploration */}
          <button
            onClick={() => setActiveTab("explore")}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors outline-none pb-0.5 ${
              activeTab === "explore" ? "text-brand-dark font-extrabold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Search className={`w-5 h-5 ${activeTab === "explore" ? "text-brand-dark" : "text-slate-400"}`} />
            <span>Asosiy</span>
          </button>

          {/* Option 2: Active Telegram-style Chats */}
          <button
            onClick={() => setActiveTab("chats")}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors outline-none relative pb-0.5 ${
              activeTab === "chats" ? "text-brand-dark font-extrabold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <MessageCircle className={`w-5 h-5 ${activeTab === "chats" ? "text-brand-dark" : "text-slate-400"}`} />
            <span>Chatlar</span>
          </button>

          {/* Option 3: Orders tracking */}
          <button
            onClick={() => setActiveTab("orders")}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors outline-none relative pb-0.5 ${
              activeTab === "orders" ? "text-brand-dark font-extrabold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <ClipboardList className={`w-5 h-5 ${activeTab === "orders" ? "text-brand-dark" : "text-slate-400"}`} />
            <span>Buyurtmalar</span>
            {orders.filter(o => o.status === "new" || o.completionRequested).length > 0 && (
              <span className="absolute -top-1 -right-1.5 w-2 h-2 bg-brand-light rounded-full animate-pulse" />
            )}
          </button>

          {/* Option 4: Personal Settings Profile */}
          <button
            onClick={() => setActiveTab("profile")}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors outline-none pb-0.5 ${
              activeTab === "profile" ? "text-brand-dark font-extrabold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <UserIcon className={`w-5 h-5 ${activeTab === "profile" ? "text-brand-dark" : "text-slate-400"}`} />
            <span>Profil</span>
          </button>
        </nav>

        {/* ACTIVE CHAT POPUP WINDOW DISPLAY */}
        {activeChatOrderId && (
          <ChatModal 
            orderId={activeChatOrderId}
            currentUserId={currentUser.id}
            onClose={() => setActiveChatOrderId(null)}
          />
        )}

        {/* FULL SCREEN ADMIN DASHBOARD MODAL DOCK */}
        {showAdminPanel && currentUser.role === "admin" && (
          <AdminPanel 
            currentUserId={currentUser.id}
            onClose={() => setShowAdminPanel(false)}
            onRefreshGlobalData={fetchUserData}
          />
        )}

        {/* ADMIN PASSWORD CONFIRMATION MODAL */}
        {showAdminPasswordPrompt && (
          <div className="fixed inset-0 z-120 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-white w-full max-w-sm rounded-premium shadow-2xl p-6 border border-slate-150 animate-slide-up space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h4 className="font-display font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Shield className="w-4 h-4 text-orange-500" /> Admin panelga kirish
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminPasswordPrompt(false);
                    setAdminPassError("");
                    setAdminPassAttempt("");
                  }}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200/50 flex items-center justify-center outline-none cursor-pointer animate-fade-in"
                >
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                  Ushbu tizimning yopiq ma'lumotlari va sozlamalarini boshqarish uchun administrator parolini kiriting.
                </p>

                {adminPassError && (
                  <div className="bg-red-50 text-red-700 text-[11px] p-2.5 rounded-xl font-medium flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {adminPassError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    Xavfsiz Kirish Paroli
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••••••"
                    value={adminPassAttempt}
                    onChange={(e) => setAdminPassAttempt(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 transition-colors"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const btn = document.getElementById("admin-pass-submit-btn");
                        if (btn) btn.click();
                      }
                    }}
                  />
                </div>

                <button
                  type="button"
                  id="admin-pass-submit-btn"
                  onClick={async () => {
                    if (!adminPassAttempt) {
                      setAdminPassError("Iltimos, parolni kiriting!");
                      return;
                    }
                    setAdminPassLoading(true);
                    setAdminPassError("");
                    try {
                      const res = await fetch("/api/admin/verify-password", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          "x-user-id": currentUser.id
                        },
                        body: JSON.stringify({ password: adminPassAttempt })
                      });
                      const data = await res.json();
                      if (res.ok) {
                        setIsAdminVerified(true);
                        setShowAdminPanel(true);
                        setShowAdminPasswordPrompt(false);
                        setAdminPassAttempt("");
                      } else {
                        setAdminPassError(data.error || "Noto'g'ri parol!");
                      }
                    } catch (err) {
                      setAdminPassError("Tizimga ulanishda xatolik yuz berdi.");
                    } finally {
                      setAdminPassLoading(false);
                    }
                  }}
                  disabled={adminPassLoading}
                  className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-97"
                >
                  {adminPassLoading ? (
                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Shield className="w-3.5 h-3.5" />
                      <span>Parolni Tasdiqlash</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE ANNOUNCEMENT / REKLAMA MANDATORY MODAL DISPLAY */}
        {activeAnnouncement && (
          <AnnouncementModal
            announcement={activeAnnouncement}
            onClose={handleCloseAnnouncement}
          />
        )}

      </div>
    </div>
  );
}
