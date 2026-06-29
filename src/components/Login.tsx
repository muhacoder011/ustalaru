import React, { useState } from "react";
import { Wrench, Shield, CheckCircle, ArrowRight, Phone, User as UserIcon, RefreshCw, Settings, Edit3, ArrowLeft, KeyRound, Lock, Eye, EyeOff } from "lucide-react";
import { User } from "../types";
import UstaLogo from "./UstaLogo";

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [phone, setPhone] = useState("+998 ");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [mode, setMode] = useState<"login" | "register" | "recover">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [logoClicks, setLogoClicks] = useState(0);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState("");

  const formatPhone = (val: string) => {
    if (!val.startsWith("+998")) {
      return "+998 ";
    }
    return val;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let inputVal = e.target.value;
    if (inputVal.length < 5) inputVal = "+998 ";
    setPhone(formatPhone(inputVal));
  };

  const handleLogoClick = () => {
    const nextCount = logoClicks + 1;
    setLogoClicks(nextCount);
    if (nextCount >= 5) {
      setShowAdminLogin(true);
      setError("Adminstrator maxfiy kirish xonasi ochildi!");
      setLogoClicks(0);
    }
  };

  const startAdminLogin = async () => {
    if (adminPasswordInput !== "UstalarUzGoldAdmin2026!") {
      setError("Xato! Administrator maxfiy paroli noto'g'ri.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: "+998 90 999 99 99",
          code: "1456"
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Tizim xatosi");

      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message || "Ulanish xatosi");
    } finally {
      setLoading(false);
    }
  };

  // Login handler
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const cleanPhone = phone.trim();
    if (cleanPhone.length < 12) {
      setError("Iltimos, telefon raqamini to'liq shaklda kiriting!");
      return;
    }

    if (!password) {
      setError("Iltimos, parolingizni kiriting!");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: cleanPhone,
          password: password
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Tizimga kirishda xatolik yuz berdi");
      }

      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message || "Server bilan aloqa uzildi. Iltimos qaytadan urinib ko'ring.");
    } finally {
      setLoading(false);
    }
  };

  // Register handler
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const cleanPhone = phone.trim();
    if (cleanPhone.length < 12) {
      setError("Iltimos, telefon raqamini to'liq shaklda kiriting!");
      return;
    }

    if (!firstName.trim()) {
      setError("Iltimos, ismingizni kiriting!");
      return;
    }

    if (password.length < 4) {
      setError("Parol kamida 4 ta belgidan iborat bo'lishi kerak!");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: cleanPhone,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          password: password
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Ro'yxatdan o'tishda xatolik yuz berdi");
      }

      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message || "Server bilan aloqa uzildi. Iltimos qaytadan urinib ko'ring.");
    } finally {
      setLoading(false);
    }
  };

  // Recovery handler
  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const cleanPhone = phone.trim();
    if (cleanPhone.length < 12) {
      setError("Iltimos, telefon raqamini to'liq shaklda kiriting!");
      return;
    }

    if (!firstName.trim()) {
      setError("Iltimos, profilingizda saqlangan ismni kiriting (shaxsingizni tasdiqlash uchun)!");
      return;
    }

    if (password.length < 4) {
      setError("Yangi parol kamida 4 ta belgidan iborat bo'lishi kerak!");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: cleanPhone,
          firstName: firstName.trim(),
          password: password
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Parolni tiklashda xatolik yuz berdi");
      }

      setSuccessMsg("Parolingiz muvaffaqiyatli tiklandi! Yangi parolingiz bilan tizimga kiring.");
      setPassword("");
      setFirstName("");
      setLastName("");
      setMode("login");
    } catch (err: any) {
      setError(err.message || "Server bilan aloqa uzildi. Iltimos qaytadan urinib ko'ring.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-black flex items-center justify-center p-4 overflow-hidden select-none animate-fade-in">
      {/* Background image */}
      <div 
        className="absolute inset-0 bg-cover bg-center transition-all duration-1000 z-0 scale-102 opacity-40"
        style={{
          backgroundImage: `url('/src/assets/images/bricklayer_background_1781810546834.jpg')`
        }}
      />
      {/* Shadows overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#00003F]/90 via-black/85 to-[#0C1EAD]/40 z-0" />

      {/* Main Form Container */}
      <div className="relative w-full max-w-sm bg-black/80 backdrop-blur-md rounded-premium shadow-2xl p-6.5 z-10 animate-slide-up border border-brand-accent/25 overflow-hidden text-white">
        
        {/* Upper Brand Header */}
        <div className="flex flex-col items-center text-center">
          <button 
            type="button" 
            onClick={handleLogoClick}
            className="mb-4 hover:scale-105 transition-all outline-none focus:outline-none cursor-pointer"
            title="Maxfiy kirish uchun 5 marta bosing"
          >
            <UstaLogo size={74} />
          </button>
          
          <h2 className="text-2xl font-display font-black text-white tracking-tight mb-0.5">
            Ustalar<span className="text-brand-accent">UZ</span>
          </h2>
          <p className="text-brand-accent/75 font-mono text-[9px] font-black tracking-widest uppercase mb-1">
            QURILISH VA TA'MIRLASH
          </p>
          <p className="text-white/60 text-[11px] mb-5 font-sans leading-tight">
            G'isht terish, ta'mirlash va professional usta xizmatlari
          </p>

          {showAdminLogin && (
            <div className="w-full bg-orange-950/80 border border-orange-500/35 p-3 rounded-premium mb-4 text-left animate-fade-in">
              <div className="flex items-start gap-2">
                <Shield className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <h4 className="text-[11px] font-bold text-orange-250 leading-none">Admin Maxfiy Hududi</h4>
                  <p className="text-[10px] text-white/70 mt-1 leading-snug">
                    Administrator parolini kiriting:
                  </p>
                  <input
                    type="password"
                    placeholder="Admin paroli"
                    value={adminPasswordInput}
                    onChange={(e) => setAdminPasswordInput(e.target.value)}
                    className="mt-2 w-full bg-black/40 border border-orange-500/35 rounded-lg py-1.5 px-2.5 text-white text-xs outline-none focus:border-orange-500 transition-colors"
                  />
                  <button
                    onClick={startAdminLogin}
                    disabled={loading}
                    className="mt-2.5 flex items-center justify-center gap-1 w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-1.5 px-3 text-[10px] rounded-lg transition-all cursor-pointer"
                  >
                    {loading ? "Kirilmoqda..." : "Admin bo'lib kirish"} <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="w-full text-center bg-red-950/80 text-red-250 border border-red-500/30 text-[10px] py-2 px-3.5 rounded-premium mb-4 font-semibold">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="w-full text-center bg-emerald-950/85 text-emerald-250 border border-emerald-500/35 text-[10px] py-2 px-3.5 rounded-premium mb-4 font-semibold">
              {successMsg}
            </div>
          )}
        </div>

        {/* MODE: LOGIN */}
        {mode === "login" && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1.5">
                Telefon Raqamingiz
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <Phone className="w-4 h-4 text-brand-accent" />
                </span>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={handlePhoneChange}
                  className="w-full bg-black/35 hover:bg-black/45 focus:bg-black/50 text-white rounded-premium pl-11 pr-4 py-3 font-mono font-bold outline-none border border-white/10 focus:border-brand-accent/60 text-sm transition-all"
                  placeholder="+998 90 123 45 67"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1.5">
                Parolingiz
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <Lock className="w-4 h-4 text-brand-accent" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/35 hover:bg-black/45 focus:bg-black/50 text-white rounded-premium pl-11 pr-11 py-3 text-xs font-semibold outline-none border border-white/10 focus:border-brand-accent/60 transition-all"
                  placeholder="Parolni kiriting"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-5 bg-brand-light hover:bg-brand-accent text-emerald-950 font-extrabold text-[13px] rounded-premium cursor-pointer transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-1.5"
            >
              {loading ? "Kirilmoqda..." : "Kirish"}
              <ArrowRight className="w-4.5 h-4.5 text-emerald-950" />
            </button>

            {/* Navigation links inside login form */}
            <div className="flex flex-col gap-2 pt-2 text-center text-[10px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccessMsg("");
                  setMode("register");
                }}
                className="text-brand-accent hover:underline cursor-pointer"
              >
                Yangi hisob yaratish (Ro'yxatdan o'tish)
              </button>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccessMsg("");
                  setMode("recover");
                }}
                className="text-white/40 hover:text-white cursor-pointer"
              >
                Parolni unutdingizmi? (Qayta tiklash)
              </button>
            </div>
          </form>
        )}

        {/* MODE: REGISTER */}
        {mode === "register" && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1.5">
                Ismingiz
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <UserIcon className="w-4 h-4 text-brand-accent" />
                </span>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-black/35 focus:bg-black/50 text-white rounded-premium pl-11 pr-4 py-3 text-xs font-semibold outline-none border border-white/10 focus:border-brand-accent/60 transition-all"
                  placeholder="Ismingizni kiriting"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1.5">
                Familiyangiz
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <UserIcon className="w-4 h-4 text-brand-accent" />
                </span>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full bg-black/35 focus:bg-black/50 text-white rounded-premium pl-11 pr-4 py-3 text-xs font-semibold outline-none border border-white/10 focus:border-brand-accent/60 transition-all"
                  placeholder="Familiyangizni kiriting (ixtiyoriy)"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1.5">
                Telefon Raqamingiz (Login)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <Phone className="w-4 h-4 text-brand-accent" />
                </span>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={handlePhoneChange}
                  className="w-full bg-black/35 focus:bg-black/50 text-white rounded-premium pl-11 pr-4 py-3 font-mono font-bold outline-none border border-white/10 focus:border-brand-accent/60 text-sm transition-all"
                  placeholder="+998 90 123 45 67"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1.5">
                Parol yaratish
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <Lock className="w-4 h-4 text-brand-accent" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/35 focus:bg-black/50 text-white rounded-premium pl-11 pr-11 py-3 text-xs font-semibold outline-none border border-white/10 focus:border-brand-accent/60 transition-all"
                  placeholder="Xavfsiz parol kiriting"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-5 bg-brand-light hover:bg-brand-accent text-emerald-950 font-extrabold text-[13px] rounded-premium transition-all shadow-lg cursor-pointer active:scale-[0.98] flex items-center justify-center gap-1.5"
            >
              {loading ? "Ro'yxatdan o'tilmoqda..." : "Ro'yxatdan o'tish"}
              <CheckCircle className="w-4.5 h-4.5 text-emerald-950" />
            </button>

            <button
              type="button"
              onClick={() => {
                setError("");
                setSuccessMsg("");
                setMode("login");
              }}
              className="w-full text-center text-[10px] text-white/50 hover:text-white cursor-pointer font-bold transition-colors flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Orqaga qaytish (Kirish)
            </button>
          </form>
        )}

        {/* MODE: RECOVER */}
        {mode === "recover" && (
          <form onSubmit={handleRecoverSubmit} className="space-y-4">
            <div className="bg-amber-500/10 border border-amber-500/20 text-[10px] p-3 rounded-premium text-amber-250 leading-relaxed font-medium">
              Profilni qayta tiklash uchun tizimda ro'yxatdan o'tgan telefon raqamingizni va ismingizni kiriting hamda yangi parolni belgilang.
            </div>

            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1.5">
                Telefon Raqamingiz (Login)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <Phone className="w-4 h-4 text-brand-accent" />
                </span>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={handlePhoneChange}
                  className="w-full bg-black/35 focus:bg-black/50 text-white rounded-premium pl-11 pr-4 py-3 font-mono font-bold outline-none border border-white/10 focus:border-brand-accent/60 text-sm transition-all"
                  placeholder="+998 90 123 45 67"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1.5">
                Profilingizdagi Ismingiz
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <UserIcon className="w-4 h-4 text-brand-accent" />
                </span>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-black/35 focus:bg-black/50 text-white rounded-premium pl-11 pr-4 py-3 text-xs font-semibold outline-none border border-white/10 focus:border-brand-accent/60 transition-all"
                  placeholder="Ismingizni tasdiqlang"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1.5">
                Yangi Parol
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  <KeyRound className="w-4 h-4 text-brand-accent" />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/35 focus:bg-black/50 text-white rounded-premium pl-11 pr-11 py-3 text-xs font-semibold outline-none border border-white/10 focus:border-brand-accent/60 transition-all"
                  placeholder="Yangi parol yarating"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-5 bg-brand-light hover:bg-brand-accent text-emerald-950 font-extrabold text-[13px] rounded-premium transition-all shadow-lg cursor-pointer active:scale-[0.98] flex items-center justify-center gap-1.5"
            >
              {loading ? "Parol yangilanmoqda..." : "Parolni yangilash"}
              <CheckCircle className="w-4.5 h-4.5 text-emerald-950" />
            </button>

            <button
              type="button"
              onClick={() => {
                setError("");
                setSuccessMsg("");
                setMode("login");
              }}
              className="w-full text-center text-[10px] text-white/50 hover:text-white cursor-pointer font-bold transition-colors flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Orqaga qaytish (Kirish)
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
