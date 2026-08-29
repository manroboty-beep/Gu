import { useEffect, useRef, useState } from "react";
import { arNum, QUESTIONS, shuffle, type Question } from "../data/content";
import { useApp } from "../lib/store";
import { Icon, OptionBtn, Reveal, SectionHead } from "../components/ui";

/* ============================================================
   وضع التحدي PvP — نزال مباشر محدد بوقت (بوت أو لاعبان)
   ============================================================ */

const ROUNDS = 5; // ٥ جولات × لاعبان = ١٠ أسئلة
const Q_TIME = 20;

export default function Battle() {
  const { s, registerBattle, push } = useApp();
  const [phase, setPhase] = useState<"setup" | "hand" | "q" | "result">("setup");
  const [mode, setMode] = useState<"bot" | "local">("bot");
  const [p2name, setP2name] = useState("الروبوت");
  const [qs, setQs] = useState<Question[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [picked, setPicked] = useState<number | null>(null);
  const [resolved, setResolved] = useState(false);
  const [timeLeft, setTimeLeft] = useState(Q_TIME);
  const [lastGain, setLastGain] = useState<number | null>(null);
  const timeRef = useRef(Q_TIME);
  const botT = useRef(0);
  const regRef = useRef(false);

  const players = [s.name, mode === "bot" ? p2name || "الروبوت" : p2name || "المنافس"];
  const cur = qIdx % 2;
  const q = qs[qIdx];

  function start() {
    setQs(shuffle(QUESTIONS).slice(0, ROUNDS * 2));
    setQIdx(0);
    setScores([0, 0]);
    setRegRef(false);
    setPhase(mode === "local" ? "hand" : "q");
    setTimeLeft(Q_TIME);
    timeRef.current = Q_TIME;
    setPicked(null);
    setResolved(false);
    setLastGain(null);
  }
  function setRegRef(v: boolean) { regRef.current = v; }

  /* مؤقت السؤال */
  useEffect(() => {
    if (phase !== "q" || resolved) return;
    if (mode === "bot" && cur === 1) return; // البوت يلعب بلا مؤقت ظاهر
    const t = window.setInterval(() => {
      setTimeLeft((p) => {
        timeRef.current = Math.max(0, p - 1);
        return timeRef.current;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, resolved, mode, cur, qIdx]);

  useEffect(() => {
    if (phase === "q" && !resolved && timeLeft === 0 && !(mode === "bot" && cur === 1)) resolve(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  /* دور البوت */
  useEffect(() => {
    if (phase !== "q" || mode !== "bot" || cur !== 1 || resolved) return;
    botT.current = window.setTimeout(() => {
      const ok = Math.random() < 0.62;
      const wrongs = q.options.map((_, i) => i).filter((i) => i !== q.a);
      const pick = ok ? q.a : wrongs[Math.floor(Math.random() * wrongs.length)];
      botResolve(pick);
    }, 1600 + Math.random() * 1800);
    return () => window.clearTimeout(botT.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, qIdx, resolved]);

  function botResolve(pick: number) {
    const ok = pick === q.a;
    const gain = ok ? 10 + Math.floor(Math.random() * 8) : 0;
    setPicked(pick);
    setResolved(true);
    setLastGain(gain);
    if (ok) setScores((sc) => [sc[0], sc[1] + gain] as [number, number]);
    window.setTimeout(advance, 1500);
  }

  function resolve(pickIdx: number | null) {
    if (resolved) return;
    const ok = pickIdx !== null && pickIdx === q.a;
    const gain = ok ? 10 + timeRef.current : 0;
    setPicked(pickIdx);
    setResolved(true);
    setLastGain(gain);
    if (ok)
      setScores((sc) => {
        const n: [number, number] = [...sc] as [number, number];
        n[cur] += gain;
        return n;
      });
    if (!ok && pickIdx === null) push({ kind: "coral", title: "انتهى الوقت!", desc: "لم تُسجل إجابة لهذه الجولة" });
    window.setTimeout(advance, 1600);
  }

  function advance() {
    const next = qIdx + 1;
    if (next >= qs.length) {
      setPhase("result");
      return;
    }
    setQIdx(next);
    setPicked(null);
    setResolved(false);
    setLastGain(null);
    setTimeLeft(Q_TIME);
    timeRef.current = Q_TIME;
    if (mode === "local") setPhase("hand");
  }

  /* تسجيل النتيجة مرة واحدة */
  useEffect(() => {
    if (phase === "result" && mode === "bot" && !regRef.current) {
      regRef.current = true;
      registerBattle(scores[0] > scores[1]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const winner = scores[0] === scores[1] ? -1 : scores[0] > scores[1] ? 0 : 1;

  /* ================= الإعداد ================= */
  if (phase === "setup") {
    return (
      <div className="space-y-6">
        <Reveal>
          <SectionHead kicker="وضع التحدي PvP" title="حلبة النزال المباشر" icon="swords" iconBg="#0E7C7B" />
        </Reveal>
        <Reveal delay={70}>
          <div className="mx-auto max-w-xl rounded-2xl border border-line bg-surface p-6 md:p-7 shadow-card">
            <p className="text-sm text-mut leading-relaxed">
              نزال من <b className="text-ink">{arNum(ROUNDS)} جولات</b> لكل لاعب ({arNum(ROUNDS * 2)} سؤال)، و<b className="text-coral">{arNum(Q_TIME)} ثانية</b> فقط لكل سؤال.
              الإجابة الصحيحة = ١٠ نقاط + مكافأة سرعة على كل ثانية متبقية.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {([
                { m: "bot" as const, icon: "bot", t: "ضد الروبوت", d: "خصم افتراضي بمستوى متقلب" },
                { m: "local" as const, icon: "user", t: "لاعبان معًا", d: "تبادل الجهاز بينكما" },
              ]).map((o) => (
                <button
                  key={o.m}
                  onClick={() => setMode(o.m)}
                  className={`rounded-xl border-2 p-4 text-start transition-all hover:-translate-y-0.5 ${mode === o.m ? "border-[#0E7C7B] bg-[#0E7C7B]/10" : "border-line"}`}
                >
                  <Icon name={o.icon} size={24} className="text-[#0E7C7B]" />
                  <p className="mt-2 font-display font-bold">{o.t}</p>
                  <p className="text-xs text-mut mt-0.5">{o.d}</p>
                </button>
              ))}
            </div>
            <label className="mt-5 block text-sm font-bold text-mut">
              اسم {mode === "bot" ? "الروبوت الخصم" : "اللاعب الثاني"}:
              <input
                value={p2name}
                onChange={(e) => setP2name(e.target.value)}
                maxLength={14}
                className="mt-1.5 w-full rounded-xl border border-line bg-surface2/60 px-4 py-2.5 font-display font-bold text-ink outline-none focus:border-brand"
                placeholder={mode === "bot" ? "الروبوت" : "اسم صديقك"}
              />
            </label>
            <button onClick={start} className="mt-5 w-full rounded-xl bg-[#0E7C7B] py-3.5 font-display text-lg font-extrabold text-white transition-all hover:-translate-y-0.5 hover:brightness-110">
              ابدأ النزال
            </button>
            <p className="mt-3 text-center text-xs text-mut">الفوز يمنحك وسام «بطل الحلبة» و+٤٠ نقطة</p>
          </div>
        </Reveal>
      </div>
    );
  }

  /* ================= تسليم الجهاز ================= */
  if (phase === "hand") {
    return (
      <div className="anim-pop mx-auto max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand-soft text-brand"><Icon name="user" size={36} /></span>
        <h3 className="font-display text-2xl font-extrabold mt-4">سلّم الجهاز إلى {players[cur]}</h3>
        <p className="mt-2 text-sm text-mut">الجولة {arNum(Math.floor(qIdx / 2) + 1)} من {arNum(ROUNDS)} — دورك يا {players[cur]}!</p>
        <div className="mt-5 flex justify-center gap-6 font-display">
          <div><p className="text-2xl font-extrabold text-brand">{arNum(scores[0])}</p><p className="text-xs text-mut">{players[0]}</p></div>
          <span className="self-center text-mut font-bold">—</span>
          <div><p className="text-2xl font-extrabold text-coral">{arNum(scores[1])}</p><p className="text-xs text-mut">{players[1]}</p></div>
        </div>
        <button onClick={() => setPhase("q")} className="mt-6 w-full rounded-xl bg-brand py-3 font-display text-lg font-bold text-white transition-all hover:-translate-y-0.5">
          أنا {players[cur]} — جاهز
        </button>
      </div>
    );
  }

  /* ================= النتيجة ================= */
  if (phase === "result") {
    const tie = winner === -1;
    return (
      <div className="relative">
        {!s.lowData && !tie && <Confetti />}
        <div className="anim-pop mx-auto max-w-xl rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <span className={`mx-auto grid h-24 w-24 place-items-center rounded-full ${tie ? "bg-surface2 text-mut" : "bg-gold-soft text-gold-deep"} ${!tie ? "anim-flicker" : ""}`}>
            <Icon name={tie ? "swords" : "trophy"} size={44} />
          </span>
          <h3 className="font-display text-3xl font-extrabold mt-4">
            {tie ? "تعادل مثير!" : `المجد لـ ${players[winner]}`}
          </h3>
          <p className="mt-2 text-mut">{tie ? "نزال متكافئ حتى اللحظة الأخيرة — جولة فاصلة؟" : winner === 0 ? "أداء بطولي يليق بصدارة الأسبوع" : "هذه الجولة للخصم… والثأر في الجولة القادمة"}</p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {[0, 1].map((i) => (
              <div key={i} className={`rounded-xl border-2 p-4 ${winner === i ? "border-gold bg-gold-soft/60" : "border-line"}`}>
                <p className="font-display font-bold">{players[i]} {winner === i && "★"}</p>
                <p className="mt-1 font-display text-3xl font-extrabold" style={{ color: i === 0 ? "var(--brand)" : "var(--coral)" }}>{arNum(scores[i])}</p>
                <p className="text-[11px] text-mut mt-0.5">نقطة</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex justify-center gap-2.5">
            <button onClick={start} className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 font-display font-bold text-white transition-all hover:-translate-y-0.5">
              <Icon name="refresh" size={17} /> نزال جديد
            </button>
            <button onClick={() => setPhase("setup")} className="rounded-xl border border-line px-5 py-2.5 font-display font-bold text-mut transition-all hover:border-brand/50 hover:text-brand">
              تغيير الخصم
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ================= السؤال ================= */
  const isBotTurn = mode === "bot" && cur === 1;
  return (
    <div className="anim-slide-up mx-auto max-w-2xl">
      {/* شريط اللاعبين */}
      <div className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 shadow-card">
        {[0, 1].map((i) => (
          <div key={i} className={`flex items-center gap-2.5 rounded-xl px-3 py-2 transition-all ${cur === i ? (i === 0 ? "bg-brand-soft ring-2 ring-brand/40" : "bg-coral-soft ring-2 ring-coral/40") : "opacity-60"}`}>
            <span className={`grid h-9 w-9 place-items-center rounded-full font-display font-extrabold text-white ${i === 0 ? "bg-brand" : "bg-coral"}`}>
              {players[i].slice(0, 1)}
            </span>
            <div>
              <p className="font-display text-sm font-bold leading-none">{players[i]}</p>
              <p className="mt-0.5 font-display text-lg font-extrabold leading-none" style={{ color: i === 0 ? "var(--brand)" : "var(--coral)" }}>{arNum(scores[i])}</p>
            </div>
          </div>
        ))}
      </div>

      {/* مؤقت دائري */}
      <div className="mt-4 flex items-center justify-center gap-4">
        <div className="relative h-16 w-16">
          <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
            <circle cx="32" cy="32" r="27" fill="none" stroke="var(--surface2)" strokeWidth="7" />
            <circle
              cx="32" cy="32" r="27" fill="none"
              stroke={timeLeft <= 5 ? "var(--coral)" : "var(--gold)"}
              strokeWidth="7" strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 27}
              strokeDashoffset={2 * Math.PI * 27 * (1 - timeLeft / Q_TIME)}
              style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
            />
          </svg>
          <span className={`absolute inset-0 grid place-items-center font-display text-xl font-extrabold ${timeLeft <= 5 && !isBotTurn ? "timer-danger" : ""}`}>
            {isBotTurn ? "…" : arNum(timeLeft)}
          </span>
        </div>
        <div className="text-center">
          <p className="font-display font-bold">الجولة {arNum(Math.floor(qIdx / 2) + 1)} / {arNum(ROUNDS)}</p>
          <p className="text-xs text-mut">دور: <b style={{ color: cur === 0 ? "var(--brand)" : "var(--coral)" }}>{players[cur]}</b></p>
        </div>
      </div>

      <div key={qIdx} className="anim-pop mt-4 rounded-2xl border border-line bg-surface p-5 md:p-6 shadow-card">
        {isBotTurn && !resolved ? (
          <div className="flex flex-col items-center py-10">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-coral-soft text-coral anim-flicker"><Icon name="bot" size={28} /></span>
            <p className="mt-3 font-display font-bold">{players[1]} يفكر بعمق…</p>
            <div className="mt-2 flex gap-1.5">
              <span className="typing-dot h-2 w-2 rounded-full bg-coral" />
              <span className="typing-dot h-2 w-2 rounded-full bg-coral" />
              <span className="typing-dot h-2 w-2 rounded-full bg-coral" />
            </div>
          </div>
        ) : (
          <>
            <p className="font-display text-lg md:text-xl font-bold leading-relaxed">{q.q}</p>
            <div className="mt-4 space-y-2.5">
              {q.options.map((op, i) => {
                let state: "idle" | "correct" | "wrong" | "dim" = "idle";
                if (resolved) {
                  if (i === q.a) state = "correct";
                  else if (i === picked) state = "wrong";
                  else state = "dim";
                }
                return (
                  <OptionBtn key={i} label={op} state={state} disabled={resolved || isBotTurn} onClick={() => resolve(i)} />
                );
              })}
            </div>
            {resolved && (
              <div className={`anim-slide-up mt-4 flex items-center justify-between rounded-xl border-2 px-4 py-3 ${picked === q.a ? "border-brand/50 bg-brand-soft/60" : "border-coral/50 bg-coral-soft/60"}`}>
                <p className={`font-display font-bold ${picked === q.a ? "text-brand" : "text-coral"}`}>
                  {picked === q.a ? `إصابة! +${arNum(lastGain ?? 0)} نقطة` : picked === null ? "انتهى الوقت!" : "إجابة خاطئة"}
                </p>
                <p className="text-xs text-mut">الصحيح: {q.options[q.a]}</p>
              </div>
            )}
          </>
        )}
      </div>
      <button onClick={() => { setPhase("setup"); window.clearTimeout(botT.current); }} className="mt-4 text-xs font-bold text-mut hover:text-coral transition-colors">
        الانسحاب من النزال
      </button>
    </div>
  );
}

/* كونفيتي الفوز */
function Confetti() {
  const colors = ["var(--brand)", "var(--gold)", "var(--coral)", "#0E7C7B"];
  const pieces = Array.from({ length: 36 }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.8,
    dur: 2.4 + Math.random() * 1.6,
    color: colors[i % colors.length],
    rot: Math.random() * 360,
  }));
  return (
    <div className="pointer-events-none fixed inset-0 z-[75] overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, transform: `rotate(${p.rot}deg)` }}
        />
      ))}
    </div>
  );
}
