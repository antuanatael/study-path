// ---------- Lyla's section: kid UI, interactive activities, rewards, separate progress ----------
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { CHARMS, LYLA_LESSONS, LYLA_LESSON_IDS, LYLA_UNITS, THEMES, lylaUnitOf } from "./lylaContent";
import type { Activity, LLesson, LTheme, LylaProg, Opt, Pic, ShapeKind } from "./lylaContent";

export const LKEY = "study-path-lyla-v1";
export const KFONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", "Varela Round", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
const PINK = "#EC4899", PURPLE = "#A855F7", LAV = "#C4B5FD";
const DAY = 86400000;

// storage helpers (guarded)
function kGet(): string | null { try { return window.localStorage.getItem(LKEY); } catch (e) { return null; } }
function kSet(v: string): void { try { window.localStorage.setItem(LKEY, v); } catch (e) { /* storage blocked */ } }
const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
const dkey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const shift = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const lylaSeed = (): LylaProg => ({ done: {}, stars: 0, days: [], checks: {} });
export function cleanLyla(raw: unknown): LylaProg {
  const out = lylaSeed();
  if (!raw || typeof raw !== "object") return out;
  const r = raw as Record<string, unknown>;
  const ok = (id: string) => LYLA_LESSON_IDS.includes(id);
  if (r.done && typeof r.done === "object") Object.keys(r.done as object).forEach((k) => { const v = (r.done as Record<string, unknown>)[k]; if (ok(k) && typeof v === "string") out.done[k] = v; });
  if (r.checks && typeof r.checks === "object") Object.keys(r.checks as object).forEach((k) => { const v = (r.checks as Record<string, unknown>)[k]; if (ok(k) && Array.isArray(v) && typeof v[0] === "number" && typeof v[1] === "number") out.checks[k] = [v[0], v[1]]; });
  out.days = Array.isArray(r.days) ? (r.days as unknown[]).filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-200) : [];
  out.stars = typeof r.stars === "number" && isFinite(r.stars) ? Math.max(0, Math.round(r.stars)) : Object.keys(out.done).length * 3;
  return out;
}
export function readLyla(): LylaProg { try { const s = kGet(); return cleanLyla(s ? JSON.parse(s) : null); } catch (e) { return lylaSeed(); } }
export function saveLyla(p: LylaProg): void { try { kSet(JSON.stringify(p)); } catch (e) { /* ignore */ } }
function lylaStreak(days: string[]): number {
  const set = new Set(days); let d = new Date(); let n = 0;
  if (!set.has(dkey(d))) d = shift(d, -1);
  while (set.has(dkey(d)) && n < 1000) { n++; d = shift(d, -1); }
  return n;
}
void DAY;

export const LYLA_CSS = `
@keyframes lyFloat{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-8px) rotate(-3deg)}}
@keyframes lySpark{0%,100%{opacity:.25;transform:scale(.6) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(20deg)}}
@keyframes lyPop{0%{opacity:0;transform:scale(.3)}70%{opacity:1;transform:scale(1.12)}100%{opacity:1;transform:scale(1)}}
@keyframes lyWiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-6deg)}75%{transform:rotate(6deg)}}
@keyframes lyFall{0%{opacity:0;transform:translate(0,0) rotate(0) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(1)}}
@keyframes lyIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes lyShine{from{background-position:200% 0}to{background-position:-200% 0}}
.ly-tap{transition:transform .12s ease}
.ly-tap:active{transform:scale(.95)}
.ly-float{animation:lyFloat 3.2s ease-in-out infinite}
.ly-spark{animation:lySpark 2.2s ease-in-out infinite}
.ly-in{animation:lyIn .45s cubic-bezier(.2,.7,.2,1) both}
@media (prefers-reduced-motion: reduce){.ly-float,.ly-spark,.ly-fall{animation:none!important}}
`;

type Pal = { bg: string; card: string; card2: string; ink: string; ink2: string; line: string; pink: string; purple: string };
const palOf = (dk: boolean): Pal => dk
  ? { bg: "#1B1024", card: "#2A1A36", card2: "#34213F", ink: "#FCE7F3", ink2: "#D8B4D0", line: "#4A2F5C", pink: "#F9A8D4", purple: "#C4B5FD" }
  : { bg: "#FFF5FB", card: "#FFFFFF", card2: "#FDF2F8", ink: "#4A1D4A", ink2: "#8B5A8B", line: "#FBCFE8", pink: PINK, purple: PURPLE };

