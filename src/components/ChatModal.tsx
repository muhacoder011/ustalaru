import React, { useState, useEffect, useRef } from "react";
import { 
  Send, Image as ImageIcon, Check, CheckCheck, X, 
  MapPin, Clock, ShieldAlert, ArrowLeft, Paperclip, Phone, Mail,
  Calendar, AlertCircle, ClipboardList, Lock
} from "lucide-react";
import { ChatMessage, User, Order } from "../types";

interface ChatModalProps {
  orderId: string;
  currentUserId: string;
  onClose: () => void;
}

export default function ChatModal({
  orderId,
  currentUserId,
  onClose
}: ChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [counterparty, setCounterparty] = useState<User | null>(null);
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Formalize states
  const [order, setOrder] = useState<Order | null>(null);
  const [showFormalizeForm, setShowFormalizeForm] = useState(false);
  const [formalizeDesc, setFormalizeDesc] = useState("");
  const [formalizeAddress, setFormalizeAddress] = useState("");
  const [formalizeDate, setFormalizeDate] = useState("");
  const [formalizeImage, setFormalizeImage] = useState<string | null>(null);
  const [formalizeLoading, setFormalizeLoading] = useState(false);
  const [formalizeError, setFormalizeError] = useState("");

  const formalizeFileInputRef = useRef<HTMLInputElement>(null);

  // Poll server for active chat messages
  const fetchMessagesAndPartner = async () => {
    try {
      const res = await fetch(`/api/chats/${orderId}`, {
        headers: { "x-user-id": currentUserId }
      });
      const data = await res.json();
      if (res.ok) {
        setMessages(data.messages || []);
        if (data.counterparty) {
          setCounterparty(data.counterparty);
        }
        if (data.order) {
          setOrder(data.order);
        }
      }
    } catch (err) {
      console.error("Failed to load chat messages", err);
    }
  };

  const handleFormalizeImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const reader = new FileReader();
      reader.onload = () => {
        setFormalizeImage(reader.result as string);
      };
      reader.readAsDataURL(files[0]);
    }
  };

  const handleFormalizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formalizeDesc.trim() || !formalizeAddress.trim() || !formalizeDate) {
      setFormalizeError("Iltimos, barcha maydonlarni to'ldiring!");
      return;
    }

    setFormalizeLoading(true);
    setFormalizeError("");
    try {
      const res = await fetch(`/api/orders/${orderId}/formalize`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUserId
        },
        body: JSON.stringify({
          description: formalizeDesc.trim(),
          address: formalizeAddress.trim(),
          bookingDate: formalizeDate,
          image: formalizeImage || undefined
        })
      });

      const data = await res.json();
      if (res.ok) {
        setShowFormalizeForm(false);
        setFormalizeDesc("");
        setFormalizeAddress("");
        setFormalizeDate("");
        setFormalizeImage(null);
        fetchMessagesAndPartner();
      } else {
        setFormalizeError(data.error || "Rasmiylashtirishda xatolik yuz berdi");
      }
    } catch (err) {
      setFormalizeError("Server bilan aloqa uzildi!");
    } finally {
      setFormalizeLoading(false);
    }
  };

  useEffect(() => {
    fetchMessagesAndPartner();

    // Setup active polling every 2 seconds to simulate direct Socket.io link
    const timer = setInterval(() => {
      fetchMessagesAndPartner();
    }, 2000);

    return () => clearInterval(timer);
  }, [orderId, currentUserId]);

  useEffect(() => {
    // Scroll to bottom when messages list updates
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Convert uploaded image to Base64
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const reader = new FileReader();
      reader.onload = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(files[0]);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !image) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/chats/${orderId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUserId
        },
        body: JSON.stringify({
          message: text.trim(),
          image: image || undefined
        })
      });

      if (res.ok) {
        setText("");
        setImage(null);
        fetchMessagesAndPartner(); // immediate refresh
      }
    } catch (err) {
      console.error("Message send failure", err);
    } finally {
      setLoading(false);
    }
  };

  const formatMessageTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit", hour12: false });
    } catch (e) {
      return "";
    }
  };

  return (
    <div className="fixed inset-0 z-120 bg-slate-100 flex flex-col justify-between overflow-hidden animate-fade-in md:py-4 md:px-2 md:bg-brand-dark/40 md:backdrop-blur-sm">
      <div className="w-full max-w-lg mx-auto bg-white flex flex-col h-full md:rounded-premium md:shadow-2xl overflow-hidden">
        
        {/* Upper Contact Detail Bar - styled like classic Telegram Blue header */}
        <div className="bg-[#5085b4] text-white px-4 py-3 flex items-center justify-between shadow-sm shrink-0 select-none">
          <div className="flex items-center gap-2.5">
            {/* Back Arrow button */}
            <button 
              onClick={onClose}
              className="p-1.5 hover:bg-white/15 rounded-full transition-colors outline-none cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>

            {/* Avatar info with Telegram look */}
            <div className="relative shrink-0">
              <div className="w-9 h-9 bg-white/20 text-white rounded-full flex items-center justify-center font-bold text-xs uppercase border border-white/10 leading-none">
                {counterparty ? `${counterparty.firstName.charAt(0)}${counterparty.lastName.charAt(0)}` : "U"}
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-[#5085b4] rounded-full" />
            </div>

            <div className="space-y-0.5">
              <h4 className="font-sans font-bold text-sm leading-none text-white truncate max-w-[140px] sm:max-w-[180px]">
                {counterparty ? `${counterparty.firstName} ${counterparty.lastName}` : "UstalarUZ foydalanuvchisi"}
              </h4>
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-300 rounded-full inline-block animate-pulse" />
                <span className="text-[10px] text-emerald-100 font-medium tracking-wide">online • UstalarUZ chat</span>
              </div>
            </div>
          </div>

          {/* Native communication tools in header */}
          <div className="flex items-center gap-1">
            {counterparty && (
              <>
                <a 
                  href={`tel:${counterparty.phone}`}
                  className="p-2 hover:bg-white/15 rounded-full transition-colors text-white flex items-center justify-center outline-none"
                  title="Telefon qilish"
                >
                  <Phone className="w-4.5 h-4.5" />
                </a>
                <a 
                  href={`sms:${counterparty.phone}?body=Assalomu%20alaykum!%20Sizga%20UstalarUZ%20chati%20orqali%20bog'lanmoqdaman.`}
                  className="p-2 hover:bg-white/15 rounded-full transition-colors text-white flex items-center justify-center outline-none"
                  title="SMS yozish"
                >
                  <Mail className="w-4.5 h-4.5" />
                </a>
              </>
            )}
            <button
              onClick={onClose}
              className="text-xs text-white/80 hover:text-white font-medium px-2 py-1 hover:bg-white/10 rounded transition-colors"
            >
              Yopish
            </button>
          </div>
        </div>

        {/* Formalization Warning Banner */}
        {order && !order.isFormalized && order.customerId === currentUserId && (
          <div className="bg-[#fff9e6] border-b border-amber-100/70 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 animate-fade-in select-none">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-left">
                <span className="text-xs font-bold text-amber-800 block">Buyurtma hali rasmiylashtirilmagan!</span>
                <span className="text-[11px] text-amber-600/90 block leading-relaxed font-medium">
                  Usta bilan narx va boshqa tafsilotlarni kelishib oling, so'ngra buyurtmani rasmiy holatga o'tkazing.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowFormalizeForm(true)}
              className="py-1.5 px-3.5 bg-amber-550 hover:bg-amber-600 text-white font-extrabold text-[10px] uppercase tracking-wide rounded-lg transition-all shadow-sm shrink-0 whitespace-nowrap cursor-pointer active:scale-95 flex items-center gap-1.5"
              style={{ backgroundColor: "#d97706" }}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Rasmiylashtirish</span>
            </button>
          </div>
        )}

        {/* Dynamic Messages Body Scroll Area - Styled like Telegram chat wallpaper */}
        <div 
          className="flex-1 p-4 overflow-y-auto space-y-3.5"
          style={{
            backgroundColor: "#e7ebf0",
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%235c9ccc' fill-opacity='0.05' fill-rule='evenodd'%3E%3Cpath d='M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zM11 68c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7z'/%3E%3C/g%3E%3C/svg%3E")`
          }}
        >
          
          <div className="text-center my-1 select-none">
            <span className="bg-black/10 backdrop-blur-sm text-slate-700 rounded-full py-1 px-3 text-[10px] font-bold tracking-wide inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-slate-600" />
              <span>Platforma ichidagi xavfsiz muloqot</span>
            </span>
          </div>

          {messages.length === 0 ? (
            <div className="py-20 text-center text-slate-500 text-xs italic space-y-1">
              <p>Muloqotni boshlash uchun birinchi xabarni yozing.</p>
              <p className="text-[10px] text-slate-400">Telegram dizaynidagi tezkor UstalarUZ xabar almashish tizimi.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === currentUserId;
              return (
                <div 
                  key={msg.id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"} animate-fade-in`}
                >
                  <div 
                    className={`max-w-[78%] px-3.5 py-2 shadow-[0_1px_2.5px_rgba(0,0,0,0.06)] text-[13.5px] mb-1 leading-relaxed ${
                      isMine 
                        ? "bg-[#d9fdd3] text-slate-800 rounded-[14px] rounded-tr-[2px]" 
                        : "bg-white text-slate-800 rounded-[14px] rounded-tl-[2px]"
                    }`}
                  >
                    {/* Embedded Image Payload */}
                    {msg.image && (
                      <div className="mb-2 rounded-lg overflow-hidden border border-black/5 bg-slate-50 relative">
                        <img 
                          src={msg.image} 
                          alt="Suhbat rasmi" 
                          className="max-h-56 object-cover w-full" 
                        />
                      </div>
                    )}

                    {/* Text Message Content */}
                    {msg.message && (
                      <p className="break-words font-medium">{msg.message}</p>
                    )}

                    {/* Lower meta state line */}
                    <div className="flex items-center justify-end gap-1 mt-1 text-[9px] opacity-65 font-sans select-none text-right">
                      <span>{formatMessageTime(msg.timestamp)}</span>
                      {isMine && (
                        <span>
                          {msg.read ? (
                            <CheckCheck className="w-3.5 h-3.5 text-[#2b5278] shrink-0" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Image Attachment Preview Ribbon */}
        {image && (
          <div className="bg-white px-5 py-3 border-t border-slate-100 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <img src={image} alt="Ulanayotgan fayl" className="w-10 h-10 object-cover rounded-premium border border-brand-dark/15 shadow-inner" />
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-slate-600 uppercase block">Rasm yuklandi</span>
                <span className="text-[9px] text-slate-400 block font-mono">Bajarilayotgan ish tasviri</span>
              </div>
            </div>
            <button
              onClick={() => setImage(null)}
              className="p-1 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 text-slate-500" />
            </button>
          </div>
        )}

        {/* Input Bar Form - Styled like beautiful rounded Telegram typing pill bar */}
        <form 
          onSubmit={handleSendMessage}
          className="bg-[#f4f6fa] p-2.5 flex items-center gap-2 shrink-0 border-t border-slate-200/50"
        >
          {/* File Input and trigger */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 text-[#5085b4] hover:text-[#4373a0] hover:bg-white/60 rounded-full transition-all outline-none cursor-pointer flex items-center justify-center shrink-0"
            title="Suhbatga rasm qo'shish"
          >
            <Paperclip className="w-5.5 h-5.5" />
          </button>

          {/* Typing field */}
          <div className="flex-grow relative flex items-center bg-white rounded-full border border-slate-200 focus-within:border-[#5085b4]/55 px-4.5 py-2 transition-colors">
            <input
              type="text"
              required={!image}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Xabar yozing..."
              className="w-full bg-transparent text-slate-800 text-[13.5px] outline-none border-none py-0.5 placeholder-slate-400"
            />
          </div>

          {/* Send Trigger (Telegram Blue Circle) */}
          <button
            type="submit"
            disabled={loading || (!text.trim() && !image)}
            className="w-10 h-10 bg-[#5085b4] hover:bg-[#4373a0] text-white disabled:opacity-40 rounded-full flex items-center justify-center transition-colors cursor-pointer outline-none shadow-sm shrink-0"
          >
            <Send className="w-4.5 h-4.5 text-white fill-white ml-0.5" />
          </button>
        </form>

      </div>

      {showFormalizeForm && (
        <div className="fixed inset-0 z-130 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-premium shadow-2xl p-6 overflow-y-auto max-h-[90vh] animate-slide-up space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h4 className="font-display font-bold text-slate-800 text-sm flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-brand-dark" /> Buyurtmani rasmiylashtirish
              </h4>
              <button
                type="button"
                onClick={() => setShowFormalizeForm(false)}
                className="w-7 h-7 rounded-full bg-slate-150 hover:bg-slate-200 flex items-center justify-center cursor-pointer outline-none"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {formalizeError && (
              <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {formalizeError}
              </div>
            )}

            <form onSubmit={handleFormalizeSubmit} className="space-y-4 text-left">
              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                  Ish turi (Sohasi)
                </label>
                <input
                  type="text"
                  disabled
                  value={order?.category || ""}
                  className="w-full bg-slate-100 text-slate-500 text-xs font-bold rounded-xl px-4 py-3 border border-slate-200 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                  Bajarilishi kerak bo'lgan ish tavsifi
                </label>
                <textarea
                  required
                  rows={3}
                  value={formalizeDesc}
                  onChange={(e) => setFormalizeDesc(e.target.value)}
                  placeholder="Muammo nima va usta nima ish qilishi kerakligini batafsil yozing..."
                  className="w-full bg-slate-50 text-slate-800 text-xs rounded-xl p-3 border border-transparent focus:border-slate-300 focus:bg-white focus:outline-none transition-colors resize-none font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                  Manzilingiz
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                  </span>
                  <input
                    type="text"
                    required
                    value={formalizeAddress}
                    onChange={(e) => setFormalizeAddress(e.target.value)}
                    placeholder="Viloyat, shahar, ko'cha, uy raqami..."
                    className="w-full bg-slate-50 text-slate-800 text-xs rounded-xl pl-9 pr-3 py-3 border border-transparent focus:border-slate-300 focus:bg-white focus:outline-none transition-colors font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                  Kutilayotgan uchrashuv sanasi
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                  </span>
                  <input
                    type="date"
                    required
                    value={formalizeDate}
                    onChange={(e) => setFormalizeDate(e.target.value)}
                    className="w-full bg-slate-50 text-slate-800 text-xs rounded-xl pl-9 pr-3 py-3 border border-transparent focus:border-slate-300 focus:bg-white focus:outline-none transition-colors font-medium cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                  Muammo tasvirlangan rasm (Ixtiyoriy)
                </label>
                <div
                  onClick={() => formalizeFileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-xl p-4 text-center cursor-pointer transition-all"
                >
                  <input
                    type="file"
                    ref={formalizeFileInputRef}
                    onChange={handleFormalizeImageUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  {formalizeImage ? (
                    <div className="space-y-2">
                      <img src={formalizeImage} alt="Ish rasmi" className="max-h-24 mx-auto rounded-lg object-cover" />
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setFormalizeImage(null); }}
                        className="text-[10px] text-red-600 font-bold hover:underline"
                      >
                        Rasmni bekor qilish
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <ImageIcon className="w-6 h-6 text-slate-400 mx-auto" />
                      <p className="text-[10px] text-slate-500 font-semibold">Rasm tanlash uchun bosing</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFormalizeForm(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer outline-none"
                >
                  Yopish
                </button>
                <button
                  type="submit"
                  disabled={formalizeLoading}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer outline-none flex items-center justify-center gap-1.5"
                >
                  {formalizeLoading ? "Yuborilmoqda..." : "Tasdiqlash"}
                  <Check className="w-4 h-4 text-white" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
