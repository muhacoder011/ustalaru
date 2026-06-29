import React, { useState, useRef, useEffect } from "react";
import { 
  User as UserIcon, Shield, Briefcase, Award, MapPin, 
  HelpCircle, LogOut, CheckCircle, Clock, ChevronRight, X,
  Plus, Trash2, Image as ImageIcon, AlertCircle, Star, Smartphone,
  Chrome, HardDrive, Sparkles, Apple
} from "lucide-react";
import { User, MasterProfile } from "../types";
import { UZBEKISTAN_REGIONS, MASTER_CATEGORIES } from "../data";

interface ProfileTabProps {
  currentUser: User;
  masterProfile?: MasterProfile;
  onLogout: () => void;
  onRefresh: () => void;
  deferredPrompt?: any;
  onClearPrompt?: () => void;
}

export default function ProfileTab({
  currentUser,
  masterProfile,
  onLogout,
  onRefresh,
  deferredPrompt,
  onClearPrompt
}: ProfileTabProps) {
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showPwaModal, setShowPwaModal] = useState(false);
  const [pwaTab, setPwaTab] = useState<"android" | "ios">("android");

  // Auto-detect iOS device to set appropriate default tab
  useEffect(() => {
    if (typeof window !== "undefined" && window.navigator) {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (isIOS) {
        setPwaTab("ios");
      }
    }
  }, [showPwaModal]);

  const [category, setCategory] = useState(MASTER_CATEGORIES[0]);
  const [experience, setExperience] = useState("5");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [bio, setBio] = useState("");
  const [about, setAbout] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`User chosen outcome: ${outcome}`);
        if (outcome === 'accepted') {
          if (onClearPrompt) onClearPrompt();
        }
      } catch (err) {
        console.error("Installation choice error:", err);
      }
    } else {
      setShowPwaModal(true);
    }
  };

  // Portfolio Management states & refs
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  const [portfolioError, setPortfolioError] = useState("");
  const portfolioInputRef = useRef<HTMLInputElement>(null);

  const handlePortfolioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (file.size > 10 * 1024 * 1024) {
      setPortfolioError("Rasm hajmi juda katta! Maksimal 10MB rasm yuklashingiz mumkin.");
      return;
    }

    setPortfolioLoading(true);
    setPortfolioError("");

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch("/api/masters/portfolio", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": currentUser.id
          },
          body: JSON.stringify({ image: reader.result as string })
        });

        const data = await res.json();
        if (res.ok) {
          onRefresh();
        } else {
          setPortfolioError(data.error || "Rasm yuklashda xatolik yuz berdi.");
        }
      } catch (err) {
        setPortfolioError("Serverga ulanishda xatolik yuz berdi.");
      } finally {
        setPortfolioLoading(false);
        if (portfolioInputRef.current) portfolioInputRef.current.value = "";
      }
    };
    reader.onerror = () => {
      setPortfolioError("Faylni o'qishda xatolik.");
      setPortfolioLoading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDeletePortfolioItem = async (index: number) => {
    setPortfolioLoading(true);
    setPortfolioError("");
    try {
      const res = await fetch("/api/masters/portfolio/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id
        },
        body: JSON.stringify({ index })
      });

      const data = await res.json();
      if (res.ok) {
        onRefresh();
      } else {
        setPortfolioError(data.error || "Rasm o'chirishda xatolik yuz berdi.");
      }
    } catch (err) {
      setPortfolioError("Serverga ulanishda xatolik yuz berdi.");
    } finally {
      setPortfolioLoading(false);
    }
  };

  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setRegion(e.target.value);
    setDistrict(""); // reset district
  };

  const currentRegionObject = UZBEKISTAN_REGIONS.find(r => r.name === region);
  const districts = currentRegionObject ? currentRegionObject.districts : [];

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!region || !district) {
      setError("Iltimos, viloyatingiz va tumaningizni tanlang!");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/masters/apply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id
        },
        body: JSON.stringify({
          category,
          experience: Number(experience),
          region,
          district,
          bio: bio.trim() || `${category} bo'yicha professional xizmatlar`,
          about: about.trim() || `Salom, men ${currentUser.firstName} ${currentUser.lastName}. ${category} mutaxassisiman.`
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Hujjat yuborishda xatolik yuz berdi");

      setSuccessMsg("Sizning arizangiz muvaffaqiyatli qabul qilindi. Administrator tez orada siz bilan bog'lanib, uni tasdiqlaydi!");
      onRefresh();
      
      // Delay modal closing
      setTimeout(() => {
        setShowApplyModal(false);
        setSuccessMsg("");
      }, 3000);
    } catch (err: any) {
      setError(err.message || "Tizimda xatolik");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-2.5 pb-24 space-y-6">
      
      {/* Upper Profile Identity Card */}
      <div className="bg-white rounded-premium border border-slate-100 shadow-sm p-6 flex items-center gap-4">
        <div className="w-16 h-16 bg-brand-dark/5 text-brand-dark rounded-premium flex items-center justify-center font-bold text-xl uppercase shadow-inner shrink-0 leading-none">
          {currentUser.firstName.charAt(0)}{currentUser.lastName.charAt(0)}
        </div>
        
        <div className="space-y-0.5">
          <h4 className="font-display font-bold text-lg text-slate-800">
            {currentUser.firstName} {currentUser.lastName}
          </h4>
          <p className="text-xs text-slate-400 font-mono font-medium">{currentUser.phone}</p>
          
          <div className="pt-1.5 flex gap-1.5 flex-wrap">
            <span className="bg-slate-100 text-slate-600 font-bold text-[9px] px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
              {currentUser.role === "admin" && <Shield className="w-2.5 h-2.5 text-red-500 shrink-0" />}
              {currentUser.role === "master" && <Briefcase className="w-2.5 h-2.5 text-brand-dark shrink-0" />}
              {currentUser.role === "customer" && <UserIcon className="w-2.5 h-2.5 text-slate-500 shrink-0" />}
              <span>
                {currentUser.role === "admin" ? "Administrator" : currentUser.role === "master" ? "Professional Usta" : "Mijoz"}
              </span>
            </span>
            {masterProfile && masterProfile.status === "pending" && (
              <span className="bg-yellow-50 text-yellow-700 border border-yellow-100 font-bold text-[9px] px-2.5 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                Ariza kutilmoqda
              </span>
            )}
          </div>
        </div>
      </div>

      {/* PARTNERSHIP SIGN UP BANNER */}
      {currentUser.role === "customer" && (!masterProfile || masterProfile.status !== "active") && (
        <div 
          onClick={() => {
            if (masterProfile && masterProfile.status === "pending") {
              alert("Sizning arizangiz hozirda ko'rib chiqish bosqichida. Tez orada javob qaytaramiz!");
            } else {
              setShowApplyModal(true);
            }
          }}
          className="bg-brand-dark text-white p-6 rounded-premium shadow-lg cursor-pointer hover:bg-brand-medium transition-all relative overflow-hidden group select-none"
        >
          {/* Subtle decoration vector element */}
          <div className="absolute right-0 bottom-0 top-0 w-24 bg-brand-accent/5 -skew-x-12 translate-x-6 group-hover:bg-brand-accent/10 transition-all" />
          
          <div className="space-y-1 max-w-[85%] bg-transparent">
            <span className="bg-brand-accent/20 text-brand-accent font-bold text-[10px] px-3 py-1 rounded-full uppercase tracking-wider block w-fit mb-2">
              Ustalar Jamiyati
            </span>
            <h4 className="text-xl font-display font-bold">Biz bilan hamkorlik qiling!</h4>
            <p className="text-white/70 text-xs">
              UstalarUz platformasida usta sifatida ro'yxatdan o'ting, arizalarni muvaffaqiyatli qabul qiling va daromadingizni oshiring.
            </p>
          </div>

          <div className="mt-4 flex items-center text-xs font-bold text-brand-accent gap-1 group-hover:translate-x-1.5 transition-transform">
            {masterProfile && masterProfile.status === "pending" ? "Ariza kutilish bosqichida" : "Hoziroq ariza yuborish"} 
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      )}

      {/* If Master is Active: show their category parameters */}
      {currentUser.role === "master" && masterProfile && (
        <div className="bg-slate-50 border border-slate-100/50 p-5 rounded-premium space-y-4">
          <h5 className="font-semibold text-xs text-slate-400 uppercase tracking-widest font-mono">Usta Profilingiz</h5>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-premium text-center border border-slate-100">
              <span className="text-[10px] text-slate-400 uppercase block mb-1">Kasb turi</span>
              <p className="font-bold text-sm text-brand-dark">{masterProfile.category}</p>
            </div>
            <div className="bg-white p-4 rounded-premium text-center border border-slate-100">
              <span className="text-[10px] text-slate-400 uppercase block mb-1">Tajriba</span>
              <p className="font-bold text-sm text-brand-dark">{masterProfile.experience} yil</p>
            </div>
            <div className="bg-white p-4 rounded-premium text-center border border-slate-100 flex flex-col items-center justify-center">
              <span className="text-[10px] text-slate-400 uppercase block mb-1">Reyting</span>
              <p className="font-bold text-sm text-amber-600 flex items-center justify-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
                <span>{masterProfile.rating.toFixed(1)}</span>
              </p>
            </div>
            <div className="bg-white p-4 rounded-premium text-center border border-slate-100">
              <span className="text-[10px] text-slate-400 uppercase block mb-1">Ishlar soni</span>
              <p className="font-bold text-sm text-brand-dark">{masterProfile.jobsCount} ta</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-premium border border-slate-100 space-y-1.5 text-xs">
            <div className="flex gap-2 text-slate-600">
              <MapPin className="w-4 h-4 shrink-0 text-brand-dark" />
              <span className="font-semibold">Ish areali:</span>
              <span>{masterProfile.region}, {masterProfile.district}</span>
            </div>
          </div>
        </div>
      )}

      {/* PORTFOLIO IMAGES MANAGER */}
      {currentUser.role === "master" && masterProfile && (
        <div className="bg-white rounded-premium border border-slate-100 shadow-sm p-5 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-50">
            <h5 className="font-bold text-xs text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-brand-dark" />
              Bajarilgan ishlar (Portfolio)
            </h5>
            <span className="text-[10px] text-slate-400 font-bold font-mono">
              {(masterProfile.portfolio || []).length} / 3
            </span>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
            Mijozlar profilingizga kirganida ishlaringiz sifatini ko'ra olishi uchun 3 tagacha eng yaxshi bajargan ishlaringiz rasmini yuklang.
          </p>

          {portfolioError && (
            <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {portfolioError}
            </div>
          )}

          {/* Portfolio Grid */}
          <div className="grid grid-cols-3 gap-3">
            {(masterProfile.portfolio || []).map((img, idx) => (
              <div key={idx} className="aspect-video bg-slate-50 rounded-xl overflow-hidden shadow-inner border border-slate-100 relative group">
                <img 
                  src={img} 
                  alt={`Portfolio ${idx + 1}`} 
                  className="w-full h-full object-cover" 
                />
                <button
                  type="button"
                  onClick={() => handleDeletePortfolioItem(idx)}
                  disabled={portfolioLoading}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity duration-150 rounded-xl cursor-pointer outline-none"
                  title="O'chirish"
                >
                  <Trash2 className="w-4 h-4 text-red-400 hover:scale-110 hover:text-red-350 transition-transform" />
                </button>
              </div>
            ))}

            {/* Upload Button */}
            {(masterProfile.portfolio || []).length < 3 && (
              <div 
                onClick={() => !portfolioLoading && portfolioInputRef.current?.click()}
                className={`aspect-video border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors relative ${portfolioLoading ? "opacity-60 cursor-not-allowed" : ""}`}
              >
                {portfolioLoading ? (
                  <div className="w-5 h-5 border-2 border-brand-accent/20 border-t-brand-dark rounded-full animate-spin" />
                ) : (
                  <>
                    <Plus className="w-5 h-5 text-slate-400" />
                    <span className="text-[9px] text-slate-400 font-bold mt-1">Qo'shish</span>
                  </>
                )}
                <input
                  type="file"
                  ref={portfolioInputRef}
                  onChange={handlePortfolioUpload}
                  accept="image/*"
                  className="hidden"
                  disabled={portfolioLoading}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Settings Options list */}
      <div className="bg-white rounded-premium border border-slate-100/80 shadow-sm overflow-hidden divide-y divide-slate-50">
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full text-left p-4 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-all flex items-center justify-between outline-none"
        >
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-orange-600 animate-pulse" />
            Ilovani o'rnatish (App)
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300" />
        </button>

        <a 
          href="https://t.me/ustalaruz_official_test"
          target="_blank"
          rel="noopener noreferrer"
          className="p-4 flex justify-between items-center hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-all"
        >
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-4 h-4 text-slate-400" />
            Yordam va qo'llab-quvvatlash
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300" />
        </a>

        {currentUser.role === "admin" && (
          <div className="p-4 bg-yellow-50 flex justify-between items-center text-orange-800 text-xs font-semibold cursor-default">
            <div className="flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-orange-600" />
              Siz Administrator rejimidasiz
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onLogout}
          className="w-full text-left p-4 hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer transition-all flex items-center gap-2.5 outline-none"
        >
          <LogOut className="w-4 h-4" />
          Tizimdan chiqish (Logout)
        </button>
      </div>

      {/* MASTER APPLICATION FORM SCREEN (DRAWER OVERLAY) */}
      {showApplyModal && (
        <div className="fixed inset-0 z-110 flex flex-col justify-end bg-black/60 backdrop-blur-sm p-0 animate-fade-in">
          
          {/* Top green-framed brand text as requested to fill the empty top space */}
          <div className="flex-1 flex items-center justify-center p-3 select-none animate-top-slide-down">
            <div className="border border-brand-accent/50 px-4 py-1.5 rounded-xl bg-brand-dark/95 shadow-[0_4px_15px_rgba(74,222,128,0.2)] flex items-center justify-center">
              <span className="text-sm font-display font-black text-white tracking-tight">
                Ustalar<span className="text-brand-accent">UZ</span>
              </span>
            </div>
          </div>

          {/* Form container */}
          <div className="w-full max-w-md mx-auto bg-white rounded-t-premium p-6 overflow-y-auto max-h-[88vh] animate-slide-up shadow-2xl relative">
            
            {/* Close */}
            <div className="flex justify-between items-center mb-5">
              <div>
                <h4 className="font-display font-bold text-lg text-slate-800">Usta sifatida qo'shilish</h4>
                <p className="text-slate-400 text-xs font-sans mt-0.5">Ariza yuborish formasini to'ldiring</p>
              </div>
              <button
                onClick={() => setShowApplyModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center outline-none cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {error && (
              <div className="bg-red-50 text-red-700 text-xs py-2.5 px-4 rounded-premium mb-4 font-medium">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="bg-green-50 text-green-700 text-xs py-3.5 px-4 rounded-premium mb-4 font-medium flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600 shrink-0" /> {successMsg}
              </div>
            )}

            {!successMsg && (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                
                {/* AUTOMATICALLY PREFILLED NAME & SURNAME (USER CONFIDENCE IS HIGH) */}
                <div className="grid grid-cols-2 gap-3 bg-slate-50/60 p-4 rounded-premium border border-slate-100">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                      Ism (Avtomatik)
                    </label>
                    <p className="text-sm font-semibold text-slate-800">{currentUser.firstName}</p>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                      Familiya (Avtomatik)
                    </label>
                    <p className="text-sm font-semibold text-slate-800">{currentUser.lastName}</p>
                  </div>
                </div>

                {/* Specialty */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Mutaxassisligingiz (Kasbi)
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-50 text-slate-700 py-3 px-4 rounded-premium text-xs font-medium focus:outline-none border border-transparent focus:border-brand-dark/10 cursor-pointer"
                  >
                    {MASTER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Experience */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Ish tajribangiz (Yil hisobida)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    required
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="w-full bg-slate-50 text-slate-700 py-3 px-4 rounded-premium text-xs font-mono font-bold focus:outline-none border border-transparent focus:border-brand-dark/10"
                    placeholder="Masalan: 5"
                  />
                </div>

                {/* Region */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Faoliyat olib boradigan viloyatingiz
                  </label>
                  <select
                    required
                    value={region}
                    onChange={handleRegionChange}
                    className="w-full bg-slate-50 text-slate-700 py-3 px-4 rounded-premium text-xs font-medium focus:outline-none border border-transparent focus:border-brand-dark/10 cursor-pointer"
                  >
                    <option value="">Viloyatni tanlang</option>
                    {UZBEKISTAN_REGIONS.map((r) => (
                      <option key={r.name} value={r.name}>{r.name}</option>
                    ))}
                  </select>
                </div>

                {/* District */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Tuman (Yoki shahar)
                  </label>
                  <select
                    required
                    disabled={!region}
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full bg-slate-50 text-slate-700 py-3 px-4 rounded-premium text-xs font-medium focus:outline-none border border-transparent focus:border-brand-dark/10 cursor-pointer disabled:opacity-40"
                  >
                    <option value="">Tumanni tanlang</option>
                    {districts.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                {/* Short Bio */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Qisqacha sarlavha (Karta uchun shior)
                  </label>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-slate-50 text-slate-700 py-3 px-4 rounded-premium text-xs focus:outline-none border border-transparent focus:border-brand-dark/10"
                    placeholder="Masalan: Kafolatli va tezkor santexnika xizmatlari"
                  />
                </div>

                {/* About details */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    O'zingiz va xizmat uslubingiz haqida
                  </label>
                  <textarea
                    rows={3}
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                    className="w-full bg-slate-50 text-slate-700 py-3 px-4 rounded-premium text-xs focus:outline-none border border-transparent focus:border-brand-dark/10 resize-none font-sans"
                    placeholder="Mijozlar sizga ko'proq ishonishi uchun bajargan ishlaringiz, ish qurollaringiz va kafolatlar haqida batafsil ma'lumot bering..."
                  />
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-brand-dark hover:bg-brand-medium text-white font-semibold text-sm rounded-premium cursor-pointer transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                >
                  {loading ? "Ariza ketmoqda..." : "Ariza yuborish"}
                  <CheckCircle className="w-5 h-5 text-brand-accent scale-100" />
                </button>

              </form>
            )}

          </div>
        </div>
      )}

      {/* PWA INSTALLATION INSTRUCTION MODAL */}
      {showPwaModal && (
        <div className="fixed inset-0 z-120 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-premium shadow-2xl p-5 border border-slate-100 animate-slide-up space-y-4">
            {/* Header */}
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-500/10 flex items-center justify-center">
                  <Smartphone className="w-4.5 h-4.5 text-orange-600" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-slate-800 text-sm">
                    Ilovani o'rnatish
                  </h4>
                  <p className="text-[10px] text-slate-400 font-medium">UstalarUZ Mobil App</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPwaModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200/50 flex items-center justify-center outline-none cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {/* App Specs Badge (MB Size and Speed) */}
            <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl p-3 border border-orange-100/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-orange-600/10 flex items-center justify-center">
                  <HardDrive className="w-4 h-4 text-orange-600" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 font-medium leading-none">Ilova hajmi</div>
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
                    1.5 Megabayt (MB)
                    <span className="text-[10px] bg-orange-600 text-white font-black px-1.5 py-0.5 rounded-full scale-90">
                      JUDA YENGIL
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-emerald-600 font-bold bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-lg flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Tezkor yuklash
                </span>
              </div>
            </div>

            {/* Platform Selector Tabs */}
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setPwaTab("android")}
                className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  pwaTab === "android"
                    ? "bg-white text-orange-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Android
              </button>
              <button
                type="button"
                onClick={() => setPwaTab("ios")}
                className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  pwaTab === "ios"
                    ? "bg-white text-orange-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Apple className="w-3.5 h-3.5" /> iOS (Apple)
              </button>
            </div>

            {/* Instruction content based on active tab */}
            <div className="text-xs text-slate-600 leading-relaxed min-h-[140px]">
              {pwaTab === "android" ? (
                <div className="space-y-3.5 animate-fade-in">
                  <p className="font-medium text-slate-600">
                    Android telefoningizga ilovani ornatish juda oson. Quyidagi amallarni bajaring:
                  </p>

                  <div className="space-y-2 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                    <div className="flex gap-2 items-start">
                      <span className="w-5 h-5 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        1
                      </span>
                      <p>
                        Pastdagi <span className="font-bold text-slate-800">"Hozir o'rnatish"</span> tugmasini bosing.
                      </p>
                    </div>
                    <div className="flex gap-2 items-start">
                      <span className="w-5 h-5 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        2
                      </span>
                      <p>
                        Yoki brauzeringiz burchagidagi <span className="font-bold text-slate-800">3 ta nuqtani</span> bosib, <span className="font-bold text-slate-800">"Ilovani o'rnatish" (Install)</span> bandini tanlang.
                      </p>
                    </div>
                  </div>

                  {/* Android Install CTA Trigger */}
                  <button
                    type="button"
                    onClick={async () => {
                      if (deferredPrompt) {
                        try {
                          deferredPrompt.prompt();
                          const { outcome } = await deferredPrompt.userChoice;
                          if (outcome === 'accepted') {
                            if (onClearPrompt) onClearPrompt();
                            setShowPwaModal(false);
                          }
                        } catch (err) {
                          console.error("Install prompt error", err);
                        }
                      } else {
                        alert("Ilova brauzeringiz orqali avtomatik aniqlandi. Agar hozirda o'rnatish tugmasi chiqmasa, iltimos yuqoridagi 3 ta nuqta orqali 'Ilovani o'rnatish' bandini bosing.");
                      }
                    }}
                    className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Smartphone className="w-4 h-4 animate-bounce" />
                    Android uchun hozir o'rnatish (~1.5 MB)
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5 animate-fade-in">
                  <p className="font-medium text-slate-600">
                    iPhone (Safari) uchun PWA ilovalarni o'rnatish quyidagicha bajariladi:
                  </p>

                  <div className="space-y-2 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                    <div className="flex gap-2 items-start">
                      <span className="w-5 h-5 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        1
                      </span>
                      <p>
                        Safari brauzeri pastidagi <span className="font-bold text-slate-800">"Ulashish" (Share)</span> tugmasini bosing: <span className="inline-flex items-center justify-center px-1.5 py-0.5 bg-slate-200 rounded text-slate-800 font-bold">📤</span>
                      </p>
                    </div>
                    <div className="flex gap-2 items-start">
                      <span className="w-5 h-5 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        2
                      </span>
                      <p>
                        Menyudan pastroqqa tushib <span className="font-bold text-slate-800">"Asosiy ekranga qo'shish" (Add to Home Screen)</span> bandini tanlang.
                      </p>
                    </div>
                  </div>

                  {/* iOS Info CTA */}
                  <button
                    type="button"
                    onClick={() => {
                      alert("iPhone qurilmangizda Safari brauzeridan foydalanayotganingizga ishonch hosil qiling, so'ngra pastki qismdagi 📤 (Ulashish) tugmasi orqali 'Asosiy ekranga qo'shish'ni tanlang.");
                    }}
                    className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Apple className="w-4 h-4" />
                    iOS uchun o'rnatish yo'riqnomasi (~1.5 MB)
                  </button>
                </div>
              )}
            </div>

            {/* Common PWA Perks info footer */}
            <div className="bg-emerald-50/40 text-emerald-800 p-3 rounded-xl border border-emerald-100/50 text-[10px] font-medium flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Ilova afzalliklari:</span> Oddiy mobil ilova kabi alohida usta logotipi bilan tushadi, internet trafigini tejaydi va juda tezkor yuklanadi!
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
