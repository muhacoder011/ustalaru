import React, { useState, useRef } from "react";
import { 
  FileText, MapPin, Image as ImageIcon, Send, Clock, Calendar,
  CheckCircle, Plus, ChevronUp, AlertCircle, MessageSquare, ShieldAlert, Check, X, ClipboardList, Activity 
} from "lucide-react";
import { Order, User, MasterProfile } from "../types";
import { MASTER_CATEGORIES } from "../data";

interface OrdersTabProps {
  currentUser: User;
  masterProfile?: MasterProfile;
  orders: Order[];
  onRefresh: () => void;
  onOpenChat: (orderId: string) => void;
}

export default function OrdersTab({
  currentUser,
  masterProfile,
  orders,
  onRefresh,
  onOpenChat
}: OrdersTabProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [customerSubTab, setCustomerSubTab] = useState<'active' | 'archive'>('active');
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(MASTER_CATEGORIES[0]);
  const [address, setAddress] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Postpone date scheduling states
  const [postponedOrderId, setPostponedOrderId] = useState<string | null>(null);
  const [newPostponeDate, setNewPostponeDate] = useState("");
  const [postponeLoading, setPostponeLoading] = useState(false);

  const handlePostponeSubmit = async (orderId: string) => {
    if (!newPostponeDate) return;
    setPostponeLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/postpone`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id
        },
        body: JSON.stringify({ newDate: newPostponeDate })
      });

      if (res.ok) {
        
        // Auto send notification message to chat about postpone
        await fetch(`/api/chats/${orderId}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": currentUser.id
          },
          body: JSON.stringify({
            message: `[DIQQAT] E'lon: Usta ish muddatini qoldirdi. Yangi uchrashuv sanasi: ${newPostponeDate} qilib belgilandi.`
          })
        });

        setPostponedOrderId(null);
        setNewPostponeDate("");
        onRefresh();
      }
    } catch (err) {
      console.error("Muddati qoldirishda xatolik:", err);
    } finally {
      setPostponeLoading(false);
    }
  };

  // File Upload Helper to convert images to Base64
  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Iltimos, faqat rasm faylini yuklang!");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  // Submit Order Creation
  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!description.trim() || !address.trim()) {
      setError("Iltimos, ish tavsifi va manzilingizni kiriting!");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-user-id": currentUser.id
        },
        body: JSON.stringify({
          description: description.trim(),
          address: address.trim(),
          category,
          image
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Buyurtma berish darsida xatolik");

      // Success Reset
      setDescription("");
      setAddress("");
      setImage(null);
      setShowCreateForm(false);
      onRefresh();
    } catch (err: any) {
      setError(err.message || "Tizimda xatolik yuz berdi!");
    } finally {
      setLoading(false);
    }
  };

  // Manage Order status changes by master
  const handleMasterOrderAction = async (orderId: string, action: "accept" | "reject" | "complete-request") => {
    try {
      const res = await fetch(`/api/orders/${orderId}/action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id
        },
        body: JSON.stringify({ action })
      });

      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error("Order action error", err);
    }
  };

  // Formatting helpers
  const getStatusBadge = (status: string, completionRequested = false) => {
    if (completionRequested) {
      return (
        <span className="flex items-center gap-1 bg-yellow-50 text-yellow-700 border border-yellow-100 font-bold text-[10px] px-2.5 py-1 rounded-full uppercase">
          <Clock className="w-3 h-3 text-yellow-600 animate-pulse" /> Tasdiq kutilmoqda
        </span>
      );
    }
    
    switch (status) {
      case "new":
        return (
          <span className="flex items-center gap-1 bg-brand-bg text-brand-dark border border-brand-dark/10 font-bold text-[10px] px-2.5 py-1 rounded-full uppercase">
            <AlertCircle className="w-3 h-3 text-brand-dark/80" /> Yangi
          </span>
        );
      case "in_progress":
        return (
          <span className="flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-100 font-bold text-[10px] px-2.5 py-1 rounded-full uppercase">
            <Activity className="w-3 h-3 text-blue-600 animate-pulse" /> Jarayonda
          </span>
        );
      case "completed":
        return (
          <span className="flex items-center gap-1 bg-green-50 text-green-700 border border-green-100 font-bold text-[10px] px-2.5 py-1 rounded-full uppercase">
            <Check className="w-3 h-3 text-green-600" /> Tugatilgan
          </span>
        );
      case "rejected":
        return (
          <span className="flex items-center gap-1 bg-red-50 text-red-600 border border-red-100 font-bold text-[10px] px-2.5 py-1 rounded-full uppercase">
            <X className="w-3 h-3 text-red-600" /> Rad etilgan
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="py-2.5 pb-24">
      
      {/* Dynamic Header Badge for Current User Role */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-xl font-display font-bold text-slate-800">Mening Buyurtmalarim</h3>
          <p className="text-xs text-slate-400">Buyurtmalar monitoringi va nazorat markazi</p>
        </div>
        
        {currentUser.role === "master" ? (
          <span className="bg-brand-dark text-brand-accent text-xs font-semibold py-1.5 px-3.5 rounded-full uppercase tracking-wider">
            Siz ustasiz
          </span>
        ) : (
          <span className="bg-brand-bg text-brand-dark text-xs font-semibold py-1.5 px-3.5 rounded-full uppercase tracking-wider border border-brand-dark/10">
            Siz mijozsiz
          </span>
        )}
      </div>

      {/* CUSTOMER BOARD */}
      {currentUser.role !== "master" && (() => {
        // Filter out unformalized draft chat channels
        const formalizedOrders = orders.filter(o => o.isFormalized !== false);
        
        const activeOrders = formalizedOrders.filter(
          o => o.status === "new" || o.status === "in_progress"
        );
        const archiveOrders = formalizedOrders.filter(
          o => o.status === "completed" || o.status === "rejected"
        );

        const displayedOrders = customerSubTab === "active" ? activeOrders : archiveOrders;

        return (
          <div className="space-y-6">
            {/* Custom Segmented Sub-Tab Switcher */}
            <div className="bg-slate-100 p-1 rounded-xl flex items-center justify-between w-full max-w-md mx-auto border border-slate-200/50">
              <button
                type="button"
                onClick={() => setCustomerSubTab("active")}
                className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  customerSubTab === "active"
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Activity className="w-4 h-4 text-brand-dark" />
                Hozirgi buyurtmalar ({activeOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setCustomerSubTab("archive")}
                className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  customerSubTab === "archive"
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                Arxiv buyurtmalar ({archiveOrders.length})
              </button>
            </div>

            {/* Orders Tracking List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-semibold text-base text-slate-700">
                  {customerSubTab === "active" ? "Faol buyurtmalaringiz" : "Arxivlangan buyurtmalaringiz"}
                </h4>
                <span className="text-xs text-slate-400 font-medium">Jami: {displayedOrders.length} ta</span>
              </div>

              {displayedOrders.length === 0 ? (
                <div className="bg-white rounded-premium p-10 text-center border border-slate-100 shadow-sm max-w-lg mx-auto">
                  <FileText className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <h5 className="text-sm font-semibold text-slate-700">
                    {customerSubTab === "active" ? "Faol buyurtmalar mavjud emas" : "Arxiv bo'sh"}
                  </h5>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                    {customerSubTab === "active" ? (
                      <>
                        Yangi buyurtma berish uchun <strong className="text-brand-dark">Asosiy bo'lim</strong>ga o'ting, usta tanlab chat orqali gaplashing va suhbat ichida <strong className="text-brand-dark">"Buyurtmani rasmiylashtirish"</strong> tugmasini bosing!
                      </>
                    ) : (
                      "Sizda hali yakunlangan yoki rad etilgan buyurtmalar tarixi yo'q."
                    )}
                  </p>
                </div>
              ) : (
                displayedOrders.map((order) => (
                  <div 
                    key={order.id} 
                    className="bg-white rounded-premium border border-slate-100 shadow-sm p-5 space-y-4 relative overflow-hidden"
                  >
                    {/* Card upper row */}
                    <div className="flex justify-between items-start gap-4 flex-wrap">
                      <div className="space-y-1">
                        <span className="bg-brand-bg text-brand-dark font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                          {order.category}
                        </span>
                        <h5 className="font-mono text-[10px] text-slate-400">ID: {order.id}</h5>
                      </div>
                      {getStatusBadge(order.status, order.completionRequested)}
                    </div>

                    {/* Body details */}
                    <div className="flex gap-4 items-start">
                      {order.image && (
                        <img 
                          src={order.image} 
                          alt="Order" 
                          className="w-16 h-16 object-cover rounded-premium shadow-inner shrink-0" 
                        />
                      )}
                      <div className="space-y-1 bg-transparent flex-1 min-w-0">
                        <p className="text-slate-700 text-sm leading-relaxed break-words">{order.description}</p>
                        
                        <div className="flex flex-col gap-1.5 pt-1">
                          <div className="flex items-center gap-1 text-[11px] text-slate-400">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{order.address}</span>
                          </div>

                          {order.bookingDate && (
                            <div className="flex items-center gap-1 text-[10px] text-emerald-800 bg-[#EEF6F3] font-bold px-2 py-0.5 rounded w-fit">
                              <Clock className="w-3 h-3 text-brand-dark" />
                              <span>Kutilayotgan sana: {order.bookingDate}</span>
                            </div>
                          )}

                          {order.rescheduledDate && (
                            <div className="flex items-center gap-1 text-[10px] text-amber-800 bg-amber-50 border border-amber-100 font-bold px-2 py-0.5 rounded w-fit">
                              <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
                              <span>Muddati qoldirilgan: {order.rescheduledDate}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Interactive card footer triggers */}
                    {order.masterId && (
                      <div className="pt-3 border-t border-slate-50 flex justify-between items-center bg-transparent flex-wrap gap-2">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-400 uppercase font-extrabold tracking-wider">Biriktirilgan usta</span>
                          <span className="text-xs text-slate-850 font-bold">
                            {order.masterName || "Usta ismi"}
                          </span>
                        </div>
                        <button
                          onClick={() => onOpenChat(order.id)}
                          className="py-2 px-4 bg-brand-bg hover:bg-brand-dark/5 text-brand-dark font-semibold text-xs rounded-premium flex items-center gap-1.5 transition-all outline-none cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4 text-brand-dark" />
                          Chat / Muloqotga o'tish
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })()}

      {/* MASTER BOARD */}
      {currentUser.role === "master" && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Master orders divided inside tabs */}
          <div className="space-y-4">
            
            {/* 1. YANGI BUYURTMALAR (SPECIALTIES MATCHING INCOMING FEED) */}
            <div className="space-y-3.5">
              <h4 className="font-bold font-display text-sm text-slate-700 flex items-center justify-between">
                <span>Yangi buyurtmalar ({orders.filter(o => o.status === "new").length})</span>
                <span className="text-[10px] font-bold uppercase py-0.5 px-2 rounded-full bg-brand-bg text-brand-dark">Kategoriya: {masterProfile?.category}</span>
              </h4>
              
              {orders.filter(o => o.status === "new").length === 0 ? (
                <div className="bg-white rounded-premium p-8 text-center border border-slate-100 shadow-sm">
                  <Clock className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                  <p className="text-xs text-slate-400 font-medium">Bu turdagi usta uchun yangi buyurtmalar hozircha mavjud emas.</p>
                </div>
              ) : (
                orders.filter(o => o.status === "new").map((order) => (
                  <div key={order.id} className="bg-white rounded-premium border border-slate-100 shadow-sm p-5 space-y-4">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <span className="bg-slate-100 text-slate-500 font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase">
                        ID: {order.id}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">Mijoz: {order.customerName}</span>
                    </div>

                    <div className="flex gap-4 items-start bg-transparent">
                      {order.image && (
                        <img src={order.image} alt="Task" className="w-16 h-16 object-cover rounded-premium shadow-inner shrink-0" />
                      )}
                      <div className="space-y-1 pr-1 bg-transparent flex-1 min-w-0">
                        <p className="text-slate-700 text-sm leading-relaxed font-semibold">Tavsif:</p>
                        <p className="text-slate-600 text-sm leading-relaxed">{order.description}</p>
                        
                        <div className="flex flex-col gap-1 text-[11px] text-slate-400 pt-1.5">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>{order.address}</span>
                          </div>

                          {order.bookingDate && (
                            <div className="flex items-center gap-1 text-[10px] text-emerald-800 bg-[#EEF6F3] font-bold px-2 py-0.5 rounded w-fit mt-1">
                              <Calendar className="w-3 h-3 text-brand-dark" />
                              <span>Taklif etilgan sana: {order.bookingDate}</span>
                            </div>
                          )}

                          {order.rescheduledDate && (
                            <div className="flex items-center gap-1 text-[10px] text-amber-800 bg-amber-50 border border-amber-100 font-bold px-2 py-0.5 rounded w-fit mt-1">
                              <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
                              <span>Kechiktirilgan muddat: {order.rescheduledDate}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Available Actions */}
                    <div className="pt-3 border-t border-slate-50 flex gap-3">
                      <button
                        onClick={() => handleMasterOrderAction(order.id, "accept")}
                        className="flex-1 py-3 bg-brand-dark hover:bg-brand-medium text-white font-semibold text-xs rounded-premium flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
                      >
                        <Check className="w-4 h-4 text-brand-accent font-bold" /> Qabul qilish
                      </button>
                      <button
                        onClick={() => handleMasterOrderAction(order.id, "reject")}
                        className="py-3 px-5 border border-red-100 hover:bg-red-50 text-red-600 font-semibold text-xs rounded-premium transition-all outline-none"
                      >
                        Rad etish
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* 2. JARAYONDAGI BUYURTMALAR (ACTIVE ASSIGNMENTS) */}
            <div className="space-y-3.5 pt-4">
              <h4 className="font-bold font-display text-sm text-slate-700">
                Jarayondagi buyurtmalar ({orders.filter(o => o.status === "in_progress" && o.masterId === currentUser.id).length})
              </h4>
              
              {orders.filter(o => o.status === "in_progress" && o.masterId === currentUser.id).length === 0 ? (
                <div className="bg-white rounded-premium p-8 text-center border border-slate-100 shadow-sm">
                  <Clock className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                  <p className="text-xs text-slate-400 font-medium">Sizda ayni paytda hech qanday faol ish yo'q.</p>
                </div>
              ) : (
                orders.filter(o => o.status === "in_progress" && o.masterId === currentUser.id).map((order) => (
                  <div key={order.id} className="bg-white rounded-premium border border-slate-100 shadow-sm p-5 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-[10px] text-slate-400 font-bold">ID: {order.id}</span>
                      {getStatusBadge(order.status, order.completionRequested)}
                    </div>

                    <div className="flex gap-4 items-start bg-transparent">
                      {order.image && (
                        <img src={order.image} alt="Active Task" className="w-16 h-16 object-cover rounded-premium shrink-0" />
                      )}
                      <div className="space-y-1 flex-1 min-w-0">
                        <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Mijoz: {order.customerName}</p>
                        <p className="text-slate-600 text-sm leading-relaxed">{order.description}</p>
                        
                        <div className="flex flex-col gap-1 text-[11px] text-slate-400 pt-1">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" /> <span>{order.address}</span>
                          </div>

                          {order.bookingDate && (
                            <div className="flex items-center gap-1 text-[10px] text-emerald-800 bg-[#EEF6F3] font-bold px-2 py-0.5 rounded w-fit mt-1">
                              <Calendar className="w-3 h-3 text-brand-dark" />
                              <span>Taklif etilgan sana: {order.bookingDate}</span>
                            </div>
                          )}

                          {order.rescheduledDate && (
                            <div className="flex items-center gap-1 text-[10px] text-amber-800 bg-amber-50 border border-amber-100 font-bold px-2 py-0.5 rounded w-fit mt-1">
                              <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
                              <span>Kechiktirilgan muddat: {order.rescheduledDate}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Reschedule inline panels inside card */}
                    {postponedOrderId === order.id ? (
                      <div className="mt-3 bg-amber-50/75 p-3 rounded-lg border border-amber-200/50 space-y-2 animate-fade-in text-left">
                        <label className="block text-[9.5px] font-extrabold text-amber-800 uppercase tracking-widest">
                          Muddati qoldirish (ish sanasini o'zgartirish):
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="date"
                            value={newPostponeDate}
                            onChange={(e) => setNewPostponeDate(e.target.value)}
                            min={new Date().toISOString().split("T")[0]}
                            className="flex-1 px-2.5 py-1.5 bg-white ring-1 ring-slate-200 rounded text-xs focus:outline-none focus:ring-1.5 focus:ring-brand-dark/25 font-semibold"
                          />
                          <button
                            type="button"
                            disabled={postponeLoading}
                            onClick={() => handlePostponeSubmit(order.id)}
                            className="px-3 py-1.5 bg-brand-dark hover:bg-brand-medium text-brand-accent text-xs font-bold rounded cursor-pointer transition-all disabled:opacity-40"
                          >
                            Saqlash
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPostponedOrderId(null);
                              setNewPostponeDate("");
                            }}
                            className="px-3 py-1.5 bg-slate-200 text-slate-700 text-xs font-bold rounded cursor-pointer hover:bg-slate-300 transition-all"
                          >
                            Yopish
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 flex justify-start items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setPostponedOrderId(order.id);
                            setNewPostponeDate(order.bookingDate || "");
                          }}
                          className="text-[10px] text-brand-dark hover:underline font-bold flex items-center gap-1 cursor-pointer outline-none bg-emerald-50 text-brand-dark px-2.5 py-1 rounded-full"
                        >
                          <Calendar className="w-3.5 h-3.5 text-brand-dark animate-pulse" />
                          Sana o'zgartirish (kechiktirish)
                        </button>
                      </div>
                    )}

                    {/* Master Action Rows */}
                    <div className="pt-3.5 border-t border-slate-50 flex gap-3">
                      {/* Active Chat trigger */}
                      <button
                        onClick={() => onOpenChat(order.id)}
                        className="flex-1 py-3 bg-brand-bg hover:bg-brand-dark/5 text-brand-dark font-semibold text-xs rounded-premium flex items-center justify-center gap-1.5 transition-all outline-none"
                      >
                        <MessageSquare className="w-4 h-4 text-brand-dark" />
                        Chatga o'tish
                      </button>

                      {/* Request completion trigger */}
                      {!order.completionRequested ? (
                        <button
                          onClick={() => handleMasterOrderAction(order.id, "complete-request")}
                          className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold text-xs rounded-premium flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
                        >
                          <CheckCircle className="w-4 h-4 text-brand-accent" />
                          Ish tugatildi
                        </button>
                      ) : (
                        <div className="flex-1 text-center bg-yellow-50 text-yellow-700 text-[11px] font-bold rounded-premium py-2 px-3 border border-yellow-100 select-none flex items-center justify-center gap-1">
                          Admin tasdig'i kutilmoqda
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* 3. TUGATILGAN BUYURTMALAR (PAST COMPLETED JOBS) */}
            <div className="space-y-3.5 pt-4">
              <h4 className="font-bold font-display text-sm text-slate-700">
                Tugatilgan buyurtmalar ({orders.filter(o => o.status === "completed" && o.masterId === currentUser.id).length})
              </h4>
              
              {orders.filter(o => o.status === "completed" && o.masterId === currentUser.id).length === 0 ? (
                <div className="bg-white rounded-premium p-6 text-center border border-slate-100 shadow-sm">
                  <p className="text-xs text-slate-400 italic">Sizda hali muvaffaqiyatli yakunlangan arizalar tarixi yo'q.</p>
                </div>
              ) : (
                orders.filter(o => o.status === "completed" && o.masterId === currentUser.id).map((order) => (
                  <div key={order.id} className="bg-white rounded-premium border border-slate-100 shadow-sm p-4 flex gap-4 items-center">
                    {order.image && (
                      <img src={order.image} alt="Done" className="w-12 h-12 object-cover rounded-premium shadow-inner shrink-0" />
                    )}
                    <div className="space-y-1">
                      <p className="text-xs text-slate-400 font-mono">ID: {order.id} • Mijoz: {order.customerName}</p>
                      <p className="text-slate-700 text-xs font-semibold line-clamp-1">{order.description}</p>
                      <span className="inline-block bg-green-50 text-green-700 text-[9px] font-black px-2 py-0.5 rounded uppercase">✓ Tugatilgan</span>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
