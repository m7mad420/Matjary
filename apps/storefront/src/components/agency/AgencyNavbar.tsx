'use client';

import React, { useState } from 'react';
import Link from 'next/link';

interface AgencyNavbarProps {
  isAr: boolean;
  onToggleLocale: () => void;
  onOpenModal: () => void;
}

export function AgencyNavbar({ isAr, onToggleLocale, onOpenModal }: AgencyNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '#services', labelAr: 'الخدمات', labelEn: 'Services' },
    { href: '#showcase', labelAr: 'المعرض التفاعلي', labelEn: 'Interactive Showcase' },
    { href: '#pricing', labelAr: 'الباقات والأسعار', labelEn: 'Pricing' },
    { href: '#calculator', labelAr: 'حاسبة التكلفة', labelEn: 'Estimator' },
    { href: '#portfolio', labelAr: 'أعمالنا', labelEn: 'Portfolio' },
    { href: '#faq', labelAr: 'الأسئلة الشائعة', labelEn: 'FAQ' },
  ];

  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-[#07090e]/80 backdrop-blur-xl border-b border-white/10 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/agency" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-emerald-400 p-[1.5px] shadow-[0_0_20px_rgba(168,85,247,0.4)] group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-[#090d16] rounded-2xl flex items-center justify-center text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-emerald-400">
              ⚡
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-tight text-white group-hover:text-violet-300 transition-colors">
                MATJARY
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-gradient-to-r from-violet-500/20 to-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                STUDIO
              </span>
            </div>
            <div className="text-[10px] text-slate-400 tracking-wider">
              {isAr ? 'استوديو هندسة وتصميم المتاجر' : 'E-Commerce Engineering & Design'}
            </div>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-xs font-semibold text-slate-300 hover:text-white transition-colors hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]"
            >
              {isAr ? link.labelAr : link.labelEn}
            </a>
          ))}
        </nav>

        {/* Actions: Language Toggle + Start CTA */}
        <div className="hidden sm:flex items-center gap-3">
          {/* Language Switcher */}
          <button
            type="button"
            onClick={onToggleLocale}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <span>🌐</span>
            <span>{isAr ? 'English' : 'العربية'}</span>
          </button>

          {/* WhatsApp Direct Line */}
          <a
            href="https://wa.me/201141903057"
            target="_blank"
            rel="noopener noreferrer"
            className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 hover:bg-emerald-500/20 transition-colors"
            title="WhatsApp"
          >
            💬
          </a>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={onOpenModal}
            className="relative group overflow-hidden px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-emerald-500 text-white font-extrabold text-xs shadow-[0_0_25px_rgba(168,85,247,0.4)] transition-all duration-300 hover:shadow-[0_0_35px_rgba(16,185,129,0.5)] hover:scale-105 active:scale-95"
          >
            <span className="relative z-10 flex items-center gap-1.5">
              <span>✨</span>
              <span>{isAr ? 'ابدأ مشروعك الآن' : 'Start Your Project'}</span>
            </span>
          </button>
        </div>

        {/* Mobile Menu Button */}
        <div className="flex sm:hidden items-center gap-2">
          <button
            type="button"
            onClick={onToggleLocale}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200"
          >
            {isAr ? 'EN' : 'عربي'}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300"
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden bg-[#0a0e1a] border-b border-white/10 p-4 space-y-3">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-slate-300 hover:text-white py-1.5"
            >
              {isAr ? link.labelAr : link.labelEn}
            </a>
          ))}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenModal();
              }}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-emerald-500 text-white font-bold text-xs text-center"
            >
              {isAr ? 'ابدأ مشروعك الآن ✨' : 'Start Your Project ✨'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

