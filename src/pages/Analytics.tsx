import { useMemo, useState } from "react";
import { arNum, CHAPTERS, PEERS } from "../data/content";
import { todayStr, useApp } from "../lib/store";
import { Icon, ProgressBar, Reveal, SectionHead } from "../components/ui";

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function Analytics({ go }: { go: (p: string) => void }) {
  const { s, weekPoints, dueCards } = useApp();
  const [tab, setTab] = useState<"report" | "board">("report");
  const [range, setRange] = useState<"week" | "term">("week");

  const perChapter = useMemo(
    () =>
      CHAPTERS.map((ch) => {
        const hs = s.history.filter((h) => h.ch === ch.id);
        const attempts = hs.reduce((a, h) => a + h.total, 0);
        const correct = hs.reduce((a, h) => a + h.correct, 0);
        const acc = attempts ? Math.round((correct / attempts) * 100) : null;
        return { ch, attempts, correct, acc };
      }),
    [s.history]
  );

  const totalAttempts = s.history.reduce((a, h) => a + h.total, 0);
  const totalCorrect = s.history.reduce((a, h) => a + h.correct, 0);
  const acc = totalAttempts ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  const activity = Array.from({ length: 10 }, (_, i) => {
    const off = i - 9;
    const key = todayStr(off);
    const qs = s.history.filter((h) => dayKey(h.ts) === key).reduce((a, h) => a + h.total, 0);
    return { key, qs, off };
  });
  const maxQs = Math.max(1, ...activity.map((a) => a.qs));

  const attemptedChs = perChapter.filter((p) => p.attempts > 0);
  const weakest = attemptedChs.length ? attemptedChs.reduce((a, b) => ((a.acc ?? 101) < (b.acc ?? 101) ? a : b)) : null;
  const due = dueCards().length;

  const R = 52;
  const C = 2 * Math.PI * R;

  const rows = [...PEERS.map((p) => ({ name: p.name, week: p.week, term: p.term, me: false })), { name: s.name, week: weekPoints(), term: s.points, me: true }]
    .sort((a, b) => (range === "week" ? b.week - a.week : b.term - a.term));
  const maxV = Math.max(...rows.map((r) => (range === "week" ? r.week : r.term)), 1);
  const day = new Date().getDate();

  const verdict = (a: number) =>
    a >= 80 ? { t: "ممتاز", c: "var(--brand)" } : a >= 60 ? { t: "جيد", c: "var(--gold-deep)" } : a >= 40 ? { t: "يحتاج تدريب", c: "#C2410C" } : { t: "يحتاج إعادة مراجعة", c: "var(--coral)" };

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHead kicker="تتبع المستوى والتحليلات" title="مرآة أدائك الحقيقية" icon="chart" iconBg="#B97F0A" />
          <div className="flex rounded-xl border border-line bg-surface p-1">
            {([
              { id: "report" as const, t: "تقاريري" },
              { id: "board" as const, t: "لوحة الصدارة" },
            ]).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-4 py-2 font-display text-sm font-bold transition-all ${tab === t.id ? "bg-brand text-white shadow-card" : "text-mut hover:text-ink"}`}
              >
                {t.t}
              </button>
            ))}
          </div>
        </div>
      </Reveal>

      {tab === "report" && (
        <>
          {/* نظرة عامة */}
          <Reveal delay={60}>
            <div className="grid gap-4 md:grid-cols-[auto_1fr]">
              <div className="flex items-center gap-5 rounded-2xl border border-line bg-surface p-5 shadow-card">
                <div className="relative h-28 w-28">
                  <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90">
                    <circle cx="60" cy="60" r={R} fill="none" stroke="var(--surface2)" strokeWidth="12" />
                    <circle
                      cx="60" cy="60" r={R} fill="none"
                      stroke={acc >= 60 ? "var(--brand)" : "var(--coral)"}
                      strokeWidth="12" strokeLinecap="round"
                      strokeDasharray={C} strokeDashoffset={C - (C * acc) / 100}
                      style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,1,0.36,1)" }}
                    />
                  </svg>
                  <div className="absolute inset-0 grid place-items-center">
                    <div className="text-center">
                      <p className="font-display text-2xl font-extrabold leading-none">{arNum(acc)}٪</p>
                      <p className="text-[10px] text-mut mt-0.5">دقة إجمالية</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="font-display text-lg font-bold">ملخص مشوارك</p>
                  <p className="text-sm text-mut">{arNum(s.history.length)} جلسة اختبار • {arNum(totalAttempts)} سؤال محلولة</p>
                  <p className="text-sm text-mut">إجابات صحيحة: <b className="text-brand">{arNum(totalCorrect)}</b></p>
                  <p className="text-sm text-mut">مستحقات التكرار المتباعد: <b className="text-gold-deep">{arNum(due)}</b></p>
                </div>
              </div>

              {/* نشاط ١٠ أيام */}
              <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
                <h4 className="font-display text-lg font-bold flex items-center gap-2">
                  <Icon name="target" size={18} className="text-brand" /> أسئلة حللتها — آخر ١٠ أيام
                </h4>
                <div className="mt-4 flex h-32 items-end justify-between gap-1.5">
                  {activity.map((a) => (
                    <div key={a.key} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[9px] font-bold text-mut">{a.qs ? arNum(a.qs) : ""}</span>
                      <div
                        className="w-full max-w-8 rounded-t-md transition-all duration-700"
                        style={{
                          height: `${Math.max(5, (a.qs / maxQs) * 100)}%`,
                          background: a.off === 0 ? "linear-gradient(180deg, var(--gold), var(--brand))" : a.qs ? "color-mix(in srgb, var(--brand) 60%, var(--surface2))" : "var(--surface2)",
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>

          {/* تحليل الأبواب */}
          <Reveal delay={100}>
            <div className="rounded-2xl border border-line bg-surface p-5 md:p-6 shadow-card">
              <h4 className="font-display text-lg font-bold mb-4">الدقة حسب كل باب</h4>
              <div className="space-y-4">
                {perChapter.map((p) => {
                  const v = p.acc !== null ? verdict(p.acc) : null;
                  return (
                    <div key={p.ch.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                      <div className="flex items-center gap-2.5 sm:w-56 shrink-0">
                        <span className="grid h-9 w-9 place-items-center rounded-lg text-white" style={{ background: p.ch.tint }}>
                          <Icon name={p.ch.icon} size={17} />
                        </span>
                        <span className="font-display font-bold text-sm">{p.ch.title}</span>
                      </div>
                      <div className="flex-1">
                        {p.acc === null ? (
                          <p className="text-xs text-mut">لم تختبر في هذا الباب بعد</p>
                        ) : (
                          <>
                            <div className="flex justify-between text-[11px] font-bold text-mut mb-1">
                              <span>{arNum(p.attempts)} سؤال</span>
                              <span style={{ color: v!.c }}>{v!.t} — {arNum(p.acc)}٪</span>
                            </div>
                            <ProgressBar value={p.acc} color={p.ch.tint} />
                          </>
                        )}
                      </div>
                      <button onClick={() => go("quizzes")} className="shrink-0 self-start sm:self-center rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-mut transition-all hover:border-brand/60 hover:text-brand">
                        اختبر الآن
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>

          {/* توصية ذكية */}
          <Reveal delay={140}>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex items-center gap-3.5 rounded-2xl border border-coral/30 bg-coral-soft/40 p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-coral text-white"><Icon name="broom" size={21} /></span>
                <div className="flex-1">
                  <p className="font-display font-bold">بنك الأخطاء: {arNum(s.wrong.length)} سؤال</p>
                  <p className="text-xs text-mut">إتقانها يرفع دقتك فورًا ويمنحك وسام «صحّاح الأخطاء»</p>
                </div>
                <button onClick={() => go("quizzes")} className="rounded-lg bg-coral px-3.5 py-2 text-xs font-bold text-white transition-all hover:-translate-y-0.5">افتحه</button>
              </div>
              <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-card">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold-deep"><Icon name="brain" size={21} /></span>
                <div className="flex-1">
                  {weakest && weakest.acc !== null ? (
                    <>
                      <p className="font-display font-bold">نقطة ضعفك: {weakest.ch.title}</p>
                      <p className="text-xs text-mut">دقتك {arNum(weakest.acc)}٪ — خريطة ذهنية + ١٠ بطاقات كفيلة بقلب النتيجة</p>
                    </>
                  ) : (
                    <>
                      <p className="font-display font-bold">ابدأ بتحليل أدائك</p>
                      <p className="text-xs text-mut">حل أول اختبار وسيظهر هنا تشخيص دقيق لنقاط ضعفك وقوتك</p>
                    </>
                  )}
                </div>
                <button onClick={() => go("maps")} className="rounded-lg border border-line px-3.5 py-2 text-xs font-bold text-mut transition-all hover:border-gold/60 hover:text-gold-deep">الخرائط</button>
              </div>
            </div>
          </Reveal>
        </>
      )}

      {tab === "board" && (
        <Reveal delay={60}>
          <div className="rounded-2xl border border-line bg-surface p-5 md:p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-lg font-bold flex items-center gap-2">
                <Icon name="trophy" size={19} className="text-gold" /> ترتيب طلاب الملتقى
              </h4>
              <div className="flex rounded-xl border border-line bg-surface2/60 p-1">
                {([
                  { id: "week" as const, t: "هذا الأسبوع" },
                  { id: "term" as const, t: "الفصل الدراسي" },
                ]).map((r) => (
                  <button key={r.id} onClick={() => setRange(r.id)} className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${range === r.id ? "bg-gold text-[#3a2c05]" : "text-mut hover:text-ink"}`}>
                    {r.t}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {rows.map((r, i) => {
                const v = range === "week" ? r.week : r.term;
                const mv = (i * 7 + day) % 3;
                return (
                  <div key={r.name + i} className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-all ${r.me ? "border-gold/60 bg-gold-soft/50" : "border-transparent hover:bg-surface2/50"}`}>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl font-display text-sm font-extrabold ${i === 0 ? "bg-gold text-[#3a2c05]" : i === 1 ? "bg-surface2 text-mut border border-line" : i === 2 ? "bg-coral-soft text-coral" : "text-mut"}`}>
                      {i < 3 ? <Icon name={i === 0 ? "trophy" : "medal"} size={17} /> : arNum(i + 1)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`truncate font-display text-sm font-bold ${r.me ? "text-gold-deep" : ""}`}>{r.me ? `${r.name} (أنت)` : r.name}</p>
                        <p className="flex items-center gap-1.5 font-display font-extrabold text-sm">
                          {arNum(v)}
                          <span className={`text-[10px] ${mv === 0 ? "text-brand" : mv === 1 ? "text-coral" : "text-mut"}`}>
                            {mv === 0 ? "▲" : mv === 1 ? "▼" : "•"}
                          </span>
                        </p>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-surface2 overflow-hidden">
                        <div className="anim-bar h-full rounded-full" style={{ width: `${(v / maxV) * 100}%`, background: r.me ? "linear-gradient(270deg, var(--gold), var(--brand))" : "color-mix(in srgb, var(--brand) 45%, var(--surface2))" }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-center text-xs text-mut">نقاطك تُحسب محليًا من نشاطك الحقيقي — كل إجابة صحيحة وكل شعلة يوم تدفعك للأعلى</p>
          </div>
        </Reveal>
      )}
    </div>
  );
}
