import React, { useState, useEffect } from "react";
import { Megaphone, X, Clock, ChevronRight } from "lucide-react";
import { Announcement } from "../types";

interface AnnouncementModalProps {
  announcement: Announcement;
  onClose: () => void;
}

export default function AnnouncementModal({
  announcement,
  onClose
}: AnnouncementModalProps) {
  const [timeLeft, setTimeLeft] = useState(5);

  useEffect(() => {
    if (timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  return (
    <div className="fixed inset-0 z-150 bg-slate-900/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] md:max-h-[80vh]">
        
        {/* Header decoration */}
        <div className="bg-brand-dark p-6 text-white text-center space-y-2 shrink-0 select-none">
          <div className="mx-auto w-12 h-12 bg-white/10 rounded-full flex items-center justify-center animate-pulse">
            <Megaphone className="w-6 h-6 text-brand-accent animate-bounce" />
          </div>
          <span className="text-[10px] uppercase font-black tracking-widest text-brand-accent">
            Tizim yangiliklari / Reklama
          </span>
          <h2 className="text-lg font-black tracking-tight leading-snug">
            {announcement.title}
          </h2>
        </div>

        {/* Scrollable Content section */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-slate-700">
          {announcement.imageUrl && (
            <div className="w-full max-h-60 overflow-hidden rounded-2xl border border-slate-150 bg-slate-50 flex items-center justify-center shrink-0">
              <img 
                src={announcement.imageUrl} 
                alt={announcement.title} 
                className="max-w-full max-h-60 object-contain rounded-2xl" 
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          <div className="text-sm font-semibold leading-relaxed whitespace-pre-wrap select-text">
            {announcement.content}
          </div>
        </div>

        {/* Countdown Action footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0 flex flex-col items-center justify-center gap-3 select-none">
          {timeLeft > 0 ? (
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-500 bg-slate-100 py-2 px-4 rounded-full">
              <Clock className="w-4 h-4 text-brand-dark animate-spin" />
              <span>O'qish majburiy: {timeLeft} soniya qoldi</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-600 bg-emerald-50 py-2 px-4 rounded-full border border-emerald-100">
              <span>E'lon o'qib chiqildi</span>
            </div>
          )}

          <button
            type="button"
            disabled={timeLeft > 0}
            onClick={onClose}
            className={`w-full py-4 px-6 rounded-premium font-bold text-sm tracking-wide transition-all outline-none flex items-center justify-center gap-2 ${
              timeLeft > 0
                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                : "bg-brand-dark hover:bg-brand-dark/95 text-white cursor-pointer hover:shadow-lg hover:shadow-brand-dark/10"
            }`}
          >
            <span>O'tkazib yuborish</span>
            {timeLeft > 0 ? (
              <span className="font-mono bg-slate-300 text-slate-600 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black">
                {timeLeft}
              </span>
            ) : (
              <ChevronRight className="w-4 h-4 text-white" />
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
