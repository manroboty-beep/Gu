import { useEffect, useMemo, useRef, useState } from "react";
import { arNum, DIFF_COLOR, DIFF_LABEL, type Question } from "../data/content";
import { useApp, type SessionMode } from "../lib/store";
import { Icon, OptionBtn, ProgressBar, useCountUp } from "./ui";

/* ============================================================
   محرك الاختبارات: تدريب بتغذية فورية + محاكاة امتحان بمؤقت
   ============================================================ */

type Props = {
  title: string;
  questions: Question[];
  mode: "practice" | "exam";
  ch: string | null;
  sessionMode: SessionMode;
  secondsPerQ?: number;
  onExit: () => void;
};

export default function QuizEngine({ title, questions, mode, ch, sessionMode, secondsPerQ = 75, onExit }: Props) {
  const { recordSession } = useApp();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null); // تدريب: مقفول بعد الاختيار
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null)); // امتحان
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(questions.length * secondsPerQ);
  const recorded = useRef(false);

  const q = questions[idx];
  const total = questions.length;

  const wrongIds = useMemo(
    () => questions.map((qq, i) => (answers[i] !== qq.a ? qq.id : null)).filter(Boolean) as string[],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [finished]
  );
  const correctIds = useMemo(
    () => questions.map((qq, i) => (answers[i] === qq.a ? qq.id : null)).filter(Boolean) as string[],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [finished]
  );
  const correctCount = answers.filter((a, i) => a === questions[i].a).length;

  /* مؤقت الامتحان */
  useEffect(() => {
    if (mode !== "exam" || finished) return;
    const t = window.setInterval(() => setTimeLeft((p) => Math.max(0, p - 1)), 1000);
    return () => window.clearInterval(t);
  }, [mode, finished]);

  useEffect(() => {
    if (mode === "exam" && timeLeft === 0 && !finished) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, mode]);

  function finish() {
    if (finished) return;
    setFinished(true);
    if (!recorded.current) {
      recorded.current = true;
      recordSession({ mode: sessionMode, ch, correct: correctCount, total, wrongIds, correctIds });
    }
  }

  /* تدريب: اختيار فوري */
  function pickPractice(i: number) {
    if (picked !== null) return;
    setPicked(i);
    const ok = i === q.a;
    const next = [...answers];
    next[idx] = i;
    setAnswers(next);
    if (idx === total - 1) {
      window.setTimeout(finish, 1400);
    }
    void ok;
  }

  function nextQ() {
    if (idx < total - 1) {
      setIdx(idx + 1);
      setPicked(null);
    } else finish();
  }

  function pickExam(i: number) {
    if (finished) return;
    const next = [...answers];
    next[idx] = i;
    setAnswers(next);
  }

  const pct = total ? Math.round((correctCount / total) * 100) : 0;
  const animPct = useCountUp(finished ? pct : 0, 900);

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const ss = String(timeLeft % 60).padStart(2, "0");
  const danger = mode === "exam" && timeLeft <= 30 && !finished;

  /* ============ شاشة النتيجة ============ */
  if (finished) {
    const verdict =
      pct === 100 ? "علامة كاملة… أداء أسطوري!" :
      pct >= 80 ? "ممتاز! أنت على الطريق الصحيح" :
      pct >= 60 ? "جيد جدًا — راجع الأخطاء وستتقنها" :
      "لا بأس، بنك الأخطاء والتكرار المتباعد في انتظارك";
    return (
      <div className="anim-slide-up">
        <div className="rounded-2xl border border-line bg-surface shadow-card p-6 md:p-8">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className={`grid h-28 w-28 place-items-center rounded-full border-8 ${pct >= 60 ? "border-brand/30 text-brand" : "border-coral/30 text-coral"}`}>
              <div className="text-center">
                <div className="font-display text-4xl font-extrabold leading-none">{arNum(animPct)}٪</div>
              </div>
            </div>
            <div className="flex-1 text-center md:text-start">
              <h2 className="font-display text-2xl md:text-3xl font-extrabold">{verdict}</h2>
              <p className="text-mut mt-2 leading-relaxed">
                أصبت <b className="text-brand">{arNum(correctCount)}</b> من <b>{arNum(total)}</b> في «{title}».
                أُضيفت الأخطاء لبنك الأخطاء ووُجدولت في نظام التكرار المتباعد تلقائيًا.
              </p>
              <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
                <button onClick={onExit} className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 font-display font-bold text-white transition-transform hover:-translate-y-0.5">
                  <Icon name="back" size={18} /> عودة
                </button>
              </div>
            </div>
          </div>
        </div>

        <h3 className="font-display text-xl font-bold mt-8 mb-3 flex items-center gap-2">
          <Icon name="eye" size={20} className="text-gold" /> مراجعة الإجابات
        </h3>
        <div className="space-y-3">
          {questions.map((qq, i) => {
            const mine = answers[i];
            const ok = mine === qq.a;
            return (
              <div key={qq.id} className={`rounded-xl border-2 bg-surface p-4 ${ok ? "border-brand/40" : "border-coral/40"}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold leading-relaxed">{arNum(i + 1)}. {qq.q}</p>
                  <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-white ${ok ? "bg-brand" : "bg-coral"}`}>
                    <Icon name={ok ? "check" : "x"} size={15} />
                  </span>
                </div>
                {!ok && mine !== null && <p className="mt-2 text-sm text-coral">إجابتك: {qq.options[mine]}</p>}
                {mine === null && <p className="mt-2 text-sm text-mut">لم تُجب على هذا السؤال</p>}
                <p className="mt-1 text-sm text-brand">الصحيح: {qq.options[qq.a]}</p>
                <p className="mt-2 rounded-lg bg-surface2 px-3 py-2 text-sm leading-relaxed text-mut">
                  <b className="text-ink">التفسير:</b> {qq.why}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* ============ شاشة السؤال ============ */
  const isPractice = mode === "practice";
  const locked = isPractice && picked !== null;
  const ok = locked && picked === q.a;

  return (
    <div className="anim-slide-up">
      {/* شريط علوي: تقدم + مؤقت */}
      <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <button onClick={onExit} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-mut hover:bg-surface2 hover:text-ink transition-colors">
            <Icon name="back" size={16} /> إنهاء
          </button>
          <div className="flex items-center gap-2">
            <span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: `${DIFF_COLOR[q.d]}22`, color: DIFF_COLOR[q.d] }}>
              {DIFF_LABEL[q.d]}
            </span>
            <span className="font-display font-bold text-sm">
              سؤال {arNum(idx + 1)} / {arNum(total)}
            </span>
          </div>
          {mode === "exam" && (
            <span className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-display font-bold tabular-nums ${danger ? "border-coral bg-coral-soft timer-danger" : "border-line"}`}>
              <Icon name="timer" size={16} className={danger ? "text-coral" : "text-gold"} />
              {arNum(mm)}:{arNum(ss)}
            </span>
          )}
        </div>
        <div className="mt-3">
          <ProgressBar value={((idx + (locked || mode === "exam" ? 0 : 0) + (locked ? 1 : 0)) / total) * 100} />
        </div>
        {mode === "exam" && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {questions.map((_, i) => (
              <button
                key={i}
                onClick={() => { setIdx(i); }}
                className={`h-7 w-7 rounded-lg border text-xs font-bold transition-all ${
                  i === idx ? "border-brand bg-brand text-white" : answers[i] !== null ? "border-brand/50 bg-brand-soft text-brand" : "border-line text-mut hover:border-brand/40"
                }`}
              >
                {arNum(i + 1)}
              </button>
            ))}
            <button onClick={finish} className="ms-2 rounded-lg bg-gold px-3 text-xs font-bold text-[#3a2c05] hover:brightness-105 transition-all">
              تسليم الورقة
            </button>
          </div>
        )}
      </div>

      {/* السؤال */}
      <div key={q.id} className="anim-pop mt-4 rounded-2xl border border-line bg-surface p-5 md:p-7 shadow-card">
        <p className="font-display text-xl md:text-2xl font-bold leading-relaxed">{q.q}</p>
        <div className="mt-5 space-y-2.5">
          {q.options.map((op, i) => {
            let state: "idle" | "correct" | "wrong" | "dim" = "idle";
            if (isPractice && locked) {
              if (i === q.a) state = "correct";
              else if (i === picked) state = "wrong";
              else state = "dim";
            } else if (mode === "exam" && answers[idx] === i) {
              state = "correct"; // تمييز الاختيار الحالي
            }
            return (
              <OptionBtn
                key={i}
                label={op}
                state={state}
                disabled={isPractice && locked}
                onClick={() => (isPractice ? pickPractice(i) : pickExam(i))}
              />
            );
          })}
        </div>

        {/* تغذية راجعة فورية (تدريب) */}
        {isPractice && locked && (
          <div className={`anim-slide-up mt-4 rounded-xl border-2 p-4 ${ok ? "border-brand/50 bg-brand-soft/60" : "border-coral/50 bg-coral-soft/60"}`}>
            <p className={`flex items-center gap-2 font-display font-bold ${ok ? "text-brand" : "text-coral"}`}>
              <Icon name={ok ? "check" : "x"} size={18} />
              {ok ? "إجابة صحيحة! +١٠ نقاط" : "إجابة غير صحيحة"}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed">
              <b>التفسير:</b> {q.why}
            </p>
            <button onClick={nextQ} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2 font-display font-bold text-white transition-transform hover:-translate-y-0.5">
              {idx === total - 1 ? "عرض النتيجة" : "السؤال التالي"}
              <Icon name="back" size={16} className="rotate-180" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
