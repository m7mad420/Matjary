import React from 'react';
import { Shield, Users, Store, DollarSign, Activity, AlertTriangle } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-950 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl">
            <Shield size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg">Matjary Platform Admin Console</h1>
            <p className="text-xs text-slate-400">الإشراف المركزي على المتاجر والاشتراكات</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs bg-emerald-950 text-emerald-400 border border-emerald-800 px-3 py-1 rounded-full font-mono">
            ● Production Cluster: Healthy
          </span>
          <div className="text-xs font-mono bg-slate-800 px-3 py-1 rounded-md text-slate-300">
            SuperAdmin (2FA Active)
          </div>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold">إجمالي المتاجر</span>
              <Store size={18} className="text-indigo-400" />
            </div>
            <p className="text-2xl font-bold">1,248</p>
            <span className="text-xs text-emerald-400 font-medium">+84 متجر هذا الأسبوع</span>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold">الإيراد الشهري المتكرر (MRR)</span>
              <DollarSign size={18} className="text-emerald-400" />
            </div>
            <p className="text-2xl font-bold">485,200 ج.م</p>
            <span className="text-xs text-emerald-400 font-medium">معدل تحويل تجريبي 18.2%</span>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold">حجم المبيعات المنفذة (GMV)</span>
              <Activity size={18} className="text-blue-400" />
            </div>
            <p className="text-2xl font-bold">14.2M ج.م</p>
            <span className="text-xs text-blue-400 font-medium">خلال آخر 30 يوماً</span>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold">رسائل واتساب المنفذة</span>
              <Users size={18} className="text-teal-400" />
            </div>
            <p className="text-2xl font-bold">245,800</p>
            <span className="text-xs text-teal-400 font-medium">98.9% تسليم ناجح</span>
          </div>
        </div>

        {/* Tenant Stores Table */}
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl overflow-hidden shadow-lg">
          <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-200">أحدث المتاجر المشتركة</h2>
            <button className="text-xs bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg text-white font-medium">
              تصفية وبحث متقدم
            </button>
          </div>
          <table className="w-full text-sm text-end">
            <thead className="bg-slate-900/60 text-slate-400 text-xs">
              <tr>
                <th className="px-5 py-3 text-start">اسم المتجر / الرابط</th>
                <th className="px-5 py-3 text-start">المالك</th>
                <th className="px-5 py-3 text-start">الباقة</th>
                <th className="px-5 py-3 text-start">الحالة</th>
                <th className="px-5 py-3 text-start">تاريخ الإنشاء</th>
                <th className="px-5 py-3 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              <tr className="hover:bg-slate-700/20">
                <td className="px-5 py-3 font-medium">
                  <div>متجر الأناقة للأزياء</div>
                  <span className="text-xs text-indigo-400">anaka.matjary.com</span>
                </td>
                <td className="px-5 py-3 text-slate-300">أحمد محمود (+201012345678)</td>
                <td className="px-5 py-3"><span className="bg-indigo-900/60 text-indigo-300 px-2 py-0.5 rounded text-xs">Growth</span></td>
                <td className="px-5 py-3"><span className="text-emerald-400 text-xs font-semibold">نشط</span></td>
                <td className="px-5 py-3 text-slate-400 text-xs">منذ 3 أيام</td>
                <td className="px-5 py-3 text-center">
                  <button className="text-xs text-indigo-400 hover:underline">إدارة ⚙️</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