// ---------- Pictures ----------
const SHAPE_COLORS = ["#F472B6", "#A78BFA", "#60A5FA", "#34D399", "#FBBF24"];
function ShapeSvg({ s, color }: { s: ShapeKind; color?: string }) {
  const c = color ?? "#F472B6", edge = "rgba(74,29,74,.35)";
  const common = { fill: c, stroke: edge, strokeWidth: 2.5, strokeLinejoin: "round" as const };
  let body: ReactNode = null;
  switch (s) {
    case "circle": body = <circle cx="50" cy="50" r="38" {...common} />; break;
    case "square": body = <rect x="14" y="14" width="72" height="72" rx="4" {...common} />; break;
    case "rectangle": body = <rect x="6" y="24" width="88" height="52" rx="4" {...common} />; break;
    case "triangle": body = <polygon points="50,10 92,86 8,86" {...common} />; break;
    case "trapezoid": body = <polygon points="28,20 72,20 94,82 6,82" {...common} />; break;
    case "cube": body = <g {...common}><polygon points="20,32 50,16 80,32 50,48" fill="#FBCFE8" /><polygon points="20,32 50,48 50,86 20,70" /><polygon points="80,32 50,48 50,86 80,70" fill="#C084FC" /></g>; break;
    case "sphere": body = <g><circle cx="50" cy="50" r="38" fill={c} stroke={edge} strokeWidth="2.5" /><ellipse cx="38" cy="36" rx="10" ry="6" fill="#fff" opacity="0.6" /></g>; break;
    case "cone": body = <g {...common}><polygon points="50,8 82,74 18,74" /><ellipse cx="50" cy="74" rx="32" ry="10" fill="#C084FC" /></g>; break;
    case "cylinder": body = <g {...common}><rect x="20" y="22" width="60" height="56" /><ellipse cx="50" cy="78" rx="30" ry="10" /><ellipse cx="50" cy="22" rx="30" ry="10" fill="#FBCFE8" /></g>; break;
    case "squarepyramid": body = <g {...common}><polygon points="50,8 14,78 62,90" /><polygon points="50,8 62,90 90,70" fill="#C084FC" /></g>; break;
    case "triangularprism": body = <g {...common}><polygon points="12,80 40,30 68,80" fill="#FBCFE8" /><polygon points="40,30 62,14 90,64 68,80" fill="#C084FC" /><polygon points="68,80 90,64 34,64 12,80" /></g>; break;
  }
  return <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" style={{ display: "block" }}>{body}</svg>;
}
function ClockSvg({ h, m, ink }: { h: number; m: 0 | 30; ink: string }) {
  const ma = m === 30 ? 180 : 0;
  const ha = (h % 12) * 30 + (m === 30 ? 15 : 0);
  const hand = (ang: number, len: number, w: number, col: string) => {
    const r = (ang * Math.PI) / 180;
    return <line x1="50" y1="50" x2={50 + len * Math.sin(r)} y2={50 - len * Math.cos(r)} stroke={col} strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-label={`clock showing ${h}:${m === 30 ? "30" : "00"}`} role="img" style={{ display: "block" }}>
      <circle cx="50" cy="50" r="46" fill="#FFF1F8" stroke={PINK} strokeWidth="4" />
      {Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * 30 * Math.PI) / 180; return <text key={i} x={50 + 36 * Math.sin(a)} y={50 - 36 * Math.cos(a) + 4} fontSize="11" fontWeight="800" textAnchor="middle" fill={ink} fontFamily={KFONT}>{i + 1}</text>; })}
      {hand(ha, 20, 5, PURPLE)}
      {hand(ma, 30, 3.5, PINK)}
      <circle cx="50" cy="50" r="3.5" fill={ink} />
    </svg>
  );
}
function TenSticks({ tens, ones }: { tens: number; ones: number }) {
  const stick = (key: number) => (
    <div key={`t${key}`} style={{ display: "flex", flexDirection: "column", gap: 1, padding: 2, borderRadius: 5, border: `2px solid ${PURPLE}`, background: "#EDE9FE" }}>
      {Array.from({ length: 10 }, (_, i) => <div key={i} style={{ width: 12, height: 5, borderRadius: 2, background: "#A78BFA", borderBottom: "1px solid #7C3AED" }} />)}
    </div>
  );
  const one = (key: number) => <div key={`o${key}`} style={{ width: 12, height: 5, borderRadius: 2, background: "#F9A8D4", border: "1px solid #EC4899" }} />;
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-end", justifyContent: "center" }}>
      {Array.from({ length: tens }, (_, i) => stick(i))}
      <div style={{ display: "flex", flexDirection: "column-reverse", gap: 1 }}>{Array.from({ length: ones }, (_, i) => one(i))}</div>
    </div>
  );
}
function Picture({ p, size = 64, ink = "#4A1D4A" }: { p: Pic; size?: number; ink?: string }) {
  if (p.t === "emoji") {
    const n = p.n ?? 1;
    return (
      <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
        <span style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "center", gap: 2, maxWidth: size * 2.4 }}>
          {Array.from({ length: n }, (_, i) => <span key={i} style={{ fontSize: n > 1 ? size * 0.55 : size, lineHeight: 1.05 }}>{p.e}</span>)}
        </span>
        {p.text ? <span style={{ fontSize: 12, fontWeight: 700 }}>{p.text}</span> : null}
      </span>
    );
  }
  if (p.t === "word") {
    const len = p.w.length;
    return <span style={{ fontFamily: p.digits ? 'ui-monospace, "SF Mono", Menlo, monospace' : KFONT, fontSize: len > 9 ? Math.max(15, size * 0.3) : len > 4 ? size * 0.42 : size * 0.62, fontWeight: 800, lineHeight: 1.15, textAlign: "center", overflowWrap: p.digits ? "normal" : "anywhere", whiteSpace: p.digits ? "nowrap" : undefined }}>{p.w}</span>;
  }
  if (p.t === "shape") return <span style={{ display: "inline-block", width: size, height: size }}><ShapeSvg s={p.s} color={p.color ?? SHAPE_COLORS[0]} /></span>;
  if (p.t === "clock") return <span style={{ display: "inline-block", width: size * 1.4, height: size * 1.4 }}><ClockSvg h={p.h} m={p.m} ink={ink} /></span>;
  if (p.t === "ten") return <TenSticks tens={p.tens} ones={p.ones} />;
  // grid
  if (p.kind === "light") {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
        <span style={{ fontSize: size * 0.7 }}>{p.a[0]}</span>
        <span style={{ width: size * 0.5, height: 4, background: "linear-gradient(90deg,#FDE68A,#FBBF24)", borderRadius: 2 }} />
        <span style={{ fontSize: size * 0.7 }}>{p.a[1]}</span>
        <span style={{ width: size * 0.22, height: size * 0.8, background: "#374151", opacity: 0.55, borderRadius: 4, filter: "blur(1px)" }} />
      </span>
    );
  }
  return <span style={{ display: "inline-flex", gap: 3, fontSize: size * 0.8, lineHeight: 1 }}>{p.a.map((e, i) => <span key={i}>{e}</span>)}</span>;
}

