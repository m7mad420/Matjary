import React, { useState } from 'react';
import { Home, Package, ShoppingBag, PlusCircle, Settings, MessageCircle, Bell } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'orders' | 'products' | 'settings'>('home');

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-0">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-40 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg">
            م
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight">متجر الأناقة</h1>
            <p className="text-xs text-slate-500">anaka.matjary.com</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="relative p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200">
            <Bell size={20} />
            <span className="absolute top-1 end-1 w-2 h-2 rounded-full bg-red-500"></span>
          </button>
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs border border-emerald-300">
            أح
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 p-4 max-w-5xl mx-auto w-full">
        {/* Onboarding Checklist Banner */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-4 rounded-2xl shadow-md mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold bg-white/20 px-2.5 py-0.5 rounded-full">
              قائمة إطلاق المتجر
            </span>
            <span className="text-xs font-semibold">3 من 5 مكتملة</span>
          </div>
          <h2 className="text-lg font-bold mb-1">أكمل إعداد متجرك لبدء استقبال الطلبات</h2>
          <div className="w-full bg-white/30 rounded-full h-2 mb-3">
            <div className="bg-white h-2 rounded-full w-3/5"></div>
          </div>
          <div className="flex items-center gap-2">
            <button className="bg-white text-emerald-800 text-xs font-bold px-3 py-1.5 rounded-lg shadow hover:bg-slate-100">
              متابعة الخطوات
            </button>
            <a
              href="https://anaka.matjary.com"
              target="_blank"
              rel="noreferrer"
              className="text-white text-xs underline px-2"
            >
              معاينة المتجر ↗
            </a>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">مبيعات اليوم</span>
            <p className="text-xl font-extrabold text-slate-900 mt-1">2,450 ج.م</p>
            <span className="text-[11px] text-emerald-600 font-bold">↑ +14% عن الأمس</span>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">الطلبات الجديدة</span>
            <p className="text-xl font-extrabold text-slate-900 mt-1">5 طلبات</p>
            <span className="text-[11px] text-amber-600 font-bold">3 بانتظار التأكيد</span>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">المنتجات النشطة</span>
            <p className="text-xl font-extrabold text-slate-900 mt-1">24 منتج</p>
            <span className="text-[11px] text-slate-400">2 مخزون منخفض</span>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs text-slate-500 font-medium">معدل تأكيد واتساب</span>
            <p className="text-xl font-extrabold text-emerald-600 mt-1">92%</p>
            <span className="text-[11px] text-emerald-600">COD Verified</span>
          </div>
        </div>

        {/* Recent Orders List */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-slate-900">أحدث طلبات الزبائن</h3>
            <button className="text-xs font-bold text-emerald-600 hover:underline">عرض كل الطلبات</button>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">#1042</span>
                  <span className="text-xs text-slate-600">سارة أحمد • القاهرة (المعادي)</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-1 text-[11px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-md">
                    <MessageCircle size={12} /> قيد التأكيد عبر واتساب
                  </span>
                  <span className="text-xs text-slate-500">منذ 15 دقيقة</span>
                </div>
              </div>
              <div className="text-end">
                <span className="font-bold text-sm text-slate-900">450 ج.م</span>
                <span className="block text-[11px] text-slate-500">COD</span>
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">#1041</span>
                  <span className="text-xs text-slate-600">محمد محمود • الجيزة (الدقي)</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md">
                    تم التأكيد والشحن (بوسطة)
                  </span>
                  <span className="text-xs text-slate-500">منذ ساعتين</span>
                </div>
              </div>
              <div className="text-end">
                <span className="font-bold text-sm text-slate-900">890 ج.م</span>
                <span className="block text-[11px] text-emerald-600 font-medium">بطاقة مدفوعة</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Mobile Sticky Bottom Navigation (360px viewport optimized) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-2 py-2 flex items-center justify-around z-50 shadow-lg">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-lg text-xs font-semibold ${
            activeTab === 'home' ? 'text-emerald-600' : 'text-slate-500'
          }`}
        >
          <Home size={20} />
          <span>الرئيسية</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-lg text-xs font-semibold ${
            activeTab === 'orders' ? 'text-emerald-600' : 'text-slate-500'
          }`}
        >
          <Package size={20} />
          <span>الطلبات</span>
        </button>

        {/* Quick Add Button */}
        <button className="flex flex-col items-center -mt-5 bg-emerald-600 text-white p-3 rounded-full shadow-xl hover:bg-emerald-700 active:scale-95 transition">
          <PlusCircle size={26} />
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-lg text-xs font-semibold ${
            activeTab === 'products' ? 'text-emerald-600' : 'text-slate-500'
          }`}
        >
          <ShoppingBag size={20} />
          <span>المنتجات</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-lg text-xs font-semibold ${
            activeTab === 'settings' ? 'text-emerald-600' : 'text-slate-500'
          }`}
        >
          <Settings size={20} />
          <span>الإعدادات</span>
        </button>
      </nav>
    </div>
  );
}

