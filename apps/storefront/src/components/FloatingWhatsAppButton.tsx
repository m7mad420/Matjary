'use client';

import React from 'react';
import { useStore } from '@/lib/store-context';

export function FloatingWhatsAppButton() {
  const { locale, storeProfile } = useStore();
  const isAr = locale === 'ar';

  if (!storeProfile.whatsappNumber) return null;

  const message = isAr ? storeProfile.whatsappGreetingAr : storeProfile.whatsappGreetingEn;
  const waHref = `https://wa.me/${storeProfile.whatsappNumber}?text=${encodeURIComponent(message)}`;

  return (
    <aside
      aria-label={isAr ? 'التواصل السريع عبر واتساب' : 'Quick WhatsApp Support'}
      className="fixed bottom-5 end-5 z-40"
    >
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          isAr
            ? `تحدث مع ${storeProfile.nameAr} عبر واتساب`
            : `Chat with ${storeProfile.nameEn} on WhatsApp`
        }
        className="flex items-center gap-2.5 min-h-[52px] min-w-[52px] px-4 py-3 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold shadow-2xl ring-4 ring-emerald-500/20 transition-transform hover:scale-105"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="w-6 h-6 shrink-0"
          aria-hidden="true"
        >
          <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.762.459 3.479 1.331 4.994L2 22l5.188-1.359a9.927 9.927 0 0 0 4.843 1.258h.004c5.515 0 9.969-4.454 9.969-9.969 0-2.664-1.037-5.168-2.92-7.051A9.907 9.907 0 0 0 12.031 2Zm5.822 14.277c-.246.693-1.434 1.326-1.988 1.409-.508.076-1.151.108-1.857-.117-.428-.136-.978-.318-1.682-.622-2.961-1.278-4.894-4.26-5.042-4.457-.148-.197-1.204-1.602-1.204-3.056 0-1.454.762-2.169 1.033-2.465.271-.296.591-.37.788-.37.197 0 .394.002.567.01.182.009.426-.069.666.508.246.592.838 2.046.912 2.194.074.148.123.321.025.518-.099.197-.148.321-.296.493-.148.173-.311.386-.444.518-.148.148-.302.308-.13.604.173.296.766 1.264 1.645 2.048 1.13 1.007 2.083 1.319 2.379 1.467.296.148.468.123.641-.074.173-.197.739-.863.936-1.159.197-.296.394-.246.666-.148.271.099 1.725.814 2.021.962.296.148.493.222.567.345.074.123.074.715-.173 1.408Z" />
        </svg>
        <span className="text-sm hidden sm:inline">
          {isAr ? 'استفسر أو اطلب عبر واتساب' : 'Chat on WhatsApp'}
        </span>
      </a>
    </aside>
  );
}
