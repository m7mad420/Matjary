'use client';

import React from 'react';
import Link from 'next/link';

interface AgencyFooterProps {
  isAr: boolean;
  onOpenModal: () => void;
}

export function AgencyFooter({ isAr, onOpenModal }: AgencyFooterProps) {
  return (
    <footer className="relative z-10 bg-[#05070c] border-t border-white/10 pt-16 pb-12 text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 to-emerald-400 p-[1.5px]">
                <div className="w-full h-full bg-[#090d16] rounded-2xl flex items-center justify-center text-lg text-emerald-400">
                  ⚡
                </div>
              </div>
              <div>
                <span className="text-xl font-black text-white">MATJARY STUDIO</span>
                <span className="ml-2 rtl:ml-0 rtl:mr-2 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  AGENCY
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              {isAr
                ? 'الذراع البرمجي والتصميمي الرسمي لمنظومة متجري. نبتكر متاجر إلكترونية ثلاثية الأبعاد فائقة السرعة، مصممة خصيصاً لتحقيق أعلى معدلات التحويل والمبيعات في السوق المصري والخليج.'
                : 'The official bespoke design & engineering agency of the Matjary ecosystem. We engineer ultra-fast 3D e-commerce experiences optimized for explosive conversion rates in Egypt and the MENA region.'}
            </p>

            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://wa.me/201141903057"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold hover:bg-emerald-500/20 transition-colors flex items-center gap-2"
              >
                <span>💬 WhatsApp Hotline:</span>
                <span dir="ltr">+20 114 190 3057</span>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              {isAr ? 'الخدمات المتخصصة' : 'Specialized Services'}
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <a href="#services" className="hover:text-violet-400 transition-colors">
                  {isAr ? 'تصميم متاجر 3D مخصصة' : 'Custom 3D Store Design'}
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-violet-400 transition-colors">
                  {isAr ? 'ربط إنستاباي والمحافظ' : 'InstaPay & Wallet Integrations'}
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-violet-400 transition-colors">
                  {isAr ? 'ربط شحن بوسطة الآلي' : 'Bosta Courier Automation'}
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-violet-400 transition-colors">
                  {isAr ? 'تسريع المتجر الفائق (Sub-Second)' : 'Sub-Second Speed Boost'}
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-violet-400 transition-colors">
                  {isAr ? 'مضاعفة التحويل وسلات الشراء' : 'Conversion Rate Optimization'}
                </a>
              </li>
            </ul>
          </div>

          {/* Ecosystem Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              {isAr ? 'منظومة متجري' : 'Matjary Ecosystem'}
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/platform" className="hover:text-emerald-400 transition-colors">
                  {isAr ? 'منصة متجري (SaaS Platform)' : 'Matjary SaaS Platform'}
                </Link>
              </li>
              <li>
                <a
                  href="https://matjary-dashboard.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-400 transition-colors"
                >
                  {isAr ? 'لوحة تحكم التاجر' : 'Merchant Dashboard'}
                </a>
              </li>
              <li>
                <a href="#pricing" className="hover:text-emerald-400 transition-colors">
                  {isAr ? 'باقات الاشتراك والأسعار' : 'Pricing & Packages'}
                </a>
              </li>
              <li>
                <a href="#calculator" className="hover:text-emerald-400 transition-colors">
                  {isAr ? 'حاسبة تكلفة المتاجر' : 'Project Cost Calculator'}
                </a>
              </li>
            </ul>
          </div>

          {/* Trust Guarantees */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              {isAr ? 'ضمانات الاستوديو' : 'Agency Guarantees'}
            </h4>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5">
                <div className="font-bold text-white mb-0.5">⚡ 0% Platform Fees</div>
                <div className="text-[11px] text-slate-500">
                  {isAr ? 'بدون أي عمولات على مبيعات متجرك' : 'Zero commission on your store orders'}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5">
                <div className="font-bold text-white mb-0.5">🛡️ 30-Day Warranty</div>
                <div className="text-[11px] text-slate-500">
                  {isAr ? 'دعم فني وصيانة برمجية شاملة مجاناً' : 'Complete free post-launch support & fixes'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div>
            © {new Date().getFullYear()} Matjary Studio (استوديو متجري). All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <span className="text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Available for New Projects</span>
            </span>
            <button
              onClick={onOpenModal}
              className="text-violet-400 hover:text-violet-300 font-semibold"
            >
              {isAr ? 'طلب استشارة' : 'Book Consultation'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
