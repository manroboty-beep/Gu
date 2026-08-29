import { useState } from "react";
import { AppProvider, useApp } from "./lib/store";
import { arNum } from "./data/content";
import { Icon, ToastHost, useCountUp } from "./components/ui";
import Dashboard from "./pages/Dashboard";
import Quizzes from "./pages/Quizzes";
import Maps from "./pages/Maps";
import Flashcards from "./pages/Flashcards";
import Notes from "./pages/Notes";
import Battle from "./pages/Battle";
import Analytics from "./pages/Analytics";
import Tutor from "./pages/Tutor";

const NAV = [
  { id: "home", label: "الرئيسية", icon: "home" },
  { id: "quizzes", label: "الكويزات", icon: "target" },
  { id: "maps", label: "الخرائط الذهنية", icon: "map" },
  { id: "cards", label: "البطاقات", icon: "cards" },
  { id: "notes", label: "الملاحظات", icon: "note" },
  { id: "battle", label: "التحدي", icon: "swords" },
  { id: "analytics", label: "التحليلات", icon: "chart" },
  { id: "tutor", label: "المعلم الذكي", icon: "bot" },
];

function Shell() {
  const { s, toggleDark, toggleLowData } = useApp();
  const [page, setPage] = useState("home");
  const pts = useCountUp(s.points, 600);

  const go = (p: string) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen">
      {/* طبقات الخلفية */}
      <div className="noise-overlay" />
      <div className="glow" style={{ width: 520, height: 520, top: -160, insetInlineStart: -120, background: "radial-gradient(circle, color-mix(in srgb, var(--brand) 26%, transparent), transparent 65%)" }} />
      <div className="glow" style={{ width: 460, height: 460, bottom: -140, insetInlineEnd: -100, background: "radial-gradient(circle, color-mix(in srgb, var(--gold) 18%, transparent), transparent 65%)" }} />

      {/* ===== الشريط الجانبي (ديسكتوب) ===== */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-60 flex-col border-e border-line bg-surface/75 backdrop-blur-xl md:flex">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-line">
          <img src="/images/icon.svg" alt="شعار الملتقى" className="h-11 w-11 rounded-xl shadow-card" />
          <div>
            <p className="font-display text-base font-extrabold leading-tight">ملتقى طلاب الثانوي</p>
            <p className="text-[10px] font-bold text-gold-deep">فيزياء ٣ ثانوي • ذاكر بذكاء</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 font-display text-[15px] font-bold transition-all ${
                page === n.id ? "bg-brand text-white shadow-card" : "text-mut hover:bg-surface2 hover:text-ink hover:translate-x-[-3px]"
              }`}
            >
              <Icon name={n.icon} size={19} className={page === n.id ? "" : "transition-transform group-hover:scale-110"} />
              {n.label}
              {n.id === "quizzes" && s.wrong.length > 0 && (
                <span className={`ms-auto grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-extrabold ${page === n.id ? "bg-white/25" : "bg-coral text-white"}`}>
                  {arNum(s.wrong.length)}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="border-t border-line p-4">
          <div className="rounded-xl border border-dashed border-brand/40 bg-brand-soft/40 p-3">
            <p className="flex items-center gap-2 font-display text-sm font-bold text-brand">
              <Icon name="wifi" size={16} /> يعمل بدون إنترنت
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-mut">
              ثبّته كتطبيق: من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية». تقدمك محفوظ على جهازك دائمًا.
            </p>
          </div>
        </div>
      </aside>

      {/* ===== المحتوى ===== */}
      <div className="relative z-10 md:ps-60">
        {/* الشريط العلوي */}
        <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-xl">
          <div className="flex items-center gap-2 px-4 md:px-8 py-3">
            <img src="/images/icon.svg" alt="" className="h-9 w-9 rounded-lg md:hidden" />
            <div className="md:hidden">
              <p className="font-display text-sm font-extrabold leading-none">ملتقى الطلاب</p>
              <p className="text-[9px] font-bold text-gold-deep mt-0.5">فيزياء ٣ ثانوي</p>
            </div>
            <h1 className="hidden md:block font-display text-xl font-extrabold">
              {NAV.find((n) => n.id === page)?.label}
            </h1>
            <div className="ms-auto flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-coral/40 bg-coral-soft px-3 py-1.5 font-display text-sm font-extrabold text-coral" title="سلسلة الأيام المتتالية">
                <Icon name="flame" size={16} className={s.streakCount > 0 ? "anim-flicker" : ""} />
                {arNum(s.streakCount)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft px-3 py-1.5 font-display text-sm font-extrabold text-gold-deep" title="نقاطك">
                <Icon name="coins" size={16} />
                {arNum(pts)}
              </span>
              <button
                onClick={toggleLowData}
                title="وضع البيانات المنخفض — يوفر الباقة ويوقف الصور والحركات"
                className={`grid h-9 w-9 place-items-center rounded-full border transition-all hover:-translate-y-0.5 ${s.lowData ? "border-brand bg-brand-soft text-brand" : "border-line text-mut hover:text-ink"}`}
              >
                <Icon name="feather" size={17} />
              </button>
              <button
                onClick={toggleDark}
                title={s.dark ? "الوضع النهاري" : "الوضع الليلي"}
                className="grid h-9 w-9 place-items-center rounded-full border border-line text-mut transition-all hover:-translate-y-0.5 hover:text-gold"
              >
                <Icon name={s.dark ? "sun" : "moon"} size={17} />
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 md:px-8 py-6 md:py-8 pb-28 md:pb-12 max-w-6xl mx-auto">
          {page === "home" && <Dashboard go={go} />}
          {page === "quizzes" && <Quizzes />}
          {page === "maps" && <Maps />}
          {page === "cards" && <Flashcards />}
          {page === "notes" && <Notes />}
          {page === "battle" && <Battle />}
          {page === "analytics" && <Analytics go={go} />}
          {page === "tutor" && <Tutor />}
        </main>

        <footer className="px-4 md:px-8 pb-28 md:pb-8 max-w-6xl mx-auto">
          <p className="rounded-xl border border-line bg-surface/60 px-4 py-3 text-center text-[11px] text-mut">
            ملتقى طلاب الثانوي — كل تقدمك ونقاطك محفوظة محليًا على جهازك (Offline First) • صُنع بحب لطلاب ٣ ثانوي
          </p>
        </footer>
      </div>

      {/* ===== شريط التنقل السفلي (موبايل) ===== */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 backdrop-blur-xl md:hidden">
        <div className="flex overflow-x-auto px-1 py-1.5" style={{ scrollbarWidth: "none" }}>
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              className={`flex min-w-[4.4rem] flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 transition-all ${page === n.id ? "text-brand" : "text-mut"}`}
            >
              <span className={`grid h-8 w-12 place-items-center rounded-xl transition-all ${page === n.id ? "bg-brand-soft" : ""}`}>
                <Icon name={n.icon} size={19} />
              </span>
              <span className="text-[9.5px] font-bold whitespace-nowrap">{n.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <ToastHost />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
