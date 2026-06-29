import React, { useState, useEffect } from "react";
import { 
  Search, MapPin, Briefcase, Star, Award, Calendar,
  MessageCircle, Phone, Mail, ChevronRight, X, Image as ImageIcon,
  Grid, Layers, Droplets, Zap, Paintbrush, Home, Hammer, Bell
} from "lucide-react";
import { MasterWithUser, Order } from "../types";
import { UZBEKISTAN_REGIONS, MASTER_CATEGORIES } from "../data";

interface ExploreProps {
  currentUserId: string;
  onOpenChat: (orderId: string) => void;
  orders: Order[];
  onCreateOrderRedirect: () => void;
}

export default function Explore({ 
  currentUserId, 
  onOpenChat, 
  orders, 
  onCreateOrderRedirect 
}: ExploreProps) {
  const [masters, setMasters] = useState<MasterWithUser[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedMaster, setSelectedMaster] = useState<MasterWithUser | null>(null);
  const [showBanner, setShowBanner] = useState(true);
  
  // Chat initiation states
  const [showOrderSelect, setShowOrderSelect] = useState(false);
  const [orderSelectError, setOrderSelectError] = useState("");

  // Direct Hire Form States
  const [showPhone, setShowPhone] = useState(false);
  const [showDirectHireForm, setShowDirectHireForm] = useState(false);
  const [directDescription, setDirectDescription] = useState("");
  const [directAddress, setDirectAddress] = useState("");
  const [directBookingDate, setDirectBookingDate] = useState("");
  const [directHireSuccess, setDirectHireSuccess] = useState(false);
  const [directHireError, setDirectHireError] = useState("");
  const [directHireLoading, setDirectHireLoading] = useState(false);

  const handleDirectHireSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaster) return;
    if (!directDescription.trim() || !directAddress.trim() || !directBookingDate.trim()) {
      setDirectHireError("Iltimos, barcha maydonlarni va kutilayotgan sanani to'ldiring!");
      return;
    }

    setDirectHireLoading(true);
    setDirectHireError("");
    setDirectHireSuccess(false);

    try {
      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUserId
        },
        body: JSON.stringify({
          description: directDescription,
          address: directAddress,
          category: selectedMaster.master.category,
          bookingDate: directBookingDate,
          directInvite: true,
          masterId: selectedMaster.user.id
        })
      });

      const data = await res.json();
      if (res.ok) {
        setDirectHireSuccess(true);
        setDirectDescription("");
        setDirectAddress("");
        setDirectBookingDate("");
        
        // Auto message to chat
        const notifyId = "msg_hi_" + Math.random().toString(36).substring(2, 11);
        await fetch(`/api/chats/${data.order.id}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": currentUserId
          },
          body: JSON.stringify({
            message: `Salom! UstalarUZ orqali sizga buyurtma yubordim. Kutilayotgan sana: ${directBookingDate}. Iltimos ko'rib chiqib javob bering!`
          })
        });

        setTimeout(() => {
          setShowDirectHireForm(false);
          setDirectHireSuccess(false);
          setSelectedMaster(null);
        }, 3000);
      } else {
        setDirectHireError(data.error || "Buyurtma yuborishda xatolik yuz berdi!");
      }
    } catch (err) {
      setDirectHireError("Server bilan bog'lanishda xatolik!");
    } finally {
      setDirectHireLoading(false);
    }
  };

  // Fetch masters with filters
  const fetchMasters = async () => {
    setLoading(true);
    try {
      const qParams = new URLSearchParams();
      if (search) qParams.set("search", search);
      if (selectedCategory) qParams.set("category", selectedCategory);
      if (selectedRegion) qParams.set("region", selectedRegion);
      if (selectedDistrict) qParams.set("district", selectedDistrict);

      const res = await fetch(`/api/masters?${qParams.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setMasters(data.masters || []);
      }
    } catch (err) {
      console.error("Ustalarni yuklashda xatolik:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMasters();
  }, [search, selectedCategory, selectedRegion, selectedDistrict]);

  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedRegion(e.target.value);
    setSelectedDistrict(""); // reset district on region changes
  };

  const getDistrictsForRegion = () => {
    const reg = UZBEKISTAN_REGIONS.find(r => r.name === selectedRegion);
    return reg ? reg.districts : [];
  };

  // Launch UstalarUZ Chat
  const handleLaunchChat = async (master: MasterWithUser, orderId?: string) => {
    setOrderSelectError("");
    
    // Check if customer already has an active order with this master
    // or if we have selected an order ID
    let finalOrderId = orderId;

    if (!finalOrderId) {
      const existingOrder = orders.find(o => o.masterId === master.user.id && o.status !== "completed");
      if (existingOrder) {
        // reuse active order chat
        finalOrderId = existingOrder.id;
      } else {
        // Transparently create direct chat channel behind the scenes without prompting any forms!
        try {
          const response = await fetch("/api/orders/create", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-user-id": currentUserId
            },
            body: JSON.stringify({
              description: `UstalarUZ chati orqali bog'lanish`,
              address: "Onlayn aloqa",
              category: master.master.category,
              masterId: master.user.id,
              directInvite: true,
              isFormalized: false
            })
          });
          const data = await response.json();
          if (response.ok && data.order) {
            finalOrderId = data.order.id;
          } else {
            setOrderSelectError("Suhbatni boshlashda xatolik yuz berdi: " + (data.error || ""));
            return;
          }
        } catch (err) {
          setOrderSelectError("Server aloqasi uzildi!");
          return;
        }
      }
    }

    if (finalOrderId) {
      setSelectedMaster(null);
      setShowOrderSelect(false);
      onOpenChat(finalOrderId);
    }
  };

  const handleSelectOrderAndChat = async (orderId: string) => {
    if (!selectedMaster) return;
    try {
      // Assign master to this order on-demand
      const res = await fetch(`/api/orders/${orderId}/action`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-user-id": currentUserId
        },
        body: JSON.stringify({ action: "accept" }) // simulated auto accept for seamless chat initiation
      });

      if (res.ok) {
        setSelectedMaster(null);
        setShowOrderSelect(false);
        onOpenChat(orderId);
      } else {
        setOrderSelectError("Buyurtmani biriktirishda xatolik yuz berdi");
      }
    } catch (err) {
      setOrderSelectError("Server aloqasi uzildi!");
    }
  };

  const getCategoryIconDetails = (catName: string) => {
    switch (catName) {
      case "G'isht terish":
      case "G'isht teruvchi":
        return { icon: Layers, bgColor: "bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200/50" };
      case "Santehnika":
      case "Santehnik":
        return { icon: Droplets, bgColor: "bg-sky-50 text-sky-600 hover:bg-sky-100 border-sky-200/50" };
      case "Elektrika":
      case "Elektrik":
        return { icon: Zap, bgColor: "bg-yellow-50 text-yellow-600 hover:bg-yellow-105 border-yellow-200/50" };
      case "Suvoqchilik":
      case "Suvoqchi":
        return { icon: Paintbrush, bgColor: "bg-purple-50 text-purple-600 hover:bg-purple-100 border-purple-200/50" };
      case "Kafel terish":
      case "Kafelchi":
        return { icon: Grid, bgColor: "bg-emerald-50 text-emerald-700 hover:bg-emerald-115 border-emerald-200/50" };
      case "Tom yopish":
      case "Tomchi":
        return { icon: Home, bgColor: "bg-red-50 text-red-600 hover:bg-red-100 border-red-200/50" };
      case "Duradgorlik":
      case "Duradgor":
        return { icon: Hammer, bgColor: "bg-orange-50 text-orange-700 hover:bg-orange-100 border-orange-200/50" };
      default:
        return { icon: Briefcase, bgColor: "bg-teal-50 text-slate-600 hover:bg-teal-100 border-teal-200/50" };
    }
  };

  return (
    <div className="py-2 pb-24 font-sans w-full max-w-xl md:max-w-none mx-auto px-1">
      {/* 1. Dismissible Top Alert Banner like OLX helper banner */}
      {showBanner && (
        <div className="bg-[#EEF6F3] border border-emerald-500/10 flex justify-between items-center py-2 px-3.5 rounded-premium mb-4 select-none animate-fade-in shadow-sm">
          <div className="flex items-center gap-2">
            <span className="bg-brand-dark text-white text-[9px] font-black tracking-wider px-2 py-0.5 rounded-full uppercase font-mono">
              Yordam
            </span>
            <span className="text-[10px] font-bold text-emerald-950">
              UstalarUZ xizmatlari bo'yicha savollaringiz bormi?
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button className="text-[10px] font-extrabold text-[#0B3D2E] hover:underline cursor-pointer">
              Yordamchi Bot
            </button>
            <button 
              onClick={() => setShowBanner(false)} 
              className="text-slate-400 hover:text-slate-600 transition-colors p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 2. OLX Style Search Input Box with Bell Dot */}
      <div className="flex items-center gap-2 mb-5">
        <div className="relative flex-grow bg-white ring-1 ring-slate-100 shadow-sm rounded-premium flex items-center pr-1 pl-3 py-1.5 focus-within:ring-1.5 focus-within:ring-brand-dark/20 transition-all">
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nimani qidiryapsiz? (Masalan: devor urish, kafel...)"
            className="flex-1 bg-transparent border-none focus:outline-none text-[11px] text-slate-800 font-medium tracking-wide py-1 px-2 placeholder-slate-450"
          />
          <button 
            onClick={fetchMasters}
            className="p-2.5 bg-brand-dark hover:bg-brand-medium text-white rounded-premium transition-all flex items-center justify-center cursor-pointer shadow-sm active:scale-95 shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </div>
        
        {/* Compact Notification trigger */}
        <button className="relative w-11 h-11 bg-white hover:bg-slate-50 border border-slate-100 rounded-premium flex items-center justify-center text-slate-600 shadow-sm shrink-0 cursor-pointer transition-transform duration-100 active:scale-95">
          <Bell className="w-4 h-4 text-slate-500" />
          <span className="absolute top-3 right-3 w-2 h-2 bg-brand-light rounded-full border border-white" />
        </button>
      </div>

      {/* 4. Compact Address & Category Pickers bar */}
      <div className="bg-white/95 backdrop-blur-sm rounded-premium p-3.5 mb-5 border border-slate-100 shadow-sm font-sans space-y-2.5">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-brand-dark opacity-65 shrink-0 ml-1" />
          <span className="text-[9.5px] font-black text-slate-500 shrink-0 uppercase tracking-widest font-mono">
            Filtrlash:
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-grow">
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Viloyat</span>
            <select
              value={selectedRegion}
              onChange={handleRegionChange}
              className="w-full bg-slate-50/80 hover:bg-slate-100/80 text-slate-700 py-1.5 px-3 rounded-full text-[10.5px] font-bold focus:outline-none border border-transparent focus:border-brand-dark/10 cursor-pointer"
            >
              <option value="">Barchasi (Viloyat)</option>
              {UZBEKISTAN_REGIONS.map((r) => (
                <option key={r.name} value={r.name}>{r.name}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Usta turi</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-50/80 hover:bg-slate-100/80 text-slate-700 py-1.5 px-3 rounded-full text-[10.5px] font-bold focus:outline-none border border-transparent focus:border-brand-dark/10 cursor-pointer"
            >
              <option value="">Barchasi (Kategoriya)</option>
              {MASTER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Tuman</span>
            <select
              disabled={!selectedRegion}
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full bg-slate-50/80 hover:bg-slate-150 text-slate-705 py-1.5 px-3 rounded-full text-[10.5px] font-bold focus:outline-none border border-transparent focus:border-brand-dark/10 disabled:opacity-40 cursor-pointer"
            >
              <option value="">Tumanlar</option>
              {getDistrictsForRegion().map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 5. Master Grid Title Block */}
      <div className="flex justify-between items-center mb-3 px-1">
        <h4 className="font-display font-extrabold text-[12px] text-slate-500 tracking-wider uppercase font-mono">
          Tanlangan Ustalar ({masters.length})
        </h4>
        <button 
          onClick={() => {
            setSearch("");
            setSelectedCategory("");
            setSelectedRegion("");
            setSelectedDistrict("");
          }}
          className="text-[10px] text-brand-dark font-bold hover:underline cursor-pointer"
        >
          Tozalash
        </button>
      </div>

      {/* 6. Masters Feed in Clean dense styled cards */}
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-6 h-6 border-3 border-brand-accent/20 border-t-brand-dark rounded-full animate-spin" />
        </div>
      ) : masters.length === 0 ? (
        <div className="bg-white rounded-premium p-8 text-center border border-slate-50 shadow-sm">
          <Briefcase className="w-10 h-10 text-slate-350 mx-auto mb-2" />
          <h4 className="text-xs font-bold text-slate-600 mb-1">Mos keluvchi ustalar yo'q</h4>
          <p className="text-[10px] text-slate-400">Qidiruv yoki rukn filtrlarini o'zgartirib ko'ring.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {masters.map((item) => (
            <div
              key={item.master.userId}
              onClick={() => {
                setSelectedMaster(item);
                setShowPhone(false);
              }}
              className="bg-white hover:bg-slate-50/50 p-4.5 rounded-premium flex flex-col justify-between border border-slate-100/70 shadow-xs hover:shadow-sm cursor-pointer transition-all duration-200 animate-fade-in"
            >
              <div className="flex gap-3">
                {/* Master Avatar image with default fallback */}
                <div className="w-13 h-13 rounded-premium bg-brand-bg flex-shrink-0 overflow-hidden relative shadow-inner border border-slate-100">
                  {item.master.portfolio && item.master.portfolio.length > 0 ? (
                    <img 
                      src={item.master.portfolio[0]} 
                      alt={item.user.firstName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover" 
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-black text-brand-dark text-xs uppercase bg-emerald-50">
                      {item.user.firstName.charAt(0)}{item.user.lastName.charAt(0)}
                    </div>
                  )}
                  <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 bg-emerald-500 border border-white rounded-full" />
                </div>

                {/* Profile Details */}
                <div className="space-y-0.5 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="bg-brand-accent/15 text-brand-dark text-[8.5px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider truncate">
                      {item.master.category}
                    </span>
                  </div>
                  
                  <h4 className="font-display font-bold text-xs text-slate-800 tracking-tight leading-tight truncate">
                    {item.user.firstName} {item.user.lastName}
                  </h4>

                  <p className="text-[10px] text-slate-450 line-clamp-1 italic leading-tight">
                    {item.master.bio}
                  </p>
                </div>
              </div>

              {/* Lower Experience & Region parameters */}
              <div className="mt-3.5 pt-2.5 border-t border-slate-50 flex justify-between items-center text-[9.5px] text-slate-500 font-medium">
                <div className="flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-brand-accent shrink-0" />
                  <span>{item.master.experience} yil tajriba</span>
                </div>
                <div className="flex items-center gap-0.5 max-w-[50%]">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">{item.master.region}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MASTER PROFILE DETAIL SLIDING VIEW (DRAWER OVERLAY) */}
      {selectedMaster && (
        <div className="fixed inset-0 z-110 flex items-end justify-center bg-black/60 backdrop-blur-sm p-0 animate-fade-in">
          {/* Main Sheet Container */}
          <div className="w-full max-w-lg bg-white rounded-t-premium p-6 overflow-y-auto max-h-[92vh] animate-slide-up shadow-2xl relative">
            
            {/* Header / Close button */}
            <div className="flex justify-between items-center mb-5">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest font-mono">
                Mutaxassis haqida batafsil
              </span>
              <button
                onClick={() => {
                  setSelectedMaster(null);
                  setShowOrderSelect(false);
                  setOrderSelectError("");
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200/50 flex items-center justify-center outline-none cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {/* Profile IntroCard */}
            <div className="flex gap-4 items-start mb-6">
              <div className="w-20 h-20 bg-brand-bg rounded-premium flex-shrink-0 overflow-hidden relative shadow-md">
                {selectedMaster.master.portfolio && selectedMaster.master.portfolio.length > 0 ? (
                  <img 
                    src={selectedMaster.master.portfolio[0]} 
                    alt={selectedMaster.user.firstName}
                    className="w-full h-full object-cover" 
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-brand-dark text-2xl uppercase">
                    {selectedMaster.user.firstName.charAt(0)}{selectedMaster.user.lastName.charAt(0)}
                  </div>
                )}
                <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full animate-pulse" />
              </div>

              <div className="space-y-1 bg-transparent">
                <span className="bg-brand-bg text-brand-dark text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider block w-fit">
                  {selectedMaster.master.category}
                </span>
                
                <h3 className="text-xl font-display font-bold text-slate-800">
                  {selectedMaster.user.firstName} {selectedMaster.user.lastName}
                </h3>

                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full w-max">
                  <Award className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{selectedMaster.master.experience} yil tajriba</span>
                </div>
              </div>
            </div>

            {/* Telegram-style Contact & Location Info Block */}
            <div className="bg-slate-50/75 rounded-2xl p-4 mb-6 space-y-3.5 border border-slate-100">
              <h4 className="text-[10px] font-extrabold text-[#5085b4] uppercase tracking-wider">Aloqa va Ma'lumotlar</h4>
              
              {/* Phone row - click to show/call directly */}
              {showPhone ? (
                <a 
                  href={`tel:${selectedMaster.user.phone}`}
                  className="flex items-center justify-between p-2.5 -mx-1 rounded-xl hover:bg-slate-150/40 transition-all group outline-none"
                  title="Qo'ng'iroq qilish"
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-800 font-mono tracking-tight group-hover:text-[#5085b4] transition-colors">
                      {selectedMaster.user.phone}
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">Telefon raqami (ustiga bosing)</div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-[#5085b4]/10 flex items-center justify-center text-[#5085b4] group-hover:bg-[#5085b4] group-hover:text-white transition-all shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                </a>
              ) : (
                <button 
                  onClick={() => setShowPhone(true)}
                  className="w-full flex items-center justify-between p-2.5 -mx-1 rounded-xl bg-slate-100 hover:bg-slate-200/50 transition-all group outline-none text-left cursor-pointer border border-transparent"
                  title="Telefon raqamni ko'rish"
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-600 font-mono tracking-tight">
                      {selectedMaster.user.phone.slice(0, 9)} •• ••
                    </div>
                    <div className="text-[10px] text-[#5085b4] font-extrabold flex items-center gap-1">
                      <span>Raqamni ko'rish (bosing)</span>
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-[#5085b4] flex items-center justify-center text-white shrink-0 shadow-sm active:scale-95 transition-all">
                    <Phone className="w-4 h-4" />
                  </div>
                </button>
              )}

              {/* SMS row */}
              {showPhone ? (
                <a 
                  href={`sms:${selectedMaster.user.phone}?body=Assalomu%20alaykum!%20Sizning%20UstalarUZ%20profilingizni%20ko'rib%20yozayotgan%20edim.`}
                  className="flex items-center justify-between p-2.5 -mx-1 rounded-xl hover:bg-slate-150/40 transition-all group outline-none"
                  title="SMS yozish"
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[#5085b4] group-hover:text-[#4373a0] transition-colors">
                      SMS xabar yozish
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">Tezkor mobil SMS (telefoningizdan)</div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                </a>
              ) : (
                <button 
                  onClick={() => setShowPhone(true)}
                  className="w-full flex items-center justify-between p-2.5 -mx-1 rounded-xl hover:bg-slate-100 transition-all group outline-none text-left cursor-pointer"
                  title="SMS yozish uchun raqamni oching"
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-450 group-hover:text-slate-600 transition-colors">
                      SMS xabar yozish
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium">SMS yozish uchun raqamni oching</div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                </button>
              )}

              {/* Hudud row */}
              <div className="p-2.5 -mx-1 flex items-start gap-3">
                <div className="flex-1 space-y-0.5">
                  <div className="text-sm font-semibold text-slate-800 leading-tight">
                    {selectedMaster.master.region}, {selectedMaster.master.district}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">Faoliyat hududi</div>
                </div>
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
              </div>

              {/* Mutaxassislik row */}
              <div className="p-2.5 -mx-1 flex items-start gap-3 border-t border-slate-100/50 pt-3">
                <div className="flex-1 space-y-0.5">
                  <div className="text-sm font-bold text-slate-800">
                    {selectedMaster.master.category}
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">Sohasi / Kasbi</div>
                </div>
              </div>
            </div>

            {/* About / Bio Narrative Description */}
            {(selectedMaster.master.about || selectedMaster.master.bio) && (
              <div className="space-y-1.5 mb-6 px-1">
                <h4 className="font-bold text-[10px] text-slate-400 uppercase tracking-wider">Usta haqida batafsil</h4>
                <p className="text-slate-600 text-xs whitespace-pre-wrap leading-relaxed font-medium">
                  {selectedMaster.master.about || selectedMaster.master.bio}
                </p>
              </div>
            )}

            {/* Portfolio Sections */}
            <div className="space-y-3 mb-6 px-1">
              <h4 className="font-bold text-[10px] text-slate-400 uppercase tracking-wider">Bajarilgan ishlar (Portfolio)</h4>
              
              {selectedMaster.master.portfolio && selectedMaster.master.portfolio.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {selectedMaster.master.portfolio.map((img, idx) => (
                    <div key={idx} className="aspect-video bg-slate-50 rounded-xl overflow-hidden shadow-sm border border-slate-100 relative group">
                      <img 
                        src={img} 
                        alt="Portfolio" 
                        className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300" 
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-5 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                  <ImageIcon className="w-7 h-7 text-slate-350 mx-auto mb-1.5" />
                  <p className="text-[11px] text-slate-400 font-medium italic">Portfolio rasmlari yuklanmagan</p>
                </div>
              )}
            </div>

            {/* CONTACT ACTIONS PANEL */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              {/* UstalarUZ Chat Button (Instant message route) */}
              <button
                type="button"
                onClick={() => handleLaunchChat(selectedMaster)}
                className="w-full py-3.5 bg-[#5085b4] hover:bg-[#4373a0] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm active:scale-99"
              >
                <MessageCircle className="w-4.5 h-4.5 text-white" />
                UstalarUZ Chat orqali bevosita yozish
              </button>

              {orderSelectError && (
                <div className="text-center rounded-xl text-xs text-red-600 bg-red-50 p-2.5 mt-2 font-medium">
                  {orderSelectError}
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