// ---------- Rewards ----------
function SparkleBurst({ seed }: { seed: number }) {
  const bits = ["⭐", "✨", "💖", "🌟", "🦋", "💫", "🌸", "⭐", "✨", "💖", "🌈", "✨"];
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: "38%", width: 0, height: 0, pointerEvents: "none" }}>
      {bits.map((b, i) => {
        const a = (i / bits.length) * Math.PI * 2 + seed * 0.3;
        const dist = 110 + ((i * 37 + seed * 13) % 70);
        return <span key={i} className="ly-fall" style={{ position: "absolute", fontSize: 22 + (i % 3) * 6, ["--dx" as string]: `${Math.cos(a) * dist}px`, ["--dy" as string]: `${Math.sin(a) * dist - 30}px`, ["--r" as string]: `${(i % 2 ? 1 : -1) * 180}deg`, animation: `lyFall ${1.4 + (i % 3) * 0.2}s ease-out ${i * 40}ms both` } as CSSProperties}>{b}</span>;
      })}
    </div>
  );
}
const twinkles = (n: number) => Array.from({ length: n }, (_, i) => (
  <span key={i} className="ly-spark" aria-hidden="true" style={{ position: "absolute", left: `${(i * 37 + 8) % 94}%`, top: `${(i * 53 + 6) % 88}%`, fontSize: 12 + (i % 3) * 5, animationDelay: `${i * 300}ms`, pointerEvents: "none" }}>✨</span>
));

// ---------- Section ----------
type View = { k: "home" } | { k: "lesson"; id: string; step: number } | { k: "stickers" } | { k: "celebrate"; id: string; newCharms: string[]; stars: number };

export function LylaSection({ dark, onExit }: { dark: boolean; onExit: () => void }) {
  const P = palOf(dark);
  const [prog, setProg] = useState<LylaProg>(lylaSeed);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<View>({ k: "home" });
  useEffect(() => { setProg(readLyla()); setLoaded(true); }, []);
  useEffect(() => { if (loaded) saveLyla(prog); }, [prog, loaded]);
  const vk = view.k === "lesson" ? `l-${view.id}-${view.step}` : view.k;
  useEffect(() => { try { window.scrollTo(0, 0); } catch (e) { /* ignore */ } }, [vk]);

  const today = dkey(new Date());
  const earned = CHARMS.filter((c) => c.test(prog));
  const next = LYLA_LESSONS.find((l) => !prog.done[l.id]);
  const doneN = Object.keys(prog.done).length;
  const streak = lylaStreak(prog.days);

  const finishLesson = (l: LLesson, right: number, total: number) => {
    const before = new Set(CHARMS.filter((c) => c.test(prog)).map((c) => c.id));
    const firstTime = !prog.done[l.id];
    const stars = firstTime ? 3 : 1;
    const np: LylaProg = { ...prog, done: { ...prog.done, [l.id]: prog.done[l.id] ?? today }, stars: prog.stars + stars, days: prog.days.includes(today) ? prog.days : [...prog.days, today], checks: { ...prog.checks, [l.id]: [right, total] } };
    const newCharms = CHARMS.filter((c) => c.test(np) && !before.has(c.id)).map((c) => c.id);
    setProg(np);
    setView({ k: "celebrate", id: l.id, newCharms, stars });
  };

  const shell: CSSProperties = { fontFamily: KFONT, color: P.ink, background: dark ? "radial-gradient(120% 60% at 50% 0%, #3B1E4A 0%, #1B1024 60%)" : "radial-gradient(120% 60% at 50% 0%, #FCE7F3 0%, #FFF5FB 55%, #F5F3FF 100%)", borderRadius: 28, padding: "16px 14px 28px", position: "relative", overflow: "hidden", minHeight: 600 };
  let body: ReactNode = null;
  if (!loaded) body = null;
  else if (view.k === "home") body = <LylaHome P={P} prog={prog} next={next} doneN={doneN} streak={streak} earned={earned.length} onExit={onExit} open={(id) => setView({ k: "lesson", id, step: 0 })} stickers={() => setView({ k: "stickers" })} />;
  else if (view.k === "stickers") body = <Stickers P={P} prog={prog} back={() => setView({ k: "home" })} />;
  else if (view.k === "celebrate") {
    const l = LYLA_LESSONS.find((x) => x.id === view.id);
    body = <Celebrate P={P} lesson={l} stars={view.stars} newCharms={view.newCharms} home={() => setView({ k: "home" })} again={() => setView({ k: "lesson", id: view.id, step: 0 })} nextId={LYLA_LESSONS.find((x) => !prog.done[x.id])?.id} openNext={(id) => setView({ k: "lesson", id, step: 0 })} />;
  } else if (view.k === "lesson") {
    const l = LYLA_LESSONS.find((x) => x.id === view.id);
    body = l ? <LessonPlayer key={l.id} P={P} lesson={l} step={view.step} setStep={(s) => setView({ k: "lesson", id: view.id, step: s })} exit={() => setView({ k: "home" })} finish={(r, t) => finishLesson(l, r, t)} /> : null;
  }
  return (
    <div style={shell} className="lyla-root">
      <style>{LYLA_CSS}</style>
      {twinkles(7)}
      <div style={{ position: "relative", maxWidth: 660, margin: "0 auto" }}>{body}</div>
    </div>
  );
}

function bigBtn(g: [string, string]): CSSProperties {
  return { font: "inherit", fontFamily: KFONT, fontSize: 20, fontWeight: 800, color: "#fff", minHeight: 60, padding: "0 22px", borderRadius: 999, border: "none", cursor: "pointer", background: `linear-gradient(135deg, ${g[0]}, ${g[1]})`, boxShadow: `0 8px 20px ${g[1]}55`, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10 };
}
function softBtn(P: Pal): CSSProperties {
  return { font: "inherit", fontFamily: KFONT, fontSize: 17, fontWeight: 800, color: P.ink, minHeight: 52, padding: "0 18px", borderRadius: 999, border: `2px solid ${P.line}`, background: P.card, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 };
}
function cardStyle(P: Pal): CSSProperties { return { background: P.card, border: `2px solid ${P.line}`, borderRadius: 26, padding: 16, boxShadow: "0 6px 18px rgba(236,72,153,.08)" }; }

