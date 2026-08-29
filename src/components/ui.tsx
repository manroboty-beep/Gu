import { useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "../lib/store";

/* ============================================================
   عناصر واجهة مشتركة + أيقونات SVG مرسومة يدويًا
   ============================================================ */

const PATHS: Record<string, ReactNode> = {
  home: <><path d="M3.5 10.5 12 3.5l8.5 7" /><path d="M5.5 9.5V20h13V9.5" /><path d="M9.5 20v-5h5v5" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.8" fill="currentColor" /></>,
  map: <><circle cx="6" cy="5" r="2.3" /><circle cx="18" cy="7" r="2.3" /><circle cx="12" cy="18" r="2.3" /><path d="M7.8 6.4 10.8 16M16.4 8.6l-3.2 7.5M8.3 5.4l7.4 1.3" /></>,
  cards: <><rect x="3.5" y="6.5" width="12" height="14" rx="2" /><path d="M8.5 3.5h10a2 2 0 0 1 2 2V17" /><path d="M6.5 11h6M6.5 14.5h4" /></>,
  note: <><path d="M5 4.5h14v15H5z" /><path d="M8 9h8M8 12.5h8M8 16h5" /><path d="M15.5 19.5 19 16" /></>,
  swords: <><path d="M4 4l7 7M4 4v3M4 4h3" /><path d="M20 4l-7 7M20 4v3M20 4h-3" /><path d="M6.5 17.5 4 20M17.5 17.5 20 20" /><path d="M9 15l-3.5 1.5L4 20l1.5 1.5" transform="translate(4.5 -4.5) scale(0.85)" /><path d="M11 13l2 2M13 13l-2 2" /></>,
  chart: <><path d="M4 20V4" /><path d="M4 20h16" /><rect x="7" y="12" width="3" height="6" rx="0.6" /><rect x="12" y="8" width="3" height="10" rx="0.6" /><rect x="17" y="5" width="3" height="13" rx="0.6" /></>,
  bot: <><rect x="5" y="8" width="14" height="10" rx="3" /><path d="M12 8V4.5M12 4.5h.01" /><circle cx="12" cy="4" r="1.3" /><circle cx="9.2" cy="12.5" r="1" fill="currentColor" /><circle cx="14.8" cy="12.5" r="1" fill="currentColor" /><path d="M9.5 15.5c1.5 1 3.5 1 5 0" /></>,
  flame: <><path d="M12 3.5c1 2.5 4 4 4 8a4.5 4.5 0 0 1-9 0c0-1.6.7-2.9 1.6-4 .3 1 .8 1.7 1.7 2.2C10 7 10.7 5 12 3.5Z" /><path d="M12 20.5a7 7 0 0 1-7-7c0-2.8 1.3-4.9 2.6-6.6" opacity="0" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 5.5H4.5A3.5 3.5 0 0 0 8 9M16 5.5h3.5A3.5 3.5 0 0 1 16 9" /><path d="M12 13v3.5M8.5 20.5h7M10 16.5h4l.8 4H9.2z" /></>,
  bolt: <><path d="M13 3 5.5 13.5h5L10.5 21l8-10.5h-5z" /></>,
  coins: <><ellipse cx="12" cy="6.5" rx="6.5" ry="3" /><path d="M5.5 6.5v5c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3v-5" /><path d="M5.5 11.5v5c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3v-5" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
  moon: <><path d="M20 13.5A8 8 0 0 1 10.5 4 8 8 0 1 0 20 13.5Z" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19" /></>,
  feather: <><path d="M19.5 4.5c-6 0-12 4.5-13.5 11L4.5 20" /><path d="M19.5 4.5c0 6-4.5 12-11 13.5" /><path d="M9 13h6" /></>,
  download: <><path d="M12 3.5v11M7.5 10 12 14.5 16.5 10" /><path d="M4.5 16.5v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" /></>,
  check: <><path d="m4.5 12.5 5 5 10-11" /></>,
  x: <><path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" /></>,
  chevron: <><path d="m6 9 6 6 6-6" /></>,
  star: <><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" /></>,
  timer: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9.5v4l2.5 1.5M9.5 3h5M12 3v3" /></>,
  brain: <><path d="M12 5.5a3.2 3.2 0 0 0-6.3.9A3.4 3.4 0 0 0 4.5 12c0 1 .3 1.8.9 2.5A3.6 3.6 0 0 0 12 17.5" /><path d="M12 5.5a3.2 3.2 0 0 1 6.3.9 3.4 3.4 0 0 1 1.2 5.6 3.4 3.4 0 0 1-.9 2.5A3.6 3.6 0 0 1 12 17.5" /><path d="M12 5.5v12" /></>,
  flag: <><path d="M5.5 21V4" /><path d="M5.5 4.5c4-2.3 8 2.3 13 0V13c-5 2.3-9-2.3-13 0" /></>,
  gem: <><path d="m12 3.5 5 4-5 13-5-13z" /><path d="M7 7.5 4.5 10 12 20.5 19.5 10 17 7.5" /><path d="M4.5 10h15" /></>,
  broom: <><path d="m19.5 4.5-8 8" /><path d="M11.5 12.5 6 14l-2 6 6-2 1.5-5.5Z" /><path d="M4 20l3.5-3.5" /></>,
  clipboard: <><rect x="5.5" y="5" width="13" height="16" rx="2" /><path d="M9 5V3.5h6V5" /><path d="M9 10.5h6M9 14h6M9 17.5h3.5" /></>,
  magnet: <><path d="M6 4v7a6 6 0 0 0 12 0V4" /><path d="M6 4h4v7a2 2 0 0 0 4 0V4h4" /><path d="M6 8h4M14 8h4" /></>,
  wave: <><path d="M3 12c2.5 0 2.5-6 5-6s2.5 12 5 12 2.5-12 5-12 2 6 3 6" /></>,
  sine: <><path d="M3 12c3-8 6-8 9 0s6 8 9 0" /></>,
  send: <><path d="M20 4 4 10.5l6 2.5 2.5 6z" /><path d="M20 4 10 13" /></>,
  user: <><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" /></>,
  edit: <><path d="m14.5 5.5 4 4L8 20H4v-4z" /><path d="m12.5 7.5 4 4" /></>,
  trash: <><path d="M5 6.5h14M9.5 6V4h5v2M6.5 6.5 7.5 20h9l1-13.5" /><path d="M10 10.5v6M14 10.5v6" /></>,
  refresh: <><path d="M20 12a8 8 0 1 1-2.3-5.6" /><path d="M20 3.5v4.2h-4.2" /></>,
  medal: <><circle cx="12" cy="9" r="5.5" /><path d="m8.5 13.5-2 7 5.5-3 5.5 3-2-7" /><path d="m12 6.2.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2L9.1 8.3l2-.3z" /></>,
  book: <><path d="M12 6.5C10 5 7.5 4.5 4.5 5v14c3-.5 5.5 0 7.5 1.5 2-1.5 4.5-2 7.5-1.5V5c-3-.5-5.5 0-7.5 1.5Z" /><path d="M12 6.5v14" /></>,
  play: <><path d="M7 4.5v15l12-7.5z" /></>,
  back: <><path d="M14.5 5.5 8 12l6.5 6.5" /></>,
  eye: <><path d="M3 12s3.5-6.5 9-6.5S21 12 21 12s-3.5 6.5-9 6.5S3 12 3 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
  eyeoff: <><path d="M4 4l16 16" /><path d="M9.9 5.9A9.5 9.5 0 0 1 12 5.5c5.5 0 9 6.5 9 6.5a17 17 0 0 1-3.3 4M6.6 6.8A16.6 16.6 0 0 0 3 12s3.5 6.5 9 6.5c1.6 0 3-.5 4.2-1.3" /></>,
  wifi: <><path d="M3 9.5a13 13 0 0 1 18 0M6.5 13a8.5 8.5 0 0 1 11 0M9.8 16.3a4 4 0 0 1 4.4 0" /><circle cx="12" cy="19" r="1.1" fill="currentColor" /></>,
};

export function Icon({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {PATHS[name] ?? PATHS.star}
    </svg>
  );
}

/* ---------- ظهور عند التمرير ---------- */
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ob = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("is-in"), ob.unobserve(e.target))),
      { threshold: 0.12 }
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/* ---------- عدّاد أرقام متحرك ---------- */
export function useCountUp(target: number, dur = 700): number {
  const [v, setV] = useState(0);
  const fromRef = useRef(0);
  useEffect(() => {
    const from = fromRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      fromRef.current = target;
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, dur]);
  return v;
}

