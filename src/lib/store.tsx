import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { BADGES, LEVELS, QUESTIONS, arNum } from "../data/content";

/* ============================================================
   المخزن المركزي — Offline-first عبر localStorage
   ============================================================ */

export type SessionMode = "practice" | "exam" | "mistakes" | "srs" | "battle" | "custom";
export type HistoryEntry = { ts: number; ch: string | null; mode: SessionMode; correct: number; total: number };
export type SrsCard = { ease: number; interval: number; due: number; reps: number; lapses: number };
export type Highlight = { id: string; quote: string; note?: string };
export type LessonNote = { highlights: Highlight[]; text: string; updatedAt: number };
export type ToastMsg = { id: number; title: string; desc?: string; kind: "gold" | "brand" | "coral" | "ink" };

export type AppState = {
  name: string;
  dark: boolean;
  lowData: boolean;
  points: number;
  streakCount: number;
  streakBest: number;
  streakLast: string;
  history: HistoryEntry[];
  wrong: string[];
  srs: Record<string, SrsCard>;
  notes: Record<string, LessonNote>;
  badges: string[];
  cardsReviewed: number;
  cardsToday: { date: string; n: number };
  battlesWon: number;
  battlesPlayed: number;
  mapsViewed: string[];
  lastMapDay: string;
  dayLog: Record<string, number>;
  totalWrongEver: number;
  mistakesCleared: boolean;
};

const DEFAULT_STATE: AppState = {
  name: "البطل",
  dark: true,
  lowData: false,
  points: 0,
  streakCount: 0,
  streakBest: 0,
  streakLast: "",
  history: [],
  wrong: [],
  srs: {},
  notes: {},
  badges: [],
  cardsReviewed: 0,
  cardsToday: { date: todayStr(), n: 0 },
  battlesWon: 0,
  battlesPlayed: 0,
  mapsViewed: [],
  lastMapDay: "",
  dayLog: {},
  totalWrongEver: 0,
  mistakesCleared: false,
};

const KEY = "moltaka-state-v1";

export function todayStr(offset = 0): string {
  const d = new Date(Date.now() + offset * 864e5);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATE;
    return { ...DEFAULT_STATE, ...JSON.parse(raw) } as AppState;
  } catch {
    return DEFAULT_STATE;
  }
}

type SessionInput = {
  mode: SessionMode;
  ch: string | null;
  correct: number;
  total: number;
  wrongIds: string[];
  correctIds: string[];
};

type Ctx = {
  s: AppState;
  toasts: ToastMsg[];
  push: (t: Omit<ToastMsg, "id">) => void;
  dismiss: (id: number) => void;
  setName: (n: string) => void;
  toggleDark: () => void;
  toggleLowData: () => void;
  addPoints: (n: number, reason?: string) => void;
  recordSession: (r: SessionInput) => void;
  gradeSrs: (qId: string, grade: 0 | 1 | 2 | 3) => void;
  dueCards: () => SrsCard[];
  reviewFlashcard: (key: string, grade: "again" | "ok" | "easy") => void;
  saveLessonNote: (lessonId: string, note: LessonNote) => void;
  markMapViewed: (ch: string) => void;
  registerBattle: (won: boolean) => void;
  weekPoints: () => number;
  levelInfo: () => { idx: number; title: string; pct: number; nextTitle: string; nextAt: number; curAt: number };
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
}

