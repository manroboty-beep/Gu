import { useState } from "react";
import { arNum, BADGES, MASCOT_URL, PEERS } from "../data/content";
import { todayStr, useApp } from "../lib/store";
import { Icon, LevelRing, ProgressBar, Reveal, useCountUp } from "../components/ui";

function dayOf(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function Dashboard({ go }: { go: (p: string) => void }) {
  const { s, setName, levelInfo, weekPoints, dueCards } = useApp();
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(s.name);
  const [imgOk, setImgOk] = useState(true);

  const t = todayStr();
  const lvl = levelInfo();
  const due = dueCards().length;
  const pts = useCountUp(s.points, 900);
  const week = useCountUp(weekPoints(), 900);

  const goals = [
    { label: "افتح شعلة اليوم", done: s.streakLast === t, icon: "flame" },
    { label: "أكمل اختبارًا واحدًا", done: s.history.some((h) => dayOf(h.ts) === t), icon: "target" },
    { label: "راجع ٥ بطاقات ذاكرة", done: s.cardsToday.date === t && s.cardsToday.n >= 5, icon: "cards" },
    { label: "افتح خريطة ذهنية", done: s.lastMapDay === t, icon: "map" },
  ];
  const goalsDone = goals.filter((g) => g.done).length;

  const days = Array.from({ length: 7 }, (_, i) => {
    const off = i - 6;
    const key = todayStr(off);
    const d = new Date(Date.now() + off * 864e5);
    return { key, label: d.toLocaleDateString("ar", { weekday: "short" }), pts: s.dayLog[key] ?? 0, today: off === 0 };
  });
  const maxPts = Math.max(1, ...days.map((d) => d.pts));

  const board = [...PEERS.map((p) => ({ name: p.name, pts: p.week, me: false })), { name: s.name, pts: weekPoints(), me: true }]
    .sort((a, b) => b.pts - a.pts)
    .slice(0, 4);

  const quick = [
    { icon: "target", title: "اختبار سريع", desc: "٧ أسئلة تدريب بتغذية فورية", page: "quizzes", color: "var(--brand)" },
    { icon: "broom", title: "بنك الأخطاء", desc: s.wrong.length ? `${arNum(s.wrong.length)} سؤال ينتظر الإتقان` : "نظيف تمامًا — أحسنت!", page: "quizzes", color: "var(--coral)" },
    { icon: "brain", title: "تكرار متباعد", desc: due ? `${arNum(due)} بطاقة مستحقة الآن` : "لا مستحقات — ذاكرة محدثة", page: "quizzes", color: "var(--gold)" },
    { icon: "swords", title: "تحدٍّ مباشر", desc: "نزال ٥ جولات ضد خصم", page: "battle", color: "#0E7C7B" },
    { icon: "cards", title: "بطاقات اليوم", desc: `${arNum(s.cardsToday.date === t ? s.cardsToday.n : 0)} / ٥ بطاقات`, page: "cards", color: "#B97F0A" },
    { icon: "bot", title: "المعلم الذكي", desc: "اسأل في أي قانون أو مفهوم", page: "tutor", color: "#C2410C" },
  ];

  const recentBadges = s.badges.slice(-3).reverse();

  return (
    <div className="space-y-6">
      {/* ======= التحية + الشعلة + المستوى ======= */}
      <Reveal>
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 md:p-7 shadow-card">
            <div className="pointer-events-none absolute -start-16 -top-16 h-52 w-52 rounded-full opacity-[0.12]" style={{ background: "radial-gradient(circle, var(--brand), transparent 70%)" }} />
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-mut">
                  {new Date().toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" })}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  {editing ? (
                    <form
                      onSubmit={(e) => { e.preventDefault(); setName(nameDraft); setEditing(false); }}
                      className="flex items-center gap-2"
                    >
                      <input
                        autoFocus
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        className="rounded-lg border border-line bg-surface2 px-3 py-1 font-display text-xl font-bold outline-none focus:border-brand"
                        maxLength={16}
                      />
                      <button type="submit" className="rounded-lg bg-brand p-2 text-white"><Icon name="check" size={16} /></button>
                    </form>
                  ) : (
                    <h1 className="font-display text-3xl md:text-4xl font-extrabold leading-tight">
                      أهلًا بعودتك يا {s.name}
                    </h1>
                  )}
                  {!editing && (
                    <button onClick={() => { setNameDraft(s.name); setEditing(true); }} className="rounded-lg p-1.5 text-mut hover:bg-surface2 hover:text-ink transition-colors" aria-label="تعديل الاسم">
                      <Icon name="edit" size={16} />
                    </button>
                  )}
                </div>
                <p className="mt-2 max-w-md leading-relaxed text-mut">
                  مستواك الحالي <b className="text-brand">{lvl.title}</b> — باقي <b className="text-gold-deep">{arNum(Math.max(0, lvl.nextAt - s.points))}</b> نقطة للوصول إلى «{lvl.nextTitle}».
                </p>
              </div>
              {!s.lowData && imgOk && (
                <img
                  src={MASCOT_URL}
                  alt="بومة المذاكرة"
                  onError={() => setImgOk(false)}
                  className="anim-floaty hidden md:block h-32 w-32 rounded-2xl object-cover shadow-card border border-line"
                />
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: "coins", label: "نقاطك", val: arNum(pts), color: "var(--gold)" },
                { icon: "flame", label: "سلسلة الأيام", val: `${arNum(s.streakCount)} يوم`, color: "var(--coral)" },
                { icon: "medal", label: "الأوسمة", val: arNum(s.badges.length), color: "var(--brand)" },
                { icon: "chart", label: "نقاط الأسبوع", val: arNum(week), color: "#0E7C7B" },
              ].map((st) => (
                <div key={st.label} className="card-hover rounded-xl border border-line bg-surface2/60 p-3.5">
                  <span className="mb-1.5 inline-grid h-9 w-9 place-items-center rounded-lg" style={{ background: `color-mix(in srgb, ${st.color} 16%, transparent)`, color: st.color }}>
                    <Icon name={st.icon} size={18} />
                  </span>
                  <p className="font-display text-xl font-extrabold leading-none">{st.val}</p>
                  <p className="mt-1 text-xs text-mut">{st.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* بطاقة الشعلة والمستوى */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card card-hover">
              <span className={`grid h-16 w-16 place-items-center rounded-2xl bg-coral-soft text-coral ${s.streakCount > 0 ? "anim-flicker" : ""}`}>
                <Icon name="flame" size={36} />
              </span>
              <div className="flex-1">
                <p className="font-display text-3xl font-extrabold leading-none">
                  {arNum(s.streakCount)} <span className="text-base font-bold text-mut">يوم متتالٍ</span>
                </p>
                <p className="mt-1 text-xs text-mut">أطول سلسلة لك: {arNum(s.streakBest)} أيام — عُد غدًا لتكبيرها</p>
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card card-hover flex-1">
              <LevelRing pct={lvl.pct} />
              <div className="flex-1">
                <p className="text-xs font-semibold text-gold-deep">رتبتك</p>
                <p className="font-display text-2xl font-extrabold">{lvl.title}</p>
                <ProgressBar value={lvl.pct} className="mt-2" />
                <p className="mt-1.5 text-[11px] text-mut">المستوى التالي: {lvl.nextTitle} عند {arNum(lvl.nextAt)} نقطة</p>
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      {/* ======= أهداف اليوم + نقاط الأسبوع ======= */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Reveal delay={80}>
          <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <Icon name="flag" size={19} className="text-gold" /> أهداف اليوم
              </h3>
              <span className="rounded-full bg-surface2 px-2.5 py-1 text-xs font-bold text-mut">{arNum(goalsDone)} / {arNum(goals.length)}</span>
            </div>
            <div className="mt-4 space-y-2.5">
              {goals.map((g) => (
                <div key={g.label} className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-all ${g.done ? "border-brand/40 bg-brand-soft/50" : "border-line"}`}>
                  <span className={`grid h-7 w-7 place-items-center rounded-full ${g.done ? "bg-brand text-white" : "border-2 border-line text-mut"}`}>
                    {g.done ? <Icon name="check" size={14} /> : <Icon name={g.icon} size={14} />}
                  </span>
                  <span className={`text-sm font-semibold ${g.done ? "text-ink" : "text-mut"}`}>{g.label}</span>
                  {g.done && <span className="ms-auto text-[11px] font-bold text-brand">تم</span>}
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal delay={140}>
          <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <Icon name="chart" size={19} className="text-brand" /> نشاط آخر ٧ أيام
              </h3>
              <span className="text-xs text-mut">إجمالي: <b className="text-gold-deep">{arNum(days.reduce((a, b) => a + b.pts, 0))}</b> نقطة</span>
            </div>
            <div className="mt-5 flex h-36 items-end justify-between gap-2">
              {days.map((d) => (
                <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[10px] font-bold text-mut">{d.pts ? arNum(d.pts) : ""}</span>
                  <div
                    className={`w-full max-w-9 rounded-t-lg transition-all duration-700 ${d.today ? "anim-glow-pulse" : ""}`}
                    style={{
                      height: `${Math.max(6, (d.pts / maxPts) * 100)}%`,
                      background: d.today
                        ? "linear-gradient(180deg, var(--gold), var(--brand))"
                        : d.pts ? "color-mix(in srgb, var(--brand) 55%, var(--surface2))" : "var(--surface2)",
                    }}
                  />
                  <span className={`text-[11px] ${d.today ? "font-bold text-gold-deep" : "text-mut"}`}>{d.label}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>

      {/* ======= مهام سريعة + الصدارة المصغرة ======= */}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Reveal delay={100}>
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <h3 className="font-display text-lg font-bold flex items-center gap-2">
              <Icon name="bolt" size={19} className="text-gold" /> ابدأ من هنا
            </h3>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {quick.map((a) => (
                <button
                  key={a.title}
                  onClick={() => go(a.page)}
                  className="group flex items-center gap-3 rounded-xl border border-line p-3.5 text-start transition-all hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-card"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-110" style={{ background: `color-mix(in srgb, ${a.color} 14%, transparent)`, color: a.color }}>
                    <Icon name={a.icon} size={21} />
                  </span>
                  <span className="flex-1">
                    <span className="block font-display font-bold text-[15px]">{a.title}</span>
                    <span className="block text-xs text-mut mt-0.5 leading-relaxed">{a.desc}</span>
                  </span>
                  <Icon name="back" size={16} className="rotate-180 text-mut transition-transform group-hover:-translate-x-1" />
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="space-y-4">
          <Reveal delay={160}>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold flex items-center gap-2">
                  <Icon name="trophy" size={19} className="text-gold" /> صدارة الأسبوع
                </h3>
                <button onClick={() => go("analytics")} className="text-xs font-bold text-brand hover:underline">اللوحة كاملة</button>
              </div>
              <div className="mt-3 space-y-2">
                {board.map((p, i) => (
                  <div key={p.name + i} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${p.me ? "border border-gold/50 bg-gold-soft/60" : ""}`}>
                    <span className={`grid h-7 w-7 place-items-center rounded-lg font-display text-sm font-extrabold ${i === 0 ? "bg-gold text-[#3a2c05]" : i === 1 ? "bg-surface2 text-mut" : i === 2 ? "bg-coral-soft text-coral" : "bg-surface2 text-mut"}`}>
                      {arNum(i + 1)}
                    </span>
                    <span className={`flex-1 text-sm font-semibold ${p.me ? "text-gold-deep" : ""}`}>{p.me ? `${p.name} (أنت)` : p.name}</span>
                    <span className="font-display font-bold text-sm">{arNum(p.pts)}</span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={220}>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <h3 className="font-display text-lg font-bold flex items-center gap-2">
                <Icon name="medal" size={19} className="text-brand" /> أحدث أوسمتك
              </h3>
              {recentBadges.length === 0 ? (
                <p className="mt-3 text-sm text-mut leading-relaxed">لم تفتح أوسمة بعد — أكمل أول اختبار لتفوز بوسام «خطوة البداية».</p>
              ) : (
                <div className="mt-3 flex gap-2.5">
                  {recentBadges.map((id) => {
                    const b = BADGES.find((x) => x.id === id);
                    if (!b) return null;
                    return (
                      <div key={id} className="flex-1 rounded-xl border border-gold/40 bg-gold-soft/50 p-3 text-center card-hover" title={b.desc}>
                        <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-gold/20 text-gold-deep"><Icon name={b.icon} size={20} /></span>
                        <p className="mt-1.5 text-xs font-bold leading-tight">{b.title}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
