import React, { useState, useEffect } from "react";
import { MessageCircle, Search, Trash, Phone, Send, ExternalLink, Calendar, Grid, MessageSquare, Mail } from "lucide-react";

interface ChatChannel {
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
}

interface ChatsTabProps {
  currentUserId: string;
  onOpenChat: (orderId: string) => void;
}

export default function ChatsTab({ currentUserId, onOpenChat }: ChatsTabProps) {
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchSummary = async () => {
    try {
      const res = await fetch("/api/chats-summary", {
        headers: { "x-user-id": currentUserId }
      });
      const data = await res.json();
      if (res.ok) {
        setChannels(data.channels || []);
      }
    } catch (err) {
      console.error("Suhbatlar ro'yxatini olishda xatolik:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    const interval = setInterval(fetchSummary, 4500); // poll conversation summaries
    return () => clearInterval(interval);
  }, [currentUserId]);

  const filteredChannels = channels.filter(c =>
    c.counterpartyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.orderTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTime = (isoString: string) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" });
    }
    return date.toLocaleDateString("uz-UZ", { day: "numeric", month: "short" });
  };

  return (
    <div className="py-2.5 w-full max-w-xl md:max-w-none mx-auto px-1 animate-fade-in select-none">
      
      {/* Search through messages */}
      <div className="relative mb-4 bg-white ring-1 ring-slate-100 shadow-sm rounded-premium flex items-center pr-3 pl-3 py-1.5 focus-within:ring-1.5 focus-within:ring-brand-dark/20 transition-all">
        <Search className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Suhbatdosh yoki xabarni qidirish..."
          className="flex-1 bg-transparent border-none focus:outline-none text-[11px] text-slate-800 font-medium py-1 placeholder-slate-400"
        />
      </div>

      {loading && channels.length === 0 ? (
        <div className="flex justify-center py-10">
          <div className="w-6 h-6 border-3 border-brand-accent/20 border-t-brand-dark rounded-full animate-spin" />
        </div>
      ) : filteredChannels.length === 0 ? (
        <div className="bg-white rounded-premium p-8 text-center border border-slate-50 shadow-sm">
          <MessageCircle className="w-10 h-10 text-slate-350 mx-auto mb-2" />
          <h4 className="text-xs font-bold text-slate-600 mb-1">Mavjud suhbatlar topilmadi</h4>
          <p className="text-[10px] text-slate-400">Sizda hali hech bir usta yoki mijoz bilan faol suhbatlar yo'q.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredChannels.map((c) => {
            const isMeLastSender = c.lastSenderId === currentUserId;
            
            return (
              <div
                key={c.orderId}
                onClick={() => onOpenChat(c.orderId)}
                className="bg-white hover:bg-slate-50/50 p-4 rounded-premium flex items-center justify-between border border-slate-100/70 shadow-xs cursor-pointer transition-all duration-200 animate-fade-in relative overflow-hidden"
              >
                {/* Visual Accent for Unreads */}
                {c.unreadCount > 0 && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-light" />
                )}

                <div className="flex items-center gap-3 w-full min-w-0">
                  {/* Rounded Initial Avatar */}
                  <div className="w-11 h-11 bg-brand-bg hover:brightness-95 flex-shrink-0 rounded-full flex items-center justify-center font-black text-brand-dark text-xs border border-slate-100 relative shadow-inner uppercase">
                    {c.counterpartyName.charAt(0)}
                    <span className="absolute -bottom-0.5 -right-0.5 bg-emerald-500 text-white p-0.5 rounded-full border border-white">
                      <MessageSquare className="w-2.5 h-2.5" />
                    </span>
                  </div>

                  {/* Message Details */}
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <h4 className="font-display font-medium text-[12.5px] text-slate-800 truncate leading-tight">
                        {c.counterpartyName}
                      </h4>
                      <span className="text-[9px] text-slate-400 font-medium shrink-0">
                        {formatTime(c.timestamp)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                      <span className="bg-emerald-50 text-brand-dark font-extrabold text-[8px] px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                        {c.orderTitle}
                      </span>
                      {c.status === "new" && (
                        <span className="bg-amber-50 text-amber-700 font-extrabold text-[8px] px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                          Kutilmoqda
                        </span>
                      )}
                      {c.status === "in_progress" && (
                        <span className="bg-sky-50 text-sky-700 font-extrabold text-[8px] px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                          Jarayonda
                        </span>
                      )}
                      {c.status === "completed" && (
                        <span className="bg-[#EEF6F3] text-brand-dark font-extrabold text-[8px] px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                          Tugallangan
                        </span>
                      )}
                      {c.status === "rejected" && (
                        <span className="bg-red-50 text-red-700 font-extrabold text-[8px] px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                          Rad etilgan
                        </span>
                      )}
                    </div>

                    <p className={`text-[10.5px] truncate max-w-full leading-tight ${
                      c.unreadCount > 0 ? "font-extrabold text-slate-900 animate-pulse" : "text-slate-450"
                    }`}>
                      {isMeLastSender ? (
                        <span className="text-brand-dark font-bold mr-1">Siz:</span>
                      ) : null}
                      {c.lastMessage}
                    </p>
                  </div>
                </div>

                {/* Quick native action buttons on right side of chat row */}
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  <a
                    href={`tel:${c.counterpartyPhone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500 hover:text-brand-dark flex items-center justify-center outline-none shrink-0"
                    title="Telefon qilish"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`sms:${c.counterpartyPhone}?body=Assalomu%20alaykum!%20Sizga%20UstalarUZ%20chati%20orqali%20bog'lanmoqdaman.`}
                    onClick={(e) => e.stopPropagation()}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500 hover:text-brand-dark flex items-center justify-center outline-none shrink-0"
                    title="SMS yozish"
                  >
                    <Mail className="w-3.5 h-3.5" />
                  </a>

                  {/* Unread Message Badge */}
                  {c.unreadCount > 0 && (
                    <span className="w-5 h-5 bg-brand-light text-brand-dark text-[10px] font-black rounded-full flex items-center justify-center shadow-sm select-none border border-white shrink-0">
                      {c.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