function gradeCard(prev: SrsCard | undefined, grade: 0 | 1 | 2 | 3): SrsCard {
  const c = prev ?? { ease: 2.5, interval: 0, due: 0, reps: 0, lapses: 0 };
  let { ease, interval, reps, lapses } = c;
  const now = Date.now();
  let due: number;
  if (grade === 0) {
    reps = 0;
    lapses += 1;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
    due = now + 10 * 60 * 1000;
  } else if (grade === 1) {
    interval = Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(1.3, ease - 0.15);
    reps += 1;
    due = now + interval * 864e5;
  } else if (grade === 2) {
    interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(interval * ease);
    reps += 1;
    due = now + interval * 864e5;
  } else {
    interval = reps === 0 ? 3 : Math.round(interval * ease * 1.2);
    ease = Math.min(3, ease + 0.1);
    reps += 1;
    due = now + interval * 864e5;
  }
  return { ease, interval, due, reps, lapses };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<AppState>(load);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const idRef = useRef(1);
  const sRef = useRef(s);
  sRef.current = s;

  /* حفظ محلي فوري */
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* ignore */
    }
  }, [s]);

  /* الثيم والوضع الخفيف */
  useEffect(() => {
    document.documentElement.classList.toggle("dark", s.dark);
    document.documentElement.classList.toggle("low-data", s.lowData);
  }, [s.dark, s.lowData]);

  const push = (t: Omit<ToastMsg, "id">) => {
    const id = idRef.current++;
    setToasts((p) => [...p.slice(-3), { ...t, id }]);
    window.setTimeout(() => setToasts((p) => p.filter((x) => x.id !== id)), 4200);
  };
  const dismiss = (id: number) => setToasts((p) => p.filter((x) => x.id !== id));

  /* شعلة اليوم — تُحسب مرة واحدة عند التحميل */
  const streakRan = useRef(false);
  useEffect(() => {
    if (streakRan.current) return;
    streakRan.current = true;
    const st = sRef.current;
    const t = todayStr();
    if (st.streakLast === t) return;
    const yesterday = todayStr(-1);
    const count = st.streakLast === yesterday ? st.streakCount + 1 : 1;
    const next: AppState = {
      ...st,
      streakLast: t,
      streakCount: count,
      streakBest: Math.max(st.streakBest, count),
    };
    withPoints(next, 20, (n2) => {
      setS(n2);
      push({
        kind: "gold",
        title: count === 1 ? "بدأت شعلة اليوم" : `شعلة اليوم: ${arNum(count)} يوم متتالٍ`,
        desc: "مكافأة المواظبة: +٢٠ نقطة — عُد غدًا لتكبير السلسلة",
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function withPoints(st: AppState, n: number, done: (n2: AppState) => void) {
    const t = todayStr();
    const next: AppState = {
      ...st,
      points: st.points + n,
      dayLog: { ...st.dayLog, [t]: (st.dayLog[t] ?? 0) + n },
    };
    done(checkBadges(next));
  }

  function checkBadges(st: AppState): AppState {
    const earned: string[] = [];
    const has = (id: string) => st.badges.includes(id);
    const week = weekPointsOf(st);
    const cond: Record<string, boolean> = {
      first_quiz: st.history.length >= 1,
      perfect: st.history.some((h) => h.total >= 5 && h.correct === h.total),
      streak3: st.streakBest >= 3,
      streak7: st.streakBest >= 7,
      points500: st.points >= 500,
      points1500: st.points >= 1500,
      cards30: st.cardsReviewed >= 30,
      battle_win: st.battlesWon >= 1,
      explorer: st.mapsViewed.length >= 4,
      exam_pass: st.history.some((h) => h.mode === "exam" && h.total > 0 && h.correct / h.total >= 0.8),
      mistakes_clear: st.mistakesCleared,
    };
    let bonus = 0;
    for (const b of BADGES) {
      if (!has(b.id) && cond[b.id]) {
        earned.push(b.id);
        bonus += b.bonus;
      }
    }
    if (earned.length === 0) return st;
    const next: AppState = { ...st, badges: [...st.badges, ...earned] };
    if (bonus > 0) {
      next.points += bonus;
      const t = todayStr();
      next.dayLog = { ...next.dayLog, [t]: (next.dayLog[t] ?? 0) + bonus };
    }
    for (const id of earned) {
      const b = BADGES.find((x) => x.id === id)!;
      window.setTimeout(
        () => push({ kind: "brand", title: `وسام جديد: ${b.title}`, desc: `${b.desc} — مكافأة +${arNum(b.bonus)} نقطة` }),
        600
      );
    }
    return next;
  }

  const setName = (n: string) => setS((p) => ({ ...p, name: n.trim() || "البطل" }));
  const toggleDark = () => setS((p) => ({ ...p, dark: !p.dark }));
  const toggleLowData = () => {
    const v = !sRef.current.lowData;
    setS((p) => ({ ...p, lowData: v }));
    push({
      kind: "ink",
      title: v ? "وضع البيانات المنخفض مفعّل" : "وضع البيانات المنخفض متوقف",
      desc: v ? "تم إيقاف الصور والحركات لتوفير الباقة وتسريع التحميل" : "عاد كل شيء بجودته الكاملة",
    });
  };

  const addPoints = (n: number, reason?: string) => {
    withPoints(sRef.current, n, setS);
    if (reason) push({ kind: "gold", title: `+${arNum(n)} نقطة`, desc: reason });
  };

  const gradeSrs = (qId: string, grade: 0 | 1 | 2 | 3) => {
    setS((p) => ({ ...p, srs: { ...p.srs, [qId]: gradeCard(p.srs[qId], grade) } }));
  };

  const recordSession = (r: SessionInput) => {
    const st = sRef.current;
    let wrong = [...st.wrong];
    for (const id of r.correctIds) wrong = wrong.filter((w) => w !== id);
    for (const id of r.wrongIds) if (!wrong.includes(id)) wrong.push(id);
    const wasMany = st.totalWrongEver + r.wrongIds.length >= 5;
    const mistakesCleared = st.mistakesCleared || (wasMany && wrong.length === 0);

    let pts = 0;
    if (r.mode === "practice" || r.mode === "custom") {
      pts = r.correct * 10 + (r.total >= 5 && r.correct === r.total ? 25 : 0);
    } else if (r.mode === "exam") {
      pts = r.correct * 15 + (r.total > 0 && r.correct / r.total >= 0.8 ? 50 : 0);
    } else if (r.mode === "mistakes") {
      pts = r.correct * 12;
    } else {
      pts = r.correct * 8;
    }

    const srs = { ...st.srs };
    for (const id of r.wrongIds) srs[id] = gradeCard(srs[id], 0);
    for (const id of r.correctIds) srs[id] = gradeCard(srs[id], 2);

    const next: AppState = {
      ...st,
      history: [
        ...st.history,
        { ts: Date.now(), ch: r.ch, mode: r.mode, correct: r.correct, total: r.total },
      ],
      wrong,
      srs,
      totalWrongEver: st.totalWrongEver + r.wrongIds.length,
      mistakesCleared,
    };
    withPoints(next, pts, setS);
    if (pts > 0)
      push({
        kind: "gold",
        title: `+${arNum(pts)} نقطة`,
        desc: r.correct === r.total ? "نتيجة كاملة! مكافأة الإتقان" : `أصبت ${arNum(r.correct)} من ${arNum(r.total)}`,
      });
  };

  const reviewFlashcard = (key: string, grade: "again" | "ok" | "easy") => {
    const st = sRef.current;
    const t = todayStr();
    const g = grade === "again" ? 0 : grade === "ok" ? 2 : 3;
    const pts = grade === "again" ? 0 : grade === "ok" ? 5 : 10;
    const next: AppState = {
      ...st,
      cardsReviewed: st.cardsReviewed + 1,
      cardsToday: st.cardsToday.date === t ? { ...st.cardsToday, n: st.cardsToday.n + 1 } : { date: t, n: 1 },
      srs: { ...st.srs, [key]: gradeCard(st.srs[key], g) },
    };
    withPoints(next, pts, setS);
    if (pts > 0) push({ kind: "gold", title: `+${arNum(pts)} نقطة`, desc: grade === "easy" ? "إجابة سريعة وإتقان واضح" : "بطاقة تمت مراجعتها" });
  };

  const saveLessonNote = (lessonId: string, note: LessonNote) =>
    setS((p) => ({ ...p, notes: { ...p.notes, [lessonId]: note } }));

  const markMapViewed = (ch: string) => {
    const st = sRef.current;
    if (st.mapsViewed.includes(ch)) {
      setS((p) => ({ ...p, lastMapDay: todayStr() }));
      return;
    }
    setS(checkBadges({ ...st, mapsViewed: [...st.mapsViewed, ch], lastMapDay: todayStr() }));
  };

  const registerBattle = (won: boolean) => {
    const st = sRef.current;
    const next: AppState = {
      ...st,
      battlesPlayed: st.battlesPlayed + 1,
      battlesWon: st.battlesWon + (won ? 1 : 0),
    };
    withPoints(next, won ? 40 : 15, (n2) => {
      setS(checkBadges(n2));
      push({ kind: won ? "brand" : "ink", title: won ? "فوز مستحق! +٤٠ نقطة" : "مشاركة شجاعة +١٥ نقطة", desc: won ? "دخلت سجل أبطال الحلبة" : "الخسارة جولة… والمذاكرة جولات" });
    });
  };

  function weekPointsOf(st: AppState): number {
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += st.dayLog[todayStr(-i)] ?? 0;
    return sum;
  }
  const weekPoints = () => weekPointsOf(sRef.current);

  const levelInfo = () => {
    let idx = 0;
    for (let i = 0; i < LEVELS.length; i++) if (s.points >= LEVELS[i].min) idx = i;
    const cur = LEVELS[idx];
    const nxt = LEVELS[idx + 1];
    const pct = nxt ? Math.min(100, Math.round(((s.points - cur.min) / (nxt.min - cur.min)) * 100)) : 100;
    return { idx, title: cur.title, pct, nextTitle: nxt?.title ?? "القمة", nextAt: nxt?.min ?? cur.min, curAt: cur.min };
  };

  const dueCards = () => {
    const now = Date.now();
    const ids = new Set(QUESTIONS.map((q) => q.id));
    return Object.entries(s.srs)
      .filter(([k, c]) => ids.has(k) && c.due <= now)
      .map(([, c]) => c);
  };

  const value: Ctx = {
    s, toasts, push, dismiss, setName, toggleDark, toggleLowData, addPoints,
    recordSession, gradeSrs, dueCards, reviewFlashcard, saveLessonNote,
    markMapViewed, registerBattle, weekPoints, levelInfo,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
