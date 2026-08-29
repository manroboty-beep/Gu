import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { arNum, LESSONS } from "../data/content";
import { useApp, type Highlight } from "../lib/store";
import { Icon, Modal, Reveal, SectionHead } from "../components/ui";

/* ============================================================
   التظليل وتدوين الملاحظات — حفظ محلي داخل كل درس
   ============================================================ */

export default function Notes() {
  const { s, saveLessonNote } = useApp();
  const [lessonId, setLessonId] = useState(LESSONS[0].id);
  const lesson = LESSONS.find((l) => l.id === lessonId)!;
  const note = s.notes[lessonId] ?? { highlights: [], text: "", updatedAt: 0 };

  const [draft, setDraft] = useState(note.text);
  const [pop, setPop] = useState<{ x: number; y: number; quote: string } | null>(null);
  const [withNote, setWithNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [selHl, setSelHl] = useState<Highlight | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const saveT = useRef(0);

  useEffect(() => {
    setDraft(s.notes[lessonId]?.text ?? "");
    setPop(null);
    setSelHl(null);
  }, [lessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.clearTimeout(saveT.current);
    saveT.current = window.setTimeout(() => {
      if (draft !== note.text) saveLessonNote(lessonId, { ...note, text: draft, updatedAt: Date.now() });
    }, 700);
    return () => window.clearTimeout(saveT.current);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps

  function onTextMouseUp(e: ReactMouseEvent<HTMLDivElement>) {
    const sel = window.getSelection();
    const quote = sel?.toString().trim() ?? "";
    if (!quote || quote.length < 3 || !boxRef.current) return setPop(null);
    const inside = boxRef.current.contains(sel!.anchorNode);
    if (!inside) return;
    const rect = boxRef.current.getBoundingClientRect();
    setPop({
      x: Math.min(e.clientX, rect.right - 240),
      y: Math.min(e.clientY + 14, window.innerHeight - 160),
      quote: quote.slice(0, 120),
    });
    setWithNote(false);
    setNoteDraft("");
  }

  function addHighlight(withN: boolean) {
    if (!pop) return;
    const h: Highlight = { id: `h${Date.now()}`, quote: pop.quote, note: withN && noteDraft.trim() ? noteDraft.trim() : undefined };
    const exists = note.highlights.some((x) => x.quote === h.quote);
    if (!exists) saveLessonNote(lessonId, { ...note, highlights: [...note.highlights, h], updatedAt: Date.now() });
    setPop(null);
    window.getSelection()?.removeAllRanges();
  }

  function removeHl(id: string) {
    saveLessonNote(lessonId, { ...note, highlights: note.highlights.filter((h) => h.id !== id), updatedAt: Date.now() });
    setSelHl(null);
  }

  function renderPara(text: string) {
    let parts: { t: string; hl?: Highlight }[] = [{ t: text }];
    for (const h of note.highlights) {
      const out: typeof parts = [];
      for (const p of parts) {
        if (p.hl) { out.push(p); continue; }
        const idx = p.t.indexOf(h.quote);
        if (idx === -1) { out.push(p); continue; }
        if (idx > 0) out.push({ t: p.t.slice(0, idx) });
        out.push({ t: h.quote, hl: h });
        out.push({ t: p.t.slice(idx + h.quote.length) });
      }
      parts = out;
    }
    return parts.map((p, i) =>
      p.hl ? (
        <mark key={i} className="hl" onClick={() => setSelHl(p.hl!)} title={p.hl.note ?? "تظليل — اضغط لعرض الملاحظة"}>
          {p.t}
        </mark>
      ) : (
        <span key={i}>{p.t}</span>
      )
    );
  }

  return (
    <div className="space-y-6" onMouseDown={() => pop && setPop(null)}>
      <Reveal>
        <SectionHead kicker="دفترك الشخصي" title="التظليل والملاحظات" icon="note" />
      </Reveal>

      <Reveal delay={60}>
        <div className="flex flex-wrap gap-2">
          {LESSONS.map((l) => {
            const n = s.notes[l.id];
            return (
              <button
                key={l.id}
                onClick={() => setLessonId(l.id)}
                className={`rounded-xl border px-4 py-2.5 font-display text-sm font-bold transition-all ${
                  lessonId === l.id ? "border-brand bg-brand text-white -translate-y-0.5 shadow-card" : "border-line bg-surface text-mut hover:-translate-y-0.5"
                }`}
              >
                {l.title}
                {n && (n.highlights.length > 0 || n.text) && (
                  <span className={`ms-2 rounded-full px-2 py-0.5 text-[10px] ${lessonId === l.id ? "bg-white/20" : "bg-surface2 text-gold-deep"}`}>
                    {arNum(n.highlights.length + (n.text ? 1 : 0))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Reveal>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        {/* نص الدرس القابل للتظليل */}
        <Reveal delay={100}>
          <div className="rounded-2xl border border-line bg-surface p-6 md:p-7 shadow-card">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <h3 className="font-display text-xl font-extrabold">{lesson.title}</h3>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold-deep">
                <Icon name="edit" size={13} /> ظّلل أي جملة لتثبيتها
              </span>
            </div>
            <div ref={boxRef} onMouseUp={onTextMouseUp} className="mt-5 space-y-5 select-text">
              {lesson.paras.map((p, i) => (
                <p key={i} className="text-[15px] leading-loose text-ink/90">{renderPara(p)}</p>
              ))}
            </div>
          </div>
        </Reveal>

        {/* الملاحظات والتظليلات المحفوظة */}
        <div className="space-y-4">
          <Reveal delay={140}>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <h4 className="font-display text-lg font-bold flex items-center gap-2">
                <Icon name="edit" size={18} className="text-brand" /> ملاحظاتي على الدرس
              </h4>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="اكتب هنا خلاصتك الخاصة، أفكارك، أو أي شيء تريد تذكّره قبل الامتحان…"
                className="mt-3 h-36 w-full resize-none rounded-xl border border-line bg-surface2/60 p-3.5 text-sm leading-relaxed outline-none transition-colors focus:border-brand placeholder:text-mut/70"
              />
              <p className="mt-1.5 flex items-center justify-between text-[11px] text-mut">
                <span>يُحفظ تلقائيًا على جهازك</span>
                {note.updatedAt > 0 && <span>آخر حفظ: {new Date(note.updatedAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</span>}
              </p>
            </div>
          </Reveal>

          <Reveal delay={180}>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <h4 className="font-display text-lg font-bold flex items-center gap-2">
                <Icon name="star" size={18} className="text-gold" /> تظليلاتي المحفوظة
                <span className="rounded-full bg-surface2 px-2 py-0.5 text-xs text-mut">{arNum(note.highlights.length)}</span>
              </h4>
              {note.highlights.length === 0 ? (
                <p className="mt-3 text-sm text-mut leading-relaxed">
                  لا تظليلات بعد. حدد أي جزء من نص الدرس بزر الفأرة (أو بإصبعك مطولًا) وستظهر لك أدوات التمييز فورًا.
                </p>
              ) : (
                <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pe-1">
                  {note.highlights.map((h) => (
                    <div key={h.id} className="rounded-xl border border-gold/30 bg-gold-soft/40 p-3">
                      <p className="text-sm font-semibold leading-relaxed">
                        <span className="text-gold-deep">❝</span> {h.quote}
                      </p>
                      {h.note && <p className="mt-1.5 rounded-lg bg-surface px-2.5 py-1.5 text-xs text-mut">ملاحظة: {h.note}</p>}
                      <button onClick={() => removeHl(h.id)} className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-coral hover:underline">
                        <Icon name="trash" size={12} /> إزالة التظليل
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>

      {/* فقاعة أدوات التظليل */}
      {pop && (
        <div
          className="anim-pop fixed z-[70] w-60 rounded-xl border border-line bg-surface p-3 shadow-card"
          style={{ left: pop.x, top: pop.y }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <p className="line-clamp-2 text-xs text-mut leading-relaxed mb-2">«{pop.quote}»</p>
          {!withNote ? (
            <div className="flex gap-2">
              <button onClick={() => addHighlight(false)} className="flex-1 rounded-lg bg-gold px-3 py-2 text-xs font-bold text-[#3a2c05] hover:brightness-105 transition-all">
                تمييز
              </button>
              <button onClick={() => setWithNote(true)} className="flex-1 rounded-lg border border-line px-3 py-2 text-xs font-bold text-mut hover:border-brand/50 hover:text-brand transition-all">
                + ملاحظة
              </button>
            </div>
          ) : (
            <div>
              <input
                autoFocus
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addHighlight(true)}
                placeholder="اكتب ملاحظتك على هذا الجزء…"
                className="w-full rounded-lg border border-line bg-surface2 px-2.5 py-2 text-xs outline-none focus:border-brand"
              />
              <button onClick={() => addHighlight(true)} className="mt-2 w-full rounded-lg bg-brand py-2 text-xs font-bold text-white hover:-translate-y-0.5 transition-all">
                حفظ التظليل والملاحظة
              </button>
            </div>
          )}
        </div>
      )}

      {/* عرض تظليل عند الضغط عليه */}
      <Modal open={!!selHl} onClose={() => setSelHl(null)} title="تظليل محفوظ">
        {selHl && (
          <div>
            <p className="rounded-xl border border-gold/30 bg-gold-soft/40 p-4 font-semibold leading-loose">«{selHl.quote}»</p>
            <p className="mt-3 text-sm text-mut">{selHl.note ? `ملاحظتك: ${selHl.note}` : "لا توجد ملاحظة مرفقة بهذا التظليل."}</p>
            <button onClick={() => removeHl(selHl.id)} className="mt-4 inline-flex items-center gap-2 rounded-xl border-2 border-coral/50 px-4 py-2 text-sm font-bold text-coral hover:bg-coral-soft transition-all">
              <Icon name="trash" size={15} /> إزالة هذا التظليل
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