/* ---------- شريط تقدم ---------- */
export function ProgressBar({ value, color, className = "" }: { value: number; color?: string; className?: string }) {
  return (
    <div className={`h-2 rounded-full bg-surface2 overflow-hidden ${className}`}>
      <div
        className="h-full rounded-full anim-bar transition-all duration-700"
        style={{ width: `${Math.max(3, Math.min(100, value))}%`, background: color ?? "linear-gradient(270deg, var(--brand), var(--gold))" }}
      />
    </div>
  );
}

/* ---------- دائرة المستوى ---------- */
export function LevelRing({ pct, size = 92 }: { pct: number; size?: number }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface2)" strokeWidth="8" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="url(#ringGrad)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.22,1,0.36,1)" }}
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--brand)" />
            <stop offset="1" stopColor="var(--gold)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display font-bold text-xl leading-none">
          {String(pct).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d])}٪
        </span>
      </div>
    </div>
  );
}

/* ---------- مودال ---------- */
export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative anim-pop w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-xl border border-line bg-surface shadow-card max-h-[85vh] overflow-y-auto`}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-mut hover:bg-surface2 hover:text-ink transition-colors" aria-label="إغلاق">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------- التوستات ---------- */
export function ToastHost() {
  const { toasts, dismiss } = useApp();
  const palette: Record<string, string> = {
    gold: "border-gold/50 text-gold",
    brand: "border-brand/50 text-brand",
    coral: "border-coral/50 text-coral",
    ink: "border-line text-mut",
  };
  const icons: Record<string, string> = { gold: "coins", brand: "medal", coral: "x", ink: "wifi" };
  return (
    <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[90] flex w-[min(92vw,380px)] flex-col gap-2">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismiss(t.id)}
          className={`anim-toast flex items-start gap-3 rounded-xl border bg-surface/95 backdrop-blur px-4 py-3 text-start shadow-card ${palette[t.kind]}`}
        >
          <span className="mt-0.5"><Icon name={icons[t.kind]} size={20} /></span>
          <span className="flex-1">
            <span className="block font-display text-sm font-bold text-ink">{t.title}</span>
            {t.desc && <span className="block text-xs text-mut mt-0.5">{t.desc}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

/* ---------- ترويسة قسم ---------- */
export function SectionHead({ kicker, title, icon, iconBg }: { kicker: string; title: string; icon: string; iconBg?: string }) {
  return (
    <div className="flex items-center gap-3.5">
      <span
        className="grid h-12 w-12 place-items-center rounded-xl border border-line shadow-card"
        style={{ background: iconBg ?? "var(--brand-soft)", color: iconBg ? "#fff" : "var(--brand)" }}
      >
        <Icon name={icon} size={24} />
      </span>
      <div>
        <p className="text-xs font-semibold text-gold-deep tracking-wide">{kicker}</p>
        <h2 className="font-display text-2xl md:text-3xl font-bold leading-tight">{title}</h2>
      </div>
    </div>
  );
}

/* ---------- زر خيار الكويز ---------- */
export function OptionBtn({
  label, state, onClick, disabled,
}: {
  label: string;
  state: "idle" | "correct" | "wrong" | "dim";
  onClick?: () => void;
  disabled?: boolean;
}) {
  const cls: Record<string, string> = {
    idle: "border-line hover:border-brand/60 hover:bg-brand-soft/40 hover:-translate-y-0.5",
    correct: "border-brand bg-brand-soft text-ink anim-ring",
    wrong: "border-coral bg-coral-soft text-ink anim-shake",
    dim: "border-line opacity-45",
  };
  const marks: Record<string, ReactNode> = {
    correct: <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-white"><Icon name="check" size={14} /></span>,
    wrong: <span className="grid h-6 w-6 place-items-center rounded-full bg-coral text-white"><Icon name="x" size={14} /></span>,
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center justify-between gap-3 rounded-xl border-2 bg-surface px-4 py-3.5 text-start transition-all duration-200 ${cls[state]} ${disabled && state === "idle" ? "cursor-default" : ""}`}
    >
      <span className="text-[15px] leading-relaxed">{label}</span>
      {marks[state] ?? <span className="h-6 w-6 rounded-full border-2 border-line" />}
    </button>
  );
}

/* ---------- حالة فارغة ---------- */
export function Empty({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line py-10 px-6 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface2 text-mut mb-3">
        <Icon name={icon} size={26} />
      </span>
      <p className="font-display font-bold text-lg">{title}</p>
      <p className="text-sm text-mut mt-1 max-w-xs leading-relaxed">{desc}</p>
    </div>
  );
}