function LylaHome({ P, prog, next, doneN, streak, earned, onExit, open, stickers }: { P: Pal; prog: LylaProg; next?: LLesson; doneN: number; streak: number; earned: number; onExit: () => void; open: (id: string) => void; stickers: () => void }) {
  const tg = next ? THEMES[lylaUnitOf(next.id)?.theme ?? "princess"] : THEMES.rainbow;
  return (
    <div className="ly-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <button className="ly-tap" onClick={onExit} aria-label="Back to Antua's subjects" style={{ ...softBtn(P), minHeight: 48, fontSize: 15 }}>‹ Antua</button>
        <button className="ly-tap" onClick={stickers} style={{ ...softBtn(P), minHeight: 48, fontSize: 15 }}>🎁 Stickers {earned}/{CHARMS.length}</button>
      </div>
      <div style={{ position: "relative", marginTop: 14, borderRadius: 32, padding: "22px 20px", overflow: "hidden", background: "linear-gradient(135deg, #F472B6 0%, #C084FC 55%, #93C5FD 100%)", color: "#fff", boxShadow: "0 14px 34px rgba(192,132,252,.35)" }}>
        <span className="ly-float" aria-hidden="true" style={{ position: "absolute", right: 12, top: 10, fontSize: 64 }}>🦄</span>
        <span aria-hidden="true" style={{ position: "absolute", right: 84, bottom: 8, fontSize: 34, opacity: 0.9 }}>🌈</span>
        <span aria-hidden="true" style={{ position: "absolute", left: -6, bottom: -10, fontSize: 40, opacity: 0.5 }}>🌸</span>
        <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: ".06em", opacity: 0.95 }}>👑 1ST GRADE · HENDERSON, NV</div>
        <div style={{ fontSize: 38, lineHeight: "44px", fontWeight: 900, marginTop: 4, textShadow: "0 2px 10px rgba(0,0,0,.12)" }}>Hi, Lyla! ✨</div>
        <div style={{ fontSize: 17, fontWeight: 700, marginTop: 4, maxWidth: 260 }}>Let’s learn and collect charms together!</div>
        <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
          <span style={{ background: "rgba(255,255,255,.28)", borderRadius: 999, padding: "6px 12px", fontWeight: 800, fontSize: 15 }}>⭐ {prog.stars} stars</span>
          <span style={{ background: "rgba(255,255,255,.28)", borderRadius: 999, padding: "6px 12px", fontWeight: 800, fontSize: 15 }}>🔥 {streak} day{streak === 1 ? "" : "s"}</span>
          <span style={{ background: "rgba(255,255,255,.28)", borderRadius: 999, padding: "6px 12px", fontWeight: 800, fontSize: 15 }}>📚 {doneN}/20 lessons</span>
        </div>
      </div>

      {next ? (
        <button className="ly-tap" onClick={() => open(next.id)} style={{ ...cardStyle(P), width: "100%", marginTop: 16, textAlign: "left", font: "inherit", fontFamily: KFONT, color: P.ink, cursor: "pointer", display: "flex", alignItems: "center", gap: 14, border: `3px solid ${tg.c}66` }}>
          <span className="ly-float" style={{ width: 70, height: 70, borderRadius: 24, background: `linear-gradient(135deg, ${tg.g[0]}, ${tg.g[1]})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38, flex: "0 0 auto" }}>{next.emoji}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 13, fontWeight: 900, letterSpacing: ".06em", color: tg.c }}>NEXT LESSON · {tg.emoji} {tg.name.toUpperCase()}</span>
            <span style={{ display: "block", fontSize: 21, fontWeight: 900, lineHeight: "26px", marginTop: 2 }}>{next.title}</span>
            <span style={{ display: "block", fontSize: 14, color: P.ink2, fontWeight: 700, marginTop: 2 }}>{next.subject} · {next.mins}</span>
          </span>
          <span style={{ fontSize: 28 }}>▶️</span>
        </button>
      ) : (
        <div style={{ ...cardStyle(P), marginTop: 16, textAlign: "center", fontSize: 20, fontWeight: 900 }}>🏰 You finished all 20 lessons! Amazing!</div>
      )}

      {LYLA_UNITS.map((u) => {
        const t = THEMES[u.theme];
        const dn = u.lessons.filter((l) => prog.done[l.id]).length;
        return (
          <div key={u.id} style={{ marginTop: 22 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 44, height: 44, borderRadius: 16, background: `linear-gradient(135deg, ${t.g[0]}, ${t.g[1]})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flex: "0 0 auto" }}>{t.emoji}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 19, fontWeight: 900 }}>{u.title}</span>
                <span style={{ display: "block", fontSize: 13.5, color: P.ink2, fontWeight: 700 }}>{u.sub}{u.lessons.length ? ` · ${dn}/${u.lessons.length} done` : ""}</span>
              </span>
            </div>
            {u.lessons.length ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
                {u.lessons.map((l, i) => {
                  const done = !!prog.done[l.id];
                  return (
                    <button key={l.id} className="ly-tap" onClick={() => open(l.id)} style={{ font: "inherit", fontFamily: KFONT, color: P.ink, textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, minHeight: 68, padding: "10px 14px", borderRadius: 22, border: `2px solid ${done ? t.c : P.line}`, background: done ? `${t.g[0]}26` : P.card }}>
                      <span style={{ width: 48, height: 48, borderRadius: 24, flex: "0 0 auto", display: "flex", alignItems: "center", justifyContent: "center", fontSize: done ? 26 : 18, fontWeight: 900, background: done ? `linear-gradient(135deg, ${t.g[0]}, ${t.g[1]})` : P.card2, color: done ? "#fff" : P.ink2, border: `2px solid ${t.g[1]}66` }}>{done ? "⭐" : i + 1}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: 17, fontWeight: 900, lineHeight: "22px" }}>{l.emoji} {l.title}</span>
                        <span style={{ display: "block", fontSize: 13.5, color: P.ink2, fontWeight: 700 }}>{l.subject} · {l.mins}</span>
                      </span>
                      <span style={{ fontSize: 22, color: t.c }}>›</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div style={{ ...cardStyle(P), marginTop: 10, padding: "12px 16px" }}>
                <ul style={{ margin: 0, paddingLeft: 20, fontSize: 15.5, lineHeight: "24px", fontWeight: 600 }}>{(u.outline ?? []).map((s, i) => <li key={i}>{s}</li>)}</ul>
              </div>
            )}
          </div>
        );
      })}
      <div style={{ fontSize: 13, color: P.ink2, textAlign: "center", marginTop: 26, fontWeight: 700 }}>Lyla’s progress is saved separately from Antua’s, and it’s included in the Backup on Antua’s home.</div>
    </div>
  );
}

