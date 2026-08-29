import { useEffect, useRef, useState } from "react";
import { MASCOT_URL, normalizeAr, TUTOR_KB } from "../data/content";
import { useApp } from "../lib/store";
import { Icon, Reveal } from "../components/ui";

/* ============================================================
   المعلم الذكي — بوت محادثة مدرّب على محتوى الكتاب فقط
   ============================================================ */

type Msg = { id: number; role: "bot" | "me"; text: string };

const WELCOME = `أهلًا بك! أنا معلمك الذكي لمادة الفيزياء ٣ ثانوي.
اسألني عن أي **قانون** أو **مفهوم** أو **وحدة قياس** من الكتاب، أو اطلب **خطة مراجعة**.
أنا مدرّب على محتوى المنهج فقط — جرّب الأزرار السريعة بالأسفل.`;

const SUGGESTIONS = [
  "اشرح قانون أوم",
  "ما هو الرنين الكهربي؟",
  "وحدة الفيض المغناطيسي",
  "قاعدة لنز",
  "المحول الكهربي",
  "ازاي أراجع قبل الامتحان؟",
];

function answer(input: string): string {
  const n = normalizeAr(input);
  if (/(السلام عليكم|اهلا|هاي|مرحبا|صباح|مساء)/.test(n))
    return "وعليكم السلام ورحمة الله! جاهز نذاكر فيزياء. اسألني عن أي قانون أو مفهوم من المنهج.";
  if (/(شكرا|تسلم|ممتاز يا|رائع)/.test(n))
    return "العفو! هذا واجبي. تذكّر: **سؤال جيد اليوم = درجة مضمونة في الامتحان**. ما التالي؟";
  if (/(من انت|اسمك|عرف نفسك|انت مين)/.test(n))
    return "أنا **المعلم الذكي** لملتقى طلاب الثانوي — مساعد محادثة مدرّب على كتاب الفيزياء للصف الثالث الثانوي بأبوابه الأربعة فقط، أجيب عن أسئلة المنهج وأقترح خطط مراجعة.";

  let best = -1;
  let bestScore = 0;
  TUTOR_KB.forEach((e, i) => {
    let score = 0;
    for (const k of e.keys) {
      const nk = normalizeAr(k);
      if (nk && n.includes(nk)) score += nk.length > 4 ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });

  if (best >= 0 && bestScore > 0) return TUTOR_KB[best].a;

  return `لم أجد هذا في كتاب الفيزياء — تذكّر أنني مدرّب على محتوى المنهج فقط.
جرّب أن تسألني عن أحد هذه المواضيع:
**قانون أوم** • المقاومة النوعية • التوصيل على التوالي والتوازي • القوة الدافعة • قاعدة ماكسويل • القوة المغناطيسية • الجلفانومتر • قانون فاراداي • قاعدة لنز • المحول الكهربي • القيمة الفعالة • الممانعات • الرنين • المعاوقة`;
}

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <span key={i} className="block min-h-[0.4em]">
          {line.split(/\*\*(.+?)\*\*/g).map((seg, j) =>
            j % 2 === 1 ? (
              <b key={j} className="text-brand font-bold">{seg}</b>
            ) : (
              <span key={j}>{seg}</span>
            )
          )}
        </span>
      ))}
    </>
  );
}

export default function Tutor() {
  const { s } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, role: "bot", text: WELCOME }]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [imgOk, setImgOk] = useState(true);
  const idRef = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);
  const tRef = useRef(0);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, typing]);

  useEffect(() => () => window.clearTimeout(tRef.current), []);

  function send(text?: string) {
    const t = (text ?? input).trim();
    if (!t || typing) return;
    setInput("");
    setMsgs((p) => [...p, { id: idRef.current++, role: "me", text: t }]);
    setTyping(true);
    tRef.current = window.setTimeout(() => {
      setMsgs((p) => [...p, { id: idRef.current++, role: "bot", text: answer(t) }]);
      setTyping(false);
    }, 800 + Math.random() * 600);
  }

  return (
    <div className="space-y-4">
      <Reveal>
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 md:p-5 shadow-card">
          {!s.lowData && imgOk ? (
            <img src={MASCOT_URL} onError={() => setImgOk(false)} alt="المعلم الذكي" className="h-14 w-14 rounded-2xl object-cover border border-line" />
          ) : (
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon name="bot" size={28} /></span>
          )}
          <div className="flex-1">
            <h2 className="font-display text-xl md:text-2xl font-extrabold flex items-center gap-2">
              المعلم الذكي
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-bold text-brand">
                <span className="h-1.5 w-1.5 rounded-full bg-brand anim-glow-pulse" /> متصل الآن
              </span>
            </h2>
            <p className="text-xs text-mut mt-0.5">مدرّب على محتوى كتاب الفيزياء ٣ ثانوي فقط — يرد في ثوانٍ ويعمل بدون إنترنت</p>
          </div>
          <span className="hidden md:grid h-11 w-11 place-items-center rounded-xl bg-gold-soft text-gold-deep"><Icon name="book" size={21} /></span>
        </div>
      </Reveal>

      <Reveal delay={70}>
        <div className="rounded-2xl border border-line bg-surface shadow-card overflow-hidden flex flex-col" style={{ height: "min(62vh, 560px)" }}>
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4 md:p-5">
            {msgs.map((m) => (
              <div key={m.id} className={`flex ${m.role === "me" ? "justify-start" : "justify-end"}`}>
                <div
                  className={`anim-pop max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "me"
                      ? "rounded-bl-md bg-brand text-white"
                      : "rounded-br-md border border-line bg-surface2/70"
                  }`}
                >
                  {m.role === "bot" ? <Rich text={m.text} /> : m.text}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-end">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-br-md border border-line bg-surface2/70 px-4 py-3.5">
                  <span className="typing-dot h-2 w-2 rounded-full bg-brand" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-brand" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-brand" />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-line p-3">
            <div className="flex gap-1.5 overflow-x-auto pb-2" style={{ scrollbarWidth: "none" }}>
              {SUGGESTIONS.map((sg) => (
                <button
                  key={sg}
                  onClick={() => send(sg)}
                  className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-bold text-mut transition-all hover:border-brand/60 hover:text-brand hover:-translate-y-0.5"
                >
                  {sg}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => { e.preventDefault(); send(); }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="اكتب سؤالك في الفيزياء…"
                className="flex-1 rounded-xl border border-line bg-surface2/60 px-4 py-3 text-sm outline-none transition-colors focus:border-brand placeholder:text-mut/70"
              />
              <button
                type="submit"
                disabled={!input.trim() || typing}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand text-white transition-all hover:-translate-y-0.5 disabled:opacity-40"
                aria-label="إرسال"
              >
                <Icon name="send" size={20} className="-scale-x-100" />
              </button>
            </form>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
