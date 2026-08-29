import { useMemo, useState } from "react";
import { arNum, buildQuiz, CHAPTERS, DIFF_LABEL, QUESTIONS, shuffle } from "../data/content";
import { useApp, type SessionMode } from "../lib/store";
import QuizEngine from "../components/QuizEngine";
import { Empty, Icon, Modal, ProgressBar, Reveal, SectionHead } from "../components/ui";

type Session = {
  key: number;
  title: string;
  questions: typeof QUESTIONS;
  mode: "practice" | "exam";
  ch: string | null;
  sessionMode: SessionMode;
  secondsPerQ?: number;
};

export default function Quizzes() {
  const { s, dueCards } = useApp();
  const [session, setSession] = useState<Session | null>(null);
  const [genOpen, setGenOpen] = useState(false);
  const [examOpen, setExamOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);

  /* مولّد الاختبار المخصص */
  const [selCh, setSelCh] = useState<string[]>(CHAPTERS.map((c) => c.id));
  const [diff, setDiff] = useState<0 | 1 | 2 | 3>(0);
  const [count, setCount] = useState(8);
  const poolCount = useMemo(() => {
    let p = QUESTIONS.filter((q) => selCh.includes(q.ch));
    if (diff !== 0) p = p.filter((q) => q.d === diff);
    return p.length;
  }, [selCh, diff]);

  const [examCh, setExamCh] = useState("all");

  const due = dueCards();
  const dueQs = useMemo(() => shuffle(QUESTIONS.filter((q) => due.some((c) => true) && Object.keys(s.srs).includes(q.id) && s.srs[q.id].due <= Date.now())).slice(0, 10), [s.srs]);

  function startPractice(chId: string) {
    const ch = CHAPTERS.find((c) => c.id === chId)!;
    setSession({
      key: Date.now(), title: `${ch.title} — تدريب`, questions: buildQuiz({ chapters: [chId], difficulty: 0, count: 7 }),
      mode: "practice", ch: chId, sessionMode: "practice",
    });
  }
  function startMistakes() {
    const qs = QUESTIONS.filter((q) => s.wrong.includes(q.id));
    if (!qs.length) return;
    setSession({ key: Date.now(), title: "بنك الأخطاء", questions: shuffle(qs), mode: "practice", ch: null, sessionMode: "mistakes" });
  }
  function startSrs() {
    if (!dueQs.length) return;
    setSession({ key: Date.now(), title: "مراجعة التكرار المتباعد", questions: dueQs, mode: "practice", ch: null, sessionMode: "srs", secondsPerQ: 60 });
  }
  function startCustom() {
    if (!selCh.length || poolCount === 0) return;
    setSession({
      key: Date.now(), title: "اختبار مخصص", questions: buildQuiz({ chapters: selCh, difficulty: diff, count }),
      mode: "practice", ch: selCh.length === 1 ? selCh[0] : null, sessionMode: "custom",
    });
    setGenOpen(false);
  }
  function startExam() {
    const qs = examCh === "all" ? shuffle(QUESTIONS).slice(0, 20) : QUESTIONS.filter((q) => q.ch === examCh);
    const title = examCh === "all" ? "محاكاة امتحان — المنهج كامل" : `محاكاة امتحان — ${CHAPTERS.find((c) => c.id === examCh)?.title}`;
    setSession({ key: Date.now(), title, questions: qs, mode: "exam", ch: examCh === "all" ? null : examCh, sessionMode: "exam", secondsPerQ: 75 });
    setExamOpen(false);
  }

  /* ===== وضع تشغيل الاختبار ===== */
  if (session) {
    return (
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-extrabold mb-1">{session.title}</h1>
        <p className="text-sm text-mut mb-5">
          {session.mode === "exam"
            ? "محاكاة امتحان رسمي: أجب بحرية وبدّل إجاباتك، والتسليم عند انتهاء الوقت أو يدويًا."
            : "تدريب: تغذية راجعة فورية وشرح مبسط بعد كل سؤال."}
        </p>
        <QuizEngine
          key={session.key}
          title={session.title}
          questions={session.questions}
          mode={session.mode}
          ch={session.ch}
          sessionMode={session.sessionMode}
          secondsPerQ={session.secondsPerQ}
          onExit={() => setSession(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Reveal>
        <SectionHead kicker="بنك الأسئلة والتقييم" title="اختبر نفسك بذكاء" icon="target" />
      </Reveal>

      {/* شريط الأدوات العلوي */}
      <Reveal delay={60}>
        <div className="grid gap-3 md:grid-cols-3">
          <button onClick={() => setGenOpen(true)} className="card-hover group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 text-start shadow-card">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-soft text-brand transition-transform group-hover:scale-110"><Icon name="bolt" size={23} /></span>
            <span>
              <span className="block font-display text-lg font-bold">مُولّد الاختبارات المخصصة</span>
              <span className="block text-xs text-mut">اختر الأبواب والصعوبة وعدد الأسئلة</span>
            </span>
          </button>
          <button onClick={() => setExamOpen(true)} className="card-hover group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 text-start shadow-card">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-coral-soft text-coral transition-transform group-hover:scale-110"><Icon name="timer" size={23} /></span>
            <span>
              <span className="block font-display text-lg font-bold">محاكاة امتحان بمؤقت</span>
              <span className="block text-xs text-mut">ورقة كاملة بضغط الوقت — درّب أعصابك</span>
            </span>
          </button>
          <button onClick={() => setBankOpen(true)} className="card-hover group relative flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 text-start shadow-card">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold-soft text-gold-deep transition-transform group-hover:scale-110"><Icon name="broom" size={23} /></span>
            <span>
              <span className="block font-display text-lg font-bold">بنك الأخطاء التلقائي</span>
              <span className="block text-xs text-mut">{s.wrong.length ? `${arNum(s.wrong.length)} سؤال تحتاج إتقانه` : "فارغ — لا أخطاء متراكمة"}</span>
            </span>
            {s.wrong.length > 0 && <span className="absolute -top-2 -left-2 grid h-7 min-w-7 place-items-center rounded-full bg-coral px-1.5 font-display text-sm font-extrabold text-white">{arNum(s.wrong.length)}</span>}
          </button>
        </div>
      </Reveal>

      {/* التكرار المتباعد */}
      <Reveal delay={100}>
        <div className="flex flex-col md:flex-row md:items-center gap-4 rounded-2xl border border-brand/30 bg-brand-soft/40 p-5">
          <span className="grid h-13 w-13 shrink-0 place-items-center self-start rounded-xl bg-brand p-3 text-white"><Icon name="brain" size={26} /></span>
          <div className="flex-1">
            <h3 className="font-display text-lg font-bold">نظام التكرار المتباعد</h3>
            <p className="mt-0.5 text-sm text-mut leading-relaxed">
              الخوارزمية تعيد طرح الأسئلة الصعبة في فترات متباعدة (يوم ← ٣ أيام ← أسبوع…) لنقلها لذاكرتك طويلة المدى.
              {due.length > 0 ? ` لديك ${arNum(due.length)} بطاقة مستحقة الآن.` : " كل بطاقاتك محدثة — عُد لاحقًا."}
            </p>
          </div>
          <button onClick={startSrs} disabled={!dueQs.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 font-display font-bold text-white transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:hover:translate-y-0">
            <Icon name="play" size={17} /> {dueQs.length ? `ابدأ المراجعة (${arNum(dueQs.length)})` : "لا مستحقات"}
          </button>
        </div>
      </Reveal>

      {/* الأبواب */}
      <div>
        <Reveal>
          <h3 className="font-display text-xl font-bold mb-3 flex items-center gap-2">
            <Icon name="book" size={21} className="text-gold" /> أبواب الكتاب — فيزياء ٣ ثانوي
          </h3>
        </Reveal>
        <div className="grid gap-4 md:grid-cols-2">
          {CHAPTERS.map((ch, ci) => {
            const chQs = QUESTIONS.filter((q) => q.ch === ch.id);
            const attempted = chQs.filter((q) => s.srs[q.id]).length;
            const mastered = chQs.filter((q) => s.srs[q.id] && !s.wrong.includes(q.id)).length;
            const pct = Math.round((attempted / chQs.length) * 100);
            return (
              <Reveal key={ch.id} delay={ci * 70}>
                <div className="card-hover flex h-full flex-col rounded-2xl border border-line bg-surface p-5 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-xl text-white" style={{ background: ch.tint }}>
                        <Icon name={ch.icon} size={23} />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold" style={{ color: ch.tint }}>{ch.num}</p>
                        <h4 className="font-display text-lg font-bold leading-tight">{ch.title}</h4>
                      </div>
                    </div>
                    <span className="rounded-full px-2.5 py-1 font-display text-sm font-extrabold" style={{ background: `${ch.tint}1c`, color: ch.tint }}>
                      {arNum(pct)}٪
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-mut leading-relaxed flex-1">{ch.summary}</p>
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] font-bold text-mut mb-1.5">
                      <span>حاولت في {arNum(attempted)} من {arNum(chQs.length)} سؤال</span>
                      <span className="text-brand">أتقنت {arNum(mastered)}</span>
                    </div>
                    <ProgressBar value={pct} color={`linear-gradient(270deg, ${ch.tint}, var(--gold))`} />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => startPractice(ch.id)} className="flex-1 rounded-xl bg-brand py-2.5 font-display text-sm font-bold text-white transition-all hover:-translate-y-0.5">
                      تدريب سريع
                    </button>
                    <button onClick={() => { setExamCh(ch.id); setExamOpen(true); }} className="flex-1 rounded-xl border border-line py-2.5 font-display text-sm font-bold text-mut transition-all hover:border-coral/50 hover:text-coral">
                      امتحان الباب
                    </button>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>

      {/* ===== مودال المولّد ===== */}
      <Modal open={genOpen} onClose={() => setGenOpen(false)} title="مُولّد الاختبارات المخصصة">
        <p className="text-sm font-bold text-mut mb-2">١) اختر الأبواب:</p>
        <div className="flex flex-wrap gap-2">
          {CHAPTERS.map((c) => {
            const on = selCh.includes(c.id);
            return (
              <button
                key={c.id}
                onClick={() => setSelCh((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-bold transition-all ${on ? "border-brand bg-brand text-white" : "border-line text-mut hover:border-brand/50"}`}
              >
                {c.title}
              </button>
            );
          })}
        </div>
        <p className="text-sm font-bold text-mut mt-5 mb-2">٢) مستوى الصعوبة:</p>
        <div className="flex flex-wrap gap-2">
          {([0, 1, 2, 3] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDiff(d)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-bold transition-all ${diff === d ? "border-gold bg-gold text-[#3a2c05]" : "border-line text-mut hover:border-gold/60"}`}
            >
              {d === 0 ? "كل المستويات" : DIFF_LABEL[d]}
            </button>
          ))}
        </div>
        <p className="text-sm font-bold text-mut mt-5 mb-2">٣) عدد الأسئلة: <b className="text-brand">{arNum(Math.min(count, poolCount || count))}</b></p>
        <input type="range" min={5} max={15} value={count} onChange={(e) => setCount(+e.target.value)} className="w-full accent-[var(--brand)]" />
        <div className="flex justify-between text-[11px] text-mut mt-1"><span>٥</span><span>١٥</span></div>
        <p className={`mt-3 rounded-lg px-3 py-2 text-xs font-bold ${poolCount === 0 ? "bg-coral-soft text-coral" : "bg-surface2 text-mut"}`}>
          {poolCount === 0 ? "لا توجد أسئلة بهذه المواصفات — وسّع اختياراتك" : `البنك المتاح: ${arNum(poolCount)} سؤال`}
        </p>
        <button onClick={startCustom} disabled={!selCh.length || poolCount === 0} className="mt-4 w-full rounded-xl bg-brand py-3 font-display font-bold text-white transition-all hover:-translate-y-0.5 disabled:opacity-40">
          توليد الاختبار والبدء
        </button>
      </Modal>

      {/* ===== مودال الامتحان ===== */}
      <Modal open={examOpen} onClose={() => setExamOpen(false)} title="محاكاة امتحان رسمي">
        <p className="text-sm text-mut leading-relaxed">
          ستحصل على ورقة أسئلة كاملة بمؤقت تنازلي (٧٥ ثانية لكل سؤال). لا تغذية راجعة أثناء الحل — تمامًا كالامتحان الحقيقي، والمراجعة الكاملة بعد التسليم.
        </p>
        <div className="mt-4 grid gap-2">
          <button onClick={() => setExamCh("all")} className={`rounded-xl border-2 px-4 py-3 text-start font-bold transition-all ${examCh === "all" ? "border-brand bg-brand-soft" : "border-line hover:border-brand/40"}`}>
            المنهج كامل <span className="text-xs font-normal text-mut">(٢٠ سؤالًا — ٢٥ دقيقة)</span>
          </button>
          {CHAPTERS.map((c) => (
            <button key={c.id} onClick={() => setExamCh(c.id)} className={`rounded-xl border-2 px-4 py-3 text-start font-bold transition-all ${examCh === c.id ? "border-brand bg-brand-soft" : "border-line hover:border-brand/40"}`}>
              {c.title} <span className="text-xs font-normal text-mut">({arNum(QUESTIONS.filter((q) => q.ch === c.id).length)} أسئلة)</span>
            </button>
          ))}
        </div>
        <button onClick={startExam} className="mt-4 w-full rounded-xl bg-coral py-3 font-display font-bold text-white transition-all hover:-translate-y-0.5">
          بدء المحاكاة الآن
        </button>
      </Modal>

      {/* ===== مودال بنك الأخطاء ===== */}
      <Modal open={bankOpen} onClose={() => setBankOpen(false)} title="بنك الأخطاء التلقائي" wide>
        {s.wrong.length === 0 ? (
          <Empty icon="broom" title="البنك فارغ تمامًا" desc="كل أخطائك السابقة أُتقنت. أخطاؤك القادمة ستُجمع هنا تلقائيًا لإعادة محاولتها حتى الإتقان." />
        ) : (
          <div>
            <p className="text-sm text-mut leading-relaxed">
              هذه الأسئلة أُخطئت سابقًا وستظل هنا حتى تجيب عليها صحيحة. إتقانك لها يفرغ البنك ويمنحك وسام «صحّاح الأخطاء».
            </p>
            <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pe-1">
              {QUESTIONS.filter((q) => s.wrong.includes(q.id)).map((q, i) => (
                <div key={q.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface2/50 px-3.5 py-2.5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-coral-soft font-display text-xs font-extrabold text-coral">{arNum(i + 1)}</span>
                  <span className="text-sm font-semibold leading-relaxed line-clamp-1">{q.q}</span>
                </div>
              ))}
            </div>
            <button onClick={() => { setBankOpen(false); startMistakes(); }} className="mt-4 w-full rounded-xl bg-coral py-3 font-display font-bold text-white transition-all hover:-translate-y-0.5">
              ابدأ الإتقان — {arNum(s.wrong.length)} سؤال
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
