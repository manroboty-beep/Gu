import { useMemo, useState } from "react";
import { arNum, CHAPTERS, FLASHCARDS, shuffle, type FlashCard } from "../data/content";
import { useApp } from "../lib/store";
import { Empty, Icon, ProgressBar, Reveal, SectionHead } from "../components/ui";

/* ============================================================
   بطاقات الذاكرة — تقليب سريع + تقييم ذاتي يغذي التكرار المتباعد
   ============================================================ */

export default function Flashcards() {
  const { s, reviewFlashcard } = useApp();
  const [chId, setChId] = useState<string>("all");
  const [deck, setDeck] = useState<FlashCard[] | null>(null);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ again: 0, ok: 0, easy: 0 });
  const [done, setDone] = useState(false);

  const pool = useMemo(
    () => (chId === "all" ? FLASHCARDS : FLASHCARDS.filter((f) => f.ch === chId)),
    [chId]
  );

  /* ترتيب: المستحقة (التكرار المتباعد) أولًا */
  const dueKeys = Object.entries(s.srs).filter(([, c]) => c.due <= Date.now()).map(([k]) => k);

  function start() {
    const ordered = [...pool].sort((a, b) => Number(dueKeys.includes(b.id)) - Number(dueKeys.includes(a.id)));
    setDeck(shuffle(ordered));
    setI(0);
    setFlipped(false);
    setStats({ again: 0, ok: 0, easy: 0 });
    setDone(false);
  }

  function grade(g: "again" | "ok" | "easy") {
    const card = deck![i];
    reviewFlashcard(card.id, g);
    setStats((p) => ({ ...p, [g]: p[g] + 1 }));
    setFlipped(false);
    if (g === "again") {
      // إعادة البطاقة الصعبة لنهاية الرزمة
      setDeck((d) => [...d!.slice(0, i), ...d!.slice(i + 1), card]);
    } else if (i >= deck!.length - 1) {
      setDone(true);
    } else {
      setI(i + 1);
    }
  }

  const card = deck?.[i];
  const chOf = (id: string) => CHAPTERS.find((c) => c.id === id);

  return (
    <div className="space-y-6">
      <Reveal>
        <SectionHead kicker="الحفظ النشط" title="بطاقات الذاكرة السريعة" icon="cards" />
      </Reveal>

      {!deck && (
        <>
          <Reveal delay={60}>
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-card">
              <h3 className="font-display text-lg font-bold mb-3">اختر مجموعة البطاقات:</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setChId("all")}
                  className={`rounded-xl border px-4 py-2.5 font-display text-sm font-bold transition-all ${chId === "all" ? "border-brand bg-brand text-white -translate-y-0.5" : "border-line text-mut hover:border-brand/50"}`}
                >
                  كل المنهج ({arNum(FLASHCARDS.length)} بطاقة)
                </button>
                {CHAPTERS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setChId(c.id)}
                    className={`rounded-xl border px-4 py-2.5 font-display text-sm font-bold transition-all ${chId === c.id ? "text-white -translate-y-0.5" : "border-line text-mut hover:-translate-y-0.5"}`}
                    style={chId === c.id ? { background: c.tint, borderColor: c.tint } : {}}
                  >
                    {c.title} ({arNum(FLASHCARDS.filter((f) => f.ch === c.id).length)})
                  </button>
                ))}
              </div>
              <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-surface2/60 border border-line p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-soft text-gold-deep"><Icon name="brain" size={21} /></span>
                  <p className="text-sm text-mut leading-relaxed">
                    <b className="text-ink">ذكية تلقائيًا:</b> البطاقات المستحقة في نظام التكرار المتباعد ({arNum(dueKeys.filter((k) => pool.some((p) => p.id === k)).length)} بطاقة)
                    تتصدر الرزمة، وتقييمك بعد كل بطاقة يضبط موعد ظهورها القادم.
                  </p>
                </div>
                <button onClick={start} disabled={pool.length === 0} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 font-display font-bold text-white transition-all hover:-translate-y-0.5 disabled:opacity-40">
                  <Icon name="play" size={17} /> ابدأ التقليب
                </button>
              </div>
              {s.cardsReviewed > 0 && (
                <p className="mt-4 text-xs text-mut">إجمالي ما راجعته حتى الآن: <b className="text-brand">{arNum(s.cardsReviewed)}</b> بطاقة • وسام «ذاكرة حديدية» عند ٣٠ بطاقة</p>
              )}
            </div>
          </Reveal>
          {pool.length === 0 && <Empty icon="cards" title="لا بطاقات هنا" desc="اختر مجموعة أخرى لبدء المراجعة." />}
        </>
      )}

      {deck && !done && card && (
        <div className="anim-slide-up mx-auto max-w-2xl">
          <div className="mb-4 flex items-center justify-between">
            <button onClick={() => setDeck(null)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-mut hover:bg-surface hover:text-ink transition-colors">
              <Icon name="back" size={16} /> إنهاء الجلسة
            </button>
            <span className="font-display font-bold text-sm">بطاقة {arNum(i + 1)} / {arNum(deck.length)}</span>
          </div>
          <ProgressBar value={((i + 1) / deck.length) * 100} />

          <div className="flip-scene mt-6" style={{ height: 330 }}>
            <button
              onClick={() => setFlipped((p) => !p)}
              className={`flip-inner relative block h-full w-full text-start ${flipped ? "flipped" : ""}`}
              aria-label="اقلب البطاقة"
            >
              {/* الوجه */}
              <div className="flip-face absolute inset-0 flex flex-col rounded-2xl border-2 border-line bg-surface p-7 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">{chOf(card.ch)?.title}</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${card.kind === "law" ? "bg-gold-soft text-gold-deep" : "bg-surface2 text-mut"}`}>
                    {card.kind === "law" ? "قانون" : "مفهوم"}
                  </span>
                </div>
                <div className="flex flex-1 items-center justify-center">
                  <p className="font-display text-3xl md:text-4xl font-extrabold text-center leading-snug">{card.front}</p>
                </div>
                <p className="text-center text-sm text-mut flex items-center justify-center gap-2">
                  <Icon name="refresh" size={15} /> اضغط البطاقة لقلبها وكشف الإجابة
                </p>
              </div>
              {/* الظهر */}
              <div className="flip-face flip-back absolute inset-0 flex flex-col rounded-2xl border-2 border-brand/40 bg-brand-soft/40 p-7 shadow-card">
                <span className="self-start rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">الإجابة</span>
                <div className="flex flex-1 items-center justify-center">
                  <p className="text-lg md:text-xl font-semibold leading-loose text-center">{card.back}</p>
                </div>
                <p className="text-center text-xs text-mut">قيّم مدى تذكّرك لتضبط موعد المراجعة القادم</p>
              </div>
            </button>
          </div>

          {flipped && (
            <div className="anim-slide-up mt-5 grid grid-cols-3 gap-2.5">
              <button onClick={() => grade("again")} className="rounded-xl border-2 border-coral/50 bg-coral-soft py-3 font-display font-bold text-coral transition-all hover:-translate-y-0.5">
                لم أتذكرها
                <span className="block text-[10px] font-normal mt-0.5 opacity-80">ستعود لاحقًا في الرزمة</span>
              </button>
              <button onClick={() => grade("ok")} className="rounded-xl border-2 border-gold/60 bg-gold-soft py-3 font-display font-bold text-gold-deep transition-all hover:-translate-y-0.5">
                تذكرتها بجهد
                <span className="block text-[10px] font-normal mt-0.5 opacity-80">+٥ نقاط</span>
              </button>
              <button onClick={() => grade("easy")} className="rounded-xl border-2 border-brand/50 bg-brand-soft py-3 font-display font-bold text-brand transition-all hover:-translate-y-0.5">
                سهلة جدًا
                <span className="block text-[10px] font-normal mt-0.5 opacity-80">+١٠ نقاط</span>
              </button>
            </div>
          )}
          {!flipped && (
            <p className="mt-5 text-center text-sm text-mut">١٦ بطاقة تغطي قوانين ومفاهيم المنهج كاملًا — راجع ٥ يوميًا لتحافظ على شعلة البطاقات</p>
          )}
        </div>
      )}

      {deck && done && (
        <div className="anim-pop mx-auto max-w-xl rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand-soft text-brand">
            <Icon name="trophy" size={38} />
          </span>
          <h3 className="font-display text-2xl font-extrabold mt-4">انتهت الرزمة!</h3>
          <p className="mt-2 text-mut leading-relaxed">
            سهلة: <b className="text-brand">{arNum(stats.easy)}</b> • بجهد: <b className="text-gold-deep">{arNum(stats.ok)}</b> • تحتاج تكرارًا: <b className="text-coral">{arNum(stats.again)}</b>
          </p>
          <p className="mt-1 text-sm text-mut">البطاقات الصعبة وُجدولت للظهور مجددًا في الفترات المثلى.</p>
          <div className="mt-5 flex justify-center gap-2.5">
            <button onClick={start} className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 font-display font-bold text-white transition-all hover:-translate-y-0.5">
              <Icon name="refresh" size={17} /> رزمة جديدة
            </button>
            <button onClick={() => setDeck(null)} className="rounded-xl border border-line px-5 py-2.5 font-display font-bold text-mut transition-all hover:border-brand/50 hover:text-brand">
              تغيير المجموعة
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
