import Link from 'next/link';

export default function StorefrontHomePage() {
  return (
    <main className="flex flex-col min-h-screen">
      {/* Announcement Bar */}
      <div className="bg-emerald-600 text-white text-xs md:text-sm py-2 px-4 text-center font-medium">
        🎉 شحن مجاني لجميع محافظات مصر للطلبات فوق 500 جنيه | الدفع عند الاستلام متاح!
      </div>

      {/* Header */}
      <header className="border-b bg-white px-4 md:px-8 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold text-xl shadow-md">
            م
          </div>
          <div>
            <h1 className="font-bold text-lg md:text-xl text-slate-900 leading-tight">متجر الأناقة</h1>
            <p className="text-xs text-slate-500">أزياء وملابس قطنية مصرية 100%</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="https://wa.me/201012345678"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-[#25D366] text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-emerald-700 transition"
          >
            <span>واتساب</span>
          </a>
          <button className="bg-slate-100 p-2 rounded-lg text-slate-700 hover:bg-slate-200">
            🛒 (0)
          </button>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-emerald-50 to-white py-12 px-4 text-center">
        <span className="inline-block bg-emerald-100 text-emerald-800 text-xs px-3 py-1 rounded-full font-bold mb-3">
          كولكشن خريف / شتاء 2026
        </span>
        <h2 className="text-3xl md:text-5xl font-extrabold text-slate-900 mb-4 max-w-2xl mx-auto leading-tight">
          تسوق أحدث التشكيلات بأفضل الأسعار وبجودة مضمونة
        </h2>
        <p className="text-slate-600 max-w-lg mx-auto mb-6 text-sm md:text-base">
          منتجات راقية مصنعة بأعلى مواصفات، والتوصيل متاح حتى باب منزلك مع إمكانية المعاينة قبل الاستلام.
        </p>
        <button className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition">
          تصفح المنتجات الآن
        </button>
      </section>

      {/* Floating WhatsApp CTA */}
      <aside className="fixed bottom-6 end-6 z-50">
        <a
          href="https://wa.me/201012345678?text=مرحباً،%20أود%20الاستفسار%20عن%20المنتجات"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 bg-[#25D366] hover:bg-[#20ba5a] text-white px-4 py-3 rounded-full shadow-2xl transition-transform hover:scale-105"
        >
          <span className="text-2xl">💬</span>
          <span className="font-bold text-sm hidden sm:inline">تواصل عبر واتساب</span>
        </a>
      </aside>

      {/* Footer */}
      <footer className="mt-auto border-t bg-white py-6 text-center text-xs text-slate-500">
        <p>© 2026 متجر الأناقة. جميع الحقوق محفوظة.</p>
        <p className="mt-1">
          مشغل بواسطة <span className="font-bold text-emerald-600">منصة متجري (Matjary)</span>
        </p>
      </footer>
    </main>
  );
}

