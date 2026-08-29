import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { arNum, CHAPTERS, FLASHCARDS, MINDMAPS, type MindNode } from "../data/content";
import { useApp } from "../lib/store";
import { Icon, Reveal, SectionHead } from "../components/ui";

/* ============================================================
   الخرائط الذهنية التفاعلية + تصدير PDF
   ============================================================ */

type PrintKind = "map" | "laws" | null;

export default function Maps() {
  const { s, markMapViewed, push } = useApp();
  const [chId, setChId] = useState("ch1");
  const [open, setOpen] = useState<Record<string, boolean>>({ m1: true });
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [testMode, setTestMode] = useState(false);
  const [printKind, setPrintKind] = useState<PrintKind>(null);

  const chapter = CHAPTERS.find((c) => c.id === chId)!;
  const root = MINDMAPS[chId];

  useEffect(() => {
    setOpen({ [root.id]: true });
    setRevealed({});
  }, [chId, root.id]);

  useEffect(() => {
    if (!s.mapsViewed.includes(chId)) {
      const t = window.setTimeout(() => markMapViewed(chId), 1500);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chId]);

  const stats = useMemo(() => {
    let total = 0, openN = 0, revN = 0;
    const walk = (n: MindNode) => {
      n.kids?.forEach((k) => {
        total++;
        if (open[n.id]) openN++;
        if (revealed[k.id]) revN++;
        walk(k);
      });
    };
    walk(root);
    return { total, openN, revN };
  }, [open, revealed, root]);

  function exportPdf(kind: Exclude<PrintKind, null>) {
    setPrintKind(kind);
    push({ kind: "ink", title: "جارٍ تجهيز ملف الـ PDF", desc: "اختر «حفظ كـ PDF» من نافذة الطباعة" });
  }

  useEffect(() => {
    if (!printKind) return;
    const t = window.setTimeout(() => {
      window.print();
      window.setTimeout(() => setPrintKind(null), 500);
    }, 350);
    return () => window.clearTimeout(t);
  }, [printKind]);

  /* عقدة شجرة قابلة للطي */
  function Node({ n, depth }: { n: MindNode; depth: number }) {
    const hasKids = !!n.kids?.length;
    const isOpen = open[n.id];
    const tints = ["var(--brand)", "var(--gold-deep)", "#0E7C7B", "#C2410C"];
    const tint = tints[depth % tints.length];
    return (
      <div className={depth > 0 ? "border-e-2 border-line ps-4 ms-3 my-1" : ""}>
        <div className="flex flex-wrap items-center gap-2 py-1">
          {hasKids && (
            <button
              onClick={() => setOpen((p) => ({ ...p, [n.id]: !p[n.id] }))}
              className={`grid h-7 w-7 place-items-center rounded-lg border border-line bg-surface transition-all hover:border-brand/60 ${isOpen ? "text-brand" : "text-mut"}`}
              aria-label={isOpen ? "طيّ" : "فتح"}
            >
              <Icon name="chevron" size={15} className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
            </button>
          )}
          <span
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-semibold transition-all hover:-translate-y-0.5"
            style={{
              borderColor: `color-mix(in srgb, ${tint} 45%, var(--line))`,
              background: `color-mix(in srgb, ${tint} ${depth === 0 ? 16 : 9}%, var(--surface))`,
              color: depth === 0 ? tint : "var(--ink)",
              fontSize: depth === 0 ? "1.05rem" : "0.875rem",
            }}
          >
            {n.label}
            {n.note && <span className="hidden sm:inline rounded-full bg-surface2 px-2 py-0.5 text-[10px] font-bold text-mut">{n.note}</span>}
          </span>
          {hasKids && <span className="text-[11px] text-mut">{arNum(n.kids!.length)} فرع</span>}
        </div>
        {hasKids && isOpen && (
          <div className="anim-slide-up">
            {n.kids!.map((k) => (
              <Node key={k.id} n={k} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  /* عقدة وضع الاختبار — تخفي الفروع حتى الضغط */
  function TestNode({ n, depth }: { n: MindNode; depth: number }) {
    const hasKids = !!n.kids?.length;
    const isRev = revealed[n.id];
    return (
      <div className={depth > 0 ? "border-e-2 border-line ps-4 ms-3 my-1" : ""}>
        <div className="py-1">
          {hasKids ? (
            <button
              onClick={() => setRevealed((p) => ({ ...p, [n.id]: !p[n.id] }))}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-all hover:-translate-y-0.5 ${
                isRev ? "border-brand/50 bg-brand-soft" : "border-dashed border-gold/60 bg-gold-soft/50 text-gold-deep"
              }`}
            >
              {isRev ? n.label : "؟؟؟ — اضغط للتذكر"}
              <Icon name={isRev ? "eyeoff" : "eye"} size={14} />
            </button>
          ) : (
            <span className="inline-flex items-center rounded-lg border border-line bg-surface px-3 py-1.5 text-sm">{n.label}</span>
          )}
        </div>
        {hasKids && isRev && (
          <div className="anim-slide-up">
            {n.kids!.map((k) => (
              <TestNode key={k.id} n={k} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHead kicker="الاستذكار البصري" title="الخرائط الذهنية التفاعلية" icon="map" />
          <div className="flex gap-2">
            <button onClick={() => exportPdf("map")} className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 font-display text-sm font-bold text-mut transition-all hover:border-brand/60 hover:text-brand hover:-translate-y-0.5">
              <Icon name="download" size={17} /> تصدير الخريطة PDF
            </button>
            <button onClick={() => exportPdf("laws")} className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2.5 font-display text-sm font-bold text-[#3a2c05] transition-all hover:-translate-y-0.5 hover:brightness-105">
              <Icon name="note" size={17} /> ملخص القوانين PDF
            </button>
          </div>
        </div>
      </Reveal>

      {/* تبويبات الأبواب */}
      <Reveal delay={60}>
        <div className="flex flex-wrap gap-2">
          {CHAPTERS.map((c) => (
            <button
              key={c.id}
              onClick={() => setChId(c.id)}
              className={`rounded-xl border px-4 py-2 font-display text-sm font-bold transition-all ${
                chId === c.id ? "text-white shadow-card -translate-y-0.5" : "border-line bg-surface text-mut hover:-translate-y-0.5"
              }`}
              style={chId === c.id ? { background: c.tint, borderColor: c.tint } : {}}
            >
              {c.title}
              {s.mapsViewed.includes(c.id) && <Icon name="check" size={13} className="ms-1.5 inline" />}
            </button>
          ))}
        </div>
      </Reveal>

      <Reveal delay={100}>
        <div className="rounded-2xl border border-line bg-surface p-5 md:p-7 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className="text-xs font-bold" style={{ color: chapter.tint }}>{chapter.num}</p>
              <h3 className="font-display text-2xl font-extrabold">{chapter.title}</h3>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-surface2 px-3 py-1 text-xs font-bold text-mut">
                {arNum(stats.total)} عقدة {testMode ? `• كشفت ${arNum(stats.revN)}` : ""}
              </span>
              <button
                onClick={() => setTestMode((p) => !p)}
                className={`inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 font-display text-sm font-bold transition-all ${
                  testMode ? "border-gold bg-gold-soft text-gold-deep" : "border-line text-mut hover:border-gold/60 hover:text-gold-deep"
                }`}
              >
                <Icon name={testMode ? "eye" : "eyeoff"} size={17} />
                {testMode ? "إنهاء وضع الاختبار" : "اختبر حفظك"}
              </button>
            </div>
          </div>

          {testMode ? (
            <div className="mt-5">
              <p className="mb-4 rounded-xl border border-dashed border-gold/50 bg-gold-soft/40 px-4 py-2.5 text-sm text-mut leading-relaxed">
                <b className="text-gold-deep">وضع الاختبار الذاتي:</b> كل فرع يظهر كـ «؟؟؟» — حاول تذكّر محتواه بصوت عالٍ ثم اضغط للكشف والمطابقة.
              </p>
              <TestNode n={root} depth={0} />
            </div>
          ) : (
            <div className="mt-5">
              <Node n={root} depth={0} />
            </div>
          )}
        </div>
      </Reveal>

      {/* ورقة الطباعة المخفية — تُحقن خارج الجذر لتعمل مع أنماط الطباعة */}
      {createPortal(
      <div id="print-sheet" dir="rtl">
        {printKind === "map" && (
          <div>
            <h1 style={{ fontFamily: "Changa, sans-serif", fontSize: 26, margin: "0 0 4px", color: "#0A6B43" }}>
              خريطة ذهنية: {chapter.title}
            </h1>
            <p style={{ color: "#666", fontSize: 13, margin: "0 0 18px" }}>{chapter.num} — فيزياء الصف الثالث الثانوي • ملتقى طلاب الثانوي</p>
            <PrintTree n={root} depth={0} />
          </div>
        )}
        {printKind === "laws" && (
          <div>
            <h1 style={{ fontFamily: "Changa, sans-serif", fontSize: 26, margin: "0 0 4px", color: "#0A6B43" }}>
              ملخص قوانين: {chapter.title}
            </h1>
            <p style={{ color: "#666", fontSize: 13, margin: "0 0 18px" }}>{chapter.num} — جاهز للطباعة والمراجعة السريعة</p>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <tbody>
                {chapter.formulas.map((f, i) => (
                  <tr key={f.name} style={{ background: i % 2 ? "#f3f8f5" : "#fff" }}>
                    <td style={{ border: "1px solid #d8e5dc", padding: "10px 14px", fontWeight: 700, width: "35%" }}>{f.name}</td>
                    <td style={{ border: "1px solid #d8e5dc", padding: "10px 14px", fontFamily: "monospace, 'IBM Plex Sans Arabic'", direction: "ltr", textAlign: "right" }}>{f.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h2 style={{ fontFamily: "Changa, sans-serif", fontSize: 19, margin: "26px 0 10px", color: "#0A6B43" }}>بطاقات المفاهيم الأساسية</h2>
            {FLASHCARDS.filter((f) => f.ch === chId).map((f) => (
              <div key={f.id} style={{ border: "1px solid #d8e5dc", borderRadius: 8, padding: "10px 14px", marginBottom: 8 }}>
                <b>{f.front}:</b> <span>{f.back}</span>
              </div>
            ))}
          </div>
        )}
      </div>,
      document.body
      )}
    </div>
  );
}

function PrintTree({ n, depth }: { n: MindNode; depth: number }) {
  return (
    <div style={{ marginRight: depth * 22, borderRight: depth ? "2px solid #cfe3d7" : "none", paddingRight: depth ? 12 : 0, marginBottom: 4 }}>
      <div
        style={{
          display: "inline-block",
          border: `1.5px solid ${depth === 0 ? "#0C8F58" : "#cfe3d7"}`,
          borderRadius: 8,
          padding: "6px 14px",
          fontWeight: depth < 2 ? 700 : 500,
          fontSize: depth === 0 ? 16 : 13.5,
          background: depth === 0 ? "#e3f4ea" : "#fff",
          color: depth === 0 ? "#0A6B43" : "#222",
        }}
      >
        {n.label} {n.note ? <span style={{ color: "#888", fontSize: 11 }}> — {n.note}</span> : null}
      </div>
      {n.kids?.map((k) => <PrintTree key={k.id} n={k} depth={depth + 1} />)}
    </div>
  );
}