function Stickers({ P, prog, back }: { P: Pal; prog: LylaProg; back: () => void }) {
  return (
    <div className="ly-in">
      <button className="ly-tap" onClick={back} style={{ ...softBtn(P), minHeight: 48, fontSize: 15 }}>‹ Lyla’s home</button>
      <div style={{ textAlign: "center", marginTop: 12 }}>
        <div className="ly-float" style={{ fontSize: 60 }}>🎁</div>
        <div style={{ fontSize: 30, fontWeight: 900 }}>Charm Collection</div>
        <div style={{ fontSize: 16, color: P.ink2, fontWeight: 700 }}>Finish lessons to unlock charms! ⭐ {prog.stars} stars</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12, marginTop: 16 }}>
        {CHARMS.map((c, i) => {
          const got = c.test(prog);
          return (
            <div key={c.id} style={{ ...cardStyle(P), textAlign: "center", padding: "16px 10px", background: got ? "linear-gradient(160deg, #FDF2F8, #F5F3FF)" : P.card, ...(P.card !== "#FFFFFF" && got ? { background: "linear-gradient(160deg, #3B2148, #2A1A36)" } : {}), animation: `lyIn .4s ease ${i * 60}ms both` }}>
              <div style={{ width: 84, height: 84, margin: "0 auto", borderRadius: 42, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 46, background: got ? "radial-gradient(circle at 35% 30%, #fff, #FBCFE8 45%, #C4B5FD)" : P.card2, border: `3px solid ${got ? PINK : P.line}`, filter: got ? "none" : "grayscale(1)", opacity: got ? 1 : 0.55 }} className={got ? "ly-float" : undefined}>{got ? c.emoji : "🔒"}</div>
              <div style={{ fontSize: 17, fontWeight: 900, marginTop: 8 }}>{c.name}</div>
              <div style={{ fontSize: 13.5, color: P.ink2, fontWeight: 700 }}>{got ? "Unlocked! ✨" : c.rule}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Celebrate({ P, lesson, stars, newCharms, home, again, nextId, openNext }: { P: Pal; lesson?: LLesson; stars: number; newCharms: string[]; home: () => void; again: () => void; nextId?: string; openNext: (id: string) => void }) {
  const nc = CHARMS.filter((c) => newCharms.includes(c.id));
  return (
    <div className="ly-in" style={{ textAlign: "center", position: "relative", paddingTop: 30 }}>
      <SparkleBurst seed={stars + newCharms.length} />
      <div className="ly-float" style={{ fontSize: 92, lineHeight: 1 }}>{nc[0]?.emoji ?? "👑"}</div>
      <div style={{ fontSize: 36, fontWeight: 900, marginTop: 10, background: `linear-gradient(90deg, ${PINK}, ${PURPLE})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Great job, Lyla!</div>
      {lesson ? <div style={{ fontSize: 18, fontWeight: 700, color: P.ink2, marginTop: 4 }}>{lesson.emoji} {lesson.title}</div> : null}
      <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 18 }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ fontSize: 52, display: "inline-block", animation: `lyPop .6s cubic-bezier(.2,.8,.3,1.3) ${300 + i * 250}ms both`, filter: i < stars || stars >= 3 ? "none" : "grayscale(1)", opacity: i < stars || stars >= 3 ? 1 : 0.4 }}>⭐</span>)}
      </div>
      <div style={{ fontSize: 20, fontWeight: 900, marginTop: 6 }}>+{stars} star{stars === 1 ? "" : "s"}</div>
      {nc.length ? (
        <div style={{ ...cardStyle(P), marginTop: 18, animation: "lyPop .7s cubic-bezier(.2,.8,.3,1.3) 900ms both" }}>
          <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: ".06em", color: P.pink }}>NEW CHARM{nc.length > 1 ? "S" : ""}!</div>
          {nc.map((c) => <div key={c.id} style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}><span style={{ fontSize: 40 }}>{c.emoji}</span> {c.name}</div>)}
        </div>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 22, alignItems: "stretch" }}>
        {nextId && nextId !== lesson?.id ? <button className="ly-tap" onClick={() => openNext(nextId)} style={bigBtn([PINK, PURPLE])}>Next lesson ›</button> : null}
        <button className="ly-tap" onClick={home} style={softBtn(P)}>🏠 Lyla’s home</button>
        <button className="ly-tap" onClick={again} style={{ ...softBtn(P), border: "none", background: "transparent", color: P.ink2, fontSize: 15 }}>↺ Do this lesson again</button>
      </div>
    </div>
  );
}

// ---------- Lesson player ----------
const STEP_NAMES = ["Goal", "Parent", "Play", "Play", "Play", "Hands-on", "Check"];
function lessonSteps(l: LLesson): ("goal" | "parent" | "act" | "offline" | "check")[] {
  return ["goal", "parent", ...l.acts.map(() => "act" as const), "offline", "check"];
}
function LessonPlayer({ P, lesson: l, step, setStep, exit, finish }: { P: Pal; lesson: LLesson; step: number; setStep: (s: number) => void; exit: () => void; finish: (right: number, total: number) => void }) {
  const steps = lessonSteps(l);
  const s = Math.max(0, Math.min(step, steps.length - 1));
  const kind = steps[s];
  const unit = lylaUnitOf(l.id);
  const t = THEMES[unit?.theme ?? "princess"];
  const actIdx = steps.slice(0, s).filter((x) => x === "act").length;
  const [checkScore, setCheckScore] = useState<[number, number] | null>(null);
  const label = kind === "goal" ? "Today I can…" : kind === "parent" ? "For grown-ups" : kind === "act" ? `Play time ${l.acts.length > 1 ? `${actIdx + 1}/${l.acts.length}` : ""}` : kind === "offline" ? "Hands-on fun" : "Quick check";
  const next = () => { if (s < steps.length - 1) setStep(s + 1); else finish(checkScore?.[0] ?? 0, checkScore?.[1] ?? l.check.length); };
  return (
    <div className="ly-in">
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button className="ly-tap" onClick={exit} aria-label="Close lesson" style={{ ...softBtn(P), minHeight: 48, width: 48, padding: 0, fontSize: 20 }}>✕</button>
        <div style={{ flex: 1, display: "flex", gap: 5 }}>
          {steps.map((_, i) => <div key={i} style={{ flex: 1, height: 12, borderRadius: 6, background: i <= s ? `linear-gradient(90deg, ${t.g[0]}, ${t.g[1]})` : P.line, transition: "background .3s" }} />)}
        </div>
        <span style={{ fontSize: 24 }}>{t.emoji}</span>
      </div>
      <div style={{ marginTop: 14, fontSize: 13.5, fontWeight: 900, letterSpacing: ".06em", color: t.c }}>{t.name.toUpperCase()} · {l.subject.toUpperCase()}</div>
      <div style={{ fontSize: 27, lineHeight: "33px", fontWeight: 900, marginTop: 2 }}>{l.emoji} {l.title}</div>
      <div style={{ display: "inline-block", marginTop: 10, padding: "6px 14px", borderRadius: 999, background: `${t.g[0]}33`, fontSize: 15, fontWeight: 900, color: P.ink }}>{label}</div>

      <div key={s} className="ly-in" style={{ marginTop: 12 }}>
        {kind === "goal" ? <Goal P={P} l={l} theme={unit?.theme ?? "princess"} /> : null}
        {kind === "parent" ? <Parent P={P} l={l} /> : null}
        {kind === "act" ? <ActivityView P={P} a={l.acts[actIdx]} theme={unit?.theme ?? "princess"} /> : null}
        {kind === "offline" ? <Offline P={P} l={l} /> : null}
        {kind === "check" ? <Check P={P} l={l} onScore={setCheckScore} /> : null}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
        {s > 0 ? <button className="ly-tap" onClick={() => setStep(s - 1)} style={{ ...softBtn(P), flex: "0 0 auto", minWidth: 70 }}>‹</button> : null}
        <button className="ly-tap" onClick={next} style={{ ...bigBtn([t.g[0], t.g[1]]), flex: 1 }}>{s < steps.length - 1 ? "Next ›" : "Finish! ⭐"}</button>
      </div>
    </div>
  );
}

function Goal({ P, l, theme }: { P: Pal; l: LLesson; theme: LTheme }) {
  const t = THEMES[theme];
  return (
    <div style={{ ...cardStyle(P), textAlign: "center", padding: "26px 18px", background: `linear-gradient(160deg, ${t.g[0]}33, ${t.g[1]}22)`, position: "relative", overflow: "hidden" }}>
      {twinkles(5)}
      <div className="ly-float" style={{ fontSize: 84, lineHeight: 1 }}>{l.emoji}</div>
      <div style={{ fontSize: 26, lineHeight: "34px", fontWeight: 900, marginTop: 14 }}>{l.goal}</div>
      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
        <span style={{ ...softBtn(P), minHeight: 40, fontSize: 14, cursor: "default" }}>⏱ {l.mins}</span>
        <span style={{ ...softBtn(P), minHeight: 40, fontSize: 14, cursor: "default" }}>📘 {l.std}</span>
      </div>
    </div>
  );
}
function Parent({ P, l }: { P: Pal; l: LLesson }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={cardStyle(P)}>
        <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 8 }}>🧑‍🏫 Parent script</div>
        <ol style={{ margin: 0, paddingLeft: 24, fontSize: 17, lineHeight: "26px", fontWeight: 600 }}>
          {l.script.map((s, i) => <li key={i} style={{ marginBottom: 6 }}>{s}</li>)}
        </ol>
      </div>
      <div style={{ ...cardStyle(P), background: P.card2 }}>
        <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 8 }}>👀 Watch for</div>
        <ul style={{ margin: 0, paddingLeft: 22, fontSize: 16.5, lineHeight: "25px", fontWeight: 600 }}>
          {l.mistakes.map((s, i) => <li key={i} style={{ marginBottom: 4 }}>{s}</li>)}
        </ul>
      </div>
    </div>
  );
}
function Offline({ P, l }: { P: Pal; l: LLesson }) {
  return (
    <div style={cardStyle(P)}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span className="ly-float" style={{ fontSize: 44 }}>🧺</span>
        <div><div style={{ fontSize: 13.5, fontWeight: 900, letterSpacing: ".06em", color: P.pink }}>OFFLINE ACTIVITY</div><div style={{ fontSize: 21, fontWeight: 900 }}>{l.offline.title}</div></div>
      </div>
      <ol style={{ margin: "12px 0 0", paddingLeft: 24, fontSize: 17, lineHeight: "26px", fontWeight: 600 }}>
        {l.offline.steps.map((s, i) => <li key={i} style={{ marginBottom: 6 }}>{s}</li>)}
      </ol>
    </div>
  );
}

// ---------- Interactive activities ----------
function shuffle<T>(a: T[], salt: number): T[] {
  const r = a.slice();
  let x = 7 + salt * 31;
  for (let i = r.length - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor((x / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
function optTile(P: Pal, state: "idle" | "right" | "wrong" | "sel" | "dim", color: string): CSSProperties {
  const border = state === "right" ? "#22C55E" : state === "wrong" ? "#FB7185" : state === "sel" ? color : P.line;
  return { font: "inherit", fontFamily: KFONT, color: P.ink, cursor: "pointer", minHeight: 96, borderRadius: 24, border: `3px solid ${border}`, background: state === "right" ? "#DCFCE7" : state === "wrong" ? "#FFE4E6" : state === "sel" ? `${color}22` : P.card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: 10, opacity: state === "dim" ? 0.45 : 1, boxShadow: "0 4px 12px rgba(168,85,247,.10)", animation: state === "wrong" ? "lyWiggle .4s ease" : state === "right" ? "lyPop .45s ease" : undefined };
}
function ActivityView({ P, a, theme }: { P: Pal; a: Activity; theme: LTheme }) {
  const t = THEMES[theme];
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [built, setBuilt] = useState<string[]>([]);
  const [tapped, setTapped] = useState<number[]>([]);
  const tappedRef = useRef<number[]>([]);
  const [spark, setSpark] = useState(0);
  const win = () => { setSolved(true); setSpark((s) => s + 1); };
  const oops = (id: string) => { setWrong(id); setTries((n) => n + 1); setTimeout(() => setWrong((w) => (w === id ? null : w)), 600); };
  const reset = () => { setSolved(false); setWrong(null); setSel(null); setMatched([]); setBuilt([]); setTapped([]); tappedRef.current = []; };

  let content: ReactNode = null;
  if (a.t === "pick") {
    content = (
      <div style={{ display: "grid", gridTemplateColumns: a.options.length > 3 ? "repeat(2, minmax(0, 1fr))" : `repeat(${a.options.length}, minmax(0, 1fr))`, gap: 12 }}>
        {a.options.map((op) => {
          const st = solved && op.id === a.answer ? "right" : wrong === op.id ? "wrong" : solved ? "dim" : "idle";
          return (
            <button key={op.id} className="ly-tap" disabled={solved} onClick={() => { if (op.id === a.answer) win(); else oops(op.id); }} style={{ ...optTile(P, st, t.c), minHeight: 120 }}>
              {op.pic ? <Picture p={op.pic} size={64} ink={P.ink} /> : null}
              {op.label ? <span style={{ fontSize: 16, fontWeight: 800, textAlign: "center" }}>{op.label}</span> : null}
              {st === "right" ? <span style={{ fontSize: 22 }}>⭐</span> : null}
            </button>
          );
        })}
      </div>
    );
  } else if (a.t === "match") {
    const left = a.pairs.map((p) => p[0]);
    const right = shuffle(a.pairs.map((p) => p[1]), a.pairs.length + 3);
    const partner = (id: string) => a.pairs.find((p) => p[0].id === id || p[1].id === id);
    const tap = (op: Opt, side: "L" | "R") => {
      if (solved || matched.includes(op.id)) return;
      if (!sel || sel === op.id) { setSel(sel === op.id ? null : op.id); return; }
      const selSide = left.some((x) => x.id === sel) ? "L" : "R";
      if (selSide === side) { setSel(op.id); return; }
      const pr = partner(op.id);
      if (pr && (pr[0].id === sel || pr[1].id === sel)) {
        const nm = [...matched, op.id, sel];
        setMatched(nm); setSel(null);
        if (nm.length === a.pairs.length * 2) win(); else setSpark((s) => s + 1);
      } else { setSel(null); oops(op.id); }
    };
    const col = (ops: Opt[], side: "L" | "R") => (
      <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minWidth: 0 }}>
        {ops.map((op) => {
          const st = matched.includes(op.id) ? "right" : wrong === op.id ? "wrong" : sel === op.id ? "sel" : "idle";
          return (
            <button key={op.id} className="ly-tap" onClick={() => tap(op, side)} style={optTile(P, st, t.c)}>
              {op.pic ? <Picture p={op.pic} size={56} ink={P.ink} /> : null}
              {op.label ? <span style={{ fontSize: 15, fontWeight: 800, textAlign: "center" }}>{op.label}</span> : null}
            </button>
          );
        })}
      </div>
    );
    content = <div style={{ display: "flex", gap: 12 }}>{col(left, "L")}{col(right, "R")}</div>;
  } else if (a.t === "order") {
    const pool = shuffle(a.items, a.items.length + 1);
    const label = (op: Opt) => (op.pic && op.pic.t === "word" ? op.pic.w : op.label ?? "");
    content = (
      <div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, minHeight: 76, padding: 10, borderRadius: 22, border: `3px dashed ${solved ? "#22C55E" : t.c}88`, background: P.card2, alignItems: "center", justifyContent: "center" }}>
          {built.length === 0 ? <span style={{ color: P.ink2, fontWeight: 800 }}>Tap in order 👇</span> : null}
          {built.map((id, i) => {
            const op = a.items.find((x) => x.id === id)!;
            return (
              <button key={`${id}-${i}`} className="ly-tap" disabled={solved} onClick={() => setBuilt(built.filter((_, k) => k !== i))} style={{ ...optTile(P, solved ? "right" : "sel", t.c), minHeight: 60, minWidth: 60, flexDirection: "row", padding: "6px 12px" }}>
                <span style={{ fontSize: 13, fontWeight: 900, color: t.c }}>{i + 1}</span>
                {op.pic && op.pic.t !== "word" ? <Picture p={op.pic} size={40} ink={P.ink} /> : null}
                {label(op) ? <span style={{ fontSize: 20, fontWeight: 900 }}>{label(op)}</span> : null}
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12, justifyContent: "center" }}>
          {pool.map((op) => {
            const used = built.includes(op.id);
            return (
              <button key={op.id} className="ly-tap" disabled={used || solved} onClick={() => {
                const nb = [...built, op.id];
                setBuilt(nb);
                if (nb.length === a.items.length) {
                  if (nb.every((id, i) => id === a.items[i].id)) win();
                  else { oops("order"); setTimeout(() => setBuilt([]), 800); }
                }
              }} style={{ ...optTile(P, used ? "dim" : wrong === "order" && built.includes(op.id) ? "wrong" : "idle", t.c), minHeight: 70, minWidth: 70, padding: "8px 14px" }}>
                {op.pic && op.pic.t !== "word" ? <Picture p={op.pic} size={44} ink={P.ink} /> : null}
                {label(op) ? <span style={{ fontSize: 22, fontWeight: 900 }}>{label(op)}</span> : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  } else if (a.t === "count") {
    const total = a.count;
    content = (
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 44, fontWeight: 900, color: t.c }}>{tapped.length}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 6 }}>
          {Array.from({ length: total }, (_, i) => {
            const on = tapped.includes(i);
            return (
              <button key={i} className="ly-tap" onClick={() => {
                const nt = tappedRef.current.includes(i) ? tappedRef.current.filter((k) => k !== i) : [...tappedRef.current, i];
                tappedRef.current = nt;
                setTapped(nt);
                if (nt.length === total) win(); else setSolved(false);
              }} data-count-item="1" aria-label={`item ${i + 1}${on ? ", counted" : ""}`} style={{ position: "relative", width: 78, height: 78, borderRadius: 26, border: `3px solid ${on ? "#22C55E" : P.line}`, background: on ? "#DCFCE7" : P.card, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 42 }}>
                <Picture p={a.item} size={a.item.t === "ten" ? 44 : 44} ink={P.ink} />
                {on ? <span style={{ position: "absolute", right: -6, top: -8, width: 30, height: 30, borderRadius: 15, background: "#22C55E", color: "#fff", fontSize: 15, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", animation: "lyPop .35s ease both" }}>{tapped.indexOf(i) + 1}</span> : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  const say = a.t === "pick" ? a.say : undefined;
  return (
    <div style={{ position: "relative" }}>
      <div style={{ fontSize: 23, lineHeight: "30px", fontWeight: 900, textAlign: "center", margin: "4px 0 14px" }}>{a.prompt}</div>
      {content}
      {solved ? (
        <div style={{ position: "relative", marginTop: 16, textAlign: "center", padding: "12px 10px", borderRadius: 22, background: "linear-gradient(135deg, #FCE7F3, #EDE9FE)", border: "2px solid #F9A8D4", animation: "lyPop .5s ease both" }}>
          <SparkleBurst seed={spark} />
          <div style={{ fontSize: 24, fontWeight: 900, color: "#9D174D" }}>✨ You did it! ⭐</div>
          {say ? <div style={{ fontSize: 17, fontWeight: 700, color: "#6B2150", marginTop: 2 }}>{say}</div> : null}
        </div>
      ) : wrong ? (
        <div style={{ marginTop: 14, textAlign: "center", fontSize: 18, fontWeight: 800, color: P.ink2 }}>Try again! You can do it 💪</div>
      ) : tries > 0 ? <div style={{ marginTop: 14, textAlign: "center", fontSize: 16, fontWeight: 700, color: P.ink2 }}>Keep going! ✨</div> : null}
      {solved || built.length > 0 || tapped.length > 0 || matched.length > 0 ? <div style={{ textAlign: "center", marginTop: 10 }}><button className="ly-tap" onClick={reset} style={{ ...softBtn(P), minHeight: 44, fontSize: 15 }}>↺ Play again</button></div> : null}
    </div>
  );
}

function Check({ P, l, onScore }: { P: Pal; l: LLesson; onScore: (s: [number, number]) => void }) {
  const [ans, setAns] = useState<Record<number, number>>({});
  const right = l.check.filter((q, i) => ans[i] === q.answer).length;
  useEffect(() => { onScore([right, l.check.length]); }, [right, l.check.length, onScore]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: P.ink2, textAlign: "center" }}>Grown-up: read each question out loud. Lyla taps her answer.</div>
      {l.check.map((q, i) => {
        const picked = ans[i];
        return (
          <div key={i} style={cardStyle(P)}>
            <div style={{ fontSize: 20, fontWeight: 900, lineHeight: "26px" }}>{i + 1}. {q.q}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
              {q.options.map((op, j) => {
                const isPicked = picked === j;
                const st = picked === undefined ? "idle" : j === q.answer ? "right" : isPicked ? "wrong" : "dim";
                return <button key={j} className="ly-tap" disabled={picked !== undefined} onClick={() => setAns({ ...ans, [i]: j })} style={{ ...optTile(P, st, PINK), minHeight: 56, flexDirection: "row", justifyContent: "flex-start", padding: "8px 16px", fontSize: 19, fontWeight: 800 }}><span style={{ flex: 1, textAlign: "left" }}>{op}</span>{st === "right" && picked !== undefined ? "⭐" : st === "wrong" ? "💭" : ""}</button>;
              })}
            </div>
          </div>
        );
      })}
      {Object.keys(ans).length === l.check.length ? <div style={{ textAlign: "center", fontSize: 20, fontWeight: 900, color: P.pink, animation: "lyPop .5s ease both" }}>⭐ {right} of {l.check.length} right! ⭐</div> : null}
    </div>
  );
}
