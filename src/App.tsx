import { useState, useEffect, useMemo, useRef, useGrokTheme } from "./kit";
import type { ReactNode, CSSProperties, PointerEvent, GrokTheme } from "./kit";
import { LKEY, LylaSection, cleanLyla, readLyla, saveLyla, lylaSeed } from "./lyla";
import type { LylaProg } from "./lylaContent";

type AnimKind =
  | "limit" | "asym" | "secant" | "shape" | "chain" | "parts" | "optim" | "ripple" | "mvt" | "riemann" | "accum"
  | "atom" | "orbitals" | "ionic" | "polarity" | "lewis" | "vsepr" | "imf" | "molemap" | "limiting" | "beaker" | "redox"
  | "cell" | "secretory" | "membrane" | "etc" | "mitosis" | "polymer" | "enzyme" | "dna" | "unzip" | "translate"
  | "seats" | "venn" | "bill"
  | "statements" | "waterfall" | "multiple" | "dscr" | "stack" | "ledger" | "breakeven" | "npv" | "sd" | "stats" | "fourp" | "bottleneck" | "porter" | "zopa";
type Vis =
  | { t: "flow"; steps: string[] }
  | { t: "domino"; steps: string[] }
  | { t: "cycle"; nodes: string[]; center?: string }
  | { t: "nest"; layers: string[]; hc?: number[] }
  | { t: "timeline"; items: [string, string][] }
  | { t: "tri"; nodes: [string, string, string]; edges: [string, string, string]; center?: string }
  | { t: "trend"; across: string; down: string; max: "bl" | "tr" }
  | { t: "split"; a: [string, string[]]; b: [string, string[]] }
  | { t: "eq"; lines: string[] }
  | { t: "steps"; lines: string[] }
  | { t: "tiles"; items: [string, string][] }
  | { t: "anim"; k: AnimKind }
  | { t: "practice"; probs: Prob[] }
  | { t: "flash"; cards: [string, string][] }
  | { t: "source"; text: string; cite: string }
  | { t: "debate"; views: [string, string][] }
  | { t: "essay"; prompt: string; outline: string[] };
type Prob = [string, string, string[], string];

type Card = { h: string; b: string; v: Vis; k: string };
type MC = { t: "mc"; q: string; o: string[]; a: number; w: string };
type OR = { t: "order"; q: string; o: string[]; w: string };
type FI = { t: "fill"; q: string; acc: string[]; w: string };
type Q = MC | OR | FI;
type Unit = { id: string; title: string; sub: string; tag?: string; track?: string; course?: string; cards?: Card[]; quiz?: Q[]; outline?: string[]; tier?: number; links?: [string, string][]; refs?: string[] };
const TIER_NAMES = ["", "College foundations", "Upper-division", "Graduate", "Doctoral · research frontier"];
const TIER_SHORT = ["", "Tier 1 · Foundations", "Tier 2 · Upper-division", "Tier 3 · Graduate", "Tier 4 · Doctoral"];
const TIER_COL = ["#64748B", "#0EA5E9", "#8B5CF6", "#F97316", "#E11D48"];
type Subject = { id: string; name: string; c: string; on: string; g: [string, string]; icon: string; blurb: string; units: Unit[] };

const F = (...steps: string[]): Vis => ({ t: "flow", steps });
const DO = (...steps: string[]): Vis => ({ t: "domino", steps });
const TL = (...items: [string, string][]): Vis => ({ t: "timeline", items });
const TI = (...items: [string, string][]): Vis => ({ t: "tiles", items });
const SP = (a: [string, string[]], b: [string, string[]]): Vis => ({ t: "split", a, b });
const EQ = (...lines: string[]): Vis => ({ t: "eq", lines });
const ST = (...lines: string[]): Vis => ({ t: "steps", lines });
const CY = (center: string, ...nodes: string[]): Vis => ({ t: "cycle", nodes, center });
const AN = (k: AnimKind): Vis => ({ t: "anim", k });
const PR = (...probs: Prob[]): Vis => ({ t: "practice", probs });
const FC = (...cards: [string, string][]): Vis => ({ t: "flash", cards });
const PS = (text: string, cite: string): Vis => ({ t: "source", text, cite });
const DB = (...views: [string, string][]): Vis => ({ t: "debate", views });
const ES = (prompt: string, ...outline: string[]): Vis => ({ t: "essay", prompt, outline });
const C = (h: string, b: string, v: Vis, k: string): Card => ({ h, b, v, k });
const q = (qq: string, o: string[], a: number, w: string): Q => ({ t: "mc", q: qq, o, a, w });
const ord = (qq: string, o: string[], w: string): Q => ({ t: "order", q: qq, o, w });
const fill = (qq: string, acc: string[], w: string): Q => ({ t: "fill", q: qq, acc, w });

const IC = {
  calc: "M15.5 3.5c-2.2-.6-3.5.8-3.5 3v11c0 2.2-1.3 3.6-3.5 3",
  chem: "M9 3h6M10 3v6l-5.2 9.1A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.9L14 9V3M7.4 15h9.2",
  bio: "M5 19C5 10.7 10.7 5 19 5c0 8.3-5.7 14-14 14zM5 19l7.5-7.5",
  gov: "M3 9.5L12 4l9 5.5M5 10v8M9.7 10v8M14.3 10v8M19 10v8M3 20h18",
  hist: "M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9",
  flame: "M12 3c.6 3.2 4.5 4.8 4.5 9.5a4.5 4.5 0 0 1-9 0c0-2.4 1.4-3.6 2-5.6 1 .9 1.6 1.9 1.7 3 .9-2 1-4.4.8-6.9z",
  check: "M5 12.5l4.2 4.2L19 7",
  review: "M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5",
  book: "M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19",
  close: "M6 6l12 12M18 6L6 18",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  spark: "M12 3l2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3z",
  replay: "M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5",
  play: "M8 5v14l11-7z",
  biz: "M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M4 13h16M11 13v2h2v-2",
  map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
  trig: "M4 20h16L4 5zM4 16h4v4",
  geom: "M4 4h16v16H4zM12 7a5 5 0 1 0 .01 0z",
  alg: "M5 5l14 14M19 5L5 19",
};

// ---------- Math renderer: plain strings with a tiny markup, drawn with HTML/CSS (no LaTeX shown to the reader) ----------
// @f{num}{den} fraction · @int{lo}{hi} integral with limits · @i plain integral sign · @lim{x→a} · @sqrt{..}
// @ddx d/dx · @dd{t} d/dt · @sum{lo}{hi} · @ev{lo}{hi} evaluation bar limits · @1..@6{..} color · @n{..} changed part
// @x{..} struck out · @s{..} small (states) · ^{..} / _{..} scripts · Unicode ²₂ become real super/subscripts · ___ blank
const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "−", "⁼": "=", "⁽": "(", "⁾": ")", "ⁿ": "n", "ⁱ": "i", "ˣ": "x", "ʸ": "y", "ᵃ": "a", "ᵇ": "b", "ᶜ": "c", "ᵈ": "d", "ᵉ": "e", "ᵏ": "k", "ᵐ": "m", "ᵗ": "t", "ᵘ": "u", "ʳ": "r", "ˢ": "s" };
const SUB: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "₊": "+", "₋": "−", "₌": "=", "₍": "(", "₎": ")", "ₐ": "a", "ₑ": "e", "ₒ": "o", "ₓ": "x", "ₕ": "h", "ₖ": "k", "ₗ": "l", "ₘ": "m", "ₙ": "n", "ₚ": "p", "ₛ": "s", "ₜ": "t", "ᵢ": "i", "ᵣ": "r", "ᵤ": "u", "ᵥ": "v", "ⱼ": "j" };
const ARGS: Record<string, number> = { f: 2, int: 2, i: 0, lim: 1, sqrt: 1, ddx: 0, dd: 1, sum: 2, ev: 2, n: 1, x: 1, s: 1, "1": 1, "2": 1, "3": 1, "4": 1, "5": 1, "6": 1 };
type PS = { i: number; k: number };

function mArg(s: string, st: PS): ReactNode[] {
  if (s[st.i] === "{") { st.i++; return mParse(s, st, true); }
  if (st.i < s.length) { const ch = s[st.i]; st.i++; return [ch]; }
  return [];
}
function mCmd(name: string, a: ReactNode[][], key: number): ReactNode {
  switch (name) {
    case "f": return <span key={key} className="mf"><span>{a[0]}</span><span>{a[1]}</span></span>;
    case "ddx": return <span key={key} className="mf"><span>d</span><span>dx</span></span>;
    case "dd": return <span key={key} className="mf"><span>d</span><span>d{a[0]}</span></span>;
    case "int": return <span key={key} className="mint"><span className="sg">∫</span><span className="lm"><span>{a[1]}</span><span>{a[0]}</span></span></span>;
    case "i": return <span key={key} className="mbig">∫</span>;
    case "sum": return <span key={key} className="msum"><span className="lm">{a[1]}</span><span className="sg">∑</span><span className="lm">{a[0]}</span></span>;
    case "ev": return <span key={key} className="mev"><span>{a[1]}</span><span>{a[0]}</span></span>;
    case "lim": return <span key={key} className="mlim"><span>lim</span><span>{a[0]}</span></span>;
    case "sqrt": return (
      <span key={key} className="msq">
        <svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0.5 12.5 L2.6 11 L5.4 19.4 L9.6 0.6 L10 0.6" fill="none" stroke="currentColor" strokeWidth="1.3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>
        <span className="rad">{a[0]}</span>
      </span>
    );
    case "n": return <span key={key} className="mnw">{a[0]}</span>;
    case "x": return <span key={key} className="mxx">{a[0]}</span>;
    case "s": return <span key={key} className="msm">{a[0]}</span>;
    default: return <span key={key} className={`mh mc${name}`}>{a[0]}</span>;
  }
}
function mParse(s: string, st: PS, stop: boolean): ReactNode[] {
  const out: ReactNode[] = [];
  let buf = "";
  const flush = () => { if (buf) { out.push(buf); buf = ""; } };
  let guard = 0;
  while (st.i < s.length && guard++ < 5000) {
    const ch = s[st.i];
    if (stop && ch === "}") { st.i++; break; }
    if (ch === "@") {
      const mm = /^@([a-z]+|[1-6])/.exec(s.slice(st.i, st.i + 8));
      if (mm && ARGS[mm[1]] !== undefined) {
        flush();
        st.i += mm[0].length;
        const args: ReactNode[][] = [];
        for (let a = 0; a < ARGS[mm[1]]; a++) args.push(mArg(s, st));
        out.push(mCmd(mm[1], args, st.k++));
        continue;
      }
    }
    if (ch === "_" && s[st.i + 1] === "_") {
      flush();
      while (s[st.i] === "_") st.i++;
      out.push(<span key={st.k++} className="mbl" />);
      continue;
    }
    if (ch === "^" || ch === "_") {
      flush(); st.i++;
      const a = mArg(s, st);
      out.push(<span key={st.k++} className={ch === "^" ? "msp" : "msb"}>{a}</span>);
      continue;
    }
    if (SUP[ch] !== undefined || SUB[ch] !== undefined) {
      flush();
      const map = SUP[ch] !== undefined ? SUP : SUB;
      let t = "";
      while (st.i < s.length && map[s[st.i]] !== undefined) { t += map[s[st.i]]; st.i++; }
      out.push(<span key={st.k++} className={map === SUP ? "msp" : "msb"}>{t}</span>);
      continue;
    }
    buf += ch; st.i++;
  }
  flush();
  return out;
}
/** Render text that may contain math. Never throws: bad markup falls back to the raw string. */
function mx(s: string, display = false): ReactNode {
  try { return <span className={display ? "mx mxd" : "mx"}>{mParse(s, { i: 0, k: 0 }, false)}</span>; } catch (e) { return s; }
}

// Vivid highlight colors for math and diagrams: rose, sky, violet, orange, green, pink.
const HL_LIGHT = ["#E11D48", "#0284C7", "#7C3AED", "#C2410C", "#059669", "#DB2777"];
const HL_DARK = ["#FB7185", "#38BDF8", "#A78BFA", "#FB923C", "#34D399", "#F472B6"];
const CONF = ["#FF4D6D", "#FFB703", "#3A86FF", "#8338EC", "#06D6A0", "#FB5607"];
const FLAME: [string, string] = ["#FF9F0A", "#FF3B30"];
const GOOD = "#12B76A", BAD = "#F04438";

const SUBJECTS: Subject[] = [
  {
    id: "calc", name: "Calculus", c: "#4361EE", on: "#FFFFFF", g: ["#3A86FF", "#7048E8"], icon: IC.calc,
    blurb: "Limits, derivatives, and integrals through Calc II, starting from your diagnostic.",
    units: [
      {
        id: "calc-limits", title: "Limits", sub: "Approaching a value, and the 0/0 playbook", tag: "Needed a hint",
        cards: [
          C("What a limit asks", "A limit asks what f(x) approaches as x gets close to a number, not what happens exactly there. For @f{x² − 4}{x − 2}, the graph is the line y = x + 2 with a hole at x = 2. From both sides, the y-values close in on 4. [1][2][3]", AN("limit"), "@lim{x→a} f(x) = L means f(x) gets as close to L as you like when x is close enough to a."),
          C("The 0/0 playbook", "0/0 is an indeterminate form. It doesn't mean the limit fails to exist; it means the expression is hiding the answer.", F("Substitute | plug in x = a first", "Got a number? | that's the limit (when f is continuous there)", "Got 0/0? | indeterminate: simplify, don't stop", "Simplify | factor and cancel, or multiply by a conjugate", "Substitute again | plug a into the simplified form"), "0/0 → simplify. A nonzero number over 0 → infinite or no limit."),
          C("Factor and cancel", "Your diagnostic question. Use the difference of squares, a² − b² = (a − b)(a + b). Canceling (x − 2) is fine because a limit never uses x = 2 itself. Tap through it one step at a time.", ST("@lim{x→2} @f{x² − 4}{x − 2} | substituting gives 0/0", "= @lim{x→2} @f{@n{(x − 2)(x + 2)}}{x − 2} | difference of squares", "= @lim{x→2} @n{(x + 2)} | cancel the common factor (x − 2)", "= 2 + 2 = @n{4} | substitute again"), "Look for a factor of (x − a) hiding in both top and bottom."),
          C("The conjugate trick", "When a square root produces 0/0, multiply top and bottom by the conjugate. The top becomes (x + 4) − 4 = x, which cancels.", ST("@lim{x→0} @f{@sqrt{x + 4} − 2}{x} | 0/0 with a root", "= @lim{x→0} @f{@sqrt{x + 4} − 2}{x} · @n{@f{@sqrt{x + 4} + 2}{@sqrt{x + 4} + 2}} | multiply by the conjugate", "= @lim{x→0} @f{@n{x}}{x(@sqrt{x + 4} + 2)} | top: (x + 4) − 4 = x", "= @lim{x→0} @f{1}{@sqrt{x + 4} + 2} | cancel x", "= @f{1}{@sqrt{4} + 2} = @n{@f{1}{4}} | substitute"), "Square root + 0/0 → try the conjugate."),
          C("Limits at infinity", "As x → ∞, only the highest powers matter: @f{3x² + 1}{x² − 5} → @f{3}{1} = 3. Compare degrees: top lower → 0; equal → ratio of leading coefficients; top higher → grows without bound. One special limit to know: @lim{x→0} @f{sin x}{x} = 1.", AN("asym"), "Compare degrees first."),
          // deep:calc-limits
          C("Continuity: three checks", "f is continuous at a when all three hold. Polynomials, eˣ, sin and cos are continuous everywhere; rational functions are continuous wherever the bottom isn't 0. A removable discontinuity is a hole (like x = 2 above); a jump or a vertical asymptote is not removable.", F("1 · f(a) exists | the point is defined", "2 · @lim{x→a} f(x) exists | left and right limits agree", "3 · they match | @lim{x→a} f(x) = f(a)"), "Defined, limit exists, and they're equal."),
          C("Key facts to memorize", "These cover most limit questions on a Calc I exam.", EQ("@lim{x→0} @f{sin x}{x} = 1", "@lim{x→0} @f{1 − cos x}{x} = 0", "@lim{x→∞} (1 + @f{1}{x})^{x} = e", "One-sided: @lim{x→a} f exists ⇔ left limit = right limit", "Squeeze: g ≤ f ≤ h and g, h → L ⇒ f → L"), "Learn the special limits by heart."),
          C("Common mistakes", "These cost the most points.", SP(["Don't", ["Write 0/0 as the answer", "Cancel terms that are added, like @x{x}+2 over @x{x}", "Assume a hole means no limit", "Forget to check both sides at a jump"]], ["Do", ["Treat 0/0 as 'simplify first'", "Only cancel common factors", "A hole still has a limit", "Compare left and right limits"]]), "Cancel factors, never terms."),
          C("Practice: easy → hard", "Try each one on paper first, then reveal the solution one step at a time.", PR(
            ["Easy", "@lim{x→4} @f{x² − 16}{x − 4}", ["Substitute: @f{0}{0} | indeterminate", "Factor: @f{(x − 4)(x + 4)}{x − 4}", "Cancel to get x + 4", "Substitute 4: 4 + 4"], "8"],
            ["Easy", "@lim{x→∞} @f{5x³ − x}{2x³ + 7}", ["Degrees are equal (3 and 3)", "So the limit is the ratio of leading coefficients", "@f{5}{2}"], "@f{5}{2}"],
            ["Medium", "@lim{x→9} @f{@sqrt{x} − 3}{x − 9}", ["Substitute: @f{0}{0}", "Multiply top and bottom by @sqrt{x} + 3", "Top becomes x − 9, which cancels", "Left with @f{1}{@sqrt{x} + 3}", "Substitute 9: @f{1}{3 + 3}"], "@f{1}{6}"],
            ["Hard", "Find k so that f(x) = kx + 1 for x < 2 and f(x) = x² for x ≥ 2 is continuous.", ["Left limit at 2: 2k + 1", "Right limit and f(2): 2² = 4", "Set them equal: 2k + 1 = 4", "Solve: k = @f{3}{2}"], "k = @f{3}{2}"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Flip through these now. After you finish the unit they join your spaced Flashcards review.", FC(["What does 0/0 mean for a limit?", "Indeterminate: simplify (factor, cancel, conjugate) and substitute again."], ["@lim{x→0} @f{sin x}{x} = ?", "1"], ["Three conditions for continuity at a", "f(a) is defined, @lim{x→a} f(x) exists, and they're equal."], ["Limit at ∞ when the degrees are equal", "Ratio of the leading coefficients."], ["When does a two-sided limit exist?", "When the left and right limits exist and are equal."]), "Retrieval beats rereading."),
        ],
        quiz: [
          fill("@lim{x→3} @f{x² − 9}{x − 3} = ___", ["6"], "@f{(x − 3)(x + 3)}{x − 3} = x + 3, which is 6 at x = 3."),
          q("Direct substitution gives 0/0. What does that tell you?", ["The limit is 0", "The limit does not exist", "It's indeterminate: simplify and try again", "The limit is 1"], 2, "0/0 is a signal to simplify, not an answer."),
          q("@lim{x→1} @f{x² − 3x + 2}{x − 1} = ?", ["−1", "1", "0", "2"], 0, "x² − 3x + 2 = (x − 1)(x − 2). Cancel to get x − 2, which is −1 at x = 1."),
          ord("Put the 0/0 playbook in order", ["Substitute x = a", "Notice 0/0: indeterminate", "Factor or use a conjugate", "Cancel the common factor", "Substitute again"], "Substitute, spot 0/0, simplify, cancel, substitute again."),
          q("@lim{x→0} @f{sin(3x)}{x} = ?", ["1", "0", "@f{1}{3}", "3"], 3, "Rewrite as 3 · @f{sin(3x)}{3x}. The fraction → 1, so the limit is 3."),
        ],
      },
      {
        id: "calc-chain", title: "Derivatives & the Chain Rule", sub: "Slopes, rules, and functions inside functions", tag: "Needed a hint",
        cards: [
          C("A derivative is a slope", "f′(x) is the instantaneous rate of change: the slope of the tangent line. Watch the secant through P and Q turn into the tangent as Q slides in: f′(x) = @lim{h→0} @f{f(x + h) − f(x)}{h}. [1][2]", AN("secant"), "Derivative = slope of the curve at one point."),
          C("Your rule toolkit", "The power rule is already solid from your diagnostic. These are the other building blocks; the chain rule combines them.", TI(["Power ✓", "@ddx xⁿ = n·xⁿ⁻¹"], ["Product", "(fg)′ = f′g + fg′"], ["Quotient", "(f/g)′ = @f{f′g − fg′}{g²}"], ["Trig", "(sin x)′ = cos x · (cos x)′ = −sin x"], ["Exponential", "(eˣ)′ = eˣ"], ["Log", "(ln x)′ = @f{1}{x}"]), "Quotient rule: low d-high minus high d-low, over low squared."),
          C("Chain rule: outside, then inside", "For f(g(x)): differentiate the @1{outer} function, leave the @2{inside} alone, then multiply by the derivative of the inside: @ddx f(g(x)) = @1{f′(g(x))} · @2{g′(x)}.", AN("chain"), "@ddx @1{sin(@2{x²})} = @1{cos(@2{x²})} · @2{2x}"),
          C("Chain rule, worked", "Same three moves every time: @1{outer derivative}, inside unchanged, times the @2{inner derivative}. Tap for each example.", ST("@ddx @1{(@2{3x + 1})⁵} = @1{5(@2{3x + 1})⁴} · @2{3} = @n{15(3x + 1)⁴} | power outside, linear inside", "@ddx @1{e^{@2{x³}}} = @1{e^{@2{x³}}} · @2{3x²} = @n{3x²e^{x³}} | eᵘ stays eᵘ", "@ddx @1{ln(@2{x² + 1})} = @1{@f{1}{@2{x² + 1}}} · @2{2x} = @n{@f{2x}{x² + 1}} | 1 over the inside, times its derivative", "@ddx @1{@sqrt{@2{x² + 9}}} = @1{@f{1}{2@sqrt{@2{x² + 9}}}} · @2{2x} = @n{@f{x}{@sqrt{x² + 9}}} | a root is the ½ power"), "The last operation applied to x is the outer function."),
          C("Layers of nesting", "With three layers, keep peeling: @ddx sin²(4x) = @1{2 sin(4x)} · @3{cos(4x)} · @2{4} = 8 sin(4x) cos(4x).", { t: "nest", layers: ["Outer | ( □ )²  →  2( □ )", "Middle | sin( □ )  →  cos( □ )", "Inner | 4x  →  4"], hc: [0, 2, 1] }, "One factor per layer, outside to inside."),
          // deep:calc-chain
          C("Product & quotient rules, worked", "Two full examples with every step.", ST("@ddx [x² sin x] | product rule: f′g + fg′", "= @1{2x}·sin x + x²·@2{cos x} | f = x², g = sin x", "@ddx @f{x² + 1}{x − 1} | quotient rule", "= @f{@1{2x}(x − 1) − (x² + 1)·@2{1}}{(x − 1)²} | low d-high minus high d-low", "= @n{@f{x² − 2x − 1}{(x − 1)²}} | expand the top: 2x² − 2x − x² − 1"), "Write f, g, f′, g′ first, then plug in."),
          C("Common mistakes", "The chain rule's missing inner factor is the #1 error on exams.", SP(["Wrong", ["@ddx sin(3x) = cos(3x)", "(fg)′ = f′·g′", "@ddx eˣ² = x²eˣ²⁻¹", "Quotient top in the wrong order"]], ["Right", ["= 3cos(3x)", "= f′g + fg′", "= 2x·e^{x²}", "f′g − fg′ (order matters)"]]), "Always ask: what's inside?"),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "@ddx (4x³ − 5x + 2)", ["Power rule term by term", "12x² − 5 + 0"], "12x² − 5"],
            ["Medium", "@ddx x³eˣ", ["Product rule: f = x³, g = eˣ", "f′ = 3x², g′ = eˣ", "3x²eˣ + x³eˣ", "Factor: x²eˣ(3 + x)"], "x²eˣ(x + 3)"],
            ["Medium", "@ddx cos³(2x)", ["Three layers: ( )³, cos( ), 2x", "Outer: 3cos²(2x)", "Middle: −sin(2x)", "Inner: 2", "Multiply: 3cos²(2x)·(−sin 2x)·2"], "−6cos²(2x) sin(2x)"],
            ["Hard", "@ddx e^{sin(x²)}", ["Outer eᵘ stays e^{sin(x²)}", "Middle: cos(x²)", "Inner: 2x", "Multiply all three"], "2x·cos(x²)·e^{sin(x²)}"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Quick recall of every rule.", FC(["Product rule", "(fg)′ = f′g + fg′"], ["Quotient rule", "(f/g)′ = @f{f′g − fg′}{g²}"], ["Chain rule", "@ddx f(g(x)) = f′(g(x))·g′(x)"], ["@ddx tan x", "sec²x"], ["@ddx aˣ", "aˣ ln a"], ["@ddx ln(u)", "@f{u′}{u}"]), "Say the rule out loud before flipping."),
        ],
        quiz: [
          q("@ddx (2x − 5)⁴ = ?", ["4(2x − 5)³", "8(2x − 5)³", "8(2x − 5)⁴", "4(2x)³"], 1, "Outer: 4(2x − 5)³. Inner derivative: 2. Product: 8(2x − 5)³."),
          fill("@ddx sin(x²) = ___ · cos(x²)", ["2x"], "Outer gives cos(x²); the inner derivative is 2x."),
          q("@ddx ln(x² + 1) = ?", ["@f{1}{x² + 1}", "@f{2x}{x² + 1}", "2x·ln(x² + 1)", "@f{1}{2x}"], 1, "1 over the inside, times the inside's derivative, 2x."),
          ord("Order the chain-rule moves for @ddx (3x + 1)⁵", ["Identify outer ( )⁵ and inner 3x + 1", "Differentiate the outer: 5( )⁴", "Keep the inside: 5(3x + 1)⁴", "Multiply by the inner derivative, 3"], "Result: 15(3x + 1)⁴."),
          q("@ddx e^{5x} = ?", ["e^{5x}", "5e^{5x}", "5x·e^{5x − 1}", "e⁵"], 1, "eᵘ stays eᵘ; multiply by u′ = 5."),
        ],
      },
      {
        id: "calc-implicit", title: "Implicit Differentiation", sub: "When y won't solve out neatly", tag: "New",
        cards: [
          C("The idea", "Some curves, like x² + y² = 25, aren't one function y = f(x). Differentiate both sides with respect to x anyway, treating y as a function of x. Every time you differentiate a y-term, the chain rule attaches a factor dy/dx, written y′. [1][2]", F("Differentiate both sides in x | y-terms get a y′", "Collect the y′ terms | move them to one side", "Factor out y′ | ", "Divide | y′ = …"), "@ddx y² = 2y·y′, not 2y."),
          C("Worked: a circle", "Find the slope of x² + y² = 25 at (3, 4).", ST("x² + y² = 25 | differentiate both sides", "2x + 2y·@n{y′} = 0 | chain rule on y²", "y′ = −@f{x}{y} | solve", "At (3, 4): y′ = @n{−@f{3}{4}} | plug in last"), "Check: the radius to (3, 4) has slope 4/3; the tangent is perpendicular, −3/4 ✓"),
          C("Worked: product with y", "Folium of Descartes: x³ + y³ = 6xy. The right side needs the product rule.", ST("3x² + 3y²y′ = 6y + 6x·y′ | product rule on 6xy", "3y²y′ − 6xy′ = 6y − 3x² | y′ terms left", "y′(3y² − 6x) = 6y − 3x² | factor", "y′ = @n{@f{2y − x²}{y² − 2x}} | divide by 3 and simplify"), "Product rule whenever x and y are multiplied."),
          C("Inverse functions & log differentiation", "Implicit differentiation proves the inverse-trig rules, and taking ln of both sides handles variable powers like xˣ.", TI(["arcsin x", "@f{1}{@sqrt{1 − x²}}"], ["arctan x", "@f{1}{1 + x²}"], ["arccos x", "−@f{1}{@sqrt{1 − x²}}"], ["ln|x|", "@f{1}{x}"], ["xˣ", "ln y = x ln x ⇒ y′ = xˣ(ln x + 1)"]), "Variable base and exponent → take ln first."),
          C("Common mistakes", "Watch these.", SP(["Wrong", ["@ddx y³ = 3y²", "@ddx (xy) = y′", "@ddx xˣ = x·xˣ⁻¹", "Plugging numbers in before differentiating"]], ["Right", ["= 3y²·y′", "= y + x·y′", "use ln: xˣ(ln x + 1)", "differentiate first, plug in last"]]), "Every y-term gets a y′."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "xy = 6. Find y′ at (2, 3).", ["Product rule: y + x·y′ = 0", "y′ = −@f{y}{x}", "At (2, 3): −@f{3}{2}"], "−@f{3}{2}"],
            ["Medium", "x² + xy + y² = 7. Find y′.", ["2x + (y + xy′) + 2yy′ = 0", "y′(x + 2y) = −(2x + y)", "Divide"], "y′ = −@f{2x + y}{x + 2y}"],
            ["Medium", "eʸ = x. Find y′.", ["eʸ·y′ = 1", "y′ = @f{1}{eʸ}", "Since eʸ = x"], "y′ = @f{1}{x}"],
            ["Hard", "y = x^{sin x}. Find y′.", ["ln y = sin x · ln x", "@f{y′}{y} = cos x · ln x + @f{sin x}{x} | product rule", "Multiply by y"], "y′ = x^{sin x}(cos x ln x + @f{sin x}{x})"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["@ddx y² (y depends on x)", "2y·y′"], ["Slope of x² + y² = r² at (x, y)", "−@f{x}{y}"], ["@ddx arctan x", "@f{1}{1 + x²}"], ["@ddx arcsin x", "@f{1}{@sqrt{1 − x²}}"], ["When to use log differentiation", "Variable in both base and exponent, or big products/quotients."]), "y′ rides along with every y."),
        ],
        quiz: [
          q("For x² + y² = 25, y′ = ?", ["−@f{x}{y}", "@f{x}{y}", "−@f{y}{x}", "2x + 2y"], 0, "2x + 2yy′ = 0 ⇒ y′ = −x/y."),
          fill("@ddx y³ = 3y² · ___", ["y′", "y'", "dy/dx"], "Chain rule: y is a function of x."),
          q("@ddx arctan x = ?", ["@f{1}{1 + x²}", "sec²x", "@f{1}{@sqrt{1 − x²}}", "@f{−1}{1 + x²}"], 0, "Derived from tan y = x."),
          q("Best method for @ddx xˣ?", ["Power rule", "Exponential rule", "Logarithmic differentiation", "Quotient rule"], 2, "ln y = x ln x."),
        ],
      },
      {
        id: "calc-parts", title: "Integration by Parts", sub: "The product rule run in reverse", tag: "New",
        cards: [
          C("Product rule in reverse", "Use parts when the integrand is a product of two different kinds of functions, like x·eˣ, and u-substitution doesn't apply. The colors stay the same all lesson: @3{u}, @4{dv}, @5{du}, @6{v}. [1][2]", ST("(@3{u}@6{v})′ = @3{u}′@6{v} + @3{u}@6{v}′ | product rule", "@3{u}@6{v} = @i @6{v} @5{du} + @i @3{u} @4{dv} | integrate both sides", "@i @3{u} @4{dv} = @n{@3{u}@6{v} − @i @6{v} @5{du}} | rearrange"), "@i @3{u} @4{dv} = @3{u}@6{v} − @i @6{v} @5{du}"),
          C("Which tool?", "Where your diagnostic paused: x·eˣ looks like a chain-rule case, but x isn't the derivative of anything inside eˣ. Two separate functions means parts.", F("Look at the integrand | what's multiplied together?", "One piece is the inside's derivative? | → u-substitution", "Two unrelated functions? | → integration by parts", "Neither? | algebra, trig identities, partial fractions"), "@i 2x·cos(x²) dx → u-sub. @i x·cos x dx → parts."),
          C("Choosing u: LIATE", "Pick u from whichever type comes first; everything else is dv. You want u to get simpler when differentiated.", F("L | Logarithmic: ln x", "I | Inverse trig: arctan x", "A | Algebraic: x, x²", "T | Trig: sin x, cos x", "E | Exponential: eˣ"), "For x·eˣ, A beats E: @3{u = x}, @4{dv = eˣ dx}."),
          C("Worked: ∫x·eˣ dx", "This finishes question 5 from your diagnostic. Differentiate @3{u} to get @5{du}; integrate @4{dv} to get @6{v}; then plug into the formula.", AN("parts"), "Always check: @ddx [eˣ(x − 1)] = eˣ(x − 1) + eˣ = x·eˣ ✓"),
          C("Two classic tricks", "With only one function, let @4{dv = dx}. With x², apply parts twice.", SP(["@i ln x dx", ["@3{u = ln x}, @4{dv = dx}", "@5{du = @f{1}{x} dx}, @6{v = x}", "= x ln x − @i 1 dx", "= x ln x − x + C"]], ["@i x²·eˣ dx", ["@3{u = x²} → x²eˣ − @i 2x·eˣ dx", "parts again on @i 2x·eˣ dx", "= x²eˣ − 2x·eˣ + 2eˣ + C", "= eˣ(x² − 2x + 2) + C"]]), "Each round of parts lowers the power by one."),
          // deep:calc-parts
          C("Tabular shortcut", "When u is a polynomial and dv repeats nicely (eˣ, sin, cos), make two columns: differentiate u down to 0, integrate dv each row, and multiply diagonally with alternating signs + − + …", ST("@i x²eˣ dx | u = x², dv = eˣ", "D: x² → 2x → 2 → 0 | differentiate u", "I: eˣ → eˣ → eˣ → eˣ | integrate dv", "+x²eˣ − 2xeˣ + 2eˣ | diagonals, alternate signs", "= @n{eˣ(x² − 2x + 2) + C} | factor"), "Tabular = repeated parts, organized."),
          C("Common mistakes", "Parts errors are usually sign or choice errors.", SP(["Wrong", ["u = eˣ for x·eˣ (gets worse)", "Dropping the minus in uv − ∫v du", "Forgetting + C", "Forgetting v when integrating dv"]], ["Right", ["u = x (LIATE: A before E)", "uv − ∫v du, sign stays", "+ C on every indefinite integral", "Write all four: u, du, v, dv"]]), "Write the four boxes first."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "@i x sin x dx", ["u = x, dv = sin x dx", "du = dx, v = −cos x", "−x cos x − @i(−cos x) dx", "= −x cos x + sin x + C"], "−x cos x + sin x + C"],
            ["Medium", "@i x e^{2x} dx", ["u = x, dv = e^{2x} dx", "du = dx, v = @f{1}{2}e^{2x}", "@f{x}{2}e^{2x} − @i @f{1}{2}e^{2x} dx", "= @f{x}{2}e^{2x} − @f{1}{4}e^{2x} + C"], "@f{e^{2x}}{4}(2x − 1) + C"],
            ["Medium", "@i x ln x dx", ["LIATE: u = ln x, dv = x dx", "du = @f{1}{x} dx, v = @f{x²}{2}", "@f{x²}{2}ln x − @i @f{x}{2} dx", "= @f{x²}{2}ln x − @f{x²}{4} + C"], "@f{x²}{2}ln x − @f{x²}{4} + C"],
            ["Hard", "@i eˣ sin x dx", ["Parts: u = sin x → I = eˣ sin x − @i eˣ cos x dx", "Parts again: @i eˣ cos x dx = eˣ cos x + @i eˣ sin x dx", "So I = eˣ sin x − eˣ cos x − I", "2I = eˣ(sin x − cos x)", "Divide by 2"], "@f{eˣ(sin x − cos x)}{2} + C"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["Integration by parts formula", "@i u dv = uv − @i v du"], ["LIATE order", "Log, Inverse trig, Algebraic, Trig, Exponential"], ["@i ln x dx", "x ln x − x + C"], ["@i x eˣ dx", "eˣ(x − 1) + C"], ["When does the integral 'loop back'?", "eˣ·sin or eˣ·cos: parts twice, then solve for I."]), "u should get simpler."),
        ],
        quiz: [
          q("@i x·eˣ dx = ?", ["x·eˣ + C", "eˣ(x − 1) + C", "eˣ(x + 1) + C", "½x²·eˣ + C"], 1, "x·eˣ − @i eˣ dx = eˣ(x − 1) + C."),
          q("For @i x·ln x dx, LIATE says u = ?", ["x", "ln x", "x·ln x", "dx"], 1, "L comes before A, so u = ln x."),
          ord("Order the steps for @i x·cos x dx", ["Choose @3{u = x}, @4{dv = cos x dx}", "Find @5{du = dx}, @6{v = sin x}", "Write x·sin x − @i sin x dx", "Integrate: x·sin x + cos x + C"], "Check: @ddx (x sin x + cos x) = sin x + x cos x − sin x = x cos x ✓"),
          q("Which integral is best done with u-substitution?", ["@i x·eˣ dx", "@i x·cos x dx", "@i 2x·e^{x²} dx", "@i ln x dx"], 2, "2x is the derivative of the inside, x²."),
          fill("@i ln x dx = x ln x − ___ + C", ["x"], "u = ln x, dv = dx: x ln x − @i 1 dx = x ln x − x + C."),
        ],
      },
      {
        id: "calc-apps", title: "Applications of Derivatives", sub: "Shape, optimization, rates",
        cards: [
          C("Reading f′ and f″", "The first derivative tells you direction; the second tells you how the curve bends. f′ > 0: rising. f′ < 0: falling. f′ = 0: a possible peak or valley. f″ > 0: concave up ∪. f″ < 0: concave down ∩. Where f″ changes sign: an inflection point. [1][2]", AN("shape"), "f′ = direction, f″ = bend."),
          C("Optimization", "Example: 400 m of fence around a rectangle. x + y = 200, so A = x(200 − x). A′ = 200 − 2x = 0 gives x = 100: a 100 × 100 square, 10,000 m². The recipe: name the variables, write the objective, use the constraint to get one variable, set the derivative to 0, check endpoints.", AN("optim"), "The best value is where f′ = 0 or at an endpoint."),
          C("Related rates", "A circle's radius grows 2 cm/s. A = πr², so differentiate with respect to time (chain rule), then plug in r = 5.", AN("ripple"), "Differentiate first, plug in numbers last."),
          C("L'Hôpital's rule", "For 0/0 or ∞/∞: lim @f{f(x)}{g(x)} = lim @f{f′(x)}{g′(x)}. Differentiate top and bottom separately; this is not the quotient rule. Your diagnostic limit works this way too.", ST("@lim{x→2} @f{x² − 4}{x − 2} | 0/0, so L'Hôpital applies", "= @lim{x→2} @f{@n{2x}}{@n{1}} | differentiate top and bottom separately", "= @f{2(2)}{1} = @n{4} | same answer as factoring"), "Only for 0/0 or ∞/∞; top and bottom separately."),
          C("Mean Value Theorem", "If f is continuous on [a, b] and differentiable on (a, b), then some c in (a, b) has f′(c) = @f{f(b) − f(a)}{b − a}. Drive 120 miles in 2 hours and at some moment you were going exactly 60 mph.", AN("mvt"), "Instant rate = average rate, at least once."),
          // deep:calc-apps
          C("Related rates, worked", "A 10 ft ladder leans on a wall. The bottom slides away at 1 ft/s. How fast is the top sliding down when the bottom is 6 ft out?", ST("x² + y² = 100 | Pythagoras; x = bottom, y = top", "2x·@f{dx}{dt} + 2y·@f{dy}{dt} = 0 | differentiate in t", "x = 6 ⇒ y = 8 | plug in only now", "6(1) + 8·@f{dy}{dt} = 0 | dx/dt = 1", "@f{dy}{dt} = @n{−@f{3}{4} ft/s} | negative: sliding down"), "Equation → d/dt → then numbers."),
          C("Optimization, worked", "Cut equal squares of side x from the corners of a 12 × 12 sheet and fold up an open box. Maximize the volume.", ST("V = x(12 − 2x)², 0 < x < 6 | objective with domain", "V′ = (12 − 2x)² − 4x(12 − 2x) | product + chain", "= (12 − 2x)(12 − 6x) = 0 | factor", "x = 6 (endpoint, V = 0) or @n{x = 2} | critical point", "V(2) = 2·8² = @n{128} cubic units | the max"), "Domain first; check critical points and endpoints."),
          C("Curve sketching, worked", "f(x) = x³ − 3x.", ST("f′ = 3x² − 3 = 0 ⇒ x = ±1 | critical points", "f′ > 0 for |x| > 1; f′ < 0 for |x| < 1 | sign chart", "Local max f(−1) = 2; local min f(1) = −2 | first-derivative test", "f″ = 6x: ∩ for x < 0, ∪ for x > 0 | concavity", "Inflection point at (0, 0) | f″ changes sign"), "f′ sign chart, then f″ sign chart."),
          C("L'Hôpital: other indeterminate forms", "0·∞, ∞ − ∞, 1^∞, 0⁰ and ∞⁰ must be rewritten as 0/0 or ∞/∞ first.", ST("@lim{x→0⁺} x ln x | form 0·(−∞)", "= @lim{x→0⁺} @f{ln x}{1/x} | rewrite: −∞/∞", "= @lim{x→0⁺} @f{1/x}{−1/x²} | L'Hôpital", "= @lim{x→0⁺} (−x) = @n{0} | simplify"), "Powers like 1^∞: take ln, find that limit, exponentiate."),
          C("Common mistakes", "Exam traps.", SP(["Wrong", ["Quotient rule inside L'Hôpital", "Using L'Hôpital on non-indeterminate forms", "Plugging numbers in before differentiating (related rates)", "Ignoring endpoints in optimization"]], ["Right", ["Top′ over bottom′ separately", "Confirm 0/0 or ∞/∞ first", "Differentiate, then substitute", "Compare all candidates"]]), "Confirm the form; differentiate before numbers."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Two positive numbers add to 20. Maximize their product.", ["P = x(20 − x)", "P′ = 20 − 2x = 0", "x = 10, other = 10", "P = 100"], "100"],
            ["Medium", "@lim{x→0} @f{1 − cos x}{x²}", ["Form 0/0: L'Hôpital", "@f{sin x}{2x}: still 0/0", "L'Hôpital again: @f{cos x}{2}", "At 0: @f{1}{2}"], "@f{1}{2}"],
            ["Medium", "A circle's radius grows 3 cm/s. How fast is the area growing when r = 4?", ["A = πr²", "@f{dA}{dt} = 2πr·@f{dr}{dt}", "= 2π(4)(3)"], "24π cm²/s"],
            ["Hard", "f(x) = x³ − 12x on [−3, 5]. Find the absolute max and min.", ["f′ = 3x² − 12 = 0 ⇒ x = ±2", "f(−2) = 16, f(2) = −16", "Endpoints: f(−3) = 9, f(5) = 65", "Compare all four"], "max 65 at x = 5; min −16 at x = 2"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["First-derivative test for a max", "f′ changes from + to −."], ["Inflection point", "Where f″ changes sign."], ["L'Hôpital applies to…", "0/0 or ∞/∞ only (rewrite other forms first)."], ["Related-rates order of steps", "Equation, differentiate in t, substitute, solve."], ["Mean Value Theorem", "f′(c) = @f{f(b) − f(a)}{b − a} for some c in (a, b)."]), "Know the tests by name."),
        ],
        quiz: [
          q("f′ changes from positive to negative at x = 3. At x = 3, f has…", ["a local minimum", "a local maximum", "an inflection point", "nothing special"], 1, "Rising then falling: a peak."),
          fill("A rectangle has perimeter 40. Its maximum area is ___.", ["100"], "A = x(20 − x), A′ = 20 − 2x = 0 → x = 10: a 10 × 10 square."),
          ord("Order the optimization steps", ["Write the quantity to optimize", "Use the constraint to get one variable", "Differentiate and set it to 0", "Check critical points and endpoints"], "Objective, constraint, derivative, check."),
          q("@lim{x→0} @f{eˣ − 1}{x} by L'Hôpital = ?", ["0", "1", "e", "Does not exist"], 1, "@f{eˣ}{1} → 1."),
          q("f″(x) < 0 on an interval means f is…", ["increasing", "decreasing", "concave up", "concave down"], 3, "Negative second derivative: bending downward."),
        ],
      },
      {
        id: "calc-ftc", title: "Definite Integrals & the FTC", sub: "Area and accumulation", tag: "Solid ✓",
        cards: [
          C("Area as a limit of sums", "Slice the region into n rectangles of width Δx = @f{b − a}{n}, add their areas, and let n → ∞. Watch the sum climb toward the exact area as n grows. That limit is @int{a}{b} f(x) dx. [1][2][3]", AN("riemann"), "Integral = limit of Riemann sums."),
          C("FTC part 2: evaluate", "The part you already have down: antiderivative, then top minus bottom.", ST("@int{a}{b} f(x) dx = F(b) − F(a) | where F′ = f", "@int{0}{1} (2x + 1) dx = @n{[x² + x]}@ev{0}{1} | antiderivative", "= @n{(1 + 1)} − @n{(0 + 0)} | top minus bottom", "= @n{2} | done"), "Antiderivative, then top minus bottom."),
          C("FTC part 1: accumulate", "If g(x) = @int{0}{x} f(t) dt is the area so far, then g′(x) = f(x): the area grows at the rate of the curve's height. With a function as the upper limit, add the chain rule: @ddx @int{0}{x³} sin t dt = sin(x³) · 3x².", AN("accum"), "Derivative of an accumulation = the integrand at the top."),
          C("Properties to know", "These save time on every exam.", TI(["Flip bounds", "@int{a}{b} f dx = −@int{b}{a} f dx"], ["Same bounds", "@int{a}{a} f dx = 0"], ["Split", "@int{a}{b} f + @int{b}{c} f = @int{a}{c} f"], ["Below the axis", "area counts as negative"], ["Average value", "@f{1}{b − a} @int{a}{b} f dx"]), "A definite integral is net signed area."),
          // deep:calc-ftc
          C("Common mistakes", "Small slips on definite integrals.", SP(["Wrong", ["Adding + C to a definite integral", "F(a) − F(b)", "@ddx @int{0}{x²} f(t) dt = f(x²)", "Treating area below the axis as positive"]], ["Right", ["No + C: it cancels", "F(b) − F(a): top minus bottom", "= f(x²)·2x (chain rule)", "Net signed area; split at zeros for total area"]]), "Top minus bottom, chain rule on bounds."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "@int{1}{4} @f{1}{@sqrt{x}} dx", ["Rewrite: x^{−1/2}", "Antiderivative: 2@sqrt{x}", "2@sqrt{4} − 2@sqrt{1} = 4 − 2"], "2"],
            ["Easy", "@int{0}{π/2} cos x dx", ["Antiderivative: sin x", "sin(π/2) − sin 0 = 1 − 0"], "1"],
            ["Medium", "@ddx @int{0}{x²} cos t dt", ["FTC 1: integrand at the top: cos(x²)", "Chain rule: times @ddx x² = 2x"], "2x cos(x²)"],
            ["Hard", "Average value of f(x) = x² on [0, 3].", ["Formula: @f{1}{b − a} @int{a}{b} f dx", "@int{0}{3} x² dx = [@f{x³}{3}]@ev{0}{3} = 9", "@f{1}{3} · 9"], "3"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["FTC part 1", "@ddx @int{a}{x} f(t) dt = f(x)"], ["FTC part 2", "@int{a}{b} f(x) dx = F(b) − F(a)"], ["@int{a}{a} f dx", "0"], ["Average value of f on [a, b]", "@f{1}{b − a} @int{a}{b} f dx"], ["Riemann sum width Δx", "@f{b − a}{n}"]), "Accumulation and evaluation."),
        ],
        quiz: [
          fill("@int{0}{2} 3x² dx = ___", ["8"], "[x³]@ev{0}{2} = 8 − 0 = 8."),
          q("@ddx @int{1}{x} @sqrt{t + 1} dt = ?", ["@sqrt{x + 1}", "@sqrt{x + 1} − @sqrt{2}", "@f{1}{2@sqrt{x + 1}}", "@f{2}{3}(x + 1)^{3/2}"], 0, "FTC part 1: the integrand evaluated at x."),
          q("@int{0}{π} sin x dx = ?", ["0", "1", "2", "−2"], 2, "[−cos x]@ev{0}{π} = 1 − (−1) = 2."),
          ord("Order the steps to evaluate @int{a}{b} f(x) dx", ["Find an antiderivative F", "Evaluate F at the upper bound b", "Subtract F at the lower bound a", "Simplify"], "F(b) − F(a)."),
          q("If @int{0}{3} f dx = 5 and @int{3}{7} f dx = 2, then @int{0}{7} f dx = ?", ["3", "7", "10", "−3"], 1, "Adjacent intervals add: 5 + 2 = 7."),
        ],
      },
      {
        id: "calc-usub", title: "u-Substitution", sub: "The chain rule in reverse",
        cards: [
          C("The idea", "If the integrand has an inside function g(x) and its derivative g′(x) as a factor, let u = g(x). Then du = g′(x) dx and the integral becomes simpler in u. [1][2]", EQ("@i f(g(x))·g′(x) dx = @i f(u) du", "u = inside, du = (inside)′ dx", "Finish by substituting back u = g(x)"), "Look for an inside function whose derivative is also there."),
          C("Worked: indefinite", "Two classics.", ST("@i 2x cos(x²) dx | inside is x², derivative 2x is present", "u = x², du = 2x dx ⇒ @i cos u du | substitute", "= sin u + C = @n{sin(x²) + C} | back to x", "@i @f{x}{x² + 1} dx | u = x² + 1, du = 2x dx", "= @f{1}{2}@i @f{du}{u} = @n{@f{1}{2}ln(x² + 1) + C} | fix the constant 2"), "Missing constant? Multiply and divide by it."),
          C("Worked: definite (change the bounds)", "Convert the bounds to u so you never go back to x.", ST("@int{0}{1} x(x² + 1)³ dx | u = x² + 1", "du = 2x dx; x = 0 → u = 1, x = 1 → u = 2 | new bounds", "= @f{1}{2}@int{1}{2} u³ du | rewrite", "= @f{1}{2}[@f{u⁴}{4}]@ev{1}{2} = @f{1}{2}·@f{16 − 1}{4} | evaluate", "= @n{@f{15}{8}} | done"), "New variable, new bounds."),
          C("Common mistakes", "Where u-sub goes wrong.", SP(["Wrong", ["Leaving some x's in the u-integral", "Old x-bounds on a u-integral", "Ignoring a missing constant factor", "Forcing u-sub on x·eˣ"]], ["Right", ["Everything in terms of u and du", "Convert bounds or substitute back", "Adjust: @i e^{3x} dx = @f{1}{3}e^{3x} + C", "Use parts when no derivative is present"]]), "Every x must go."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "@i 3x²(x³ + 2)⁵ dx", ["u = x³ + 2, du = 3x² dx", "@i u⁵ du = @f{u⁶}{6}", "Back-substitute"], "@f{(x³ + 2)⁶}{6} + C"],
            ["Easy", "@i cos x · e^{sin x} dx", ["u = sin x, du = cos x dx", "@i eᵘ du = eᵘ"], "e^{sin x} + C"],
            ["Medium", "@i tan x dx", ["tan x = @f{sin x}{cos x}", "u = cos x, du = −sin x dx", "−@i @f{du}{u} = −ln|u|"], "−ln|cos x| + C"],
            ["Hard", "@int{0}{2} x e^{x²} dx", ["u = x², du = 2x dx", "Bounds: 0 → 0, 2 → 4", "@f{1}{2}@int{0}{4} eᵘ du = @f{1}{2}(e⁴ − 1)"], "@f{e⁴ − 1}{2}"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["When to use u-sub", "An inside function's derivative is a factor of the integrand."], ["@i e^{kx} dx", "@f{1}{k}e^{kx} + C"], ["@i @f{u′}{u} dx", "ln|u| + C"], ["Definite integral with u-sub", "Change the bounds to u-values."], ["@i tan x dx", "−ln|cos x| + C"]), "Reverse chain rule."),
        ],
        quiz: [
          q("Best u for @i 6x²(x³ − 1)⁴ dx?", ["x²", "x³ − 1", "(x³ − 1)⁴", "6x²"], 1, "Its derivative 3x² is present (times 2)."),
          fill("@i e^{3x} dx = ___ e^{3x} + C", ["1/3", "⅓"], "u = 3x, du = 3 dx."),
          q("@int{0}{1} 2x(x² + 1) dx with u = x² + 1 has u-bounds…", ["0 to 1", "1 to 2", "0 to 2", "1 to 4"], 1, "u(0) = 1, u(1) = 2."),
          q("@i @f{2x}{x² + 5} dx = ?", ["ln(x² + 5) + C", "@f{1}{x² + 5} + C", "2 ln x + C", "x² ln 5 + C"], 0, "u′/u integrates to ln|u|."),
        ],
      },
      {
        id: "calc-tech", title: "More Integration Techniques", sub: "Trig integrals, trig sub, partial fractions, improper",
        cards: [
          C("Which technique?", "Match the integrand's shape to a tool. [1][2]", TI(["sinⁿ, cosⁿ", "identities: sin²x = @f{1 − cos 2x}{2}"], ["@sqrt{a² − x²}", "x = a sin θ"], ["@sqrt{a² + x²} or a² + x²", "x = a tan θ"], ["@sqrt{x² − a²}", "x = a sec θ"], ["@f{P(x)}{Q(x)}, Q factors", "partial fractions"], ["∞ bound or blow-up", "improper: use a limit"]), "Shape → tool."),
          C("Worked: partial fractions", "@i @f{5x − 1}{(x + 1)(x − 2)} dx", ST("@f{5x − 1}{(x + 1)(x − 2)} = @f{A}{x + 1} + @f{B}{x − 2} | set up", "5x − 1 = A(x − 2) + B(x + 1) | clear denominators", "x = 2: 9 = 3B ⇒ B = 3; x = −1: −6 = −3A ⇒ A = 2 | smart x-values", "@i (@f{2}{x + 1} + @f{3}{x − 2}) dx | split", "= @n{2ln|x + 1| + 3ln|x − 2| + C} | each is ln"), "Degree of top < bottom first (long divide if not)."),
          C("Worked: trig substitution", "@i @f{x²}{@sqrt{1 − x²}} dx", ST("x = sin θ, dx = cos θ dθ, @sqrt{1 − x²} = cos θ | √(a² − x²) pattern", "@i @f{sin²θ cos θ}{cos θ} dθ = @i sin²θ dθ | simplify", "= @f{θ}{2} − @f{sin 2θ}{4} | half-angle identity", "= @f{θ}{2} − @f{sin θ cos θ}{2} | sin 2θ = 2 sin θ cos θ", "= @n{@f{1}{2}(arcsin x − x@sqrt{1 − x²}) + C} | back to x with a triangle"), "Draw the reference triangle to convert back."),
          C("Worked: improper integrals", "Replace the bad bound with a letter and take a limit.", ST("@int{1}{∞} @f{1}{x²} dx = @lim{b→∞} [−@f{1}{x}]@ev{1}{b} | limit form", "= @lim{b→∞} (1 − @f{1}{b}) = @n{1} | converges", "@int{1}{∞} @f{1}{x} dx = @lim{b→∞} ln b = ∞ | diverges", "p-test: @int{1}{∞} @f{1}{xᵖ} dx converges iff p > 1 | memorize"), "A limit decides convergence."),
          C("Common mistakes", "Technique traps.", SP(["Wrong", ["Partial fractions when top degree ≥ bottom", "Forgetting dx = a cos θ dθ", "Answer left in θ", "Treating @int{−1}{1} @f{1}{x²} dx as ordinary"]], ["Right", ["Long-divide first", "Substitute dx too", "Convert back with a triangle", "Blow-up at 0: split and use limits (diverges)"]]), "Check the integrand for hidden blow-ups."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "@int{0}{∞} e^{−x} dx", ["@lim{b→∞} [−e^{−x}]@ev{0}{b}", "= @lim{b→∞} (1 − e^{−b})"], "1"],
            ["Medium", "@i sin³x dx", ["sin³x = (1 − cos²x) sin x", "u = cos x, du = −sin x dx", "−@i (1 − u²) du = −u + @f{u³}{3}"], "−cos x + @f{cos³x}{3} + C"],
            ["Medium", "@i @f{dx}{x² + 9}", ["x = 3 tan θ, dx = 3 sec²θ dθ", "x² + 9 = 9 sec²θ", "@i @f{1}{3} dθ = @f{θ}{3}"], "@f{1}{3}arctan(@f{x}{3}) + C"],
            ["Hard", "@i @f{dx}{x² − 1}", ["@f{1}{(x − 1)(x + 1)} = @f{A}{x − 1} + @f{B}{x + 1}", "1 = A(x + 1) + B(x − 1): A = @f{1}{2}, B = −@f{1}{2}", "@f{1}{2}ln|x − 1| − @f{1}{2}ln|x + 1|"], "@f{1}{2}ln|@f{x − 1}{x + 1}| + C"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["sin²x identity", "@f{1 − cos 2x}{2}"], ["Substitution for @sqrt{a² − x²}", "x = a sin θ"], ["Substitution for a² + x²", "x = a tan θ"], ["@int{1}{∞} @f{1}{xᵖ} dx converges when…", "p > 1"], ["@i @f{dx}{a² + x²}", "@f{1}{a}arctan(@f{x}{a}) + C"]), "Shape tells you the tool."),
        ],
        quiz: [
          q("For @sqrt{4 − x²}, substitute…", ["x = 2 sin θ", "x = 2 tan θ", "x = 2 sec θ", "u = 4 − x²"], 0, "a² − x² → a sin θ."),
          q("@int{1}{∞} @f{1}{@sqrt{x}} dx…", ["converges to 2", "converges to 1", "diverges", "equals 0"], 2, "p = ½ ≤ 1."),
          fill("@f{1}{x(x + 1)} = @f{1}{x} − @f{1}{___}", ["x+1", "x + 1"], "A = 1, B = −1."),
          q("@i cos²x dx = ?", ["@f{x}{2} + @f{sin 2x}{4} + C", "@f{cos³x}{3} + C", "sin²x + C", "@f{x}{2} − @f{sin 2x}{4} + C"], 0, "cos²x = (1 + cos 2x)/2."),
        ],
      },
      {
        id: "calc-appint", title: "Applications of Integration", sub: "Areas, volumes, lengths",
        cards: [
          C("Formulas", "Each one is 'add up thin slices'. [1][2]", EQ("Area: @int{a}{b} (top − bottom) dx", "Disks: V = π@int{a}{b} R(x)² dx", "Washers: V = π@int{a}{b} (R² − r²) dx", "Shells: V = 2π@int{a}{b} x·h(x) dx", "Arc length: L = @int{a}{b} @sqrt{1 + (f′(x))²} dx"), "Slice, find one slice, integrate."),
          C("Worked: area & washers", "Region between y = x and y = x² on [0, 1].", ST("Intersections: x = x² ⇒ x = 0, 1 | bounds", "Area = @int{0}{1} (x − x²) dx = @f{1}{2} − @f{1}{3} = @n{@f{1}{6}} | top is y = x", "Rotate about the x-axis: R = x, r = x² | washers", "V = π@int{0}{1} (x² − x⁴) dx = π(@f{1}{3} − @f{1}{5}) | outer² − inner²", "= @n{@f{2π}{15}} | done"), "Square each radius separately."),
          C("Worked: shells & arc length", "Shells avoid solving for x.", ST("y = x², 0 ≤ x ≤ 2, about the y-axis | shells", "V = 2π@int{0}{2} x·x² dx = 2π[@f{x⁴}{4}]@ev{0}{2} = @n{8π} | radius x, height x²", "Arc length of y = @f{2}{3}x^{3/2}, 0 to 3 | f′ = @sqrt{x}", "L = @int{0}{3} @sqrt{1 + x} dx = @f{2}{3}(1 + x)^{3/2}@ev{0}{3} | u = 1 + x", "= @f{2}{3}(8 − 1) = @n{@f{14}{3}} | done"), "Shells: 2π·radius·height·thickness."),
          C("Common mistakes", "Volume errors.", SP(["Wrong", ["π∫(R − r)² dx", "Wrong top/bottom order (negative area)", "Using the shell formula with the wrong radius", "Forgetting the 1 in √(1 + f′²)"]], ["Right", ["π∫(R² − r²) dx", "Sketch and find which curve is on top", "Radius = distance to the axis", "@sqrt{1 + (f′)²}"]]), "Sketch first, always."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Area under y = 4 − x² above the x-axis.", ["Zeros at x = ±2", "@int{−2}{2} (4 − x²) dx", "= [4x − @f{x³}{3}]@ev{−2}{2} = @f{16}{3} − (−@f{16}{3})"], "@f{32}{3}"],
            ["Easy", "Rotate y = @sqrt{x}, 0 ≤ x ≤ 4, about the x-axis.", ["Disks: R = @sqrt{x}", "π@int{0}{4} x dx = π·8"], "8π"],
            ["Medium", "Average value of sin x on [0, π].", ["@f{1}{π}@int{0}{π} sin x dx", "@int{0}{π} sin x dx = 2"], "@f{2}{π}"],
            ["Hard", "Rotate the region between y = x and y = x² about the y-axis (shells).", ["Radius x, height x − x²", "2π@int{0}{1} x(x − x²) dx = 2π@int{0}{1} (x² − x³) dx", "= 2π(@f{1}{3} − @f{1}{4})"], "@f{π}{6}"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["Washer formula", "π@int{a}{b} (R² − r²) dx"], ["Shell formula", "2π@int{a}{b} (radius)(height) dx"], ["Arc length formula", "@int{a}{b} @sqrt{1 + (f′)²} dx"], ["Area between curves", "@int{a}{b} (top − bottom) dx"], ["Disk method radius", "Distance from the axis to the curve"]), "Slice and sum."),
        ],
        quiz: [
          fill("Area between y = x and y = x² on [0, 1] = 1/___", ["6"], "1/2 − 1/3."),
          q("Washer volume uses…", ["π∫(R − r)² dx", "π∫(R² − r²) dx", "2π∫R r dx", "∫(R² − r²) dx"], 1, "Outer area minus inner area."),
          q("Shells about the y-axis use radius…", ["y", "x", "f(x)", "2πx²"], 1, "Distance to the y-axis is x."),
          q("Arc length integrand?", ["@sqrt{1 + f′²}", "1 + f′²", "@sqrt{f² + f′²}", "π f²"], 0, "Pythagoras on dx and dy."),
        ],
      },
      {
        id: "calc-series", title: "Sequences & Series", sub: "Infinite sums that converge",
        cards: [
          C("Sequences vs series", "A sequence is a list aₙ; a series adds the list: S = @sum{n=1}{∞} aₙ. The series converges if its partial sums Sₙ approach a finite number. First check: if aₙ doesn't → 0, the series diverges (nth-term test). If aₙ → 0, you still need a test. [1][2]", EQ("Geometric: @sum{n=0}{∞} arⁿ = @f{a}{1 − r} when |r| < 1", "p-series: @sum{n=1}{∞} @f{1}{nᵖ} converges iff p > 1", "Harmonic @sum{n=1}{∞} @f{1}{n} diverges"), "aₙ → 0 is necessary, not sufficient."),
          C("Which test?", "A decision path that works on most exam series.", F("aₙ ↛ 0? | diverges (nth-term test)", "Geometric or p-series? | use the formula", "Factorials or ⁿ powers? | ratio test: L < 1 converges", "Looks like a known series? | comparison / limit comparison", "Alternating, |aₙ| ↓ 0? | alternating series test converges", "f(n) easy to integrate? | integral test"), "Ratio test loves factorials."),
          C("Worked: two tests", "Show every step.", ST("@sum{n=0}{∞} 3(@f{2}{3})ⁿ | geometric, a = 3, r = 2/3", "= @f{3}{1 − 2/3} = @n{9} | converges", "@sum{n=1}{∞} @f{n}{2ⁿ}: @f{aₙ₊₁}{aₙ} = @f{n + 1}{2n} | ratio test", "→ @f{1}{2} < 1 ⇒ @n{converges} | L < 1"), "Ratio limit < 1 converges, > 1 diverges, = 1 no info."),
          C("Power & Taylor [3] series", "A power series @sum cₙ(x − a)ⁿ converges on an interval of radius R (find it with the ratio test, then check the endpoints). Taylor: f(x) = @sum{n=0}{∞} @f{f⁽ⁿ⁾(a)}{n!}(x − a)ⁿ.", TI(["eˣ", "1 + x + @f{x²}{2!} + @f{x³}{3!} + …"], ["sin x", "x − @f{x³}{3!} + @f{x⁵}{5!} − …"], ["cos x", "1 − @f{x²}{2!} + @f{x⁴}{4!} − …"], ["@f{1}{1 − x}", "1 + x + x² + … (|x| < 1)"], ["ln(1 + x)", "x − @f{x²}{2} + @f{x³}{3} − …"]), "Know these five by heart."),
          C("Common mistakes", "Series traps.", SP(["Wrong", ["aₙ → 0, so it converges", "Ratio test L = 1 means converges", "Forgetting to test endpoints", "Geometric sum starting at n = 1 with a = first term at n = 0"]], ["Right", ["Harmonic: aₙ → 0 but diverges", "L = 1: inconclusive, try another test", "Plug each endpoint into the series", "a is the first term actually added"]]), "Endpoints need their own test."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "@sum{n=0}{∞} (@f{1}{2})ⁿ", ["Geometric: a = 1, r = @f{1}{2}", "@f{1}{1 − 1/2}"], "2"],
            ["Easy", "Does @sum{n=1}{∞} @f{n}{n + 1} converge?", ["aₙ → 1, not 0", "nth-term test"], "Diverges"],
            ["Medium", "Does @sum{n=1}{∞} @f{n!}{10ⁿ} converge?", ["Ratio: @f{(n + 1)!}{10ⁿ⁺¹}·@f{10ⁿ}{n!} = @f{n + 1}{10}", "→ ∞ > 1"], "Diverges"],
            ["Hard", "Interval of convergence of @sum{n=0}{∞} @f{(x − 2)ⁿ}{3ⁿ}", ["Geometric with r = @f{x − 2}{3}", "Need |x − 2| < 3 ⇒ −1 < x < 5", "Endpoints: terms are (±1)ⁿ, not → 0, so both diverge"], "(−1, 5)"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["Geometric series sum", "@f{a}{1 − r}, |r| < 1"], ["p-series converges when", "p > 1"], ["Ratio test", "L = lim |aₙ₊₁/aₙ|: < 1 conv., > 1 div., = 1 inconclusive"], ["Maclaurin series for eˣ", "@sum{n=0}{∞} @f{xⁿ}{n!}"], ["Alternating series test", "|aₙ| decreasing to 0 ⇒ converges"]), "Tests by name and condition."),
        ],
        quiz: [
          q("@sum{n=1}{∞} @f{1}{n²}", ["converges (p = 2)", "diverges", "equals 1", "inconclusive"], 0, "p-series with p > 1."),
          fill("@sum{n=0}{∞} (@f{1}{3})ⁿ = ___", ["3/2", "1.5"], "1/(1 − 1/3)."),
          q("Ratio test gives L = 1. Then…", ["converges", "diverges", "inconclusive", "sum is 1"], 2, "Try another test."),
          q("The harmonic series…", ["converges to 2", "diverges", "converges to ln 2", "converges to e"], 1, "Even though 1/n → 0."),
        ],
      },
      {
        id: "calc-polar", title: "Parametric & Polar", sub: "Curves traced by t and θ", tag: "New",
        cards: [
          C("Parametric curves", "x = x(t), y = y(t) traces a path as t runs. Slopes and lengths come from the t-derivatives. [1][2]", EQ("@f{dy}{dx} = @f{dy/dt}{dx/dt}", "@f{d²y}{dx²} = @f{@f{d}{dt}(dy/dx)}{dx/dt}", "Length: L = @int{a}{b} @sqrt{(x′)² + (y′)²} dt"), "Divide the t-rates."),
          C("Worked: parametric", "x = t², y = t³.", ST("@f{dy}{dx} = @f{3t²}{2t} = @f{3t}{2} | divide the rates", "At t = 2: slope = 3; point (4, 8) | tangent: y − 8 = 3(x − 4)", "@f{d²y}{dx²} = @f{3/2}{2t} = @n{@f{3}{4t}} | derivative of slope ÷ dx/dt", "Circle x = 3cos t, y = 3sin t: x′² + y′² = 9 | length integrand 3", "L = @int{0}{2π} 3 dt = @n{6π} | circumference ✓"), "Second derivative: divide by dx/dt again."),
          C("Polar coordinates", "A point is (r, θ): distance r, angle θ. Convert with x = r cos θ, y = r sin θ, r² = x² + y². Area of a polar region is a sum of thin wedges.", TI(["x", "r cos θ"], ["y", "r sin θ"], ["r²", "x² + y²"], ["Area", "@f{1}{2}@int{α}{β} r² dθ"], ["r = a", "circle radius a"], ["r = 1 + cos θ", "cardioid"]), "Wedge area = ½r²dθ."),
          C("Worked: polar area", "Cardioid r = 1 + cos θ.", ST("A = @f{1}{2}@int{0}{2π} (1 + cos θ)² dθ | one full loop", "= @f{1}{2}@int{0}{2π} (1 + 2cos θ + cos²θ) dθ | expand", "@int{0}{2π} 1 = 2π, @int{0}{2π} 2cos θ = 0, @int{0}{2π} cos²θ = π | term by term", "A = @f{1}{2}(2π + 0 + π) = @n{@f{3π}{2}} | done"), "Square r, then use cos² = (1 + cos 2θ)/2."),
          C("Common mistakes", "Watch these.", SP(["Wrong", ["@f{dy}{dx} = @f{dx/dt}{dy/dt}", "Polar area = ∫ r dθ", "Forgetting the ½", "Tracing a loop twice (wrong θ range)"]], ["Right", ["y-rate on top", "½∫ r² dθ", "Keep the ½", "Find the θ that traces once"]]), "Check the θ range with a sketch."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Convert (r, θ) = (2, @f{π}{3}) to (x, y).", ["x = 2cos(π/3) = 1", "y = 2sin(π/3) = @sqrt{3}"], "(1, @sqrt{3})"],
            ["Easy", "Write x² + y² = 9 in polar.", ["r² = 9"], "r = 3"],
            ["Medium", "Eliminate t: x = 2t + 1, y = t².", ["t = @f{x − 1}{2}", "y = (@f{x − 1}{2})²"], "y = @f{(x − 1)²}{4}"],
            ["Hard", "Area inside r = 2cos θ.", ["One trace: θ from −@f{π}{2} to @f{π}{2}", "@f{1}{2}@int 4cos²θ dθ = @int 2cos²θ dθ", "= @int (1 + cos 2θ) dθ = π over that range"], "π (a circle of radius 1)"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["Parametric slope", "@f{dy/dt}{dx/dt}"], ["Parametric arc length", "@int @sqrt{(x′)² + (y′)²} dt"], ["Polar → x, y", "x = r cos θ, y = r sin θ"], ["Polar area", "@f{1}{2}@int r² dθ"], ["Graph of r = 1 + cos θ", "Cardioid"]), "Rates over rates; half r squared."),
        ],
        quiz: [
          q("x = t², y = t³. dy/dx = ?", ["@f{3t}{2}", "@f{2}{3t}", "6t⁵", "3t²"], 0, "3t² / 2t."),
          q("Polar area formula", ["@int r dθ", "@f{1}{2}@int r² dθ", "π@int r² dθ", "@int r² dθ"], 1, "Wedges of area ½r²dθ."),
          fill("r = 4 in Cartesian: x² + y² = ___", ["16"], "r² = x² + y²."),
          q("(r, θ) = (2, π/2) is (x, y) =", ["(0, 2)", "(2, 0)", "(1, 1)", "(−2, 0)"], 0, "cos(π/2) = 0, sin(π/2) = 1."),
        ],
      },
      {
        id: "calc-de", title: "Intro to Differential Equations", sub: "Equations about rates of change",
        cards: [
          C("What a DE is", "A differential equation relates a function to its derivatives. A solution is a function, not a number. A slope field draws the slope y′ at many points so you can see solution curves before solving. [1][2]", TI(["Separable", "@f{dy}{dx} = g(x)h(y)"], ["Growth/decay", "y′ = ky ⇒ y = Ce^{kt}"], ["Logistic", "P′ = kP(1 − @f{P}{K})"], ["Euler's method", "yₙ₊₁ = yₙ + h·f(xₙ, yₙ)"]), "Solutions are functions."),
          C("Worked: separable", "@f{dy}{dx} = xy, y(0) = 3.", ST("@f{dy}{y} = x dx | separate", "ln|y| = @f{x²}{2} + C | integrate both sides", "y = Ae^{x²/2} | exponentiate", "y(0) = 3 ⇒ A = 3 | initial condition", "@n{y = 3e^{x²/2}} | done"), "Separate, integrate, solve, apply the condition."),
          C("Worked: half-life", "100 g of an isotope with a half-life of 5 years.", ST("y = 100e^{kt}, 50 = 100e^{5k} | half after 5 yrs", "k = −@f{ln 2}{5} | solve", "y(15) = 100e^{−3 ln 2} = 100·@f{1}{8} | 3 half-lives", "= @n{12.5 g} | done"), "k = −ln 2 / half-life."),
          C("Logistic growth & Euler", "Logistic growth starts exponential, then levels off at the carrying capacity K; it grows fastest at P = K/2. Euler's method steps along slopes: y′ = x + y, y(0) = 1, h = 0.1 gives y(0.1) ≈ 1.1 and y(0.2) ≈ 1.1 + 0.1(1.2) = 1.22.", DO("Small P | nearly exponential", "P = K/2 | fastest growth", "P → K | growth slows", "P = K | equilibrium"), "Logistic: S-curve to K."),
          C("Common mistakes", "DE traps.", SP(["Wrong", ["Forgetting + C before using the condition", "e^{x²/2 + C} = e^{x²/2} + C", "Dividing by y without checking y = 0", "Using k > 0 for decay"]], ["Right", ["Add C when you integrate", "= Ae^{x²/2}", "y = 0 may be a solution too", "Decay: k < 0"]]), "C first, condition second."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "y′ = −2y, y(0) = 5", ["Form y = Ce^{kt}, k = −2", "C = 5"], "y = 5e^{−2t}"],
            ["Medium", "@f{dy}{dx} = @f{y}{x}", ["@f{dy}{y} = @f{dx}{x}", "ln|y| = ln|x| + C", "y = Ax"], "y = Ax"],
            ["Medium", "@f{dy}{dx} = @f{x}{y}, y(0) = 2", ["y dy = x dx", "@f{y²}{2} = @f{x²}{2} + C", "y(0) = 2 ⇒ C = 2, so y² = x² + 4"], "y = @sqrt{x² + 4}"],
            ["Hard", "Logistic P′ = 0.4P(1 − @f{P}{1000}). When is growth fastest, and what is the limit?", ["Growth rate is a downward parabola in P", "Max at P = K/2", "As t → ∞, P → K"], "fastest at P = 500; P → 1000"],
          ), "Attempt each one before revealing; then check your answer another way."),
          C("Flashcards", "Spaced review cards.", FC(["Solution of y′ = ky", "y = Ce^{kt}"], ["Separable DE steps", "Separate, integrate both sides, solve for y, apply the condition."], ["Logistic carrying capacity", "K: the level P approaches"], ["Euler's method step", "yₙ₊₁ = yₙ + h·f(xₙ, yₙ)"], ["Decay constant from half-life T", "k = −@f{ln 2}{T}"]), "Know the four models."),
        ],
        quiz: [
          q("Solution of y′ = 3y with y(0) = 2", ["2e^{3t}", "3e^{2t}", "2 + 3t", "e^{3t} + 2"], 0, "Ce^{kt} with C = 2."),
          fill("Logistic growth is fastest at P = K / ___", ["2"], "Half the carrying capacity."),
          q("First step for dy/dx = x²y", ["Integrate both sides", "Separate: dy/y = x² dx", "Use Euler", "Differentiate"], 1, "Separate first."),
          q("Euler: y′ = y, y(0) = 1, h = 0.5. y(0.5) ≈", ["1.5", "1.65", "2", "0.5"], 0, "1 + 0.5·1."),
        ],
      },
      {
        id: "calc-real", title: "Real Analysis: ε–δ", sub: "Proofs behind limits and continuity", tier: 3,
        cards: [
          C("Definitions", "Rigor came with Cauchy and Weierstrass in the 19th century [1].", EQ("@lim{x→a} f(x) = L ⇔ ∀ε > 0 ∃δ > 0: 0 < |x − a| < δ ⇒ |f(x) − L| < ε", "Completeness: every bounded set of reals has a least upper bound", "Uniform continuity: δ independent of x"), "For every ε there is a δ."),
          C("Worked proof", "Prove @lim{x→2} (3x + 1) = 7.", ST("Given ε > 0, want |3x + 1 − 7| < ε | goal", "|3x − 6| = 3|x − 2| | simplify", "Choose δ = ε/3 | scratch work", "0 < |x − 2| < δ ⇒ 3|x − 2| < 3δ = ε ∎ | verify"), "Work backward, then write forward."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "For lim (2x) = 4 at x = 2, what δ works?", ["|2x − 4| = 2|x − 2|"], "δ = ε/2"],
            ["Medium", "Prove x² → 4 as x → 2.", ["|x² − 4| = |x − 2||x + 2|", "If |x − 2| < 1 then |x + 2| < 5", "δ = min(1, ε/5)"], "δ = min(1, ε/5)"],
            ["Hard", "Show f(x) = 1/x is not uniformly continuous on (0, 1).", ["Take xₙ = 1/n, yₙ = 1/(n + 1)", "|xₙ − yₙ| → 0 but |f(xₙ) − f(yₙ)| = 1"], "Not uniformly continuous ∎"],
          ), "Bound the extra factor."),
          C("Proof: limits are unique", "A model ε–δ proof, the kind graduate courses expect [1].", ST("Suppose f(x) → L and f(x) → M as x → a, with L ≠ M | for contradiction", "Let ε = |L − M| ÷ 2 > 0 | half the gap", "Pick δ₁, δ₂ for each limit; take δ = min(δ₁, δ₂) | both hold", "For 0 < |x − a| < δ: |L − M| ≤ |L − f(x)| + |f(x) − M| < 2ε | triangle inequality", "So |L − M| < |L − M|, a contradiction | hence L = M"), "Triangle inequality plus a clever ε."),
          C("Debate: rigor vs intuition", "How should analysis be taught?", DB(["Cauchy–Weierstrass rigor", "Infinitesimals were banished in favor of ε–δ, which fixed 19th-century paradoxes [1]."], ["Nonstandard analysis", "Robinson (1960s) made infinitesimals rigorous using logic; some argue it is more intuitive."], ["Pedagogy", "Spivak-style courses teach proof early; applied tracks emphasize computation [2]."]), "Same theorems, different foundations."),
          C("Flashcards", "Spaced review cards.", FC(["ε–δ limit", "∀ε ∃δ: 0 < |x − a| < δ ⇒ |f − L| < ε"], ["Completeness axiom", "Least upper bound property"], ["Uniform continuity", "One δ works for all x"], ["Heine–Cantor", "Continuous on [a, b] ⇒ uniformly continuous"]), "Definitions."),
        ],
        quiz: [
          q("For lim 5x = 10 at 2, δ = ?", ["ε", "ε/5", "5ε", "ε²"], 1, "|5x − 10| = 5|x − 2|."),
          q("Completeness distinguishes ℝ from…", ["ℂ", "ℚ", "ℤ", "ℝ²"], 1, "√2 gaps."),
          q("Continuous on [a, b] implies…", ["differentiable", "uniformly continuous", "linear", "bounded derivative"], 1, "Heine–Cantor."),
        ],
        links: [["calc-limits", "The intuitive version of these definitions."], ["calc-measure", "Next: integration beyond Riemann."]],
        refs: ["Rudin, Walter. Principles of Mathematical Analysis. McGraw-Hill, 1953.", "Spivak, Michael. Calculus. W. A. Benjamin, 1967."],
      },
      {
        id: "calc-measure", title: "Measure & the Lebesgue Integral", sub: "Integration for the 20th century", tier: 4,
        cards: [
          C("Why Riemann isn't enough", "The Dirichlet function (1 on rationals, 0 on irrationals) has no Riemann integral on [0, 1]. Lebesgue (1902) instead measured the sets where f takes each value, and it integrates to 0 [1][2].", SP(["Riemann", ["Slice the domain (x-axis)", "Fails for wild functions", "Limits and integrals don't always commute"]], ["Lebesgue", ["Slice the range (y-axis)", "Measure of {f > t}", "Dominated convergence theorem"]]), "Measure the level sets."),
          C("Key theorems", "The tools of modern analysis and probability [2].", EQ("Monotone convergence: 0 ≤ fₙ ↑ f ⇒ ∫fₙ → ∫f", "Dominated convergence: |fₙ| ≤ g, ∫g < ∞ ⇒ ∫fₙ → ∫f", "Lᵖ spaces are complete (Riesz–Fischer)", "Kolmogorov (1933): probability = measure with total mass 1"), "Swap limits and integrals safely."),
          C("Open questions", "Measure theory frontiers.", TI(["Banach–Tarski", "Non-measurable sets need the axiom of choice"], ["Geometric measure theory", "Minimal surfaces, rectifiability"], ["Kakeya sets", "Measure zero with lines in every direction"], ["Optimal transport", "Villani (2010 Fields Medal)"]), "Measure meets geometry."),
          C("Worked: the Dirichlet function", "The indicator of the rationals on [0, 1] breaks Riemann but not Lebesgue [1][2].", ST("f(x) = 1 if x is rational, 0 otherwise | Dirichlet function", "Every interval contains rationals and irrationals | upper sum 1, lower sum 0", "So it is not Riemann integrable | sums never meet", "ℚ ∩ [0, 1] is countable, so measure 0 | countable additivity", "Lebesgue: @int{0}{1} f = 1·0 + 0·1 = 0 | integrate by value, not by x"), "Slice the range, not the domain."),
          C("Practice: measure theory", "Reveal one step at a time.", PR(
            ["Easy", "Measure of a single point in ℝ?", ["A point fits in intervals of any length ε", "So its measure ≤ ε for every ε"], "0"],
            ["Medium", "Measure of the Cantor set?", ["Remove 1/3, then 2/9, then 4/27…", "Total removed = Σ 2ⁿ⁻¹/3ⁿ = 1"], "0, though it's uncountable"],
            ["Hard", "State the dominated convergence theorem's key hypothesis.", ["fₙ → f pointwise almost everywhere", "|fₙ| ≤ g for one integrable g"], "Then @int fₙ → @int f"]
          ), "Countable additivity does the work."),
          C("Debate: which integral?", "Research perspectives.", DB(["Lebesgue", "The standard for analysis and probability; limit theorems behave [1]."], ["Henstock–Kurzweil", "A Riemann-style 'gauge' integral that integrates every derivative; some argue it should be taught first."], ["Probability (Kolmogorov, 1933)", "Measure theory became the foundation of modern probability."]), "Foundations are chosen."),
          C("Flashcards", "Spaced review cards.", FC(["Lebesgue measure of ℚ ∩ [0, 1]", "0"], ["Dominated convergence theorem", "|fₙ| ≤ g integrable ⇒ limit and integral commute"], ["Lebesgue (1902)", "Thesis 'Intégrale, longueur, aire'"], ["Kolmogorov (1933)", "Axiomatized probability via measure"]), "Results."),
        ],
        quiz: [
          q("∫ Dirichlet function over [0, 1] (Lebesgue) =", ["1", "0", "undefined", "1/2"], 1, "Rationals have measure 0."),
          q("Probability was axiomatized via measure by…", ["Lebesgue", "Kolmogorov", "Riemann", "Cauchy"], 1, "1933."),
          q("Dominated convergence lets you…", ["swap limit and integral", "differentiate", "find δ", "sum series"], 0, "With an integrable bound."),
        ],
        links: [["t-front", "Carleson's theorem is stated 'almost everywhere', a measure-theoretic idea."], ["biz-front", "Black–Scholes uses stochastic calculus built on measure theory."]],
        refs: ["Lebesgue, Henri. \"Intégrale, longueur, aire.\" Annali di Matematica Pura ed Applicata 7 (1902): 231–359.", "Rudin, Walter. Real and Complex Analysis. McGraw-Hill, 1966."],
      },
    ],
  },
  {
    id: "trig", name: "Trigonometry", c: "#0891B2", on: "#FFFFFF", g: ["#06B6D4", "#0E7490"], icon: IC.trig,
    blurb: "From SOH-CAH-TOA to Fourier analysis.",
    units: [
      {
        id: "t-right", title: "Right Triangles & the Unit Circle", sub: "SOH-CAH-TOA to radians", tier: 1,
        cards: [
          C("Definitions", "In a right triangle with angle θ: sin θ = opposite/hypotenuse, cos θ = adjacent/hypotenuse, tan θ = opposite/adjacent. On the unit circle, the point at angle θ is (cos θ, sin θ), which extends the definitions to every angle [1].", TI(["sin θ", "@f{opp}{hyp} · y-coordinate"], ["cos θ", "@f{adj}{hyp} · x-coordinate"], ["tan θ", "@f{sin θ}{cos θ}"], ["Radians", "π rad = 180°"], ["30-60-90", "sides 1 : @sqrt{3} : 2"], ["45-45-90", "sides 1 : 1 : @sqrt{2}"]), "Unit circle: (cos θ, sin θ)."),
          C("Worked examples", "Exact values and a real-world height.", ST("sin 30° = @f{1}{2}, cos 30° = @f{@sqrt{3}}{2} | 30-60-90 triangle, hypotenuse 2", "120° = @f{2π}{3} rad | multiply by @f{π}{180}", "cos(@f{2π}{3}) = −@f{1}{2} | reference angle 60°, quadrant II", "A ladder of length 10 at 60°: height = 10 sin 60° | opposite = hyp · sin", "= 10·@f{@sqrt{3}}{2} = @n{5@sqrt{3} ≈ 8.66} | done"), "Reference angle + quadrant sign."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Convert 225° to radians.", ["Multiply by @f{π}{180}", "@f{225π}{180} = @f{5π}{4}"], "@f{5π}{4}"],
            ["Medium", "Find sin(@f{7π}{6}).", ["Reference angle @f{π}{6}", "Quadrant III: sine negative", "−sin(@f{π}{6})"], "−@f{1}{2}"],
            ["Hard", "tan θ = @f{3}{4}, θ in quadrant III. Find sin θ and cos θ.", ["Triangle 3-4-5", "Quadrant III: both negative", "sin θ = −@f{3}{5}, cos θ = −@f{4}{5}"], "sin θ = −@f{3}{5}, cos θ = −@f{4}{5}"],
          ), "Draw the triangle every time."),
          C("Flashcards", "Spaced review cards.", FC(["sin 60°", "@f{@sqrt{3}}{2}"], ["180° in radians", "π"], ["Point on the unit circle at θ", "(cos θ, sin θ)"], ["ASTC rule", "All, Sine, Tangent, Cosine are positive in quadrants I–IV"]), "Exact values."),
        ],
        quiz: [
          q("cos(π) = ?", ["0", "1", "−1", "@f{1}{2}"], 2, "Point (−1, 0)."),
          fill("90° = ___ radians (write as π/2)", ["π/2", "pi/2"], "π/2."),
          q("In quadrant II, which is positive?", ["cos", "tan", "sin", "none"], 2, "ASTC."),
        ],
        links: [["calc-chain", "The derivatives of sin and cos rely on radian measure."], ["ge-coord", "The unit circle is the coordinate-geometry circle x² + y² = 1."]],
        refs: ["Gelfand, I. M. & Mark Saul. Trigonometry. Birkhäuser, 2001."],
      },
      {
        id: "t-ident", title: "Identities & Equations", sub: "Pythagorean, sum, double-angle", tier: 1,
        cards: [
          C("Core identities", "Most identities follow from the unit circle and the angle-sum formulas [1].", EQ("sin²θ + cos²θ = 1", "sin(a ± b) = sin a cos b ± cos a sin b", "cos(a ± b) = cos a cos b ∓ sin a sin b", "sin 2θ = 2 sin θ cos θ", "cos 2θ = cos²θ − sin²θ = 1 − 2sin²θ"), "Everything flows from Pythagoras and angle sums."),
          C("Worked examples", "An exact value and an equation.", ST("sin 75° = sin(45° + 30°) | angle sum", "= @f{@sqrt{2}}{2}·@f{@sqrt{3}}{2} + @f{@sqrt{2}}{2}·@f{1}{2} | plug in", "= @n{@f{@sqrt{6} + @sqrt{2}}{4}} | simplify", "Solve 2sin²x − sin x − 1 = 0 on [0, 2π) | quadratic in sin x", "(2 sin x + 1)(sin x − 1) = 0 ⇒ sin x = −@f{1}{2} or 1 | factor", "x = @n{@f{π}{2}, @f{7π}{6}, @f{11π}{6}} | read off the circle"), "Treat sin x like a variable."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Simplify (1 − cos²x)/sin x.", ["1 − cos²x = sin²x", "@f{sin²x}{sin x}"], "sin x"],
            ["Medium", "Find cos 15°.", ["cos(45° − 30°)", "cos45 cos30 + sin45 sin30", "@f{@sqrt{6}}{4} + @f{@sqrt{2}}{4}"], "@f{@sqrt{6} + @sqrt{2}}{4}"],
            ["Hard", "Prove @f{sin 2x}{1 + cos 2x} = tan x.", ["sin 2x = 2 sin x cos x", "1 + cos 2x = 2cos²x", "Ratio: @f{2 sin x cos x}{2cos²x} = @f{sin x}{cos x}"], "tan x ∎"],
          ), "Work one side to the other."),
          C("Flashcards", "Spaced review cards.", FC(["sin 2θ", "2 sin θ cos θ"], ["cos 2θ (three forms)", "cos²θ − sin²θ = 1 − 2sin²θ = 2cos²θ − 1"], ["Pythagorean identity", "sin²θ + cos²θ = 1"], ["1 + tan²θ", "sec²θ"]), "Know them cold."),
        ],
        quiz: [
          q("sin²x + cos²x = ?", ["0", "1", "2", "tan x"], 1, "Unit circle."),
          q("cos 2θ equals…", ["2cos θ", "1 − 2sin²θ", "2 sin θ cos θ", "sin²θ"], 1, "One of three forms."),
          fill("1 + tan²θ = ___²θ", ["sec"], "Divide the Pythagorean identity by cos²θ."),
        ],
        links: [["calc-tech", "Trig substitution and trig integrals use exactly these identities."]],
        refs: ["Gelfand, I. M. & Mark Saul. Trigonometry. Birkhäuser, 2001."],
      },
      {
        id: "t-laws", title: "Laws of Sines & Cosines, Vectors", sub: "Any triangle, any direction", tier: 2,
        cards: [
          C("The laws", "For any triangle with sides a, b, c opposite angles A, B, C [1].", EQ("@f{a}{sin A} = @f{b}{sin B} = @f{c}{sin C} = 2R", "c² = a² + b² − 2ab cos C", "Area = @f{1}{2}ab sin C", "u·v = |u||v| cos θ"), "Law of cosines generalizes Pythagoras."),
          C("Worked example", "Two sides and the included angle.", ST("a = 5, b = 7, C = 60° | SAS", "c² = 25 + 49 − 2·5·7·@f{1}{2} = 39 | law of cosines", "c = @n{@sqrt{39} ≈ 6.24} | side", "Area = @f{1}{2}·5·7·sin 60° = @n{@f{35@sqrt{3}}{4}} | area formula"), "SAS → cosines; AAS/ASA → sines."),
          C("Proof sketch: law of cosines", "Place C at the origin with side b along the x-axis. Then A = (b, 0) and B = (a cos C, a sin C). The distance formula gives c² = (a cos C − b)² + a²sin²C = a² − 2ab cos C + b² ∎ [1].", EQ("B = (a cos C, a sin C)", "c² = (a cos C − b)² + (a sin C)²", "= a²(cos²C + sin²C) − 2ab cos C + b²"), "Coordinates turn trig into algebra."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "u = ⟨3, 4⟩, v = ⟨4, 3⟩. Find u·v.", ["3·4 + 4·3"], "24"],
            ["Medium", "Angle between u and v above.", ["cos θ = @f{24}{5·5}", "θ = arccos(0.96)"], "≈ 16.3°"],
            ["Hard", "A = 40°, a = 8, b = 10. How many triangles? (SSA)", ["sin B = @f{10 sin 40°}{8} ≈ 0.803", "B ≈ 53.5° or 126.5°", "Both leave room for C (40 + 126.5 < 180)"], "Two triangles (ambiguous case)"],
          ), "Watch the SSA ambiguous case."),
          C("Flashcards", "Spaced review cards.", FC(["Law of sines", "a/sin A = b/sin B = c/sin C"], ["Law of cosines", "c² = a² + b² − 2ab cos C"], ["Dot product and angle", "u·v = |u||v| cos θ"], ["Ambiguous case", "SSA can give 0, 1, or 2 triangles"]), "Formulas."),
        ],
        quiz: [
          q("Given SAS, use…", ["law of sines", "law of cosines", "Pythagoras only", "tangent"], 1, "Find the third side."),
          q("If C = 90°, the law of cosines becomes…", ["c = a + b", "c² = a² + b²", "sin C = 1", "a = b"], 1, "cos 90° = 0."),
          fill("u·v = 0 means the vectors are ___", ["perpendicular", "orthogonal"], "cos θ = 0."),
        ],
        links: [["al-linear", "The dot product is the gateway to inner-product spaces."], ["ge-euclid", "Law of cosines extends Euclid's Elements II.12–13."]],
        refs: ["Gelfand, I. M. & Mark Saul. Trigonometry. Birkhäuser, 2001."],
      },
      {
        id: "t-complex", title: "Euler's Formula & Complex Numbers", sub: "Trig meets exponentials", tier: 2,
        cards: [
          C("Euler's formula", "Euler showed e^{iθ} = cos θ + i sin θ (Introductio, 1748) [1]. With θ = π this gives e^{iπ} + 1 = 0. Multiplying complex numbers multiplies their lengths and adds their angles [2].", EQ("e^{iθ} = cos θ + i sin θ", "z = r e^{iθ}", "(cos θ + i sin θ)ⁿ = cos nθ + i sin nθ", "z₁z₂ = r₁r₂ e^{i(θ₁ + θ₂)}"), "Rotation is multiplication."),
          C("Worked examples", "De Moivre in action.", ST("(1 + i)⁸ | write in polar form", "1 + i = @sqrt{2} e^{iπ/4} | r = √2, θ = π/4", "(1 + i)⁸ = (@sqrt{2})⁸ e^{i·2π} = 16 | raise to the 8th", "cos 3θ via De Moivre | expand (c + is)³", "Real part: c³ − 3cs² = @n{4cos³θ − 3cos θ} | use s² = 1 − c²"), "Polar form makes powers easy."),
          C("Proof sketch", "Compare power series: eˣ = Σ xⁿ/n!. Substituting x = iθ and splitting even and odd powers gives exactly the cos and sin series [2].", EQ("e^{iθ} = Σ (iθ)ⁿ/n!", "even n: 1 − θ²/2! + θ⁴/4! − … = cos θ", "odd n: i(θ − θ³/3! + …) = i sin θ"), "Taylor series prove it."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Write 2e^{iπ/2} in a + bi form.", ["cos(π/2) = 0, sin(π/2) = 1", "2(0 + i)"], "2i"],
            ["Medium", "Find all cube roots of 1.", ["e^{2πik/3}, k = 0, 1, 2", "1, −@f{1}{2} ± @f{@sqrt{3}}{2}i"], "1, −@f{1}{2} ± @f{@sqrt{3}}{2}i"],
            ["Hard", "Derive sin(a + b) from Euler's formula.", ["e^{i(a+b)} = e^{ia}e^{ib}", "Expand (cos a + i sin a)(cos b + i sin b)", "Imaginary part: sin a cos b + cos a sin b"], "sin a cos b + cos a sin b"],
          ), "Use e^{iθ} for every identity."),
          C("Flashcards", "Spaced review cards.", FC(["Euler's formula", "e^{iθ} = cos θ + i sin θ"], ["De Moivre's theorem", "(cos θ + i sin θ)ⁿ = cos nθ + i sin nθ"], ["nth roots of unity", "e^{2πik/n}, k = 0…n−1"], ["Euler's identity", "e^{iπ} + 1 = 0"]), "Core results."),
        ],
        quiz: [
          q("e^{iπ} = ?", ["1", "−1", "i", "0"], 1, "cos π + i sin π."),
          q("Multiplying complex numbers ___ their angles", ["multiplies", "adds", "subtracts", "ignores"], 1, "Exponents add."),
          fill("Number of 5th roots of unity: ___", ["5"], "Equally spaced on the circle."),
        ],
        links: [["calc-series", "Euler's formula is proved with Taylor series."], ["al-galois", "Roots of unity are the first example of a Galois group."]],
        refs: ["Euler, Leonhard. Introductio in analysin infinitorum. Lausanne: Bousquet, 1748.", "Maor, Eli. Trigonometric Delights. Princeton University Press, 1998."],
      },
      {
        id: "t-fourier", title: "Fourier Series", sub: "Every periodic signal is a sum of sines", tier: 3,
        cards: [
          C("The idea", "Fourier claimed in 1807 (published 1822) that periodic functions can be written as sums of sines and cosines [1]. The coefficients come from orthogonality: ∫ sin(mx)sin(nx) dx over [−π, π] is 0 unless m = n [2].", EQ("f(x) ~ @f{a₀}{2} + Σ (aₙ cos nx + bₙ sin nx)", "aₙ = @f{1}{π}@int{−π}{π} f(x) cos nx dx", "bₙ = @f{1}{π}@int{−π}{π} f(x) sin nx dx"), "Orthogonality extracts each coefficient."),
          C("Worked: the square wave", "f = −1 on (−π, 0), +1 on (0, π).", ST("f is odd ⇒ aₙ = 0 | symmetry", "bₙ = @f{2}{π}@int{0}{π} sin nx dx = @f{2}{nπ}(1 − cos nπ) | compute", "bₙ = @f{4}{nπ} for odd n, 0 for even n | cos nπ = (−1)ⁿ", "f ~ @f{4}{π}(sin x + @f{sin 3x}{3} + @f{sin 5x}{5} + …) | series", "At x = @f{π}{2}: 1 = @f{4}{π}(1 − @f{1}{3} + @f{1}{5} − …) ⇒ @n{@f{π}{4} = 1 − @f{1}{3} + …} | Leibniz series"), "Jumps make coefficients decay like 1/n."),
          C("Gibbs phenomenon", "Near a jump, partial sums overshoot by about 9% of the jump size, and the overshoot does not shrink as more terms are added. It only gets narrower [2].", TI(["Smooth f", "fast coefficient decay"], ["Jump in f", "coefficients ~ 1/n"], ["Gibbs overshoot", "≈ 9% of jump"], ["Parseval", "Σ|cₙ|² relates to ∫|f|²"]), "Smoothness ⇔ decay."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Is f(x) = x on (−π, π) odd or even? Which coefficients vanish?", ["f(−x) = −f(x): odd", "Cosine terms are even"], "Odd; all aₙ = 0"],
            ["Medium", "Compute bₙ for f(x) = x on (−π, π).", ["bₙ = @f{2}{π}@int{0}{π} x sin nx dx", "Parts: = @f{2(−1)^{n+1}}{n}"], "bₙ = @f{2(−1)^{n+1}}{n}"],
            ["Hard", "Use Parseval on f(x) = x to find Σ 1/n².", ["@f{1}{π}@int{−π}{π} x² dx = @f{2π²}{3}", "Σ bₙ² = Σ @f{4}{n²}", "4Σ 1/n² = @f{2π²}{3}"], "Σ 1/n² = @f{π²}{6}"],
          ), "Parseval turns integrals into sums."),
          C("Debate: what is a function?", "Fourier's series forced mathematicians to rethink the very idea of a function [1][2].", DB(["Euler's era", "Functions were formulas; a 'broken' curve wasn't one function."], ["Fourier (1822)", "Claimed arbitrary functions equal trigonometric series [1]."], ["Dirichlet and Riemann", "Made convergence and integration precise, which led to modern analysis [2]."]), "Applications drove rigor."),
          C("Flashcards", "Spaced review cards.", FC(["Fourier coefficient bₙ", "@f{1}{π}@int{−π}{π} f sin nx dx"], ["Orthogonality", "∫ sin mx sin nx = 0 for m ≠ n"], ["Gibbs phenomenon", "≈ 9% overshoot at jumps"], ["Basel problem via Parseval", "Σ 1/n² = π²/6"]), "Key results."),
        ],
        quiz: [
          q("An odd function's Fourier series has only…", ["cosines", "sines", "constants", "exponentials"], 1, "aₙ = 0."),
          q("Gibbs overshoot as N → ∞…", ["vanishes", "stays about 9%", "grows", "becomes 50%"], 1, "Narrower, not smaller."),
          fill("Σ 1/n² = π²/___", ["6"], "Parseval or Euler."),
        ],
        links: [["calc-series", "Fourier series are infinite series of functions."], ["chem-front", "Spectroscopy and crystallography rely on Fourier transforms."]],
        refs: ["Fourier, Joseph. Théorie analytique de la chaleur. Paris: Firmin Didot, 1822.", "Stein, Elias M. & Rami Shakarchi. Fourier Analysis: An Introduction. Princeton University Press, 2003."],
      },
      {
        id: "t-front", title: "Frontiers: Convergence & Harmonic Analysis", sub: "When does a Fourier series converge?", tier: 4,
        cards: [
          C("A century-long question", "Does the Fourier series of a function converge back to the function [1]?", TL(["1829", "Dirichlet: convergence for piecewise smooth functions"], ["1873", "du Bois-Reymond: a continuous function whose series diverges at a point"], ["1923", "Kolmogorov: an L¹ function whose series diverges almost everywhere"], ["1966", "Carleson: for L² functions, convergence almost everywhere [2]"], ["1968", "Hunt extends this to Lᵖ, p > 1 [3]"]), "Continuity is not enough; L² is."),
          C("Carleson's theorem", "If f ∈ L²[−π, π], its Fourier partial sums Sₙf(x) → f(x) for almost every x. This is one of the deepest results in 20th-century analysis and was conjectured by Luzin [2].", EQ("f ∈ L² ⇒ Sₙf(x) → f(x) a.e.", "Key tool: maximal operator sup|Sₙf|", "Lᵖ, p > 1: Hunt (1968)", "p = 1: false (Kolmogorov)"), "Almost everywhere, in L²."),
          C("Open frontiers", "Active research areas today.", TI(["Restriction conjecture", "Fourier transforms on curved surfaces; open in dimension ≥ 3"], ["Kakeya problem", "Wang & Zahl (2025 preprint) claim a proof in ℝ³; under review"], ["Time-frequency analysis", "Lacey–Thiele's proofs of Carleson-type results"], ["Decoupling", "Bourgain–Demeter (2015), applied to number theory"]), "Harmonic analysis meets geometry and number theory."),
          C("Worked: Parseval's identity", "Energy in a signal equals the energy in its coefficients [1].", ST("For f with Fourier coefficients cₙ on [−π, π] | complex form", "@f{1}{2π} @int{−π}{π} |f|² dx = Σ |cₙ|² | Parseval", "Take f(x) = x: cₙ = @f{(−1)ⁿ i}{n} for n ≠ 0 | integrate by parts", "Left side = π²/3, right side = 2 Σ 1/n² | compute", "So Σ 1/n² = π²/6 | the Basel problem"), "Euler's sum from Fourier analysis."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Why does the Fourier series of a square wave overshoot near jumps?", ["Partial sums oscillate near discontinuities", "Overshoot ≈ 9% of the jump never disappears"], "Gibbs phenomenon"],
            ["Hard", "Carleson's theorem guarantees what for f ∈ L²?", ["Partial sums Sₙf(x)", "Converge for almost every x [2]"], "Almost-everywhere convergence"],
            ["Hard", "Does it hold in L¹?", ["Kolmogorov (1923) built an L¹ function", "Its Fourier series diverges almost everywhere"], "No"]
          ), "Know the boundary cases."),
          C("Debate: open problems", "Research frontier.", DB(["Restriction conjecture", "How Fourier transforms behave on curved surfaces; tied to the Kakeya problem."], ["Time-frequency analysis", "Lacey–Thiele (late 1990s) re-proved Carleson's theorem with new methods, widely used in signal processing."]), "Harmonic analysis is alive."),
          C("Flashcards", "Spaced review cards.", FC(["Carleson's theorem (1966)", "L² Fourier series converge almost everywhere"], ["Kolmogorov (1923)", "An L¹ function with an a.e.-divergent Fourier series"], ["Hunt (1968)", "Extended Carleson to Lᵖ, p > 1"], ["du Bois-Reymond (1873)", "Continuous function with divergence at a point"]), "Theorems by year."),
        ],
        quiz: [
          q("Carleson proved convergence a.e. for…", ["L¹", "L²", "continuous only", "smooth only"], 1, "1966."),
          q("Who found an L¹ counterexample?", ["Fourier", "Kolmogorov", "Hunt", "Dirichlet"], 1, "1923."),
          q("A continuous function's Fourier series…", ["always converges", "can diverge at a point", "never converges", "is finite"], 1, "du Bois-Reymond."),
        ],
        links: [["calc-measure", "'Almost everywhere' and Lᵖ spaces come from Lebesgue measure theory."]],
        refs: ["Stein, Elias M. & Rami Shakarchi. Fourier Analysis: An Introduction. Princeton University Press, 2003.", "Carleson, Lennart. \"On convergence and growth of partial sums of Fourier series.\" Acta Mathematica 116 (1966): 135–157.", "Hunt, Richard A. \"On the convergence of Fourier series.\" In Orthogonal Expansions and their Continuous Analogues, Southern Illinois University Press, 1968: 235–255."],
      },
      { id: "t-ol1", title: "Inverse Trig & Polar Graphs", sub: "Domains, ranges, rose curves", tier: 1, outline: ["Inverse trig functions and restricted domains", "Graphing sinusoids: amplitude, period, phase", "Polar graphs: roses, limaçons"] },
    ],
  },
  {
    id: "geom", name: "Geometry", c: "#7C3AED", on: "#FFFFFF", g: ["#8B5CF6", "#6D28D9"], icon: IC.geom,
    blurb: "Euclid to Perelman: proof, curvature, and topology.",
    units: [
      {
        id: "ge-euclid", title: "Euclid & Proof", sub: "Axioms, congruence, Pythagoras", tier: 1,
        cards: [
          C("Axiomatic method", "Euclid's Elements (c. 300 BCE) derives hundreds of propositions from definitions, common notions, and five postulates [1]. The fifth (parallel) postulate looked less obvious than the rest, and it puzzled mathematicians for 2,000 years.", F("Definitions | point, line, circle", "Postulates | e.g., a circle can be drawn with any center and radius", "Fifth postulate | the parallel postulate", "Propositions | proved step by step", "Book I, Prop. 47 | Pythagorean theorem"), "Everything is proved from a few assumptions."),
          C("Worked proof: angle sum", "The angles of a triangle sum to 180° (Elements I.32) [1].", ST("Triangle ABC; draw the line through A parallel to BC | parallel postulate", "Alternate angles: ∠(left at A) = ∠B, ∠(right at A) = ∠C | alternate interior angles", "Angles at A on a straight line: ∠B + ∠A + ∠C = 180° | straight angle", "∴ @n{A + B + C = 180°} ∎ | depends on the parallel postulate"), "This proof fails without the parallel postulate."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Legs 5 and 12. Hypotenuse?", ["c² = 25 + 144 = 169"], "13"],
            ["Medium", "Prove base angles of an isosceles triangle are equal.", ["AB = AC; draw the bisector from A to D on BC", "△ABD ≅ △ACD by SAS", "Corresponding parts: ∠B = ∠C"], "∠B = ∠C ∎"],
            ["Hard", "Prove Pythagoras with similar triangles.", ["Drop the altitude from the right angle to the hypotenuse c, splitting it into p and q", "Similar triangles: a² = cp, b² = cq", "Add: a² + b² = c(p + q) = c²"], "a² + b² = c² ∎"],
          ), "Name the congruence or similarity rule each step."),
          C("Flashcards", "Spaced review cards.", FC(["Elements I.47", "Pythagorean theorem"], ["Parallel postulate", "Euclid's fifth postulate"], ["SAS", "Side-angle-side congruence"], ["Angle sum (Euclidean)", "180°"]), "Foundations."),
        ],
        quiz: [
          q("The triangle angle-sum proof depends on…", ["the parallel postulate", "SAS only", "circles", "algebra"], 0, "Elements I.32."),
          fill("Legs 8 and 15 give hypotenuse ___", ["17"], "64 + 225 = 289."),
          q("Euclid's Elements dates to about…", ["1000 BCE", "300 BCE", "300 CE", "1600 CE"], 1, "Alexandria."),
        ],
        links: [["g-hellen", "Euclid worked in Hellenistic Alexandria."], ["t-laws", "The law of cosines extends Pythagoras."]],
        refs: ["Euclid. The Thirteen Books of Euclid's Elements. Trans. T. L. Heath. Cambridge University Press, 1908."],
      },
      {
        id: "ge-coord", title: "Analytic Geometry & Conics", sub: "Descartes, circles, parabolas, ellipses", tier: 1,
        cards: [
          C("Coordinates", "Descartes' La Géométrie (1637) turned geometry into algebra [1]. Every conic is a second-degree equation.", TI(["Distance", "@sqrt{(x₂ − x₁)² + (y₂ − y₁)²}"], ["Circle", "(x − h)² + (y − k)² = r²"], ["Parabola", "y = @f{x²}{4p}: focus (0, p)"], ["Ellipse", "@f{x²}{a²} + @f{y²}{b²} = 1"], ["Hyperbola", "@f{x²}{a²} − @f{y²}{b²} = 1"], ["Eccentricity", "e < 1 ellipse, = 1 parabola, > 1 hyperbola"]), "Shapes as equations."),
          C("Worked example", "Complete the square to identify a conic.", ST("x² + y² − 6x + 4y − 3 = 0 | given", "(x² − 6x + 9) + (y² + 4y + 4) = 3 + 9 + 4 | complete squares", "(x − 3)² + (y + 2)² = 16 | factor", "Circle: center @n{(3, −2)}, radius @n{4} | read off"), "Complete the square."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Distance from (1, 2) to (4, 6).", ["@sqrt{9 + 16}"], "5"],
            ["Medium", "Focus of y = x²/8.", ["4p = 8", "p = 2"], "(0, 2)"],
            ["Hard", "Foci of x²/25 + y²/9 = 1.", ["c² = a² − b² = 16", "c = 4"], "(±4, 0)"],
          ), "c² = a² − b² for ellipses."),
          C("Flashcards", "Spaced review cards.", FC(["Circle equation", "(x − h)² + (y − k)² = r²"], ["Ellipse foci", "c² = a² − b²"], ["Hyperbola foci", "c² = a² + b²"], ["Descartes", "La Géométrie, 1637"]), "Conics."),
        ],
        quiz: [
          q("Eccentricity 1 means a…", ["circle", "ellipse", "parabola", "hyperbola"], 2, "e = 1."),
          fill("Center of (x − 2)² + (y + 5)² = 9 is (2, ___)", ["-5", "−5"], "Sign flips."),
          q("Who introduced coordinate geometry?", ["Euclid", "Descartes", "Gauss", "Klein"], 1, "1637 (with Fermat)."),
        ],
        links: [["calc-polar", "Conics in polar form; Kepler orbits."], ["al-poly", "Completing the square is algebra."]],
        refs: ["Descartes, René. La Géométrie. Leiden, 1637 (appendix to Discours de la méthode)."],
      },
      {
        id: "ge-transf", title: "Transformations & the Erlangen Program", sub: "Geometry as invariants of a group", tier: 2,
        cards: [
          C("Klein's idea", "Felix Klein (1872) defined a geometry as the study of properties that stay unchanged under a group of transformations [1].", TI(["Euclidean", "Rigid motions: distance, angle"], ["Similarity", "Adds scaling: angle, ratio"], ["Affine", "Parallelism, ratios on lines"], ["Projective", "Incidence, cross-ratio"], ["Topology", "Continuity only"]), "Bigger group, fewer invariants."),
          C("Worked example", "Rotations as matrices.", ST("Rotate (x, y) by θ | linear map", "R = [[cos θ, −sin θ], [sin θ, cos θ]] | rotation matrix", "R(90°)·(1, 0) = (0, 1) | check", "det R = cos²θ + sin²θ = 1 | preserves area and orientation", "RᵀR = I | preserves length"), "Isometries form the group O(2)."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Reflect (3, 5) across y = x.", ["Swap coordinates"], "(5, 3)"],
            ["Medium", "Compose two reflections across lines meeting at angle α.", ["Each reflection reverses orientation", "Two reverse twice: a rotation", "The angle doubles"], "Rotation by 2α"],
            ["Hard", "Show the cross-ratio of 4 collinear points is preserved by x ↦ 1/x (for nonzero points).", ["(a, b; c, d) = @f{(c − a)(d − b)}{(c − b)(d − a)}", "Substitute 1/a etc.; each difference becomes @f{a − c}{ac}", "Denominators cancel in the ratio"], "Invariant ∎"],
          ), "Composition reveals the group."),
          C("Flashcards", "Spaced review cards.", FC(["Erlangen Program", "Klein, 1872: geometry = invariants of a group"], ["Rotation matrix det", "1"], ["Projective invariant", "Cross-ratio"], ["Two reflections", "A rotation (or translation if the lines are parallel)"]), "Ideas."),
        ],
        quiz: [
          q("Klein's Erlangen Program dates to…", ["1637", "1872", "1899", "1905"], 1, "Erlangen."),
          q("Projective geometry preserves…", ["distance", "angles", "cross-ratio", "area"], 2, "The key invariant."),
          fill("det of a rotation matrix = ___", ["1"], "Orientation preserved."),
        ],
        links: [["al-groups", "Transformation groups are the motivating examples of abstract groups."], ["chem-bonding", "Molecular symmetry groups classify orbitals and spectra."]],
        refs: ["Klein, Felix. Vergleichende Betrachtungen über neuere geometrische Forschungen. Erlangen: Deichert, 1872.", "Coxeter, H. S. M. Introduction to Geometry. Wiley, 1961."],
      },
      {
        id: "ge-noneuc", title: "Non-Euclidean Geometry", sub: "Dropping the parallel postulate", tier: 3,
        cards: [
          C("Timeline", "Three people independently found consistent geometries without the parallel postulate [1].", TL(["c. 1813–24", "Gauss explores privately"], ["1829", "Lobachevsky publishes hyperbolic geometry"], ["1832", "János Bolyai's appendix"], ["1854", "Riemann's lecture on curved spaces"], ["1868", "Beltrami's models prove consistency"], ["1899", "Hilbert's rigorous axioms [2]"]), "Independence of the fifth postulate."),
          C("Compare geometries", "The angle sum measures curvature.", SP(["Hyperbolic (K < 0)", ["Infinitely many parallels", "Angle sum < 180°", "Area = π − angle sum (K = −1)", "Poincaré disk model"]], ["Spherical (K > 0)", ["No parallels", "Angle sum > 180°", "Area = angle sum − π (K = 1)", "Great circles are 'lines'"]]), "Angle excess or defect = curvature × area."),
          C("Worked example", "Spherical triangle on a unit sphere.", ST("Triangle: north pole + two equator points 90° apart | three right angles", "Angle sum = 270° = @f{3π}{2} | excess π/2", "Area = excess = @f{π}{2} | Girard's theorem", "Check: 1/8 of the sphere area 4π = @n{@f{π}{2}} ✓ | octant"), "Girard: area = excess."),
          C("Practice: hyperbolic and spherical", "Reveal one step at a time.", PR(
            ["Easy", "Triangle angle sum on a sphere?", ["Positive curvature", "Angles add to more than 180°"], "> 180°"],
            ["Medium", "A spherical triangle on the unit sphere has angles 90°, 90°, 90°. Area?", ["Area = angle excess (radians)", "3·π/2 − π = π/2"], "π/2 (one-eighth of the sphere)"],
            ["Hard", "A hyperbolic triangle has angles 30°, 45°, 60° (curvature −1). Area?", ["Area = π − (sum of angles)", "π − 135° = 45° = π/4"], "π/4"]
          ), "Excess or defect equals area."),
          C("Debate: is space Euclidean?", "Philosophy meets physics.", DB(["Kant", "Euclidean geometry is a necessary form of intuition."], ["Gauss, Riemann, Einstein", "Geometry is empirical; general relativity uses curved spacetime [1]."], ["Poincaré", "Conventionalism: we choose the simplest geometry plus physics."]), "Math informs physics."),
          C("Flashcards", "Spaced review cards.", FC(["Hyperbolic angle sum", "< 180°"], ["Girard's theorem", "Spherical triangle area = angle excess (unit sphere)"], ["Lobachevsky", "Published hyperbolic geometry in 1829"], ["Beltrami (1868)", "Models proving hyperbolic geometry consistent"]), "Results."),
        ],
        quiz: [
          q("In hyperbolic geometry, triangle angle sums are…", ["> 180°", "= 180°", "< 180°", "undefined"], 2, "Negative curvature."),
          q("Who proved consistency with models?", ["Euclid", "Beltrami", "Descartes", "Euler"], 1, "1868."),
          fill("Spherical triangle with angles 90°, 90°, 90° on a unit sphere: area = π/___", ["2"], "Excess π/2."),
        ],
        links: [["ge-diff", "Gauss's curvature explains non-Euclidean geometry."]],
        refs: ["Gray, Jeremy. Ideas of Space: Euclidean, Non-Euclidean, and Relativistic. 2nd ed. Oxford: Clarendon Press, 1989.", "Hilbert, David. Grundlagen der Geometrie. Leipzig: Teubner, 1899."],
      },
      {
        id: "ge-diff", title: "Curvature & the Theorema Egregium", sub: "Differential geometry of surfaces", tier: 3,
        cards: [
          C("Gaussian curvature", "At each point of a surface, K = κ₁κ₂, the product of the principal curvatures. Gauss proved in 1827 that K depends only on distances measured within the surface, his 'remarkable theorem' [1][2].", EQ("K = κ₁κ₂", "Sphere of radius R: K = @f{1}{R²}", "Cylinder: K = 0 (one κ is 0)", "Gauss–Bonnet: @i@i K dA = 2πχ(S)"), "Curvature is intrinsic."),
          C("Why maps distort", "A sphere has K > 0 and a plane has K = 0. By the Theorema Egregium, no map can preserve all distances. That is why every world map distorts something [2].", F("Sphere | K = 1/R²", "Plane | K = 0", "Isometry preserves K | Theorema Egregium", "∴ no distance-preserving map | every projection distorts"), "Pizza-slice trick: bend one way, stiff the other."),
          C("Worked: Gauss–Bonnet", "Check it on a sphere.", ST("K = @f{1}{R²}, area 4πR² | sphere", "@i@i K dA = @f{1}{R²}·4πR² = 4π | integrate", "χ(sphere) = 2 | V − E + F", "2πχ = @n{4π} ✓ | matches"), "Local curvature totals to global topology."),
          C("Practice: curvature", "Reveal one step at a time.", PR(
            ["Easy", "Curvature of a circle of radius 4?", ["κ = 1/r"], "1/4"],
            ["Medium", "Gaussian curvature of a sphere of radius R?", ["Principal curvatures 1/R, 1/R", "K = κ₁κ₂"], "1/R²"],
            ["Hard", "Why can't a map of the Earth preserve all distances?", ["Sphere has K > 0, plane has K = 0", "Theorema Egregium: isometries preserve K [1]"], "No isometry exists"]
          ), "K is intrinsic."),
          C("Proof sketch: Gauss–Bonnet", "A bridge from geometry to topology [2].", ST("For a closed surface S | compact, no boundary", "@int K dA = 2πχ(S) | χ = Euler characteristic", "Sphere: χ = 2, so total curvature 4π | check: (1/R²)(4πR²)", "Torus: χ = 0 | curvature cancels", "Topology constrains geometry | deep link"), "Local data, global answer."),
          C("Flashcards", "Spaced review cards.", FC(["Theorema Egregium", "Gaussian curvature is intrinsic (Gauss, 1827)"], ["Gauss–Bonnet", "∫∫K dA = 2πχ"], ["K of a cylinder", "0"], ["Euler characteristic of a torus", "0"]), "Theorems."),
        ],
        quiz: [
          q("Why can't a flat map preserve distances on Earth?", ["Earth rotates", "K differs (Theorema Egregium)", "Map ink", "Projection laws"], 1, "Curvature is intrinsic."),
          fill("Total curvature of any sphere-like surface = ___π", ["4"], "2π·2."),
          q("K of a cylinder is…", ["1", "0", "−1", "∞"], 1, "Flat in one direction."),
        ],
        links: [["calc-appint", "Arc length and surface area are first steps toward differential geometry."], ["ge-front", "Curvature drives Ricci flow and geometrization."]],
        refs: ["Gauss, Carl Friedrich. Disquisitiones generales circa superficies curvas. Göttingen, 1827.", "do Carmo, Manfredo P. Differential Geometry of Curves and Surfaces. Prentice-Hall, 1976."],
      },
      {
        id: "ge-front", title: "Frontiers: Geometrization & Packing", sub: "Poincaré, Thurston, Perelman, Kepler", tier: 4,
        cards: [
          C("Timeline", "Landmark results [1][2][3].", TL(["1904", "Poincaré poses his conjecture"], ["1982", "Thurston's geometrization conjecture [1]"], ["1982", "Hamilton introduces Ricci flow"], ["2002–03", "Perelman's arXiv preprints [2]"], ["2006", "Perelman declines the Fields Medal"], ["2005/2017", "Hales: Kepler conjecture (Annals 2005; formal proof 2017) [3]"]), "A century from conjecture to proof."),
          C("Ricci flow", "Hamilton's Ricci flow evolves a metric to smooth out curvature: ∂g/∂t = −2 Ric(g). Perelman controlled the singularities (with surgery) to prove geometrization, which implies the Poincaré conjecture [2].", F("Arbitrary 3-manifold metric | ", "Ricci flow | curvature diffuses", "Singularities | Perelman's surgery", "Pieces | one of Thurston's 8 geometries", "Simply connected closed case | 3-sphere (Poincaré)"), "Analysis solves topology."),
          C("Open questions", "Current frontiers.", TI(["Smooth 4D Poincaré", "Open: exotic 4-spheres?"], ["Sphere packing", "Viazovska (2016): solved in dimension 8; then 24 with coauthors"], ["Formal proofs", "Computer-verified proofs (Flyspeck, Lean)"], ["Hyperbolic 3-manifolds", "Volumes and arithmetic"]), "Dimension 4 is special."),
          C("Worked: the Poincaré conjecture's path", "How a century-old problem fell [1][2].", ST("1904: Poincaré asks whether a simply connected closed 3-manifold is a sphere | the conjecture", "1982: Thurston's geometrization conjecture includes it | eight geometries [1]", "1982: Hamilton introduces Ricci flow | smooth out the metric", "2002–03: Perelman controls singularities with surgery | entropy formula [2]", "2006: Perelman awarded the Fields Medal and declines it | community verification"), "Analysis solved topology."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "FCC packing density?", ["π ÷ √18 [3]"], "≈ 0.7405"],
            ["Hard", "Why was Hales' proof controversial?", ["Massive computer case analysis", "Referees could not fully check it", "Formal proof (Flyspeck) completed 2014"], "Verification by computer"]
          ), "Proof is social as well as logical."),
          C("Debate: computer proofs", "Philosophy of mathematics.", DB(["Skeptics", "A proof should be surveyable by a human."], ["Formalists", "Machine-checked proofs (Flyspeck, Lean) are more reliable than refereeing."], ["Mainstream view", "Both, combined, are increasingly normal."]), "What counts as proof?"),
          C("Flashcards", "Spaced review cards.", FC(["Poincaré conjecture", "Simply connected closed 3-manifold is the 3-sphere"], ["Ricci flow", "∂g/∂t = −2 Ric (Hamilton, 1982)"], ["Thurston's eight geometries", "Model geometries for 3-manifold pieces"], ["Viazovska", "Optimal sphere packing in dimension 8 (2016)"]), "Results."),
        ],
        quiz: [
          q("Who proved the Poincaré conjecture?", ["Thurston", "Perelman", "Hamilton", "Hales"], 1, "Using Hamilton's Ricci flow."),
          q("Hales proved…", ["Fermat", "Kepler conjecture", "Poincaré", "Riemann hypothesis"], 1, "Sphere packing in 3D."),
          fill("Thurston's geometrization lists ___ model geometries", ["8", "eight"], "Including hyperbolic."),
        ],
        links: [["calc-measure", "Geometric analysis builds on measure theory and PDEs."], ["al-galois", "Groups classify geometries, from Klein to Thurston."]],
        refs: ["Thurston, William P. \"Three dimensional manifolds, Kleinian groups and hyperbolic geometry.\" Bulletin of the American Mathematical Society 6, no. 3 (1982): 357–381.", "Perelman, Grisha. \"The entropy formula for the Ricci flow and its geometric applications.\" arXiv:math/0211159 (2002).", "Hales, Thomas C. \"A proof of the Kepler conjecture.\" Annals of Mathematics 162, no. 3 (2005): 1065–1185."],
      },
      { id: "ge-ol1", title: "Projective & Algebraic Geometry", sub: "Points at infinity to varieties", tier: 3, outline: ["Projective plane and duality", "Bézout's theorem", "Varieties and the Nullstellensatz"] },
    ],
  },
  {
    id: "alg", name: "Advanced Algebra", c: "#EA580C", on: "#FFFFFF", g: ["#F97316", "#C2410C"], icon: IC.alg,
    blurb: "Polynomials to Galois theory and the Langlands program.",
    units: [
      {
        id: "al-poly", title: "Functions, Polynomials & Logarithms", sub: "The language of advanced algebra", tier: 1,
        cards: [
          C("Toolkit", "Results you'll use in every later course [1].", TI(["Quadratic formula", "x = @f{−b ± @sqrt{b² − 4ac}}{2a}"], ["Factor theorem", "p(a) = 0 ⇔ (x − a) divides p"], ["Fundamental theorem", "Degree-n polynomial has n complex roots (with multiplicity)"], ["Log rules", "log(xy) = log x + log y; log xⁿ = n log x"], ["Change of base", "log_b x = @f{ln x}{ln b}"], ["Inverse", "y = bˣ ⇔ x = log_b y"]), "Logs turn products into sums."),
          C("Worked examples", "Compound growth and a cubic.", ST("$1,000 at 6% compounded yearly: when does it double? | 1000(1.06)ᵗ = 2000", "t = @f{ln 2}{ln 1.06} ≈ @n{11.9 years} | take ln", "x³ − 6x² + 11x − 6 = 0 | try integer divisors of 6", "p(1) = 0 ⇒ divide: (x − 1)(x² − 5x + 6) | synthetic division", "= (x − 1)(x − 2)(x − 3) ⇒ @n{x = 1, 2, 3} | factor"), "Rational roots: divisors of the constant over divisors of the leading coefficient."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Solve 2ˣ = 32.", ["32 = 2⁵"], "x = 5"],
            ["Medium", "Solve log₃(x) + log₃(x − 8) = 2.", ["log₃(x(x − 8)) = 2", "x² − 8x = 9", "(x − 9)(x + 1) = 0; reject −1"], "x = 9"],
            ["Hard", "Show x² + 1 has no real roots but two complex roots.", ["Discriminant 0 − 4 < 0", "x = ±@sqrt{−1}"], "x = ±i"],
          ), "Check log domains."),
          C("Flashcards", "Spaced review cards.", FC(["Discriminant b² − 4ac < 0", "No real roots, two complex"], ["log_b(xy)", "log_b x + log_b y"], ["Doubling time at rate r", "ln 2 / ln(1 + r)"], ["Fundamental Theorem of Algebra", "Degree n ⇒ n complex roots"]), "Rules."),
        ],
        quiz: [
          q("ln(e⁵) = ?", ["e", "5", "1", "5e"], 1, "Inverse functions."),
          fill("Roots of x² − 5x + 6: 2 and ___", ["3"], "Factor."),
          q("A degree-5 polynomial has how many complex roots (with multiplicity)?", ["1", "3", "5", "Unknown"], 2, "Gauss, 1799."),
        ],
        links: [["calc-limits", "Factoring powers the 0/0 playbook."], ["biz-fin", "Compound growth and logs drive finance math."], ["chem-acid", "pH is a logarithm: −log[H⁺]."]],
        refs: ["Artin, Michael. Algebra. Prentice Hall, 1991."],
      },
      {
        id: "al-matrix", title: "Systems & Matrices", sub: "Gaussian elimination and determinants", tier: 1,
        cards: [
          C("Matrices encode systems", "Ax = b. Gaussian elimination reduces A to row-echelon form. A is invertible ⇔ det A ≠ 0 ⇔ the system has a unique solution [1].", EQ("Ax = b", "det [[a, b], [c, d]] = ad − bc", "A⁻¹ = @f{1}{ad − bc}[[d, −b], [−c, a]]", "det(AB) = det A · det B"), "det ≠ 0 ⇔ unique solution."),
          C("Worked: elimination", "Solve x + y + z = 6, 2y + 5z = −4, 2x + 5y − z = 27.", ST("R3 − 2R1: 3y − 3z = 15 ⇒ y − z = 5 | eliminate x", "From R2 and new R3: y = z + 5 ⇒ 2(z + 5) + 5z = −4 | substitute", "7z = −14 ⇒ z = −2, y = 3 | solve", "x = 6 − 3 + 2 = @n{5} | back-substitute", "Solution (5, 3, −2) | check in all three"), "Eliminate, then back-substitute."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "det [[3, 1], [4, 2]]", ["3·2 − 1·4"], "2"],
            ["Medium", "Inverse of [[2, 1], [5, 3]].", ["det = 6 − 5 = 1", "Swap a, d; negate b, c"], "[[3, −1], [−5, 2]]"],
            ["Hard", "Balance C₃H₈ + O₂ → CO₂ + H₂O as a linear system.", ["aC₃H₈ + bO₂ → cCO₂ + dH₂O", "C: 3a = c; H: 8a = 2d; O: 2b = 2c + d", "a = 1 ⇒ c = 3, d = 4, b = 5"], "C₃H₈ + 5O₂ → 3CO₂ + 4H₂O"],
          ), "Chemistry balancing is linear algebra."),
          C("Flashcards", "Spaced review cards.", FC(["2×2 determinant", "ad − bc"], ["Invertible matrix", "det ≠ 0"], ["Row-echelon form", "Staircase of leading entries after elimination"], ["det(AB)", "det A · det B"]), "Facts."),
        ],
        quiz: [
          q("det A = 0 means…", ["unique solution", "A is not invertible", "A = 0", "A is diagonal"], 1, "No inverse."),
          fill("det [[1, 2], [3, 4]] = ___", ["-2", "−2"], "4 − 6."),
          q("Balancing chemical equations can be done with…", ["calculus", "linear systems", "trig", "geometry"], 1, "Atom conservation."),
        ],
        links: [["chem-stoich", "Balancing equations is solving a linear system."], ["al-linear", "Matrices are linear maps."]],
        refs: ["Strang, Gilbert. Linear Algebra and Its Applications. Academic Press, 1976."],
      },
      {
        id: "al-linear", title: "Vector Spaces & Eigenvalues", sub: "Linear algebra as structure", tier: 2,
        cards: [
          C("Key definitions", "A vector space is closed under addition and scalar multiplication. A linear map T satisfies T(au + bv) = aT(u) + bT(v). An eigenvector satisfies Tv = λv with v ≠ 0 [1].", TI(["Basis", "Independent spanning set"], ["Dimension", "Size of any basis"], ["Rank–nullity", "dim V = rank T + nullity T"], ["Eigenvalues", "roots of det(A − λI) = 0"], ["Diagonalizable", "n independent eigenvectors"], ["Spectral theorem", "Symmetric real A: orthonormal eigenbasis"]), "Structure over computation."),
          C("Worked: eigenvalues", "A = [[2, 1], [1, 2]].", ST("det(A − λI) = (2 − λ)² − 1 | characteristic polynomial", "= (λ − 1)(λ − 3) ⇒ λ = 1, 3 | roots", "λ = 3: (A − 3I)v = 0 ⇒ v = (1, 1) | eigenvector", "λ = 1: v = (1, −1) | orthogonal, as the spectral theorem predicts", "A = PDP⁻¹, D = diag(1, 3) | diagonalized"), "Symmetric ⇒ orthogonal eigenvectors."),
          C("Proof: distinct eigenvalues ⇒ independent", "Suppose v₁, v₂ have eigenvalues λ₁ ≠ λ₂ and c₁v₁ + c₂v₂ = 0. Apply A: c₁λ₁v₁ + c₂λ₂v₂ = 0. Subtract λ₂ times the first equation: c₁(λ₁ − λ₂)v₁ = 0 ⇒ c₁ = 0, then c₂ = 0 ∎ [1].", EQ("c₁v₁ + c₂v₂ = 0", "c₁λ₁v₁ + c₂λ₂v₂ = 0", "c₁(λ₁ − λ₂)v₁ = 0"), "Induction extends to n vectors."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Eigenvalues of [[4, 0], [0, −1]].", ["Diagonal entries"], "4, −1"],
            ["Medium", "Rank of a 3×5 matrix with nullity 3.", ["Rank–nullity: 5 = rank + 3"], "2"],
            ["Hard", "Compute Aⁿ for A = [[2, 1], [1, 2]].", ["A = PDP⁻¹", "Aⁿ = PDⁿP⁻¹", "= @f{1}{2}[[3ⁿ + 1, 3ⁿ − 1], [3ⁿ − 1, 3ⁿ + 1]]"], "@f{1}{2}[[3ⁿ + 1, 3ⁿ − 1], [3ⁿ − 1, 3ⁿ + 1]]"],
          ), "Diagonalize to take powers."),
          C("Flashcards", "Spaced review cards.", FC(["Rank–nullity theorem", "dim V = rank + nullity"], ["Characteristic polynomial", "det(A − λI)"], ["Spectral theorem", "Real symmetric ⇒ orthonormal eigenbasis"], ["Distinct eigenvalues", "⇒ linearly independent eigenvectors"]), "Theorems."),
        ],
        quiz: [
          q("Real symmetric matrices have…", ["complex eigenvalues", "real eigenvalues, orthogonal eigenvectors", "no eigenvalues", "det 0"], 1, "Spectral theorem."),
          fill("Eigenvalues of [[2, 1], [1, 2]]: 1 and ___", ["3"], "(λ − 1)(λ − 3)."),
          q("Rank–nullity relates rank to…", ["trace", "nullity", "determinant", "eigenvalues"], 1, "dim V."),
        ],
        links: [["chem-front", "Quantum chemistry is eigenvalue problems: Hψ = Eψ."], ["biz-val", "Portfolio covariance matrices are symmetric: eigen-analysis (PCA)."]],
        refs: ["Axler, Sheldon. Linear Algebra Done Right. Springer, 1996."],
      },
      {
        id: "al-groups", title: "Groups & Symmetry", sub: "Abstract algebra begins", tier: 2,
        cards: [
          C("Definition", "A group is a set with an associative operation, an identity, and inverses. Examples: integers under +, rotations of a square, permutations [1].", TI(["ℤ under +", "infinite, abelian"], ["D₄", "8 symmetries of a square, non-abelian"], ["Sₙ", "permutations, n! elements"], ["ℤ/nℤ", "clock arithmetic"], ["Lagrange", "|H| divides |G|"], ["Homomorphism", "φ(ab) = φ(a)φ(b)"]), "Symmetry made algebraic."),
          C("Proof: Lagrange's theorem", "Let H be a subgroup of a finite group G. The cosets gH partition G, and each has |H| elements (h ↦ gh is a bijection). So |G| = (number of cosets)·|H| ∎ [1].", F("Cosets gH | translates of H", "Partition | cosets are equal or disjoint", "Equal size | each has |H| elements", "∴ |G| = k|H| | Lagrange"), "Counting proves structure."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Order of the element 4 in ℤ/6ℤ.", ["4, 8 ≡ 2, 12 ≡ 0", "3 steps"], "3"],
            ["Medium", "Can a group of order 15 have a subgroup of order 4?", ["Lagrange: 4 must divide 15"], "No"],
            ["Hard", "Prove every group of prime order p is cyclic.", ["Take g ≠ e; ⟨g⟩ has order > 1", "Order divides p ⇒ equals p", "So ⟨g⟩ = G"], "Cyclic ∎"],
          ), "Lagrange is the workhorse."),
          C("Flashcards", "Spaced review cards.", FC(["Group axioms", "Closure, associativity, identity, inverses"], ["Lagrange's theorem", "|H| divides |G|"], ["|Sₙ|", "n!"], ["Abelian", "ab = ba for all a, b"]), "Definitions."),
        ],
        quiz: [
          q("Order of D₄ (square symmetries)?", ["4", "6", "8", "24"], 2, "4 rotations + 4 reflections."),
          q("Lagrange says subgroup orders…", ["equal |G|", "divide |G|", "are prime", "are even"], 1, "Cosets."),
          fill("|S₄| = ___", ["24"], "4!."),
        ],
        links: [["ge-transf", "Klein: every geometry is a group of transformations."], ["chem-bonding", "Point groups classify molecular symmetry."]],
        refs: ["Dummit, David S. & Richard M. Foote. Abstract Algebra. 3rd ed. Wiley, 2004."],
      },
      {
        id: "al-rings", title: "Rings, Fields & Ideals", sub: "Arithmetic in the abstract", tier: 3,
        cards: [
          C("Structures", "Rings have + and ×; fields also allow division. Ideals generalize 'multiples of n'. Emmy Noether's 1921 paper founded modern ring theory through the ascending chain condition [1][2].", TI(["Ring", "ℤ, polynomials ℝ[x]"], ["Field", "ℚ, ℝ, ℂ, ℤ/pℤ"], ["Ideal", "nℤ in ℤ"], ["Quotient", "ℤ/nℤ, ℝ[x]/(x² + 1) ≅ ℂ"], ["PID", "Every ideal generated by one element"], ["Noetherian", "Ascending chains of ideals stabilize"]), "Quotients build new number systems."),
          C("Worked: building ℂ", "ℝ[x]/(x² + 1).", ST("Work with polynomials mod x² + 1 | quotient ring", "x² ≡ −1 | so x behaves like i", "Each class is a + bx | remainder of degree < 2", "x² + 1 irreducible over ℝ ⇒ the ideal is maximal | key fact", "Quotient by a maximal ideal is a field ⇒ @n{≅ ℂ} | done"), "Maximal ideal ⇔ field quotient."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Is ℤ/6ℤ a field?", ["2·3 = 0: zero divisors"], "No"],
            ["Medium", "Find the inverse of 3 in ℤ/7ℤ.", ["3·5 = 15 ≡ 1"], "5"],
            ["Hard", "Show ℤ/nℤ is a field ⇔ n is prime.", ["If n = ab with 1 < a, b < n: zero divisors", "If n prime: gcd(a, n) = 1 ⇒ Bézout gives inverses"], "Proved ∎"],
          ), "Bézout gives inverses."),
          C("Debate: abstraction", "How algebra changed.", DB(["Noether's revolution", "Ideals and chain conditions replaced computation with structure [2]."], ["Critics then", "Some thought 'abstract nonsense' lost touch with numbers."], ["Today", "Commutative algebra underpins algebraic geometry and cryptography [1]."]), "Structure over calculation."),
          C("Flashcards", "Spaced review cards.", FC(["Maximal ideal M", "R/M is a field"], ["Prime ideal P", "R/P is an integral domain"], ["ℝ[x]/(x² + 1)", "≅ ℂ"], ["Noether (1921)", "Idealtheorie in Ringbereichen"]), "Theorems."),
        ],
        quiz: [
          q("ℤ/pℤ is a field when p is…", ["even", "prime", "square", "any"], 1, "No zero divisors."),
          q("Who founded abstract ring theory (1921)?", ["Galois", "Noether", "Abel", "Euler"], 1, "Mathematische Annalen."),
          fill("Inverse of 2 in ℤ/5ℤ is ___", ["3"], "2·3 = 6 ≡ 1."),
        ],
        links: [["al-galois", "Field extensions are the setting for Galois theory."]],
        refs: ["Dummit, David S. & Richard M. Foote. Abstract Algebra. 3rd ed. Wiley, 2004.", "Noether, Emmy. \"Idealtheorie in Ringbereichen.\" Mathematische Annalen 83 (1921): 24–66."],
      },
      {
        id: "al-galois", title: "Galois Theory & Frontiers", sub: "Why the quintic has no formula; Langlands", tier: 4,
        cards: [
          C("Timeline", "From formulas to structure [1][2].", TL(["1545", "Cardano publishes cubic and quartic formulas"], ["1824", "Abel: no general radical formula for degree 5"], ["1832", "Galois dies at 20; ideas published by Liouville in 1846"], ["1967", "Langlands' letter to Weil"], ["1995", "Wiles proves Fermat's Last Theorem via modularity [3]"]), "Symmetries of roots decide solvability."),
          C("The fundamental theorem", "For a Galois extension L/K, subgroups of Gal(L/K) correspond one-to-one, with order reversed, to intermediate fields. A polynomial is solvable by radicals ⇔ its Galois group is solvable [1].", F("Polynomial f | roots in a splitting field L", "Gal(L/K) | permutations of roots", "Correspondence | subgroups ↔ intermediate fields", "S₅ is not solvable | A₅ is simple", "∴ general quintic | no radical formula"), "Group structure ⇔ field structure."),
          C("Worked example", "x⁵ − 4x + 2 over ℚ.", ST("Irreducible by Eisenstein (p = 2) | so 5 | |G|", "Exactly 3 real roots | calculus: two critical points", "Complex conjugation swaps 2 roots: a transposition | in G", "5-cycle + transposition generate S₅ | standard lemma", "S₅ not solvable ⇒ @n{not solvable by radicals} | done"), "Concrete unsolvable quintic."),
          C("Research frontier", "The Langlands program links Galois groups, automorphic forms, and harmonic analysis. It has been called a 'grand unified theory' of mathematics.", TI(["Modularity", "Wiles; Taylor–Wiles (1995)"], ["Geometric Langlands", "Proof announced 2024 (Gaitsgory, Raskin, et al.)"], ["Inverse Galois problem", "Is every finite group a Galois group over ℚ? Open"], ["Function fields", "Lafforgue (2002 Fields Medal)"]), "Symmetry at the deepest level."),
          C("Practice: Galois groups", "Reveal one step at a time.", PR(
            ["Medium", "Galois group of x² − 2 over ℚ?", ["Roots ±√2", "One nontrivial swap"], "ℤ/2"],
            ["Hard", "Splitting field of x³ − 2 over ℚ has degree?", ["Need ∛2 (degree 3) and ω, a cube root of unity (degree 2)", "3 × 2"], "6; group S₃"],
            ["Hard", "Why is a general quintic not solvable by radicals?", ["Its Galois group is S₅", "S₅ isn't solvable (A₅ is simple)"], "No radical formula"]
          ), "Solvable group ⇔ solvable by radicals."),
          C("Debate: the Langlands program", "Research frontier.", DB(["Unification", "Langlands conjectures link Galois representations and automorphic forms; Wiles' proof used one case [3]."], ["Progress", "Function-field and geometric versions have advanced a great deal; the number-field case remains open."]), "A grand unified theory of math."),
          C("Flashcards", "Spaced review cards.", FC(["Abel–Ruffini", "No general radical formula for degree ≥ 5"], ["Solvable by radicals ⇔", "Galois group is solvable"], ["Inverse Galois problem", "Open: every finite group over ℚ?"], ["Wiles (1995)", "Annals of Mathematics: Fermat's Last Theorem"]), "Big results."),
        ],
        quiz: [
          q("Why no quintic formula?", ["Too many roots", "S₅ is not solvable", "Complex numbers", "No one tried"], 1, "Galois."),
          q("Which problem is still open?", ["Fermat's Last Theorem", "Inverse Galois problem", "Quintic formula", "Poincaré"], 1, "Over ℚ."),
          fill("Galois' work was published by Liouville in ___", ["1846"], "Journal de Mathématiques."),
        ],
        links: [["t-complex", "Roots of unity give cyclic Galois groups."], ["ge-front", "Like geometrization, Langlands unifies via symmetry."]],
        refs: ["Dummit, David S. & Richard M. Foote. Abstract Algebra. 3rd ed. Wiley, 2004.", "Galois, Évariste. \"Œuvres mathématiques.\" Journal de Mathématiques Pures et Appliquées 11 (1846): 381–444.", "Wiles, Andrew. \"Modular elliptic curves and Fermat's Last Theorem.\" Annals of Mathematics 141, no. 3 (1995): 443–551."],
      },
      { id: "al-ol1", title: "Modules & Representation Theory", sub: "Linear algebra over rings", tier: 3, outline: ["Modules over a PID", "Character tables of finite groups", "Representations in chemistry and physics"] },
    ],
  },
  {
    id: "chem", name: "Chemistry", c: "#F0573C", on: "#FFFFFF", g: ["#F04438", "#F7790D"], icon: IC.chem,
    blurb: "General chemistry: atoms, the periodic table, bonding, reactions, and energy.",
    units: [
      {
        id: "chem-atoms", title: "Atoms & Electrons", sub: "What everything is built from",
        cards: [
          C("Inside an atom", "A dense nucleus of protons (+) and neutrons sits inside a cloud of electrons (−). The proton count Z defines the element; carbon has 6. Mass number A = protons + neutrons. Ions have gained or lost electrons. [1][2][3][4]", AN("atom"), "Protons decide the element. Electrons decide the chemistry."),
          C("Isotopes & atomic mass", "Isotopes share Z but differ in neutrons: carbon-12 has 6, carbon-14 has 8. The table's atomic mass is a weighted average by natural abundance.", ST("average mass = Σ (abundance × isotope mass) | a weighted average", "Cl: (0.758)(34.97) + (0.242)(36.97) | ³⁵Cl and ³⁷Cl", "= 26.507 + 8.947 | multiply", "= @n{35.45 amu} | add: matches the periodic table"), "Weighted average, not a simple average."),
          C("Filling orbitals", "Electrons fill the lowest energy first (Aufbau). Each orbital holds 2 of opposite spin (Pauli), and electrons spread out before pairing (Hund). Watch iron's 26 electrons drop in.", AN("orbitals"), "s holds 2, p holds 6, d holds 10, f holds 14."),
          C("Valence electrons", "Outermost electrons do the bonding. For main-group elements, the group tells you the count. Atoms gain, lose, or share to reach an octet.", TI(["Group 1", "1 valence e⁻ · forms +1"], ["Group 2", "2 · forms +2"], ["Group 15", "5 · forms −3"], ["Group 16", "6 · forms −2"], ["Group 17", "7 · forms −1"], ["Group 18", "full shell · unreactive"]), "Count valence electrons first."),
        ],
        quiz: [
          fill("Carbon-14 has ___ neutrons.", ["8"], "Carbon has 6 protons: 14 − 6 = 8."),
          q("Ground-state configuration of oxygen (8 e⁻)?", ["1s² 2s² 2p⁴", "1s² 2s⁴ 2p²", "1s² 2p⁶", "1s² 2s² 2p⁶"], 0, "1s², 2s², then 4 in 2p."),
          q("Isotopes of an element differ in their number of…", ["protons", "electrons", "neutrons", "valence electrons"], 2, "Same protons, different neutrons."),
          ord("Order these subshells by filling order", ["3p", "4s", "3d", "4p"], "4s fills before 3d, then 4p."),
          q("An atom with 2 valence electrons usually forms…", ["−2", "−1", "+1", "+2"], 3, "Losing 2 is easier than gaining 6: +2, like Mg²⁺."),
        ],
      },
      {
        id: "chem-trends", title: "Periodic Trends", sub: "Reading the table like a map",
        cards: [
          C("Why trends exist", "Across a period, protons are added but electrons enter the same shell, so effective nuclear charge (Z_{eff}) rises. Down a group, each row adds a shell and more shielding. [1][2]", SP(["Across a period →", ["more protons, same shell", "Z_{eff} rises", "electrons held tighter"]], ["Down a group ↓", ["a new shell each row", "more shielding", "electrons held looser"]]), "Across: stronger pull. Down: farther away."),
          C("Atomic radius", "Radius shrinks across a period and grows down a group. Biggest at the bottom left (cesium), smallest at the top right (helium, fluorine). Cations shrink; anions grow.", { t: "trend", across: "Radius decreases →", down: "Radius increases ↓", max: "bl" }, "Big bottom left, small top right."),
          C("Ionization energy & electronegativity", "Both run opposite to radius: they increase across a period and decrease down a group. Fluorine is the most electronegative element, 3.98 on the Pauling [3] scale.", { t: "trend", across: "IE and EN increase →", down: "IE and EN decrease ↓", max: "tr" }, "Small atoms hold electrons tightly."),
          C("Putting it together", "Left-side metals lose electrons easily; right-side nonmetals pull them in. Watch sodium hand its one valence electron to chlorine.", AN("ionic"), "Trends predict who gives and who takes."),
        ],
        quiz: [
          q("Which atom is larger?", ["Cl", "Na", "Same size", "Ar"], 1, "Same period; Na has lower Z_{eff}."),
          fill("The most electronegative element is ___.", ["fluorine", "f"], "Fluorine, 3.98."),
          q("Down a group, first ionization energy generally…", ["increases", "decreases", "stays the same", "doubles"], 1, "Outer electrons are farther and more shielded."),
          ord("Order by atomic radius, largest first", ["Cs", "K", "Na", "Li"], "Group 1: radius grows down the group."),
          q("Why does radius decrease across a period?", ["Electrons are removed", "Z_{eff} increases with the same shell", "Neutrons pull electrons", "Shells are added"], 1, "More protons, same shell."),
        ],
      },
      {
        id: "chem-bonding", title: "Chemical Bonding", sub: "How atoms hold together",
        cards: [
          C("Bond type by ΔEN", "The electronegativity difference sets the bond type: below about 0.4 nonpolar covalent, about 0.4 to 1.7 polar covalent, above about 1.7 ionic. The cutoffs are rules of thumb, not sharp lines. Watch where the shared electrons sit. [1][2]", AN("polarity"), "A spectrum from equal sharing to full transfer."),
          C("Drawing Lewis [3] structures", "Valence electrons as dots, bonds as lines. Count, build a skeleton (least electronegative atom in the center, never H), place single bonds, fill octets on outer atoms, then fix a short center with double or triple bonds.", AN("lewis"), "CO₂: 16 e⁻ → O=C=O, 2 lone pairs on each O."),
          C("VSEPR shapes", "Electron domains spread as far apart as possible. Lone pairs take more room and squeeze bond angles. Tap each shape.", AN("vsepr"), "Count domains → geometry → adjust for lone pairs."),
          C("Intermolecular forces", "Forces between molecules set boiling points. Water boils at 100 °C while methane boils near −162 °C, thanks to hydrogen bonding.", AN("imf"), "Stronger forces → higher boiling point."),
        ],
        quiz: [
          q("A bond with ΔEN = 2.1 is best described as…", ["nonpolar covalent", "polar covalent", "ionic", "metallic"], 2, "Well above ~1.7: ionic."),
          q("Molecular shape of NH₃?", ["Trigonal planar", "Tetrahedral", "Trigonal pyramidal", "Bent"], 2, "3 bonds + 1 lone pair."),
          ord("Order intermolecular forces, weakest first", ["London dispersion", "Dipole–dipole", "Hydrogen bonding", "Ion–dipole"], "Dispersion < dipole–dipole < H-bond < ion–dipole."),
          fill("CO₂'s Lewis structure uses ___ valence electrons.", ["16"], "4 + 6 + 6 = 16."),
          q("Which has the highest boiling point?", ["CH₄", "H₂O", "H₂", "Ne"], 1, "Water hydrogen-bonds."),
        ],
      },
      {
        id: "chem-stoich", title: "Stoichiometry & the Mole", sub: "Counting atoms by weighing them",
        cards: [
          C("The mole", "A mole is a counting unit, like a dozen, sized so one mole of an element weighs its atomic mass in grams. [1][2]", EQ("1 mol = 6.022 × 10²³ particles", "molar mass = sum of atomic masses (g/mol)", "H₂O: 2(1.008) + 16.00 = @n{18.02 g/mol}"), "Grams ↔ moles via molar mass."),
          C("The conversion map", "Nearly every stoichiometry problem walks this path. The balanced equation's coefficients are the bridge. Example: 2 H₂O → 2 H₂ + O₂.", AN("molemap"), "Always pass through moles."),
          C("Balancing equations", "Atoms are conserved, so each element must match on both sides. Change coefficients, never subscripts.", ST("CH₄ + O₂ → CO₂ + H₂O | C: 1 = 1 · H: 4 vs 2 · O: 2 vs 3", "CH₄ + O₂ → CO₂ + @n{2} H₂O | balance H: 4 = 4", "CH₄ + @n{2} O₂ → CO₂ + 2 H₂O | balance O last: 4 = 4"), "Coefficients, not subscripts."),
          C("Limiting reactant & yield", "2 H₂ + O₂ → 2 H₂O with 4 mol H₂ and 3 mol O₂: H₂ gives 4 ÷ 2 = 2, O₂ gives 3 ÷ 1 = 3. H₂ runs out first, making 4 mol H₂O with 1 mol O₂ left over. Percent yield = actual ÷ theoretical × 100.", AN("limiting"), "What runs out first sets the yield."),
        ],
        quiz: [
          fill("Molar mass of CO₂ (C = 12, O = 16): ___ g/mol", ["44"], "12 + 2(16) = 44."),
          q("Moles in 36 g of water (18 g/mol)?", ["0.5", "2", "18", "648"], 1, "36 ÷ 18 = 2."),
          q("Balance: _ Al + _ O₂ → _ Al₂O₃", ["2, 3, 1", "4, 3, 2", "1, 1, 1", "4, 6, 2"], 1, "4 Al + 3 O₂ → 2 Al₂O₃: 4 Al and 6 O each side."),
          ord("Order the steps from grams of A to grams of B", ["Divide grams of A by its molar mass", "Multiply by the mole ratio B/A", "Multiply moles of B by its molar mass"], "Grams → moles → moles → grams."),
          q("Theoretical yield 50 g, actual 40 g. Percent yield?", ["40%", "80%", "125%", "90%"], 1, "40 ÷ 50 × 100 = 80%."),
        ],
      },
      {
        id: "chem-soln", title: "Reactions in Solution", sub: "Precipitation, acid–base, redox",
        cards: [
          C("Molarity", "Molarity counts moles of solute per liter of solution: M = @f{mol solute}{L solution}. 0.50 mol NaCl in 0.250 L is 2.0 M. Dilution adds water but keeps the moles the same. [1][2]", AN("beaker"), "Moles per liter of solution."),
          C("Reaction types", "Ask what moved: a solid formed, H⁺ moved, or electrons moved. Weak acids only partly ionize, so they get an equilibrium arrow.", TI(["Precipitation", "insoluble solid forms · AgNO₃ + NaCl → AgCl@s{(s)} + NaNO₃"], ["Acid–base", "H⁺ transfer · HCl + NaOH → NaCl + H₂O"], ["Weak acid", "partly ionizes · CH₃COOH ⇌ H⁺ + CH₃COO⁻"], ["Redox", "electrons transfer · Zn + Cu²⁺ → Zn²⁺ + Cu"]), "Solid, proton, or electrons."),
          C("Net ionic equations", "Spectator ions appear unchanged on both sides, so drop them.", ST("AgNO₃@s{(aq)} + NaCl@s{(aq)} → AgCl@s{(s)} + NaNO₃@s{(aq)} | molecular", "Ag⁺ + NO₃⁻ + Na⁺ + Cl⁻ → AgCl@s{(s)} + Na⁺ + NO₃⁻ | split strong electrolytes into ions", "Ag⁺ + @x{NO₃⁻} + @x{Na⁺} + Cl⁻ → AgCl@s{(s)} + @x{Na⁺} + @x{NO₃⁻} | cancel spectators", "@n{Ag⁺@s{(aq)} + Cl⁻@s{(aq)} → AgCl@s{(s)}} | net ionic"), "Only what actually reacts."),
          C("Oxidation & reduction", "OIL RIG: oxidation is loss, reduction is gain. They always happen together. The species oxidized is the reducing agent; the species reduced is the oxidizing agent.", AN("redox"), "OIL RIG."),
        ],
        quiz: [
          fill("2 mol of solute in 4 L of solution = ___ M", ["0.5", ".5", "0.50"], "2 ÷ 4 = 0.5 M."),
          q("In Zn + Cu²⁺ → Zn²⁺ + Cu, what is oxidized?", ["Cu²⁺", "Zn", "Zn²⁺", "Cu"], 1, "Zn loses 2 electrons."),
          q("Spectator ions are…", ["ions that form the precipitate", "ions on both sides that don't react", "only H⁺ and OH⁻", "electrons"], 1, "They're unchanged, so they cancel."),
          ord("Order the steps to write a net ionic equation", ["Write the balanced molecular equation", "Split strong electrolytes into ions", "Cancel spectator ions", "Write what remains"], "Molecular → ionic → cancel → net."),
          q("Dilute 100 mL of 6.0 M HCl to 300 mL. New molarity?", ["2.0 M", "18 M", "3.0 M", "1.0 M"], 0, "M₁V₁ = M₂V₂: 6.0 × 100 = M₂ × 300 → 2.0 M."),
        ],
      },
      { id: "chem-gases", title: "Gases", sub: "Pressure, volume, temperature", outline: ["PV = nRT, R = 0.08206 L·atm/(mol·K) [1][2]", "Boyle's, Charles's, and Avogadro's laws", "Dalton [3]'s law of partial pressures", "Kinetic molecular theory"] },
      {
        id: "chem-thermo", title: "Thermodynamics & Kinetics", sub: "Will it happen, and how fast?", tier: 2,
        cards: [
          C("Two different questions", "Thermodynamics asks whether a reaction is favorable (ΔG). Kinetics asks how fast it goes (rate constant k, activation energy Eₐ). Diamond → graphite is favorable but takes geologic time [1].", TI(["Enthalpy ΔH", "Heat released or absorbed at constant pressure"], ["Entropy ΔS", "Dispersal of energy and matter (J/K)"], ["Gibbs energy ΔG", "ΔG = ΔH − TΔS; negative means spontaneous"], ["Rate", "How fast concentrations change; set by Eₐ, not ΔG"]), "Favorable ≠ fast."),
          C("Gibbs' synthesis", "Gibbs (1875–78) unified heat, work, and chemical equilibrium in one framework [2]. At equilibrium ΔG = 0, which ties energy to K.", EQ("ΔG = ΔH − TΔS", "ΔG° = −RT ln K", "ΔG = ΔG° + RT ln Q"), "ΔG links energy to equilibrium."),
          C("Worked: when does it become spontaneous?", "CaCO₃(s) → CaO(s) + CO₂(g): ΔH° = +178 kJ/mol, ΔS° = +161 J/(mol·K).", ST("Spontaneous when ΔG < 0 | ΔH − TΔS < 0", "So T > ΔH/ΔS | both positive", "Convert units: 178 000 J ÷ 161 J/K | match joules", "T > 1106 K | ≈ 833 °C", "Why lime kilns run hot | entropy wins at high T"), "Sign analysis first, then numbers."),
          C("Arrhenius and the energy barrier", "Arrhenius (1889) showed rates climb exponentially with temperature [3]. Transition-state theory (Eyring, 1935) explains the barrier as an activated complex [4].", EQ("k = A·e^{−Eₐ/RT}", "ln(k₂/k₁) = @f{Eₐ}{R}(@f{1}{T₁} − @f{1}{T₂})", "Catalysts lower Eₐ; they don't change ΔG or K"), "Barrier height sets speed."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "ΔH = −92 kJ, ΔS = −199 J/K. Spontaneous at 298 K?", ["ΔG = −92 000 − 298(−199)", "= −92 000 + 59 302", "= −32 698 J"], "Yes, ΔG ≈ −32.7 kJ"],
            ["Medium", "ΔG° = −20.0 kJ/mol at 298 K. Find K.", ["ln K = −ΔG°/RT", "= 20 000 ÷ (8.314 × 298)", "= 8.07", "K = e^{8.07}"], "K ≈ 3.2 × 10³"],
            ["Medium", "A rate doubles from 300 K to 310 K. Estimate Eₐ.", ["ln 2 = (Eₐ/R)(1/300 − 1/310)", "1/300 − 1/310 = 1.075 × 10⁻⁴", "Eₐ = 0.693 × 8.314 ÷ 1.075 × 10⁻⁴"], "Eₐ ≈ 53.6 kJ/mol"],
            ["Hard", "First-order decay, t½ = 30 min. What fraction remains after 2 h?", ["k = ln 2 / t½ = 0.0231 min⁻¹", "2 h = 120 min = 4 half-lives", "(1/2)⁴"], "1/16 ≈ 6.25%"]
          ), "Units: J vs kJ."),
          C("Debates", "Interpretations that still matter.", DB(["Entropy as 'disorder'", "The traditional textbook picture."], ["Entropy as energy dispersal", "Many chemists now prefer counting accessible microstates (Boltzmann's S = k ln W); 'disorder' misleads for crystals and mixing."], ["Kinetic vs thermodynamic control", "Low T and short times favor the faster product; high T and long times favor the more stable one."]), "Which picture explains more?"),
          C("Flashcards", "Spaced review cards.", FC(["ΔG = ?", "ΔH − TΔS"], ["ΔG° and K", "ΔG° = −RT ln K"], ["Arrhenius equation", "k = A·e^{−Eₐ/RT}"], ["What a catalyst changes", "Eₐ (rate) only, not ΔG or K"], ["First-order half-life", "t½ = ln 2 / k"]), "Core equations."),
        ],
        quiz: [
          q("ΔH > 0 and ΔS > 0. The reaction is spontaneous…", ["at all T", "at high T", "at low T", "never"], 1, "TΔS must exceed ΔH."),
          q("A catalyst changes…", ["K", "ΔG", "Eₐ", "ΔH"], 2, "Lower barrier, same thermodynamics."),
          fill("If ΔG° = 0, K = ?", ["1"], "ln K = 0."),
        ],
        links: [["chem-eq", "ΔG° = −RT ln K connects to equilibrium."], ["calc-de", "Rate laws are differential equations."], ["bio-resp", "Cells couple unfavorable reactions to ATP hydrolysis."], ["chem-qm", "Statistical mechanics derives entropy from quantum states."]],
        refs: ["Atkins, Peter, Julio de Paula & James Keeler. Atkins' Physical Chemistry. 11th ed. Oxford University Press, 2018.", "Gibbs, J. Willard. \"On the Equilibrium of Heterogeneous Substances.\" Transactions of the Connecticut Academy of Arts and Sciences 3 (1875–1878).", "Arrhenius, Svante. \"Über die Reaktionsgeschwindigkeit bei der Inversion von Rohrzucker durch Säuren.\" Zeitschrift für physikalische Chemie 4 (1889): 226–248.", "Eyring, Henry. \"The Activated Complex in Chemical Reactions.\" Journal of Chemical Physics 3 (1935): 107–115."],
      },
      {
        id: "chem-org", title: "Organic Chemistry: Structure & Mechanism", sub: "Arrow-pushing, SN1/SN2, stereochemistry", tier: 2,
        cards: [
          C("Carbon's chemistry", "In 1828 Wöhler made urea from an inorganic salt, a famous blow to 'vitalism' (historians now say the story was exaggerated) [2]. Organic chemistry is the chemistry of carbon frameworks and their functional groups [1].", TI(["Alkane", "C–C single bonds; unreactive"], ["Alkene", "C=C; adds electrophiles"], ["Alcohol", "–OH; H-bonding, can be oxidized"], ["Carbonyl", "C=O; electrophilic carbon"], ["Carboxylic acid", "–COOH; weak acid"], ["Amine", "–NH₂; weak base, nucleophile"]), "Functional groups decide reactivity."),
          C("Curved arrows", "Arrows show electron pairs moving from nucleophile (electron-rich) to electrophile (electron-poor). Ingold's vocabulary of mechanism is still used today [3].", ST("Find the nucleophile | lone pair or π bond", "Find the electrophile | δ+ carbon, often next to a leaving group", "Arrow from electrons to the atom they attack | tail at electrons", "Break the bond to the leaving group | second arrow", "Check charges and octets | conserve charge"), "Electrons flow from rich to poor."),
          C("SN2 vs SN1", "Two ways to substitute a leaving group [1][3].", SP(["SN2", ["One step, backside attack", "Rate = k[substrate][Nu]", "Inversion of configuration", "Methyl > 1° > 2°; 3° doesn't react", "Polar aprotic solvents"]], ["SN1", ["Two steps via a carbocation", "Rate = k[substrate]", "Racemization", "3° > 2°; 1° rarely", "Polar protic solvents"]]), "Substrate and solvent decide."),
          C("Stereochemistry", "Chirality: a carbon with four different groups has non-superimposable mirror images (enantiomers). Cahn–Ingold–Prelog priorities assign R or S [1].", ST("Rank the four groups by atomic number | highest = 1", "Point the lowest priority (4) away | toward the back", "Trace 1 → 2 → 3 | clockwise or counter", "Clockwise = R, counterclockwise = S | Latin rectus / sinister"), "Thalidomide showed why chirality matters in drugs."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "CH₃Br + OH⁻ → ? Mechanism?", ["Methyl substrate, strong nucleophile", "Backside attack in one step"], "CH₃OH by SN2"],
            ["Medium", "(CH₃)₃CBr in water. Rate law?", ["3° substrate, weak nucleophile, protic solvent", "Carbocation forms first (slow step)"], "SN1: rate = k[(CH₃)₃CBr]"],
            ["Medium", "(R)-2-bromobutane + CN⁻ (SN2). Product configuration?", ["SN2 inverts the stereocenter", "CN now has the priority Br had"], "(S)-2-methylbutanenitrile"],
            ["Hard", "Why does 2-bromo-2-methylpropane give mostly alkene with hot ethoxide?", ["Strong bulky base + 3° substrate", "SN2 blocked by sterics", "E2 removes a β-H; heat favors elimination (entropy)"], "E2 elimination → 2-methylpropene"]
          ), "Ask: substrate, nucleophile/base, solvent, temperature."),
          C("Debate: how real are mechanisms?", "Philosophy of chemistry.", DB(["Mechanisms are models", "Arrow-pushing is a bookkeeping device; real electron density is continuous."], ["Mechanisms are physical", "Kinetic isotope effects, stereochemistry, and trapped intermediates confirm real pathways."], ["Computation today", "Quantum calculations map potential-energy surfaces that test proposed mechanisms."]), "Useful model, testable claims."),
          C("Flashcards", "Spaced review cards.", FC(["SN2 stereochemistry", "Inversion"], ["SN1 intermediate", "Carbocation"], ["Best SN2 substrate", "Methyl / primary"], ["R/S rule", "Lowest priority back; clockwise = R"], ["Wöhler 1828", "Urea synthesized from ammonium cyanate"]), "Mechanism basics."),
        ],
        quiz: [
          q("SN2 at a stereocenter gives…", ["retention", "inversion", "racemization", "no reaction"], 1, "Backside attack."),
          q("Which substrate favors SN1?", ["CH₃Br", "1° bromide", "3° bromide", "vinyl bromide"], 2, "Stable carbocation."),
          q("A curved arrow starts at…", ["the electrophile", "the electron pair", "the proton", "the product"], 1, "Electrons move."),
        ],
        links: [["bio-mol", "Biomolecules are organic molecules."], ["chem-bonding", "Polarity explains nucleophiles and electrophiles."], ["al-groups", "Mirror symmetry and chirality are group-theory ideas."]],
        refs: ["Clayden, Jonathan, Nick Greeves & Stuart Warren. Organic Chemistry. 2nd ed. Oxford University Press, 2012.", "Wöhler, Friedrich. \"Ueber künstliche Bildung des Harnstoffs.\" Annalen der Physik und Chemie 88 (1828): 253–256.", "Ingold, C. K. Structure and Mechanism in Organic Chemistry. Cornell University Press, 1953."],
      },
      {
        id: "chem-anal", title: "Analytical Chemistry & Spectroscopy", sub: "Measuring what's in a sample", tier: 2,
        cards: [
          C("How chemists know", "Analytical chemistry asks how much (quantitative) and what (qualitative), with known uncertainty [1].", TI(["Titration", "Measure volume to an endpoint"], ["UV-Vis", "Absorbance ↔ concentration (Beer–Lambert)"], ["IR", "Bond vibrations identify functional groups"], ["NMR", "Nuclear spins map C–H frameworks"], ["Mass spec", "Mass-to-charge gives molar mass and fragments"], ["Chromatography", "Separate mixtures before measuring"]), "Separate, then measure."),
          C("Beer–Lambert law", "Absorbance is proportional to concentration and path length; Beer published the key measurements in 1852 [3].", EQ("A = εbc", "A = −log(T), T = I/I₀", "Calibration curve: plot A vs known c, read unknowns"), "Linear only at low concentration."),
          C("Worked: calibration", "Standards: 1.0, 2.0, 3.0 mM give A = 0.21, 0.40, 0.61. Unknown has A = 0.50.", ST("Slope ≈ 0.20 per mM | least-squares line", "Intercept ≈ 0.003 | near zero, good", "c = (0.50 − 0.003) ÷ 0.20 | invert the line", "c ≈ 2.5 mM | report with uncertainty"), "Calibration is regression."),
          C("Spectroscopy toolkit", "Each method sees a different energy scale [2].", SP(["IR", ["C=O ≈ 1700 cm⁻¹", "O–H broad 3200–3550 cm⁻¹", "Fingerprint region < 1500 cm⁻¹"]], ["¹H NMR", ["Chemical shift: environment", "Integration: number of H", "Splitting n + 1: neighbors"]]), "Combine methods to solve structures."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "ε = 5000 M⁻¹cm⁻¹, b = 1 cm, A = 0.25. Find c.", ["c = A ÷ (εb)", "0.25 ÷ 5000"], "5.0 × 10⁻⁵ M"],
            ["Medium", "25.0 mL HCl needs 18.4 mL of 0.100 M NaOH. [HCl]?", ["mol NaOH = 0.0184 × 0.100 = 1.84 × 10⁻³", "1:1 ratio", "÷ 0.0250 L"], "0.0736 M"],
            ["Medium", "A ¹H NMR signal is a triplet integrating to 3H. What's next to it?", ["n + 1 = 3 ⇒ n = 2", "3H = CH₃"], "CH₃ next to a CH₂ (an ethyl group)"],
            ["Hard", "Five replicate results: 10.1, 10.3, 9.9, 10.2, 10.0. Mean and standard deviation?", ["Mean = 50.5 ÷ 5 = 10.1", "Deviations² sum: 0 + .04 + .04 + .01 + .01 = 0.10", "s = √(0.10 ÷ 4)"], "10.1 ± 0.16"]
          ), "Always report uncertainty."),
          C("Debate: precision vs accuracy", "Method questions.", DB(["Precision", "Replicates agree closely (low random error)."], ["Accuracy", "Results match the true value (low systematic error); needs standards and blanks."], ["Reproducibility debates", "Across science, unreported method choices inflate false findings; analytical chemists answer with validation and reference materials."]), "Both matter."),
          C("Flashcards", "Spaced review cards.", FC(["Beer–Lambert", "A = εbc"], ["IR C=O stretch", "≈ 1700 cm⁻¹"], ["NMR n + 1 rule", "n neighbors → n + 1 peaks"], ["Equivalence point", "mol titrant = mol analyte (by stoichiometry)"]), "Methods."),
        ],
        quiz: [
          q("Doubling concentration in Beer's law doubles…", ["ε", "path length", "absorbance", "wavelength"], 2, "A ∝ c."),
          q("A broad IR band near 3300 cm⁻¹ suggests…", ["C=O", "O–H", "C≡N", "C–Cl"], 1, "Hydrogen-bonded O–H."),
          q("Systematic error mainly affects…", ["precision", "accuracy", "sample size", "units"], 1, "Bias."),
        ],
        links: [["chem-stoich", "Titration is stoichiometry in action."], ["biz-stats", "Calibration curves are linear regression."], ["chem-qm", "Spectra come from quantized energy levels."]],
        refs: ["Harris, Daniel C. Quantitative Chemical Analysis. 9th ed. W. H. Freeman, 2015.", "Skoog, Douglas A., F. James Holler & Stanley R. Crouch. Principles of Instrumental Analysis. 7th ed. Cengage Learning, 2017.", "Beer, August. \"Bestimmung der Absorption des rothen Lichts in farbigen Flüssigkeiten.\" Annalen der Physik 86 (1852): 78–88."],
      },
      { id: "chem-eq", title: "Chemical Equilibrium", sub: "When forward equals reverse", outline: ["aA + bB ⇌ cC + dD: K = @f{[C]^{c}[D]^{d}}{[A]^{a}[B]^{b}} [1][2]", "Q vs K predicts direction", "Le Chatelier's principle", "ICE tables"] },
      { id: "chem-acid", title: "Acids & Bases", sub: "Protons on the move", outline: ["Brønsted–Lowry acids and bases [1][2]", "pH = −log[H⁺]; pH + pOH = 14 at 25 °C", "K_{a}, K_{b}; strong vs weak", "Buffers: pH = pK_{a} + log @f{[A⁻]}{[HA]}"] },
      { id: "chem-kin", title: "Kinetics & Thermodynamics", sub: "How fast, and whether at all", outline: ["Rate laws and reaction order [1][2]", "Activation energy and catalysts", "Entropy and the second law", "ΔG = ΔH − TΔS; ΔG < 0 is spontaneous"] },
      {
        id: "chem-qm", title: "Quantum Chemistry", sub: "Schrödinger equation, orbitals, spectroscopy", tier: 3,
        cards: [
          C("The core equation", "Molecules are described by the time-independent Schrödinger equation, an eigenvalue problem. Exact solutions exist only for one-electron systems, so chemistry relies on approximations [1].", EQ("Ĥψ = Eψ", "Born–Oppenheimer: separate nuclear and electron motion", "Hartree–Fock: each electron in the average field of the others", "Particle in a box: Eₙ = @f{n²h²}{8mL²}"), "Chemistry is an eigenvalue problem."),
          C("Worked: particle in a box", "A conjugated π-system modeled as a 1D box.", ST("Eₙ = @f{n²h²}{8mL²} | energy levels", "ΔE(1→2) = @f{3h²}{8mL²} | difference", "Longer L ⇒ smaller gap | more conjugation", "⇒ absorbs longer wavelengths | why β-carotene is orange"), "Bigger box, redder absorption."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "How does E₂ compare with E₁ in a box?", ["Eₙ ∝ n²"], "E₂ = 4E₁"],
            ["Medium", "Doubling L changes E₁ by what factor?", ["E ∝ 1/L²"], "×1/4"],
            ["Hard", "Why does Hartree–Fock miss 'correlation energy'?", ["Mean field ignores instantaneous electron–electron avoidance", "Exact E − HF E (limit) = correlation energy"], "Mean-field approximation"],
          ), "Scaling laws first."),
          C("Debate: interpreting quantum mechanics", "Foundations.", DB(["Copenhagen", "The wavefunction gives probabilities; measurement is fundamental."], ["Many-worlds", "No collapse; all outcomes occur in branches."], ["Chemists' pragmatism", "Most computational chemistry is interpretation-neutral [1]."]), "Predictions agree."),
          C("Essay practice", "Plan first.", ES("Can chemistry be reduced to physics?", "Thesis | In principle yes, in practice partly.", "For | Schrödinger equation determines molecular structure.", "Against | Concepts like 'bond' and 'functional group' lack exact physical definitions.", "Computation | Approximations (Hartree–Fock, DFT) are chemistry-specific choices [1].", "Conclusion | Emergent but grounded."), "Philosophy of chemistry."),
          C("Flashcards", "Spaced review cards.", FC(["Born–Oppenheimer approximation", "Separate electron and nuclear motion"], ["Hartree–Fock", "Mean-field orbital method"], ["Correlation energy", "Exact minus Hartree–Fock energy"], ["Particle-in-a-box energy", "n²h²/8mL²"]), "Methods."),
        ],
        quiz: [
          q("Ĥψ = Eψ is an…", ["equilibrium", "eigenvalue problem", "rate law", "gas law"], 1, "Linear algebra."),
          q("Hartree–Fock treats electrons…", ["exactly", "in an average field", "classically", "as nuclei"], 1, "Mean field."),
          fill("In a box, E₃ = ___ E₁", ["9"], "n²."),
        ],
        links: [["al-linear", "Hamiltonians are operators; energies are eigenvalues."], ["chem-atoms", "Orbitals from the foundations lesson, now derived."]],
        refs: ["Szabo, Attila & Neil S. Ostlund. Modern Quantum Chemistry. Macmillan, 1982."],
      },
      {
        id: "chem-front", title: "Frontiers: DFT & Electron Transfer", sub: "Theory behind modern computational chemistry", tier: 4,
        cards: [
          C("Density functional theory", "Hohenberg and Kohn (1964) proved the ground-state energy is a functional of the electron density alone [1]. Kohn and Sham (1965) made it practical [2]. Kohn shared the 1998 Nobel Prize in Chemistry.", TL(["1964", "Hohenberg–Kohn theorems [1]"], ["1965", "Kohn–Sham equations [2]"], ["1988", "B3LYP-era hybrid functionals"], ["1998", "Nobel Prize: Kohn and Pople"]), "Density, not wavefunction."),
          C("Marcus theory", "Rudolph Marcus (1956) explained electron-transfer rates with a parabola-crossing model. His prediction of an 'inverted region', where rates fall as reactions get more favorable, was confirmed in 1984 (Nobel Prize 1992) [3].", EQ("k ∝ exp(−@f{(λ + ΔG°)²}{4λk_BT})", "λ = reorganization energy", "Max rate at −ΔG° = λ", "Inverted region: −ΔG° > λ"), "Counterintuitive and confirmed."),
          C("Open questions", "Current research debates.", DB(["Functional development", "No universal exchange-correlation functional; 'Jacob's ladder' of approximations."], ["Machine learning", "Neural-network potentials vs physics-based models."], ["Strong correlation", "DFT struggles with transition-metal and multi-reference systems."]), "Approximation is the frontier."),
          C("Worked: Marcus theory", "Why some electron transfers get slower as they get more favorable [3].", ST("Rate depends on the activation free energy ΔG‡ | transition state", "ΔG‡ = (λ + ΔG°)² ÷ 4λ | λ = reorganization energy", "As ΔG° falls toward −λ, ΔG‡ → 0 | fastest", "Past −λ, ΔG‡ grows again | inverted region", "Confirmed experimentally in the 1980s | Nobel Prize 1992"), "A counterintuitive, confirmed prediction."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "λ = 1.0 eV, ΔG° = −0.5 eV. ΔG‡?", ["(1.0 − 0.5)² ÷ 4", "0.25 ÷ 4"], "0.0625 eV"],
            ["Medium", "Same λ, ΔG° = −1.0 eV?", ["(1.0 − 1.0)² ÷ 4"], "0 (activationless)"],
            ["Hard", "ΔG° = −2.0 eV?", ["(1.0 − 2.0)² ÷ 4 = 0.25", "Barrier is back"], "0.25 eV: inverted region"]
          ), "Plug into the parabola."),
          C("Essay practice", "Plan first.", ES("Has DFT made quantum chemistry 'solved'?", "Thesis | Practical but approximate.", "Theory | Exact in principle (Hohenberg–Kohn) [1].", "Practice | Unknown exchange-correlation functional (Kohn–Sham) [2].", "Problems | Dispersion, strongly correlated systems.", "Conclusion | A workhorse, not a final theory."), "Exact vs usable."),
          C("Flashcards", "Spaced review cards.", FC(["Hohenberg–Kohn (1964)", "Energy is a functional of density"], ["Kohn–Sham (1965)", "Practical DFT via fictitious non-interacting electrons"], ["Marcus inverted region", "Rates fall at very negative ΔG°"], ["Reorganization energy λ", "Energy to distort without transferring the electron"]), "Theory."),
        ],
        quiz: [
          q("DFT's central variable is…", ["wavefunction", "electron density", "entropy", "pressure"], 1, "Hohenberg–Kohn."),
          q("Marcus predicted…", ["the inverted region", "the octet rule", "VSEPR", "Le Chatelier"], 0, "Confirmed 1984."),
          fill("Kohn shared the Nobel Prize in ___", ["1998"], "With Pople."),
        ],
        links: [["t-fourier", "Spectroscopy and crystallography use Fourier transforms."], ["bio-front", "AlphaFold and DFT both use computation to predict structure."]],
        refs: ["Hohenberg, P. & W. Kohn. \"Inhomogeneous Electron Gas.\" Physical Review 136 (1964): B864–B871.", "Kohn, W. & L. J. Sham. \"Self-Consistent Equations Including Exchange and Correlation Effects.\" Physical Review 140 (1965): A1133–A1138.", "Marcus, R. A. \"On the Theory of Oxidation-Reduction Reactions Involving Electron Transfer. I.\" Journal of Chemical Physics 24 (1956): 966–978."],
      },
    ],
  },
  {
    id: "bio", name: "Biology", c: "#0E9F6E", on: "#FFFFFF", g: ["#0BA360", "#5DB51C"], icon: IC.bio,
    blurb: "Cells, energy, genetics, evolution, and how living systems stay in balance.",
    units: [
      {
        id: "bio-cells", title: "Cells & Membranes", sub: "The basic unit of life",
        cards: [
          C("Two kinds of cells", "Every cell has a membrane, cytoplasm, ribosomes, and DNA. The big divide is whether DNA sits in a nucleus. [1][2][3]", SP(["Prokaryotes", ["no nucleus; DNA in a nucleoid", "no membrane-bound organelles", "smaller 70S ribosomes", "bacteria and archaea"]], ["Eukaryotes", ["DNA in a nucleus", "membrane-bound organelles", "larger 80S ribosomes", "animals, plants, fungi, protists"]]), "Both have ribosomes; only eukaryotes have a nucleus."),
          C("Organelle tour", "Each organelle has a job. Step through the cell one organelle at a time.", AN("cell"), "Mitochondria and chloroplasts have their own DNA: evidence for endosymbiosis."),
          C("The secretory pathway", "Proteins made for export travel through the endomembrane system: made on the rough ER, shipped in a vesicle to the Golgi, modified and sorted, then carried to the membrane and released by exocytosis.", AN("secretory"), "ER → Golgi → membrane."),
          C("Crossing the membrane", "The membrane is a phospholipid bilayer with proteins (fluid mosaic). Small molecules like O₂ diffuse down their gradient for free. Moving against a gradient costs ATP: the Na⁺/K⁺ pump sends 3 Na⁺ out and brings 2 K⁺ in.", AN("membrane"), "Downhill is free; uphill costs ATP."),
        ],
        quiz: [
          q("Which do both prokaryotes and eukaryotes have?", ["Nucleus", "Mitochondria", "Ribosomes", "Golgi"], 2, "All cells make proteins."),
          ord("Order the secretory pathway", ["Rough ER", "Transport vesicle", "Golgi apparatus", "Secretory vesicle", "Plasma membrane"], "ER → vesicle → Golgi → vesicle → membrane."),
          q("The Na⁺/K⁺ pump moves…", ["3 Na⁺ in, 2 K⁺ out, no ATP", "3 Na⁺ out, 2 K⁺ in, using ATP", "2 Na⁺ out, 3 K⁺ in", "both down their gradients"], 1, "Active transport."),
          q("A cell in a hypertonic solution will…", ["swell", "shrink", "stay the same", "pump water in"], 1, "Water leaves toward the higher solute outside."),
          fill("The organelle that makes most of a cell's ATP is the ___.", ["mitochondrion", "mitochondria"], "Aerobic respiration happens in mitochondria."),
        ],
      },
      {
        id: "bio-resp", title: "Cellular Respiration", sub: "Turning glucose into ATP",
        cards: [
          C("The big picture", "Respiration harvests glucose's energy in small steps. Electrons ride NADH and FADH₂ to the electron transport chain, where oxygen accepts them. [1][2][4]", EQ("C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + energy", "glucose is @1{oxidized} · oxygen is @2{reduced}", "≈ @n{30–32 ATP} per glucose"), "Glucose gives up electrons; O₂ takes them."),
          C("Four stages", "Each stage hands its products to the next. Only glycolysis works without oxygen.", F("Glycolysis | cytoplasm · glucose → 2 pyruvate · net 2 ATP, 2 NADH", "Pyruvate oxidation | matrix · → 2 acetyl-CoA, 2 CO₂, 2 NADH", "Krebs [3] cycle | matrix · 2 turns per glucose", "Oxidative phosphorylation | inner membrane · about 26–28 ATP"), "Glycolysis → pyruvate oxidation → Krebs → ETC."),
          C("The Krebs cycle", "Acetyl-CoA (2C) joins oxaloacetate (4C) to make citrate (6C). Eight steps later oxaloacetate returns. Each turn: 3 NADH, 1 FADH₂, 1 ATP (or GTP), 2 CO₂.", CY("Acetyl-CoA (2C)\njoins here", "Citrate", "Isocitrate", "α-Ketoglutarate", "Succinyl-CoA", "Succinate", "Fumarate", "Malate", "Oxaloacetate"), "Per glucose: 6 NADH, 2 FADH₂, 2 ATP, 4 CO₂."),
          C("Electron transport", "Electrons hop along the chain while the complexes pump H⁺ into the intermembrane space. H⁺ flows back through ATP synthase, spinning it like a water wheel, and O₂ takes the spent electrons to make water.", AN("etc"), "No O₂ → the chain backs up."),
          C("Fermentation", "Without oxygen, glycolysis still makes 2 ATP but needs NAD⁺ recycled. Fermentation does that.", SP(["Lactic acid", ["pyruvate → lactate", "muscle cells, some bacteria", "regenerates NAD⁺"]], ["Alcoholic", ["pyruvate → ethanol + CO₂", "yeast", "regenerates NAD⁺"]]), "Fermentation's job is regenerating NAD⁺."),
        ],
        quiz: [
          q("Where does glycolysis happen?", ["Matrix", "Inner membrane", "Cytoplasm", "Nucleus"], 2, "Cytoplasm, no oxygen needed."),
          fill("The final electron acceptor in aerobic respiration is ___.", ["oxygen", "o2", "o₂"], "O₂ becomes water."),
          ord("Order the stages of respiration", ["Glycolysis", "Pyruvate oxidation", "Krebs cycle", "Oxidative phosphorylation"], "Cytoplasm → matrix → matrix → inner membrane."),
          q("What joins acetyl-CoA to start the Krebs cycle?", ["Citrate", "Pyruvate", "Oxaloacetate", "Glucose"], 2, "Acetyl-CoA + oxaloacetate → citrate."),
          q("Fermentation's main purpose is to…", ["make 36 ATP", "regenerate NAD⁺", "make oxygen", "make glucose"], 1, "So glycolysis can continue."),
        ],
      },
      {
        id: "bio-div", title: "Cell Division", sub: "Mitosis, meiosis, and the cell cycle",
        cards: [
          C("The cell cycle", "Most of a cell's life is interphase: it grows and copies its DNA. Checkpoints at G₁, G₂, and M make sure it's ready. Non-dividing cells rest in G₀. [1][2]", CY("Checkpoints\nG₁ · G₂ · M", "G₁\ngrowth", "S\nDNA replication", "G₂\nprep to divide", "M\nmitosis +\ncytokinesis"), "Cancer is a cell cycle ignoring its checkpoints."),
          C("Mitosis, step by step", "Copied chromosomes split evenly so each daughter gets an identical set. Step through the phases and watch the chromosomes move. (Prometaphase, when the envelope breaks down and fibers attach, sits between prophase and metaphase.)", AN("mitosis"), "PMAT, then cytokinesis."),
          C("Meiosis makes gametes", "Meiosis halves the chromosome number. Crossing over and independent assortment make every gamete unique.", F("Diploid cell (2n) | DNA already replicated", "Prophase I | homologs pair; crossing over", "Meiosis I | homologs separate → 2 haploid cells", "Meiosis II | sister chromatids separate", "Result | 4 unique haploid (n) cells"), "Meiosis I splits homologs; II splits sisters."),
          C("Mitosis vs meiosis", "Same machinery, different goals.", SP(["Mitosis", ["1 division", "2 diploid cells", "identical", "growth and repair"]], ["Meiosis", ["2 divisions", "4 haploid cells", "unique", "gametes"]]), "Humans: 46 chromosomes in body cells, 23 in gametes."),
        ],
        quiz: [
          q("DNA is replicated during…", ["G₁", "S phase", "Metaphase", "Cytokinesis"], 1, "S = synthesis."),
          ord("Order the phases of mitosis", ["Prophase", "Prometaphase", "Metaphase", "Anaphase", "Telophase"], "Then cytokinesis."),
          q("Crossing over happens during…", ["Prophase I", "Metaphase II", "Anaphase of mitosis", "S phase"], 0, "Homologs pair in prophase I."),
          fill("A human gamete has ___ chromosomes.", ["23"], "Meiosis halves 46."),
        ],
      },
      {
        id: "bio-mol", title: "Biomolecules & Enzymes", sub: "The chemistry of life",
        cards: [
          C("Four molecules of life", "Three are polymers built from repeating monomers; lipids aren't true polymers. [1][2]", TI(["Carbohydrates", "monosaccharides (glucose) · energy, structure"], ["Lipids", "fatty acids + glycerol · energy storage, membranes, hormones"], ["Proteins", "20 amino acids · enzymes, structure, signals"], ["Nucleic acids", "nucleotides · DNA and RNA store information"]), "Know each one's building block and job."),
          C("Build up, break down", "Cells join monomers by removing water (dehydration synthesis) and split polymers by adding it back (hydrolysis, as in digestion).", AN("polymer"), "Dehydrate to build; hydrolyze to break."),
          C("Protein structure", "Sequence determines shape, and shape determines function. Heat or pH changes can denature a protein.", { t: "nest", layers: ["Quaternary | several chains together, e.g. hemoglobin", "Tertiary | the whole chain's 3D fold", "Secondary | α-helices and β-sheets", "Primary | the amino acid sequence"] }, "Sequence → shape → function."),
          C("How enzymes work", "Enzymes speed reactions by lowering activation energy, without being used up and without changing ΔG. Competitive inhibitors block the active site; noncompetitive ones bind elsewhere and change its shape.", AN("enzyme"), "Enzymes lower activation energy."),
        ],
        quiz: [
          q("The monomer of a protein is…", ["nucleotide", "amino acid", "monosaccharide", "fatty acid"], 1, "20 kinds of amino acids."),
          fill("Joining monomers by removing water is ___ synthesis.", ["dehydration"], "Hydrolysis is the reverse."),
          ord("Order protein structure, simplest first", ["Primary", "Secondary", "Tertiary", "Quaternary"], "Sequence → local folds → 3D fold → multiple chains."),
          q("How does an enzyme speed a reaction?", ["Raises temperature", "Lowers activation energy", "Makes ΔG more negative", "Is used up"], 1, "It lowers the energy barrier."),
          q("A competitive inhibitor…", ["binds the active site", "binds elsewhere", "destroys the enzyme", "adds energy"], 0, "It competes with the substrate."),
        ],
      },
      {
        id: "bio-dna", title: "DNA & Gene Expression", sub: "From genes to proteins",
        cards: [
          C("DNA's structure", "Two antiparallel strands of sugar and phosphate twist into a double helix, held together by base pairs: A–T (2 hydrogen bonds) and G–C (3). RNA differs: ribose, uracil instead of thymine, usually single-stranded. [1][2]", AN("dna"), "A pairs with T; G with C."),
          C("Replication", "Helicase unzips the helix; primase lays an RNA primer; DNA polymerase adds nucleotides 5′ → 3′ (the lagging strand in Okazaki fragments); ligase seals the gaps. It's semiconservative: each new helix keeps one old strand (Meselson [3]–Stahl, 1958).", AN("unzip"), "One old strand + one new strand."),
          C("The central dogma", "Genetic information flows one way in most cells.", F("DNA | gene in the nucleus", "Transcription | RNA polymerase makes mRNA", "Processing | introns removed; cap and poly-A tail", "Translation | ribosome reads codons; tRNA brings amino acids", "Protein | folds into shape"), "DNA → RNA → protein."),
          C("Reading the code", "Three bases make a codon. AUG starts (methionine); UAA, UAG, and UGA stop. 64 codons code for 20 amino acids. Watch the ribosome read 5′–AUG CCU GAA UAA–3′.", AN("translate"), "Codon = three bases = one amino acid."),
        ],
        quiz: [
          fill("The mRNA base paired with template DNA base A is ___.", ["u", "uracil"], "RNA uses uracil instead of thymine."),
          q("Which enzyme unwinds DNA?", ["Ligase", "Helicase", "Primase", "RNA polymerase"], 1, "Helicase breaks the H-bonds."),
          ord("Order the flow of genetic information", ["DNA", "Transcription", "mRNA", "Translation", "Protein"], "The central dogma."),
          q("The start codon is…", ["UAA", "AUG", "UGA", "GGG"], 1, "AUG codes for methionine."),
          q("Semiconservative replication means each new molecule has…", ["two new strands", "two old strands", "one old and one new strand", "random pieces"], 2, "Shown by Meselson and Stahl."),
        ],
      },
      {
        id: "bio-gen", title: "Genetics: From Mendel to Molecules", sub: "Inheritance, linkage, and what genes are", tier: 2,
        cards: [
          C("Mendel's laws", "Mendel's pea crosses (1866) showed traits pass as discrete factors [1]. Segregation: each parent passes one allele. Independent assortment: genes on different chromosomes sort independently.", TI(["Genotype", "Allele combination, e.g. Aa"], ["Phenotype", "Observable trait"], ["Dominant", "Shows in Aa"], ["Recessive", "Shows only in aa"]), "Discrete factors, not blending."),
          C("Worked: a dihybrid cross", "AaBb × AaBb with independent genes.", ST("Each parent makes 4 gametes: AB, Ab, aB, ab | equal frequency", "Split into two monohybrid crosses | multiply probabilities", "P(A_) = 3/4, P(B_) = 3/4 | dominant phenotype", "A_B_ = 9/16, A_bb = 3/16, aaB_ = 3/16, aabb = 1/16 | 9:3:3:1"), "Use the product rule."),
          C("Chromosomes and linkage", "Morgan's white-eyed fruit flies (1910) put a gene on the X chromosome [2]. Genes close together on one chromosome are linked; crossing over separates them at a rate that maps distance.", EQ("Recombination frequency = @f{recombinants}{total offspring}", "1% recombination ≈ 1 map unit (centimorgan)"), "Distance ↔ recombination."),
          C("What genes are made of", "Avery, MacLeod & McCarty (1944) showed DNA, not protein, carries hereditary information in bacteria [3].", TL(["1866", "Mendel's factors"], ["1910", "Morgan: genes on chromosomes"], ["1944", "Avery: DNA is the transforming principle"], ["1953", "Double helix"], ["2003", "Human Genome Project completed"]), "From abstraction to molecule."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Aa × aa. Fraction aa?", ["Aa gives A or a (½ each)", "aa gives a", "P(aa) = ½ × 1"], "1/2"],
            ["Medium", "Carrier mother (XᴴXʰ) × normal father (XᴴY). Chance a son has hemophilia?", ["Sons get Y from father", "Sons get Xʰ from mother with ½ chance"], "1/2 of sons"],
            ["Medium", "AaBbCc × AaBbCc. P(aabbcc)?", ["Each gene: P(recessive) = 1/4", "Independent: multiply", "(1/4)³"], "1/64"],
            ["Hard", "Testcross offspring: 420 parental, 80 recombinant. Map distance?", ["RF = 80 ÷ 500", "= 0.16"], "16 cM"]
          ), "Product rule for independence."),
          C("Debate: nature and nurture", "How much do genes explain?", DB(["Heritability studies", "Twin studies estimate how much trait variation in a population tracks genetic variation."], ["Critics", "Heritability isn't fixed and says nothing about one individual; environments interact with genes."], ["Genomics today", "Polygenic scores predict modestly and transfer poorly across ancestry groups."]), "Population statistic, not destiny."),
          C("Flashcards", "Spaced review cards.", FC(["Dihybrid ratio", "9:3:3:1"], ["Law of segregation", "Each gamete gets one allele"], ["1 centimorgan", "1% recombination"], ["Avery 1944", "DNA is the hereditary material"], ["X-linked recessive", "More common in males"]), "Genetics core."),
        ],
        quiz: [
          q("Aa × Aa phenotypic ratio?", ["1:1", "3:1", "9:3:3:1", "1:2:1"], 1, "Dominant : recessive."),
          q("Linked genes are…", ["on different chromosomes", "close on the same chromosome", "always recessive", "mitochondrial"], 1, "Inherited together."),
          fill("Recombination of 25% means how many map units?", ["25", "25 cM"], "1% = 1 cM."),
        ],
        links: [["bio-popgen", "Population genetics extends Mendel to whole populations."], ["bio-dna", "The molecular basis of genes."], ["biz-stats", "Chi-square tests check observed vs expected ratios."]],
        refs: ["Mendel, Gregor. \"Versuche über Pflanzen-Hybriden.\" Verhandlungen des naturforschenden Vereines in Brünn 4 (1866): 3–47.", "Morgan, Thomas Hunt. \"Sex Limited Inheritance in Drosophila.\" Science 32 (1910): 120–122.", "Avery, Oswald T., Colin M. MacLeod & Maclyn McCarty. \"Studies on the Chemical Nature of the Substance Inducing Transformation of Pneumococcal Types.\" Journal of Experimental Medicine 79 (1944): 137–158."],
      },
      {
        id: "bio-signal", title: "Cell Signaling & Molecular Cell Biology", sub: "Receptors, second messengers, cancer", tier: 2,
        cards: [
          C("How cells talk", "Signals bind receptors, which relay the message inside through cascades that amplify it [1].", F("Signal (ligand)", "Receptor", "Transduction cascade", "Response (gene expression, metabolism, movement)"), "Reception → transduction → response."),
          C("Second messengers", "Sutherland discovered cyclic AMP (cAMP), the first 'second messenger' (1958) [2]. Gilman's work showed G proteins couple receptors to enzymes [3].", ST("Epinephrine binds a G-protein-coupled receptor | outside the cell", "G protein swaps GDP for GTP | switch on", "Adenylyl cyclase makes cAMP | amplification", "cAMP activates protein kinase A | phosphorylation", "Glycogen breaks down to glucose | fight-or-flight energy"), "One hormone, millions of glucose molecules."),
          C("Receptor types", "Two big families [1].", SP(["G-protein-coupled", ["7 transmembrane helices", "Fast second messengers (cAMP, Ca²⁺)", "About a third of drugs target them"]], ["Receptor tyrosine kinases", ["Dimerize and phosphorylate", "Ras → MAP kinase cascade", "Control growth and division"]]), "Many drugs act here."),
          C("When signaling breaks: cancer", "Hanahan & Weinberg's 'hallmarks of cancer' (2000) organized cancer biology around broken controls [4].", TI(["Sustained growth signals", "e.g. mutant Ras stuck 'on'"], ["Evading growth suppressors", "p53, Rb lost"], ["Resisting cell death", "Apoptosis blocked"], ["Replicative immortality", "Telomerase on"], ["Angiogenesis", "New blood supply"], ["Invasion & metastasis", "Spread"]), "Mutations in signaling genes."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Why can't steroid hormones use surface receptors only?", ["Steroids are lipid-soluble", "They cross the membrane"], "They bind intracellular receptors that act on DNA"],
            ["Medium", "Each step amplifies 10×. Four steps from 1 hormone: how many products?", ["10 × 10 × 10 × 10"], "10⁴ = 10 000"],
            ["Medium", "Cholera toxin locks Gₛ 'on'. Effect on cAMP?", ["Gₛ keeps activating adenylyl cyclase", "cAMP stays high"], "Constant cAMP → ion and water loss in the gut"],
            ["Hard", "A Ras mutant can't hydrolyze GTP. Why is that oncogenic?", ["Ras is on when GTP-bound", "No hydrolysis means it never turns off", "MAP kinase signals keep telling the cell to divide"], "Permanent growth signal"]
          ), "Follow the switch."),
          C("Debate: is cancer one disease?", "Research framing.", DB(["Hallmarks view", "Shared capabilities unify cancers [4]."], ["Tumor heterogeneity", "Each tumor evolves differently; precision oncology targets specific mutations."], ["Evolutionary view", "Cancer is somatic evolution under selection, which predicts drug resistance."]), "Unity vs diversity."),
          C("Flashcards", "Spaced review cards.", FC(["First second messenger", "cAMP (Sutherland)"], ["GPCR shape", "7 transmembrane helices"], ["Ras", "Small GTPase; on with GTP"], ["Signal amplification", "Each enzyme activates many"], ["p53", "Tumor suppressor"]), "Signaling basics."),
        ],
        quiz: [
          q("cAMP is made by…", ["kinase A", "adenylyl cyclase", "phosphatase", "Ras"], 1, "From ATP."),
          q("Receptor tyrosine kinases typically signal through…", ["Ras/MAPK", "only cAMP", "ion channels only", "ribosomes"], 0, "Growth signaling."),
          q("A tumor suppressor gene…", ["promotes growth", "restrains division", "makes ATP", "is viral"], 1, "Loss causes cancer."),
        ],
        links: [["bio-cells", "The membranes and organelles behind signaling."], ["chem-org", "Phosphorylation is organic chemistry."], ["calc-de", "Signaling cascades are modeled by differential equations."]],
        refs: ["Alberts, Bruce, et al. Molecular Biology of the Cell. 6th ed. Garland Science, 2015.", "Sutherland, Earl W. & T. W. Rall. \"Fractionation and Characterization of a Cyclic Adenine Ribonucleotide Formed by Tissue Particles.\" Journal of Biological Chemistry 232 (1958): 1077–1091.", "Gilman, Alfred G. \"G Proteins: Transducers of Receptor-Generated Signals.\" Annual Review of Biochemistry 56 (1987): 615–649.", "Hanahan, Douglas & Robert A. Weinberg. \"The Hallmarks of Cancer.\" Cell 100 (2000): 57–70."],
      },
      { id: "bio-evo", title: "Evolution", sub: "Change in populations", outline: ["Natural selection: variation, heritability, differential reproduction [1][2]", "Evidence: fossils, homology, DNA, biogeography", "Hardy–Weinberg: p² + 2pq + q² = 1", "Drift, gene flow, speciation"] },
      { id: "bio-photo", title: "Photosynthesis", sub: "Capturing light", outline: ["6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂ [1][2]", "Light reactions in thylakoids", "Calvin cycle in the stroma (rubisco)", "C₄ and CAM plants"] },
      { id: "bio-eco", title: "Ecology", sub: "Organisms and environments", outline: ["Organism → population → community → ecosystem → biosphere [1][2]", "About 10% of energy passes up each level", "Carbon and nitrogen cycles", "Exponential vs logistic growth"] },
      {
        id: "bio-phys", title: "Physiology: Homeostasis & Nerves", sub: "Feedback, action potentials, organ systems", tier: 2,
        cards: [
          C("Homeostasis", "Cannon (1932) named homeostasis: the body holds its internal state steady through feedback [2].", CY("Set point", "Sensor detects change", "Control center compares", "Effector responds", "Variable returns to set point"), "Negative feedback stabilizes."),
          C("Feedback types", "Most loops are negative; a few positive loops drive events to completion [3].", SP(["Negative feedback", ["Body temperature", "Blood glucose (insulin, glucagon)", "Blood pressure (baroreceptors)"]], ["Positive feedback", ["Oxytocin in childbirth", "Blood clotting", "Action potential Na⁺ rush"]]), "Stability vs runaway."),
          C("The action potential", "Hodgkin & Huxley (1952) modeled the nerve impulse with voltage-gated Na⁺ and K⁺ currents in the squid giant axon [1].", ST("Resting potential ≈ −70 mV | K⁺ leak, Na⁺/K⁺ pump", "Stimulus reaches threshold ≈ −55 mV | all-or-none", "Na⁺ channels open, Na⁺ rushes in | depolarization to ≈ +30 mV", "Na⁺ channels inactivate; K⁺ channels open | repolarization", "Brief hyperpolarization | refractory period"), "Ion gradients store the energy."),
          C("The Nernst equation", "The equilibrium potential for one ion depends on its concentration gradient [3].", EQ("E = @f{RT}{zF} ln @f{[out]}{[in]}", "At 37 °C: E ≈ 61.5 mV · log₁₀(@f{[out]}{[in]}) for z = +1"), "Chemistry sets the voltage."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "Blood glucose rises after a meal. Which hormone responds?", ["β-cells of the pancreas sense glucose", "Release insulin"], "Insulin lowers glucose"],
            ["Medium", "K⁺: 5 mM outside, 140 mM inside. E_K at 37 °C?", ["E = 61.5 × log(5/140)", "log(0.0357) = −1.447"], "≈ −89 mV"],
            ["Medium", "Why can't a second action potential fire right away?", ["Na⁺ channels are inactivated", "They must reset at negative voltage"], "Absolute refractory period"],
            ["Hard", "Cardiac output = HR × SV. HR 70/min, SV 70 mL. Output in L/min?", ["70 × 70 = 4900 mL/min"], "≈ 4.9 L/min"]
          ), "Feedback, gradients, flow."),
          C("Debate: models in physiology", "Science method.", DB(["Reductionist models", "Hodgkin–Huxley explained the impulse from channel currents, a triumph of mathematical biology [1]."], ["Systems physiology", "Organs interact through networks no single model captures."], ["Allostasis", "Some researchers argue set points shift adaptively (stress, sleep) rather than stay fixed."]), "Steady vs adaptive."),
          C("Flashcards", "Spaced review cards.", FC(["Homeostasis coined by", "Walter Cannon"], ["Resting potential", "≈ −70 mV"], ["Depolarization ion", "Na⁺ in"], ["Repolarization ion", "K⁺ out"], ["Positive feedback example", "Oxytocin in labor"]), "Physiology core."),
        ],
        quiz: [
          q("Most homeostatic loops use…", ["positive feedback", "negative feedback", "no feedback", "random feedback"], 1, "Stability."),
          q("Depolarization is caused by…", ["K⁺ leaving", "Na⁺ entering", "Cl⁻ leaving", "Ca²⁺ pumped out"], 1, "Voltage-gated Na⁺ channels."),
          q("Hodgkin & Huxley studied…", ["frog heart", "squid giant axon", "human brain", "plant cells"], 1, "1952."),
        ],
        links: [["calc-de", "Hodgkin–Huxley is a system of differential equations."], ["chem-thermo", "Ion gradients store free energy."], ["bio-signal", "Hormones act through signaling pathways."]],
        refs: ["Hodgkin, A. L. & A. F. Huxley. \"A Quantitative Description of Membrane Current and Its Application to Conduction and Excitation in Nerve.\" Journal of Physiology 117 (1952): 500–544.", "Cannon, Walter B. The Wisdom of the Body. W. W. Norton, 1932.", "Hall, John E. Guyton and Hall Textbook of Medical Physiology. 13th ed. Elsevier, 2016."],
      },
      {
        id: "bio-popgen", title: "Population Genetics", sub: "Hardy–Weinberg, drift, selection", tier: 3,
        cards: [
          C("Hardy–Weinberg", "With no selection, mutation, migration, or drift, allele frequencies stay constant and genotypes follow p² + 2pq + q² = 1 (Hardy 1908) [1].", EQ("p + q = 1", "p² + 2pq + q² = 1", "Drift variance per generation: @f{pq}{2N}", "Fixation probability of a new neutral allele: @f{1}{2N}"), "The null model of evolution."),
          C("Worked example", "Cystic fibrosis carriers.", ST("Recessive disease frequency q² = 1/2500 | observed", "q = 1/50 = 0.02, p = 0.98 | square root", "Carriers 2pq = 2(0.98)(0.02) | heterozygotes", "≈ @n{0.039 ≈ 1 in 25} | done"), "Carriers far outnumber the affected."),
          C("Historians of science debate", "Neutral theory vs selection.", DB(["Motoo Kimura (1968)", "Most molecular evolution is neutral drift [2]."], ["Selectionists", "Adaptive evolution is widespread at the molecular level."], ["W. D. Hamilton (1964)", "Inclusive fitness explains altruism [3]."]), "Drift vs selection."),
          C("Practice: population genetics", "Reveal one step at a time.", PR(
            ["Easy", "q² = 0.04 (recessive phenotype). q?", ["q = √0.04"], "0.2"],
            ["Medium", "Then carrier frequency 2pq?", ["p = 0.8", "2 × 0.8 × 0.2"], "0.32"],
            ["Medium", "Hamilton's rule: r = 0.5, B = 3, C = 1. Is altruism favored?", ["rB > C?", "1.5 > 1"], "Yes [3]"],
            ["Hard", "Neutral substitution rate equals what?", ["Rate = 2Nμ × 1/(2N)", "Population size cancels"], "The mutation rate μ [2]"]
          ), "Algebra of evolution."),
          C("Essay practice", "Plan first.", ES("Is most molecular evolution neutral?", "Thesis | Much is, but selection matters.", "Kimura | Neutral theory and the molecular clock [2].", "Counter | Selection detected in many genes.", "Synthesis | 'Nearly neutral' theory.", "Conclusion | A null model, not the whole story."), "Use data."),
          C("Flashcards", "Spaced review cards.", FC(["Hardy–Weinberg", "p² + 2pq + q² = 1"], ["Genetic drift", "Random change in allele frequency, strongest in small populations"], ["Neutral theory", "Kimura, 1968"], ["Hamilton's rule", "rB > C"]), "Models."),
        ],
        quiz: [
          fill("If q = 0.1, carriers 2pq = ___", ["0.18", ".18"], "2·0.9·0.1."),
          q("Drift is strongest when…", ["N is large", "N is small", "selection is strong", "mutation is high"], 1, "Variance ∝ 1/N."),
          q("Who proposed the neutral theory?", ["Darwin", "Kimura", "Hamilton", "Mendel"], 1, "1968."),
        ],
        links: [["al-poly", "Hardy–Weinberg is a binomial expansion."], ["bio-evo", "Evolution foundations."]],
        refs: ["Hardy, G. H. \"Mendelian Proportions in a Mixed Population.\" Science 28 (1908): 49–50.", "Kimura, Motoo. \"Evolutionary Rate at the Molecular Level.\" Nature 217 (1968): 624–626.", "Hamilton, W. D. \"The Genetical Evolution of Social Behaviour. I.\" Journal of Theoretical Biology 7 (1964): 1–16."],
      },
      {
        id: "bio-front", title: "Frontiers: Editing & Structure", sub: "CRISPR, AlphaFold, open questions", tier: 4,
        cards: [
          C("Timeline", "Landmark papers [1][2][3].", TL(["1953", "Watson & Crick: DNA double helix [1]"], ["2012", "Jinek et al.: programmable Cas9 cutting [2]"], ["2020", "Nobel Prize: Charpentier and Doudna"], ["2021", "AlphaFold: near-experimental accuracy for protein structures [3]"], ["2023", "First CRISPR therapy approved (Casgevy, sickle-cell disease)"], ["2024", "Nobel Prize: Hassabis, Jumper (AlphaFold) and Baker"]), "From structure to editing to prediction."),
          C("Debates", "Live controversies.", DB(["Germline editing", "2018 He Jiankui case: broad condemnation; calls for moratoria."], ["Prediction vs understanding", "Does AlphaFold explain folding or only predict it?"], ["Equity", "Access to costly gene therapies."]), "Science, ethics, policy."),
          C("Worked: how CRISPR–Cas9 cuts", "The mechanism from Jinek et al. (2012) [2].", ST("Design a guide RNA matching 20 bases of the target | programmable", "Cas9 scans DNA for a PAM site (NGG) | license to bind", "Guide pairs with target DNA | R-loop forms", "Two nuclease domains cut both strands | double-strand break", "Cell repairs by NHEJ (knockout) or HDR (edit) | outcome"), "Programmable scissors."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Why does Cas9 need a PAM?", ["Bacteria must not cut their own CRISPR array", "PAM marks foreign DNA"], "Self vs non-self"],
            ["Hard", "AlphaFold predicts structure from what input?", ["Amino-acid sequence", "Plus multiple sequence alignments of related proteins [3]"], "Sequence and evolutionary covariation"]
          ), "Mechanism questions."),
          C("Essay practice", "Plan first.", ES("Should human germline editing ever be allowed?", "Thesis | Only under strict conditions.", "Science | Off-target edits and mosaicism.", "Ethics | Consent of future people; enhancement.", "Case | 2018 He Jiankui scandal.", "Conclusion | Moratorium with a pathway."), "Bioethics."),
          C("Flashcards", "Spaced review cards.", FC(["Jinek et al. 2012", "Science: Cas9 as a programmable DNA cutter"], ["AlphaFold (2021)", "Nature: protein structure prediction"], ["Watson & Crick (1953)", "Nature 171: double helix"], ["Casgevy", "First approved CRISPR therapy, 2023"]), "Papers."),
        ],
        quiz: [
          q("Programmable Cas9 cutting was shown in…", ["1953", "2012", "2021", "2023"], 1, "Jinek et al."),
          q("AlphaFold predicts…", ["DNA sequences", "protein 3D structures", "ecosystems", "pH"], 1, "From sequence."),
          q("The 2018 controversy concerned…", ["AlphaFold", "germline-edited babies", "PCR", "cloning sheep"], 1, "He Jiankui."),
        ],
        links: [["chem-front", "Computational chemistry and structure prediction."], ["gov-front", "Biotech regulation is a policy frontier."]],
        refs: ["Watson, J. D. & F. H. C. Crick. \"Molecular Structure of Nucleic Acids.\" Nature 171 (1953): 737–738.", "Jinek, Martin et al. \"A Programmable Dual-RNA–Guided DNA Endonuclease in Adaptive Bacterial Immunity.\" Science 337 (2012): 816–821.", "Jumper, John et al. \"Highly accurate protein structure prediction with AlphaFold.\" Nature 596 (2021): 583–589."],
      },
    ],
  },
  {
    id: "gov", name: "U.S. Government", c: "#9B4DEB", on: "#FFFFFF", g: ["#7B2FF7", "#E0338F"], icon: IC.gov,
    blurb: "The Constitution, the branches, federalism, rights, and how policy gets made.",
    units: [
      {
        id: "gov-found", title: "Constitutional Foundations", sub: "Where American government came from",
        cards: [
          C("Ideas behind the founding", "The Declaration (1776) borrowed Locke [1]: rights to 'life, liberty, and the pursuit of happiness,' with power 'deriving … from the consent of the governed.'", TI(["John Locke", "natural rights; government by consent"], ["Montesquieu [2]", "separate powers to prevent tyranny"], ["Social contract", "trade some freedom for protection"], ["Republicanism", "citizens elect representatives"]), "Natural rights + consent + limited government."),
          C("From the Articles to the Constitution", "Under the Articles, Congress couldn't tax, regulate interstate trade, or enforce laws, and amendments needed all 13 states.", TL(["1781", "Articles of Confederation take effect"], ["1786–87", "Shays' Rebellion exposes their weakness"], ["1787", "Constitutional Convention, Philadelphia"], ["1788", "New Hampshire is the 9th state to ratify"], ["1789", "New government begins; Washington inaugurated"], ["1791", "Bill of Rights ratified"]), "Articles: too weak. Constitution: stronger, but limited."),
          C("The big compromises", "Big states wanted seats by population (Virginia Plan); small states wanted equal votes (New Jersey Plan). The Great Compromise gave both: House by population, Senate 2 per state. Separately, the Three-Fifths Compromise counted enslaved people as 3/5 for House seats and direct taxes, a rule later made obsolete by the 13th and 14th Amendments.", AN("seats"), "A two-chamber Congress let both sides win."),
          C("Federalists vs Anti-Federalists", "Federalists promised a Bill of Rights to win ratification.", SP(["Federalists", ["Hamilton [3], Madison, Jay", "strong national government", "Federalist No. 10: factions", "No. 51: checks and balances"]], ["Anti-Federalists", ["Patrick Henry, George Mason", "feared central power", "demanded a bill of rights", "Brutus No. 1"]]), "Fed 10 = factions. Fed 51 = 'Ambition must be made to counteract ambition.'"),
        ],
        quiz: [
          q("A major weakness of the Articles?", ["Too strong a president", "Congress couldn't levy taxes", "The Court overruled states", "Senators for life"], 1, "Congress could only request money."),
          q("The Great Compromise created…", ["the Electoral College", "a bicameral Congress", "the Bill of Rights", "judicial review"], 1, "House by population, Senate equal."),
          ord("Put these in chronological order", ["Articles of Confederation take effect", "Shays' Rebellion", "Constitutional Convention", "Bill of Rights ratified"], "1781, 1786–87, 1787, 1791."),
          fill("The Bill of Rights was ratified in ___.", ["1791"], "December 15, 1791."),
          q("Federalist No. 10 argues…", ["a large republic controls factions", "states should stay sovereign", "a bill of rights is essential", "direct election of the president"], 0, "Madison's case for an extended republic."),
        ],
      },
      {
        id: "gov-powers", title: "Separation of Powers & Federalism", sub: "Who does what, and who checks whom",
        cards: [
          C("Three branches", "Each branch has its own job, and each can check the others. [1]", { t: "tri", nodes: ["Legislative | Congress · Article I · makes laws", "Executive | President · Article II · enforces laws", "Judicial | Courts · Article III · interprets laws"], edges: ["veto ↔\noverride, impeach", "nominates judges ↔\nrules acts unconstitutional", "judicial review ↔\nconfirms, impeaches judges"], center: "Checks &\nbalances" }, "Separate jobs, overlapping checks."),
          C("Checks in action", "Judicial review isn't in the text; the Court claimed it in Marbury v. Madison [2] (1803).", TI(["President → Congress", "vetoes bills"], ["Congress → President", "override (2/3 both houses); impeach and remove"], ["Senate → President", "confirms appointments; ratifies treaties (2/3)"], ["President → Courts", "nominates judges"], ["Courts → both", "judicial review"]), "Treaties need 2/3 of the Senate."),
          C("Federalism", "Power is divided between the nation and the states. In a conflict, the Supremacy Clause (Article VI) makes federal law win.", AN("venn"), "Enumerated, reserved, concurrent."),
          C("How national power grew", "Mostly through the Necessary and Proper and Commerce Clauses.", TL(["1819", "McCulloch v. Maryland: implied powers"], ["1824", "Gibbons v. Ogden: broad commerce power"], ["1930s", "New Deal expands the federal role"], ["1964", "Heart of Atlanta Motel: commerce power backs civil rights"], ["1995", "U.S. v. Lopez: first limit on commerce power in decades"]), "Elastic clause + Commerce Clause = room to grow."),
        ],
        quiz: [
          fill("Marbury v. Madison (1803) established judicial ___.", ["review"], "Chief Justice John Marshall."),
          q("Overriding a veto requires…", ["simple majorities", "2/3 of the Senate only", "2/3 of both houses", "3/4 of states"], 2, "Article I, Section 7."),
          q("Powers kept by the states are…", ["enumerated", "implied", "reserved", "concurrent"], 2, "10th Amendment."),
          ord("Order the impeachment process", ["House votes to impeach (majority)", "Senate holds a trial", "Senate votes; 2/3 needed to remove"], "House accuses, Senate tries."),
          q("U.S. v. Lopez (1995)…", ["expanded commerce power", "limited commerce power", "created judicial review", "ended segregation"], 1, "Struck down a gun-free school zones law."),
        ],
      },
      {
        id: "gov-bill", title: "How a Bill Becomes Law", sub: "The legislative process",
        cards: [
          C("The path", "Thousands of bills are introduced each Congress; only a small share become law. Revenue bills must start in the House. Both chambers must pass identical text, sometimes via a conference committee. Follow one bill.", AN("bill"), "Committee is where most bills die."),
          C("House vs Senate floor", "The Senate's extended debate gives the minority more leverage.", SP(["House (435)", ["Rules Committee sets debate rules", "strict time limits", "simple majority"]], ["Senate (100)", ["unlimited debate: filibuster", "cloture takes 60 votes", "holds and unanimous consent"]]), "House: Rules Committee. Senate: filibuster."),
          C("The president's options", "The Constitution [1] gives 10 days, Sundays excepted.", F("Sign | becomes law", "Veto | 2/3 of both houses can override", "Wait, Congress in session | law after 10 days", "Wait, Congress adjourned | pocket veto: bill dies"), "Pocket veto only when Congress has adjourned."),
        ],
        quiz: [
          ord("Order a bill's path", ["Introduced", "Committee", "Floor vote", "Other chamber", "President"], "Then law, or a veto fight."),
          q("Where do most bills die?", ["House floor", "In committee", "President's desk", "Supreme Court"], 1, "Most never leave committee."),
          fill("Cloture in the Senate requires ___ votes.", ["60"], "Three-fifths of 100."),
          q("Revenue bills must start in…", ["the Senate", "the House", "either", "conference"], 1, "Origination Clause."),
          q("Congress adjourns; president doesn't sign within 10 days. Result?", ["Becomes law", "Pocket veto", "Automatic override", "Back to committee"], 1, "Inaction kills it."),
        ],
      },
      {
        id: "gov-lib", title: "Civil Liberties", sub: "Protections from government",
        cards: [
          C("Liberties vs rights", "Two related ideas that are easy to mix up.", SP(["Civil liberties", ["freedoms from government", "mainly the Bill of Rights", "speech, religion, fair trial"]], ["Civil rights", ["protection from discrimination", "mainly the 14th Amendment", "voting, equal treatment"]]), "Liberties limit government; rights demand equal treatment."),
          C("Incorporation", "Case by case, the Court applied most of the Bill of Rights to the states through the 14th Amendment's Due Process Clause.", TL(["1791", "Bill of Rights limits only the federal government"], ["1833", "Barron v. Baltimore confirms that"], ["1868", "14th Amendment: states can't deny due process"], ["1925", "Gitlow v. New York [2]: free speech"], ["1961", "Mapp v. Ohio [3]: exclusionary rule"], ["1963", "Gideon v. Wainwright [4]: right to counsel"], ["2010", "McDonald v. Chicago: 2nd Amendment"]), "The 14th Amendment is the bridge."),
          C("The First Amendment", "Five freedoms, each with landmark cases.", TI(["Establishment", "no official religion · Engel v. Vitale (1962)"], ["Free exercise", "Wisconsin v. Yoder (1972)"], ["Speech", "Tinker (1969) [6]; Schenck (1919) [1]"], ["Press", "NYT v. U.S. (1971): no prior restraint"], ["Assembly & petition", "peaceful protest and appeals"]), "Religion, speech, press, assembly, petition."),
          C("Rights of the accused", "Miranda v. Arizona [5] (1966): police must warn suspects of their rights before custodial questioning.", F("4th | no unreasonable searches", "5th | no self-incrimination or double jeopardy", "6th | speedy trial, jury, lawyer (Gideon)", "8th | no cruel and unusual punishment"), "4 search, 5 silence, 6 lawyer, 8 punishment."),
        ],
        quiz: [
          q("Incorporation works through the…", ["Supremacy Clause", "10th Amendment", "14th Amendment's Due Process Clause", "Commerce Clause"], 2, "Selective incorporation."),
          q("Which case guaranteed lawyers for poor defendants in state courts?", ["Miranda", "Gideon v. Wainwright", "Mapp", "Tinker"], 1, "1963."),
          fill("Tinker v. Des Moines protected armbands as symbolic ___.", ["speech"], "Students keep speech rights at school."),
          ord("Order these cases", ["Gitlow v. New York", "Mapp v. Ohio", "Gideon v. Wainwright", "McDonald v. Chicago"], "1925, 1961, 1963, 2010."),
          q("Engel v. Vitale concerned the…", ["Free Exercise Clause", "Establishment Clause", "2nd Amendment", "exclusionary rule"], 1, "No school-sponsored prayer."),
        ],
      },
      {
        id: "gov-rights", title: "Civil Rights", sub: "Equal treatment under law",
        cards: [
          C("Equal protection", "The 14th Amendment bars states from denying 'the equal protection of the laws.' Courts use three levels of scrutiny.", F("Strict scrutiny | race, national origin · compelling interest, narrowly tailored", "Intermediate | sex · important interest, substantially related", "Rational basis | most laws · any legitimate interest"), "The more suspect the category, the tougher the test."),
          C("From Plessy [1] to Brown [2]", "The Court reversed itself on segregation.", TL(["1896", "Plessy v. Ferguson upholds 'separate but equal'"], ["1954", "Brown v. Board: segregated schools inherently unequal"], ["1955", "Brown II: desegregate 'with all deliberate speed'"], ["1957", "Little Rock Nine; federal troops sent"]), "Brown overturned Plessy in public education."),
          C("Landmark laws", "Laws turned court victories into enforceable rules.", TI(["19th Amendment (1920)", "women's suffrage"], ["Civil Rights Act (1964)", "bans discrimination in public places and jobs"], ["24th Amendment (1964)", "no poll taxes in federal elections"], ["Voting Rights Act (1965)", "bans literacy tests; federal oversight"], ["Title IX (1972)", "no sex discrimination in funded education"]), "Rights need enforcement."),
          C("How change happened", "All three branches, pushed by ordinary people.", F("Grassroots action | boycotts, sit-ins, marches", "Litigation | NAACP cases like Brown", "Public opinion | TV coverage of Birmingham and Selma", "Legislation | Civil Rights Act, Voting Rights Act", "Enforcement | agencies and courts"), "People → courts → Congress → enforcement."),
        ],
        quiz: [
          q("Brown v. Board overturned…", ["Dred Scott", "Plessy v. Ferguson", "Marbury", "Roe"], 1, "'Separate but equal.'"),
          fill("Laws classifying by race face ___ scrutiny.", ["strict"], "The toughest test."),
          q("The Voting Rights Act of 1965…", ["gave women the vote", "banned literacy tests and added oversight", "lowered the voting age", "ended all poll taxes"], 1, "The 26th lowered the age; the 24th covered federal poll taxes."),
          ord("Put these in order", ["Plessy v. Ferguson", "19th Amendment", "Brown v. Board", "Civil Rights Act"], "1896, 1920, 1954, 1964."),
          q("Title IX bans sex discrimination in…", ["all businesses", "federally funded education", "the military", "voting"], 1, "1972."),
        ],
      },
      { id: "gov-cong", title: "Congress", sub: "The first branch", outline: ["House: 435, 2-year terms; Senate: 100, 6-year terms [1][2]", "Speaker, leaders, whips", "Article I, Section 8 powers", "Committees, reapportionment, gerrymandering"] },
      { id: "gov-pres", title: "The Presidency", sub: "Executing the laws", outline: ["Commander in chief, veto, treaties, appointments [1][2]", "Executive orders and agreements", "22nd Amendment (1951): two terms", "Bureaucracy and oversight"] },
      {
        id: "gov-conlaw", title: "Constitutional Law: Federal Power", sub: "Commerce, necessary and proper, taxing", tier: 2,
        cards: [
          C("Enumerated powers", "Congress has only the powers the Constitution lists, but Chief Justice Marshall read them broadly in McCulloch v. Maryland (1819) [1][6].", TI(["Commerce Clause", "Art. I, §8: regulate commerce among the states"], ["Necessary and Proper", "Means to carry out listed powers"], ["Taxing and Spending", "Tax and spend for the general welfare"], ["Supremacy Clause", "Art. VI: federal law beats state law"]), "Text plus interpretation."),
          C("McCulloch's logic", "Could Congress charter a national bank, which the Constitution never mentions? [1]", ST("Issue: implied powers? | bank not listed", "'Necessary' means useful or appropriate, not indispensable | Marshall's reading", "Let the end be legitimate and the means plainly adapted | the test", "Maryland can't tax the bank | 'the power to tax involves the power to destroy'", "Holding: bank valid, state tax void | broad federal power"), "Foundation of implied powers."),
          C("The Commerce Clause over time", "The clause expanded, then met limits [2][3][4][5].", TL(["1824", "Gibbons v. Ogden: commerce includes navigation"], ["1942", "Wickard v. Filburn: home-grown wheat, in aggregate, affects interstate commerce"], ["1995", "United States v. Lopez: guns near schools aren't economic activity, so the law is struck"], ["2012", "NFIB v. Sebelius: the mandate isn't commerce but is valid as a tax"]), "Expansion, then limits."),
          C("Practice: apply the doctrine", "Reveal one step at a time.", PR(
            ["Easy", "Can a state tax a federal agency's operations?", ["Supremacy Clause", "McCulloch: states can't tax federal instruments"], "No"],
            ["Medium", "Congress bans possession of guns near schools, citing commerce. Outcome under Lopez?", ["Is it economic activity? No", "No jurisdictional hook", "Effects too attenuated"], "Unconstitutional"],
            ["Medium", "Congress regulates home-grown marijuana as part of a national drug market. Under Wickard's logic?", ["Aggregate effect on an interstate market", "Rational basis"], "Likely valid (Gonzales v. Raich, 2005)"],
            ["Hard", "A law penalizes not buying insurance. Two theories?", ["Commerce: compels activity, rejected in NFIB", "Taxing power: collected by the IRS, not punitive"], "Valid as a tax"]
          ), "Find the power, then the limit."),
          C("Debate: how to read the Constitution", "Interpretive theory.", DB(["Originalism", "Original public meaning binds judges; changes need amendment."], ["Living constitutionalism", "Principles adapt to new conditions through precedent."], ["Process theory (Ely)", "Courts should police the democratic process and protect minorities who can't win in it [7]."]), "Method shapes outcomes."),
          C("Essay practice", "Plan first.", ES("Has the Supreme Court set real limits on federal power since 1995?", "Thesis | Limits are real but narrow.", "Background | New Deal expansion (Wickard).", "Limits | Lopez, Morrison, NFIB commerce holding.", "Counter | Raich; the taxing power rescues laws.", "Conclusion | Federalism revival mostly symbolic but doctrinally real."), "Use cases as evidence."),
          C("Flashcards", "Spaced review cards.", FC(["McCulloch (1819)", "Implied powers; states can't tax the federal bank"], ["Wickard (1942)", "Aggregation principle"], ["Lopez (1995)", "First commerce limit since 1937"], ["NFIB (2012)", "Mandate upheld as a tax"]), "Cases."),
        ],
        quiz: [
          q("Which case established implied powers?", ["Marbury", "McCulloch", "Lopez", "Gibbons"], 1, "1819."),
          q("Wickard's key idea is…", ["nullification", "aggregate effects", "dual federalism", "strict scrutiny"], 1, "Small acts add up."),
          q("NFIB upheld the mandate under…", ["Commerce Clause", "taxing power", "Tenth Amendment", "treaty power"], 1, "Roberts' opinion."),
        ],
        links: [["gov-found", "The text of Article I."], ["gov-fed", "Federalism limits on federal power."], ["hist-early", "Hamilton vs Jefferson over the national bank."], ["r-republic", "Early debates about enumerated authority echo Roman magistracies' limits."]],
        refs: ["McCulloch v. Maryland, 17 U.S. 316 (1819).", "Gibbons v. Ogden, 22 U.S. 1 (1824).", "Wickard v. Filburn, 317 U.S. 111 (1942).", "United States v. Lopez, 514 U.S. 549 (1995).", "National Federation of Independent Business v. Sebelius, 567 U.S. 519 (2012).", "Chemerinsky, Erwin. Constitutional Law: Principles and Policies. 6th ed. Wolters Kluwer, 2019.", "Ely, John Hart. Democracy and Distrust: A Theory of Judicial Review. Harvard University Press, 1980."],
      },
      {
        id: "gov-courts", title: "The Judiciary & Judicial Review", sub: "Structure, power, and limits of courts", tier: 2,
        cards: [
          C("Structure", "Article III creates one Supreme Court and lets Congress create lower courts [5].", F("District courts (94): trials", "Courts of appeals (13 circuits)", "Supreme Court: about 60 cases a year by certiorari"), "Most cases end below."),
          C("Judicial review", "Marbury v. Madison (1803) claimed the power to void unconstitutional laws [1]. Hamilton had argued the judiciary is the 'least dangerous' branch, with 'neither force nor will, but merely judgment' (Federalist No. 78) [5].", ST("Marbury was owed a commission | a right existed", "The law gave a remedy, mandamus | yes", "But the Judiciary Act expanded original jurisdiction beyond Article III | conflict", "The Constitution is supreme law | courts must say what the law is", "So the statute is void | judicial review"), "Strategic genius: power claimed, nothing ordered."),
          C("The counter-majoritarian difficulty", "Bickel (1962) asked how unelected judges can overrule elected majorities [2].", DB(["Bickel", "Judicial review is a 'deviant institution' in democracy; courts should use the 'passive virtues' of restraint [2]."], ["Dahl (1957)", "The Court rarely stays out of line with national lawmaking majorities for long [3]."], ["Rosenberg (1991)", "Courts alone produce little social change; Brown's effects came after Congress acted [4]."]), "How powerful are courts really?"),
          C("How the Court decides", "Inside the process.", TI(["Cert", "Rule of four"], ["Briefs and amicus", "Outside groups weigh in"], ["Oral argument", "1 hour per case (often longer now)"], ["Conference", "Vote, then opinion assignment"], ["Opinions", "Majority, concurrence, dissent"]), "Precedent: stare decisis."),
          C("Practice: reason like a court", "Reveal one step at a time.", PR(
            ["Easy", "A federal district court rules. Where's the appeal?", ["Federal system", "Next level up"], "U.S. Court of Appeals for that circuit"],
            ["Medium", "How many justices must agree to hear a case?", ["Certiorari", "Rule of four"], "4 of 9"],
            ["Medium", "Why was Marbury politically clever?", ["Gave Jefferson the immediate win (no commission)", "Claimed a larger power for the Court"], "Power without a defiable order"],
            ["Hard", "Use Dahl to predict the Court's long-run direction after many appointments by one party.", ["Appointments track elected coalitions", "The Court follows national majorities with a lag"], "Aligned with the dominant coalition"]
          ), "Institutions and strategy."),
          C("Essay practice", "Plan first.", ES("Is judicial review compatible with democracy?", "Thesis | Yes, if it protects democratic process and rights.", "Problem | Bickel's counter-majoritarian difficulty.", "Defense | Ely's representation-reinforcement.", "Empirics | Dahl and Rosenberg: courts follow majorities.", "Conclusion | A constrained, not dominant, institution."), "Theory plus evidence."),
          C("Flashcards", "Spaced review cards.", FC(["Marbury (1803)", "Judicial review"], ["Federalist No. 78", "Judiciary is the least dangerous branch"], ["Counter-majoritarian difficulty", "Bickel, 1962"], ["Rule of four", "Cert needs 4 votes"]), "Courts."),
        ],
        quiz: [
          q("Who wrote The Least Dangerous Branch?", ["Dahl", "Bickel", "Ely", "Rosenberg"], 1, "1962."),
          q("Marbury held part of which law unconstitutional?", ["Alien and Sedition Acts", "Judiciary Act of 1789", "Missouri Compromise", "Bill of Rights"], 1, "Section 13."),
          q("Rosenberg argues courts…", ["drive social change alone", "produce little change alone", "are irrelevant", "are elected"], 1, "The Hollow Hope."),
        ],
        links: [["gov-rights", "Courts and civil rights."], ["gov-theory", "Democratic theory behind the debate."], ["hist-crm", "Brown and the movement."], ["gov-conlaw", "Doctrine the courts create."]],
        refs: ["Marbury v. Madison, 5 U.S. 137 (1803).", "Bickel, Alexander M. The Least Dangerous Branch: The Supreme Court at the Bar of Politics. Bobbs-Merrill, 1962.", "Dahl, Robert A. \"Decision-Making in a Democracy: The Supreme Court as a National Policy-Maker.\" Journal of Public Law 6 (1957): 279–295.", "Rosenberg, Gerald N. The Hollow Hope: Can Courts Bring About Social Change? University of Chicago Press, 1991.", "Hamilton, Alexander, James Madison & John Jay. The Federalist. New York, 1788."],
      },
      {
        id: "gov-fed", title: "Federalism", sub: "States, nation, and who decides", tier: 2,
        cards: [
          C("Divided sovereignty", "Madison called the system 'partly federal, partly national' (Federalist No. 39) [1]. The Tenth Amendment reserves undelegated powers to the states.", SP(["National", ["Currency, defense, treaties", "Interstate commerce", "Supremacy Clause"]], ["State", ["Police powers: health, safety, morals", "Elections administration", "Most criminal and family law"]]), "Two governments, one people."),
          C("Models of federalism", "Scholars describe phases [2][3].", TL(["1789–1930s", "Dual ('layer cake'): separate spheres"], ["1930s–1960s", "Cooperative ('marble cake'): shared programs, as Grodzins described"], ["1960s–70s", "Creative / categorical grants"], ["1980s–", "New federalism: devolution and Court-enforced limits"]), "Layer cake to marble cake."),
          C("Anti-commandeering and spending", "The Court protects states from being drafted, but money talks [4][5][6].", ST("New York v. U.S. (1992): Congress can't order states to legislate | commandeering", "Printz v. U.S. (1997): or order state officers to enforce federal law | background checks", "South Dakota v. Dole (1987): Congress can attach conditions to grants | 5% highway funds for drinking age", "NFIB (2012): but not coercive ones | Medicaid expansion"), "Persuade, don't command."),
          C("Why federalism?", "Theory: Riker (1964) argued federations are political bargains for security and expansion [3].", TI(["Laboratories", "States experiment (Brandeis)"], ["Exit", "Citizens and firms can move"], ["Accountability", "Who's responsible gets blurry"], ["Rights", "States' rights once defended segregation"]), "Benefits and dark history."),
          C("Practice: apply the cases", "Reveal one step at a time.", PR(
            ["Easy", "Congress orders sheriffs to run background checks. Valid?", ["Commandeering state officers", "Printz"], "No"],
            ["Medium", "Congress withholds 5% of highway money unless the drinking age is 21. Valid?", ["Spending condition", "Related to highway safety, not coercive"], "Yes (Dole)"],
            ["Medium", "Congress threatens all existing Medicaid funds unless states expand. Valid?", ["Too large a share of state budgets", "'Gun to the head'"], "Coercive (NFIB)"],
            ["Hard", "A state legalizes marijuana; federal law bans it. Who wins in court, and why do states still matter?", ["Supremacy: federal law valid (Raich)", "But no commandeering: states needn't enforce federal law"], "Federal law controls; enforcement depends on federal resources"]
          ), "Commandeering vs conditions."),
          C("Debate", "Is federalism good for democracy?", DB(["Riker", "Federalism mainly protected slavery and segregation."], ["Defenders", "Policy diversity, innovation, and local voice."], ["Empiricists", "Effects depend on parties and institutions, not federal structure alone."]), "Context-dependent."),
          C("Flashcards", "Spaced review cards.", FC(["Federalist No. 39", "Partly federal, partly national"], ["Printz (1997)", "No commandeering state officers"], ["Dole (1987)", "Conditional spending OK"], ["Marble cake", "Cooperative federalism (Grodzins)"]), "Federalism."),
        ],
        quiz: [
          q("The anti-commandeering doctrine comes from…", ["McCulloch", "Printz and New York", "Marbury", "Brown"], 1, "1990s cases."),
          q("'Marble cake' describes…", ["dual federalism", "cooperative federalism", "confederation", "unitary state"], 1, "Grodzins."),
          q("Dole allowed…", ["commandeering", "conditional grants", "secession", "nullification"], 1, "Drinking age."),
        ],
        links: [["gov-conlaw", "The enumerated powers at stake."], ["hist-civil", "States' rights and the Civil War."], ["g-democ", "Greek leagues as early federations."]],
        refs: ["Hamilton, Alexander, James Madison & John Jay. The Federalist. New York, 1788.", "Grodzins, Morton. The American System: A New View of Government in the United States. Rand McNally, 1966.", "Riker, William H. Federalism: Origin, Operation, Significance. Little, Brown, 1964.", "New York v. United States, 505 U.S. 144 (1992).", "Printz v. United States, 521 U.S. 898 (1997).", "South Dakota v. Dole, 483 U.S. 203 (1987)."],
      },
      { id: "gov-elec", title: "Elections & Participation", sub: "How citizens shape government", outline: ["538 electors, 270 to win [1]", "Primaries and caucuses", "Parties, interest groups, PACs; Citizens United (2010)", "Voter turnout"] },
      { id: "gov-policy", title: "Ideology & Policy", sub: "What government should do", outline: ["Liberal, conservative, libertarian [1]", "Political socialization", "Fiscal vs monetary policy", "Agenda → enactment → implementation"] },
      {
        id: "gov-theory", title: "Political Theory & Social Choice", sub: "Rawls, Arrow, Downs", tier: 3,
        cards: [
          C("Three classics", "Graduate political science draws on normative theory and formal theory [1][2][3].", TI(["Rawls (1971)", "Justice as fairness; the veil of ignorance"], ["Arrow (1951)", "No ranked voting rule satisfies all fairness axioms"], ["Downs (1957)", "Median voter: parties converge to the center"], ["Condorcet paradox", "Majority preferences can cycle"]), "Norms and models."),
          C("Worked: Condorcet cycle", "Three voters, three options.", ST("V1: A > B > C; V2: B > C > A; V3: C > A > B | preferences", "A vs B: A wins 2–1 (V1, V3) | pairwise", "B vs C: B wins 2–1 (V1, V2) | pairwise", "C vs A: C wins 2–1 (V2, V3) | pairwise", "@n{A > B > C > A}: no majority winner | cycle"), "Majority rule can be intransitive."),
          C("Worked: Condorcet's paradox", "Why majority rule can cycle, the root of Arrow's theorem [2].", ST("Voter 1: A > B > C | three voters", "Voter 2: B > C > A | three options", "Voter 3: C > A > B | rotate", "Majorities: A beats B (2–1), B beats C (2–1), C beats A (2–1) | cycle", "No Condorcet winner, so agenda order decides | power of the chair"), "Collective preferences can be incoherent."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Downs' median voter: voters on a line at 10, 30, 50, 70, 90. Where do two parties converge?", ["Median of 5 = 3rd value"], "50 [3]"],
            ["Medium", "Rawls' difference principle permits inequality when?", ["It benefits the least advantaged"], "Maximin [1]"],
            ["Hard", "Name Arrow's conditions.", ["Unrestricted domain, Pareto", "Independence of irrelevant alternatives, non-dictatorship"], "No rank method satisfies all (3+ options) [2]"]
          ), "Theory to prediction."),
          C("Debate", "Justice and choice.", DB(["Rawls", "Justice as fairness behind a veil of ignorance [1]."], ["Nozick (1974)", "Entitlement theory: just transfers, not patterns."], ["Social choice realists", "Arrow shows 'the will of the people' is ill-defined; Riker argued for liberal minimalism [2]."]), "What can democracy promise?"),
          C("Flashcards", "Spaced review cards.", FC(["Arrow's impossibility theorem", "No ranked rule meets all of Arrow's conditions (3+ options)"], ["Veil of ignorance", "Rawls: choose principles not knowing your place"], ["Median voter theorem", "Downs/Black: single-peaked preferences favor the median"], ["Condorcet paradox", "Cyclic majorities"]), "Theorems."),
        ],
        quiz: [
          q("Arrow's theorem concerns…", ["courts", "aggregating ranked preferences", "federalism", "taxes"], 1, "Social choice."),
          q("The veil of ignorance is from…", ["Hobbes", "Rawls", "Downs", "Madison"], 1, "1971."),
          fill("Downs predicts parties converge to the ___ voter", ["median"], "1957."),
        ],
        links: [["g-phil", "Aristotle's regime types are the ancestor of comparative politics."], ["am-histog", "Liberal consensus vs multiple traditions."]],
        refs: ["Rawls, John. A Theory of Justice. Harvard University Press, 1971.", "Arrow, Kenneth J. Social Choice and Individual Values. Wiley, 1951.", "Downs, Anthony. An Economic Theory of Democracy. Harper & Row, 1957."],
      },
      {
        id: "gov-front", title: "Frontiers: Democratic Backsliding", sub: "Research on how democracies erode", tier: 4,
        cards: [
          C("The research agenda", "How do democracies decline without coups [1][2]?", TI(["Polyarchy (Dahl, 1971)", "Contestation + participation define democracy"], ["Competitive authoritarianism", "Levitsky & Way (2010): elections exist but are unfair"], ["Executive aggrandizement", "Bermeo (2016): gradual, legal erosion"], ["Measurement", "V-Dem and Freedom House indices"]), "Erosion, not breakdown."),
          C("Debates", "Live disagreements.", DB(["Levitsky & Ziblatt (2018)", "Norms of mutual toleration and forbearance protect democracy."], ["Measurement critics", "Expert-coded indices may overstate global decline."], ["Institutionalists", "Courts and federalism as guardrails."]), "Is backsliding real or measured?"),
          C("Worked: measuring democracy", "How political scientists measure backsliding [1][3].", ST("Define concepts: contestation and participation | Dahl's polyarchy [1]", "Code indicators: elections, press, courts | expert surveys", "Aggregate to indices | e.g. V-Dem, Freedom House", "Track change over time | backsliding", "Check robustness across indices | measurement debates"), "Concepts before numbers."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Bermeo's key point about modern backsliding?", ["Coups and open fraud fell", "Executive aggrandizement and strategic manipulation rose"], "It's gradual and legal-looking [3]"],
            ["Medium", "Competitive authoritarianism means?", ["Real elections", "Uneven playing field"], "Elections that incumbents tilt [2]"],
            ["Hard", "Levitsky & Ziblatt's two norms?", ["Mutual toleration", "Forbearance"], "Guardrails of democracy [4]"]
          ), "Concepts."),
          C("Essay practice", "Plan first.", ES("Is democratic backsliding a global trend?", "Thesis | Real but uneven.", "Evidence | Indices show declines since mid-2000s.", "Counter | Measurement disputes; resilience cases.", "Mechanisms | Executive aggrandizement [3].", "Conclusion | Institutions plus norms matter [4]."), "Evidence-based."),
          C("Flashcards", "Spaced review cards.", FC(["Polyarchy", "Dahl, 1971"], ["Competitive authoritarianism", "Levitsky & Way, 2010"], ["Executive aggrandizement", "Bermeo, 2016"], ["How Democracies Die", "Levitsky & Ziblatt, 2018"]), "Concepts."),
        ],
        quiz: [
          q("Competitive authoritarianism means…", ["no elections", "unfair elections in a non-democracy", "monarchy", "direct democracy"], 1, "Levitsky & Way."),
          q("Bermeo's 2016 article stresses…", ["coups", "gradual executive aggrandizement", "revolutions", "wars"], 1, "Journal of Democracy."),
          q("Dahl's term for real-world democracy is…", ["polyarchy", "anarchy", "oligarchy", "republic"], 0, "1971."),
        ],
        links: [["r-revol", "Rome's Republic eroded through legal-looking steps too."], ["g-pelop", "IR realism, the other half of political science."]],
        refs: ["Dahl, Robert A. Polyarchy: Participation and Opposition. Yale University Press, 1971.", "Levitsky, Steven & Lucan A. Way. Competitive Authoritarianism. Cambridge University Press, 2010.", "Bermeo, Nancy. \"On Democratic Backsliding.\" Journal of Democracy 27, no. 1 (2016): 5–19.", "Levitsky, Steven & Daniel Ziblatt. How Democracies Die. Crown, 2018."],
      },
    ],
  },
  {
    id: "greek", name: "Greek History", c: "#2563EB", on: "#FFFFFF", g: ["#3B82F6", "#1D4ED8"], icon: IC.hist,
    blurb: "From the polis to Hellenism, with the historians' debates.",
    units: [
      {
        id: "g-archaic", title: "Archaic Greece & the Persian Wars", sub: "Polis, colonies, Marathon, Salamis", tier: 1,
        cards: [
          C("Timeline", "Greece was never one state. Hundreds of self-governing city-states (poleis) shared language, gods, and festivals like the Olympics [1].", TL(["c. 800–700 BCE", "Rise of the polis; alphabet adapted from Phoenician"], ["776 BCE", "Traditional date of the first Olympic Games"], ["c. 750–550 BCE", "Colonies from Spain to the Black Sea"], ["508/507 BCE", "Cleisthenes' reforms in Athens"], ["490 BCE", "Marathon"], ["480 BCE", "Thermopylae and Salamis"], ["479 BCE", "Plataea: Persia driven out"]), "Many poleis, one culture."),
          C("Cause & effect", "Why small, poor city-states beat the Persian Empire.", DO("Ionian Revolt (499–494) | Athens aids Greek cities in Asia Minor", "Darius invades (490) | Athenian hoplites win at Marathon", "Themistocles builds a fleet | silver from Laurion mines", "Xerxes invades (480) | Thermopylae delays, Salamis wins at sea", "Plataea (479) | Persian land army defeated", "Delian League (478) | Athens leads, then dominates"), "Victory created the Athenian empire."),
          C("Primary source: Herodotus", "Herodotus of Halicarnassus (c. 484–425 BCE) is called the first historian because he investigated causes, not just events [2]. The word 'history' comes from his Greek 'historia', meaning inquiry. Translation: A. D. Godley (Loeb, 1920); text checked against the Perseus Digital Library edition.", PS("This is the display of the inquiry of Herodotus of Halicarnassus, so that things done by man not be forgotten in time…", "Herodotus, Histories 1.1 (trans. Godley)"), "History begins as inquiry into causes."),
          C("Flashcards", "Spaced review cards.", FC(["Polis", "A self-governing Greek city-state with its surrounding land"], ["490 BCE", "Battle of Marathon"], ["Salamis (480 BCE)", "Greek naval victory that turned back Xerxes"], ["Delian League", "Alliance led by Athens after 478 BCE; became an empire"]), "Dates and terms."),
        ],
        quiz: [
          q("The Greek victory at sea in 480 BCE was…", ["Marathon", "Salamis", "Plataea", "Thermopylae"], 1, "Themistocles' fleet."),
          ord("Put in order", ["First Olympic Games (traditional)", "Cleisthenes' reforms", "Marathon", "Salamis"], "776, 508, 490, 480 BCE."),
          q("Herodotus called his work a 'historia', meaning…", ["chronicle", "inquiry", "poem", "law"], 1, "Investigation."),
        ],
        links: [["g-democ", "The fleet that won Salamis was rowed by poor citizens, which strengthened Athenian democracy."], ["hist-ancient", "Places Greece within the river-valley civilizations that came before it."]],
        refs: ["Hansen, Mogens Herman & Thomas Heine Nielsen, eds. An Inventory of Archaic and Classical Poleis. Oxford University Press, 2004.", "Herodotus. The Histories. Trans. A. D. Godley. Loeb Classical Library, Harvard University Press, 1920."],
      },
      {
        id: "g-democ", title: "Athenian Democracy", sub: "Citizens, lot, assembly, and its limits", tier: 2,
        cards: [
          C("How it worked", "Athens practiced direct democracy: adult male citizens voted in the Assembly, most officials were chosen by lot, and large citizen juries ran the courts [1]. Women, slaves, and resident foreigners (metics) were excluded.", TI(["Ekklesia", "Assembly of all citizens; voted on laws and war"], ["Boule", "Council of 500, chosen by lot, set the agenda"], ["Dikasteria", "Juries of hundreds of citizens"], ["Ostracism", "Vote to exile a citizen for 10 years"], ["Lot (sortition)", "Most offices filled randomly"], ["Strategoi", "10 generals: elected, not chosen by lot"]), "Lot, not elections, was the democratic method."),
          C("Primary source: Aristotle", "Aristotle's Politics (4th c. BCE) analyzed 158 Greek constitutions and classified regimes [2]. Translation: Benjamin Jowett (1885), checked against the MIT Internet Classics Archive text.", PS("…man is by nature a political animal.", "Aristotle, Politics 1.2 (trans. Jowett)"), "For Aristotle, life in a polis completes human nature."),
          C("Historians debate", "How democratic, and how successful, was Athens?", DB(["Moses Finley (1973)", "Ancient democracy shows real mass participation; modern democracies are thinner [3]."], ["Mogens Herman Hansen (1991)", "A detailed institutional reconstruction from inscriptions and speeches [1]."], ["Josiah Ober (2015)", "Democracy plus dispersed knowledge produced unusual economic growth in classical Greece [4]."]), "Participation, institutions, performance."),
          C("Essay practice", "Plan first.", ES("Was Athenian democracy a model or a warning for modern republics?", "Thesis | Both: it showed mass participation was possible but excluded most residents.", "Institutions | Assembly, lot, juries.", "Achievements | Salamis, culture, growth (Ober).", "Limits | Slavery, women excluded, empire over allies.", "Madison's view | Federalist No. 10 and No. 63 prefer representation.", "Conclusion | An inspiration filtered through representative design."), "Model and warning."),
          C("Flashcards", "Spaced review cards.", FC(["Sortition", "Choosing officials by lot"], ["Ekklesia", "The Athenian Assembly"], ["Who could vote in Athens?", "Adult male citizens only"], ["Ostracism", "A vote to exile a citizen for 10 years"]), "Institutions."),
        ],
        quiz: [
          q("Most Athenian officials were chosen by…", ["election", "lot", "inheritance", "the king"], 1, "Generals were the main exception."),
          q("Which group could vote in the Assembly?", ["Metics", "Women", "Adult male citizens", "Slaves"], 2, "A narrow citizen body."),
          fill("Aristotle: man is by nature a ___ animal", ["political"], "Politics, Book 1."),
        ],
        links: [["gov-found", "The Framers studied Athens and Rome, and mostly chose representation over direct democracy."], ["r-republic", "Polybius compared Rome's mixed constitution with Greek democracy."]],
        refs: ["Hansen, Mogens Herman. The Athenian Democracy in the Age of Demosthenes. Blackwell, 1991.", "Aristotle. Politics. Trans. Benjamin Jowett. Oxford: Clarendon Press, 1885.", "Finley, M. I. Democracy Ancient and Modern. Rutgers University Press, 1973.", "Ober, Josiah. The Rise and Fall of Classical Greece. Princeton University Press, 2015."],
      },
      {
        id: "g-phil", title: "Socrates, Plato, Aristotle", sub: "Philosophy in the polis", tier: 2,
        cards: [
          C("Three generations", "Socrates taught Plato, and Plato taught Aristotle. Aristotle in turn tutored the young Alexander [1].", TL(["469 BCE", "Socrates born"], ["399 BCE", "Socrates tried and executed in Athens"], ["c. 387 BCE", "Plato founds the Academy"], ["335 BCE", "Aristotle founds the Lyceum"], ["343 BCE", "Aristotle becomes Alexander's tutor"]), "Teacher to student, for three generations."),
          C("Primary source: Plato's Apology", "Plato's account of Socrates' defense at his trial in 399 BCE. Socrates was charged with impiety and corrupting the young [2]. Translation: Benjamin Jowett (1871), checked against the Project Gutenberg text.", PS("…the unexamined life is not worth living…", "Plato, Apology 38a (trans. Jowett)"), "Philosophy as a way of life."),
          C("Key ideas", "Their core claims.", TI(["Socrates", "Questioning (elenchus); virtue is knowledge"], ["Plato", "Forms; philosopher-kings (Republic)"], ["Aristotle", "Logic, empirical classification, the golden mean"], ["Regimes (Aristotle)", "Rule by one, few, or many, each with a good and a corrupt form"]), "Questioning, ideals, observation."),
          C("Flashcards", "Spaced review cards.", FC(["Socrates' execution", "399 BCE, Athens"], ["Plato's school", "The Academy"], ["Aristotle's school", "The Lyceum"], ["Theory of Forms", "Plato: true reality is unchanging ideal Forms"]), "People and ideas."),
        ],
        quiz: [
          q("Who taught Alexander the Great?", ["Socrates", "Plato", "Aristotle", "Herodotus"], 2, "From 343 BCE."),
          fill("Socrates was executed in ___ BCE", ["399"], "Charged with impiety."),
          q("Plato's ideal ruler is the…", ["tyrant", "philosopher-king", "assembly", "general"], 1, "Republic."),
        ],
        links: [["gov-theory", "Aristotle's classification of regimes is the starting point of comparative politics."], ["g-hellen", "Aristotle tutored Alexander, linking philosophy to the Hellenistic world."]],
        refs: ["Guthrie, W. K. C. A History of Greek Philosophy. 6 vols. Cambridge University Press, 1962–1981.", "Plato. The Dialogues of Plato. Trans. Benjamin Jowett. Oxford: Clarendon Press, 1871."],
      },
      {
        id: "g-pelop", title: "The Peloponnesian War & Thucydides", sub: "Power, fear, and the first analytic history", tier: 3,
        cards: [
          C("Timeline", "Athens and Sparta fought for 27 years, from 431 to 404 BCE [1].", TL(["431 BCE", "War begins"], ["430–426 BCE", "Plague in Athens; Pericles dies 429"], ["421 BCE", "Peace of Nicias"], ["416 BCE", "Melian Dialogue"], ["415–413 BCE", "Sicilian Expedition disaster"], ["404 BCE", "Athens surrenders"]), "27 years of war."),
          C("Thucydides' explanation", "Thucydides separated the 'truest cause' from the stated grievances. He wrote that the growth of Athenian power, and the fear it caused in Sparta, made war inevitable (1.23) [1].", DO("Athenian power grows | Delian League becomes an empire", "Spartan fear | allies like Corinth push for war", "Immediate disputes | Corcyra, Potidaea, the Megarian Decree", "War (431) | Sparta invades Attica"), "Underlying cause vs immediate triggers."),
          C("Historians debate", "Is Thucydides a guide to modern great-power politics?", DB(["Realists (e.g., Kenneth Waltz, 1979)", "Treat Thucydides as the founder of realism: power and fear drive states [2]."], ["Graham Allison (2017)", "The 'Thucydides Trap': rising power vs ruling power, applied to the U.S. and China [3]."], ["Classicists' critique", "Thucydides is a literary artist with Athenian biases; the Megarian Decree and other choices mattered."]), "Theory vs historical specificity."),
          C("Essay practice", "Plan first.", ES("Assess Thucydides' claim that the war was caused by Athenian growth and Spartan fear.", "Thesis | Persuasive as a structural cause, but choices made war happen.", "Structure | The Delian League's tribute and power.", "Triggers | Corcyra, Potidaea, the Megarian Decree.", "Agency | Pericles' strategy; Spartan assembly vote.", "Modern use | Allison's analogy and its limits.", "Conclusion | Structure made war likely; decisions made it real."), "Structure vs agency."),
          C("Worked: reading Thucydides as a historian", "Method for a T3 source analysis [1].", ST("Author: Athenian general, exiled in 424 BCE | access and bias", "Method: claims accuracy and rejects storytelling | 'a possession for all time'", "Speeches: he admits they are reconstructions of what was 'called for' | not transcripts", "Check: inscriptions and archaeology for numbers and dates | corroborate", "Use: strong for politics and strategy, weaker for women and slaves | silences"), "Source criticism."),
          C("Practice: historian's questions", "Reveal one step at a time.", PR(
            ["Medium", "Why is the Melian Dialogue central to realism?", ["Athens: 'the strong do what they can'", "Power over justice"], "Classic statement of power politics [2]"],
            ["Hard", "Critique the 'Thucydides Trap' analogy.", ["Allison: rising vs ruling power [3]", "Critics: cherry-picked cases; Sparta–Athens war had many causes"], "Useful heuristic, weak law"]
          ), "Ancient text, modern theory."),
          C("Flashcards", "Spaced review cards.", FC(["Thucydides 1.23", "Athenian growth and Spartan fear made war inevitable"], ["Melian Dialogue", "'The strong do what they can' realism debate, 416 BCE"], ["Sicilian Expedition", "415–413 BCE Athenian disaster"], ["Thucydides Trap", "Allison's 2017 term for rising-power conflict"]), "Causes and theory."),
        ],
        quiz: [
          q("Thucydides' 'truest cause' was…", ["the Megarian Decree", "Athenian growth and Spartan fear", "the plague", "Persian gold"], 1, "Book 1.23."),
          ord("Put in order", ["War begins", "Peace of Nicias", "Sicilian Expedition", "Athens surrenders"], "431, 421, 415, 404 BCE."),
          q("The 'Thucydides Trap' was coined by…", ["Waltz", "Allison", "Finley", "Gibbon"], 1, "2017 book."),
        ],
        links: [["hist-cold", "Cold War analysts read Thucydides as a model of bipolar rivalry."], ["gov-front", "IR realism and power-transition theory are part of modern political science."]],
        refs: ["Thucydides. History of the Peloponnesian War. Trans. Richard Crawley. London: J. M. Dent, 1874.", "Waltz, Kenneth N. Theory of International Politics. Addison-Wesley, 1979.", "Allison, Graham. Destined for War: Can America and China Escape Thucydides's Trap? Houghton Mifflin Harcourt, 2017."],
      },
      {
        id: "g-hellen", title: "Alexander & the Hellenistic World", sub: "Greek culture from Egypt to India", tier: 3,
        cards: [
          C("Timeline", "Alexander's conquests spread Greek language and cities across the former Persian Empire. His successors (the Diadochi) divided it into kingdoms [1].", TL(["336 BCE", "Alexander becomes king of Macedon"], ["333 BCE", "Issus"], ["331 BCE", "Gaugamela; Alexandria founded c. 331"], ["326 BCE", "Reaches the Indus"], ["323 BCE", "Dies in Babylon"], ["31 BCE", "Actium: Rome absorbs Ptolemaic Egypt (30 BCE)"]), "323 to 31 BCE is the Hellenistic age."),
          C("Connections: Greek to Roman", "Polybius, a Greek hostage in Rome (2nd c. BCE), wrote to explain to Greeks how Rome conquered the Mediterranean [2]. Rome took over Greek art, philosophy (Stoicism), and the Greek-speaking East.", F("Hellenistic kingdoms | Ptolemies, Seleucids, Antigonids", "Roman wars in the East | Macedonia falls 168–146 BCE", "Polybius explains Rome | mixed constitution", "Greco-Roman culture | Greek language of the Eastern Empire", "Byzantium | Greek-speaking Roman Empire until 1453"), "Rome conquered Greece; Greek culture shaped Rome."),
          C("Historians debate", "Was Hellenism cultural fusion or colonial rule?", DB(["J. G. Droysen (1836)", "Coined 'Hellenismus': a fusion of Greek and Eastern cultures that prepared the way for Christianity."], ["Peter Green (1990)", "Stresses exploitation and a Greco-Macedonian elite ruling over native peoples [1]."], ["Recent scholarship", "Uses papyri and local sources to show negotiation and mixing on the ground."]), "Fusion or domination?"),
          C("Worked: Alexander's legacy", "Evaluate a contested figure [1].", ST("Sources: Arrian and Plutarch wrote centuries later | indirect", "Achievement: empire from Greece to India in ~11 years | conquest", "Policy: fusion (Persian dress, mass weddings) or pragmatism? | debate", "Aftermath: successor kingdoms (Ptolemies, Seleucids) | division", "Legacy: Greek koine, Alexandria, cities | cultural spread"), "Separate the man from the myth."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Why did Rome absorb the Hellenistic world?", ["Rivalries among successor kingdoms", "Roman military and alliances, as Polybius described [2]"], "Divided powers fell one by one"],
            ["Hard", "Was Hellenistic culture 'Greek' or hybrid?", ["Greek language and forms", "Egyptian, Persian, Jewish, and Indian interaction"], "Hybrid, with Greek elites on top [1]"]
          ), "Interpretation."),
          C("Essay practice", "Plan first.", ES("Did Alexander intend a 'unity of mankind'?", "Thesis | Probably pragmatic, not idealistic.", "For | Fusion policies, Persian officers.", "Against | Massacres; Macedonian backlash.", "Sources | Late writers shape the image.", "Conclusion | Imperial pragmatism later idealized [1]."), "Weigh sources."),
          C("Flashcards", "Spaced review cards.", FC(["Hellenistic period", "323–31 BCE"], ["Diadochi", "Alexander's successor-generals"], ["Alexandria", "Founded c. 331 BCE; the Library and Museum"], ["Polybius", "Greek historian of Rome's rise; mixed constitution"]), "Dates and names."),
        ],
        quiz: [
          q("Alexander died in…", ["336 BCE", "323 BCE", "146 BCE", "31 BCE"], 1, "In Babylon."),
          q("Who coined the term 'Hellenismus'?", ["Polybius", "Droysen", "Gibbon", "Green"], 1, "In 1836."),
          fill("The battle that ended the Hellenistic era (31 BCE) was ___", ["Actium"], "Octavian over Antony and Cleopatra."),
        ],
        links: [["r-republic", "Polybius used Greek political theory to explain the Roman Republic."], ["a-india", "Alexander reached the Indus; Greco-Bactrian kingdoms and Gandhara art followed."]],
        refs: ["Green, Peter. Alexander to Actium: The Historical Evolution of the Hellenistic Age. University of California Press, 1990.", "Polybius. The Histories. Trans. W. R. Paton. Loeb Classical Library, Harvard University Press, 1922–1927."],
      },
      {
        id: "g-front", title: "Frontiers in Greek History", sub: "Origins, economy, and method", tier: 4,
        cards: [
          C("Open questions", "Research today centers on a few big debates.", TI(["Origins", "How much did Greece owe to Egypt and the Near East?"], ["Economy", "Primitivist (Finley) or growth (Ober, Morris)?"], ["Evidence", "Inscriptions, archaeology, and DNA vs literary texts"], ["Slavery", "How central was slave labor to Athenian democracy?"]), "Texts plus new evidence."),
          C("Historians debate: Black Athena", "A major historiographical controversy of the 1980s–90s.", DB(["Martin Bernal (1987)", "Argued 19th-century racism erased Egyptian and Phoenician influence on Greek culture [1]."], ["Mary Lefkowitz (1996)", "Defended the evidence for a largely Greek origin and criticized Bernal's methods [2]."], ["Current consensus", "Near Eastern influence is real (alphabet, myths, art styles); Bernal's specific claims are mostly rejected."]), "Historiography reveals the historians' own era."),
          C("Historians debate: the ancient economy", "Was the Greek economy 'primitive'?", DB(["M. I. Finley (1973)", "The Ancient Economy: status and politics, not markets, governed economic life [3]."], ["Josiah Ober (2015)", "Classical Greece saw real per-capita growth driven by institutions [4]."]), "Markets vs status."),
          C("Essay practice", "Plan first.", ES("How have modern political concerns shaped the study of ancient Greece?", "Thesis | Each era found its own Greece.", "19th c. | Romantic and racial Hellenism (Bernal's critique).", "Cold War | Athens vs Sparta as democracy vs totalitarianism.", "Economics | Finley vs Ober growth debates.", "Method | Archaeology and epigraphy as correctives.", "Conclusion | Historiography is part of the evidence."), "Historians in context."),
          C("Practice: evaluating debates", "Reveal one step at a time.", PR(
            ["Medium", "What evidence would test Ober's growth thesis?", ["House sizes, coin finds, skeletal heights", "Population estimates"], "Archaeological living standards [4]"],
            ["Hard", "Why did Black Athena spark such conflict?", ["Race, origins, and scholarly authority", "Method disputes over linguistics and dates [1][2]"], "Politics of origins"]
          ), "Evidence for big claims."),
          C("Flashcards", "Spaced review cards.", FC(["Black Athena", "Bernal, 1987: Afroasiatic roots of Greek culture"], ["Not Out of Africa", "Lefkowitz, 1996 rebuttal"], ["The Ancient Economy", "Finley, 1973: primitivist view"], ["Ober's thesis", "Greek democracy fostered economic growth"]), "Debates by author."),
        ],
        quiz: [
          q("Who wrote Black Athena?", ["Lefkowitz", "Bernal", "Finley", "Ober"], 1, "Vol. 1, 1987."),
          q("Finley's view of the ancient economy is called…", ["modernist", "primitivist", "Marxist-only", "monetarist"], 1, "Status over markets."),
          q("Ober (2015) argues classical Greece…", ["had no growth", "grew economically", "was ruled by Persia", "had no slavery"], 1, "The Rise and Fall of Classical Greece."),
        ],
        links: [["af-early", "The Black Athena debate concerns Egypt's place in the story of civilization."], ["biz-front", "The ancient-economy debate uses the tools of institutional economics."]],
        refs: ["Bernal, Martin. Black Athena: The Afroasiatic Roots of Classical Civilization. Vol. 1. Rutgers University Press, 1987.", "Lefkowitz, Mary. Not Out of Africa. Basic Books, 1996.", "Finley, M. I. The Ancient Economy. University of California Press, 1973.", "Ober, Josiah. The Rise and Fall of Classical Greece. Princeton University Press, 2015."],
      },
      { id: "g-ol1", title: "Sparta & Greek Society", sub: "Helots, women, and myth", tier: 2, outline: ["Spartan society and the helots", "Women in Greek poleis", "Greek religion and festivals"] },
    ],
  },
  {
    id: "roman", name: "Roman History", c: "#B91C1C", on: "#FFFFFF", g: ["#DC2626", "#7F1D1D"], icon: IC.hist,
    blurb: "Republic, Empire, and Byzantium, through primary sources and debates.",
    units: [
      {
        id: "hist-ancient", title: "Ancient Foundations", sub: "First civilizations, Greece, Rome",
        cards: [
          C("River valley civilizations", "Rivers meant water, soil, and surplus food. Surplus let people specialize, producing cities, writing, and government.", TL(["c. 3500 BCE", "Sumer: first cities in Mesopotamia"], ["c. 3200 BCE", "Cuneiform writing"], ["c. 3100 BCE", "Egypt unified along the Nile"], ["c. 2600 BCE", "Indus Valley cities flourish"], ["c. 1754 BCE", "Code of Hammurabi [1]"], ["c. 1600 BCE", "Shang dynasty in China"]), "River → surplus → cities → writing and states."),
          C("How surplus built states", "This chain repeated independently in several places.", F("Fertile river valley | water and soil", "Agricultural surplus | more food than farmers need", "Specialization | priests, artisans, soldiers, scribes", "Cities and trade | wealth to manage", "Writing and law | records, taxes, codes", "States and empires | organized power"), "Surplus is the engine."),
          C("Greece & Rome", "Greece gave democracy, philosophy, and citizenship; Rome gave republican government, law, and engineering.", TL(["753 BCE", "Traditional founding of Rome"], ["509 BCE", "Roman Republic"], ["508/507 BCE", "Cleisthenes: Athenian democracy"], ["431–404 BCE", "Peloponnesian War"], ["336–323 BCE", "Alexander the Great"], ["27 BCE", "Augustus: Republic → Empire"], ["476 CE", "Last Western emperor deposed"]), "Athens: direct democracy. Rome: republic."),
          C("Why the West fell", "A long process, not one event. Watch each cause topple the next. The Byzantine East lasted until 1453.", DO("Instability | dozens of emperors in the crisis of 235–284", "Economic strain | taxes, debased coins, inflation", "Overextension | long frontiers, costly armies", "Division | split East and West in 395", "Invasions | Visigoths sack Rome 410; Vandals 455", "476 CE | Odoacer deposes Romulus Augustulus"), "Many causes, one slow decline."),
          // deep:hist-ancient
          C("Key people", "Names that show up on every survey exam.", TI(["Hammurabi", "Babylonian king; law code c. 1754 BCE"], ["Pericles", "Led democratic Athens' golden age, 5th c. BCE"], ["Alexander", "Spread Greek culture to Egypt and India"], ["Julius Caesar", "Crossed the Rubicon 49 BCE; killed 44 BCE"], ["Augustus", "First emperor, 27 BCE; Pax Romana"], ["Constantine", "Legalized Christianity 313; founded Constantinople 330"]), "Connect each name to one change."),
          C("Primary source: Code of Hammurabi", "Context: about 282 laws carved on a basalt stele in Babylon, c. 1754 BCE (translation: L. W. King, 1910). Punishments depended on social rank: the same laws set fines, not maiming, when the victim was a commoner or slave.", PS("If a man put out the eye of another man, his eye shall be put out. If he break another man's bone, his bone shall be broken.", "Code of Hammurabi, laws 196–197"), "Written law made rules public, but not equal."),
          C("Historians debate: why did Rome fall?", "Interpretations have changed a lot.", DB(["Edward Gibbon (1776–89) [2]", "Decline and fall: lost civic virtue, the rise of Christianity, and 'barbarism' weakened Rome."], ["Peter Brown (1971) [3]", "'Late antiquity': less a fall than a transformation into Christian, Byzantine, and Germanic worlds."], ["Bryan Ward-Perkins (2005) [4]", "The archaeology shows a real collapse: fewer coins, worse pottery, smaller cattle, falling living standards."]), "Decline, transformation, or collapse?"),
          C("Essay practice", "Write a thesis and three body points before revealing the model.", ES("To what extent was the fall of the Western Roman Empire caused by internal weakness rather than outside invasion?", "Thesis | Mostly internal: crises weakened Rome so invasions could succeed.", "Political instability | 26 emperors in 235–284; civil wars drained armies.", "Economy | Debased coinage, inflation, heavy taxes.", "Invasions as the trigger | Adrianople 378; sacks of 410 and 455; Odoacer 476.", "Counterpoint | The East survived to 1453, so outside pressure on the West mattered.", "Conclusion | Internal decline made external shocks fatal."), "Thesis + evidence + counterpoint."),
          C("Flashcards", "Flip through these now; they join your spaced review after the unit.", FC(["Sumer", "First cities, in Mesopotamia, c. 3500 BCE; cuneiform writing"], ["Code of Hammurabi", "Babylon c. 1754 BCE; public written law, punishments by social rank"], ["509 BCE", "Roman Republic founded"], ["27 BCE", "Augustus becomes the first Roman emperor"], ["476 CE", "Odoacer deposes the last Western emperor"], ["1453", "Constantinople falls to the Ottomans; end of Byzantium"]), "Dates anchor the story."),
        ],
        quiz: [
          q("Why did early civilizations form in river valleys?", ["Rivers stopped invasions", "Water and soil made food surplus", "Rivers held gold", "Mountains were cold"], 1, "Surplus allowed specialization."),
          ord("Put these in order", ["Code of Hammurabi", "Roman Republic founded", "Augustus becomes emperor", "Western Empire falls"], "c. 1754 BCE, 509 BCE, 27 BCE, 476 CE."),
          fill("The last Western Roman emperor was deposed in ___ CE.", ["476"], "1453 is the fall of the East."),
          q("The Roman Republic models…", ["direct democracy", "representative government", "absolute monarchy", "feudalism"], 1, "Elected representatives."),
        ],
      },
      {
        id: "r-republic", title: "The Roman Republic", sub: "Consuls, Senate, assemblies, and conquest", tier: 1,
        cards: [
          C("Timeline", "Rome grew from a city-state to the ruler of the Mediterranean [1].", TL(["509 BCE", "Republic founded (traditional)"], ["494 BCE", "First secession of the plebs; tribunes"], ["c. 450 BCE", "Twelve Tables"], ["264–146 BCE", "Punic Wars with Carthage"], ["146 BCE", "Carthage and Corinth destroyed"], ["133 BCE", "Tiberius Gracchus killed"]), "Conquest abroad, conflict at home."),
          C("Mixed constitution", "Polybius argued that Rome's stability came from mixing monarchy (consuls), aristocracy (Senate), and democracy (assemblies), each checking the others [2].", TI(["Consuls", "Two, elected yearly: the 'monarchic' element"], ["Senate", "Former magistrates: the 'aristocratic' element"], ["Assemblies", "Citizens voted on laws and elections"], ["Tribunes", "Could veto actions harming plebeians"], ["Cursus honorum", "Ladder of offices"], ["Dictator", "Emergency rule, 6-month limit"]), "Checks and balances, ancient version."),
          C("Flashcards", "Spaced review cards.", FC(["Twelve Tables", "Rome's first written law, c. 450 BCE"], ["Tribune of the plebs", "Office with veto power to protect plebeians"], ["Punic Wars", "264–146 BCE vs Carthage"], ["Mixed constitution", "Polybius: consuls, Senate, assemblies balance power"]), "Institutions."),
        ],
        quiz: [
          q("Polybius' 'monarchic' element in Rome was…", ["the Senate", "the consuls", "the tribunes", "the assemblies"], 1, "Two consuls."),
          ord("Put in order", ["Republic founded", "Twelve Tables", "Punic Wars begin", "Tiberius Gracchus killed"], "509, c. 450, 264, 133 BCE."),
          fill("Rome fought Carthage in the ___ Wars", ["Punic"], "264–146 BCE."),
        ],
        links: [["gov-powers", "The Framers, through Montesquieu and Polybius, borrowed the idea of a mixed, checked government."], ["g-hellen", "Polybius was a Greek writing to explain Rome to Greeks."]],
        refs: ["Beard, Mary. SPQR: A History of Ancient Rome. Profile Books, 2015.", "Polybius. The Histories, Book 6. Trans. W. R. Paton. Loeb Classical Library, Harvard University Press, 1922–1927."],
      },
      {
        id: "r-revol", title: "The Fall of the Republic", sub: "Gracchi to Augustus, 133–27 BCE", tier: 2,
        cards: [
          C("Cause & effect", "A century of political violence ended the Republic [1].", DO("Conquest wealth | land concentrates; small farmers displaced", "Gracchi (133, 121) | land reform; first political killings", "Marius' army reforms | soldiers loyal to generals", "Sulla marches on Rome (88, 82) | dictatorship", "Caesar crosses the Rubicon (49) | civil war; killed 44", "Octavian wins at Actium (31) | Augustus 27 BCE"), "Armies loyal to men, not the state."),
          C("Historians debate", "Why did the Republic fall?", DB(["Ronald Syme (1939)", "The Roman Revolution: an oligarchy of aristocratic factions was replaced by Augustus's own faction [2]."], ["Erich Gruen (1974)", "The Last Generation of the Roman Republic: the Republic was still working; civil war, not decay, destroyed it [3]."], ["Fergus Millar (1998)", "The crowd and assemblies mattered more than Syme allowed; the Republic had a democratic side [4]."]), "Oligarchy, accident, or democracy?"),
          C("Essay practice", "Plan first.", ES("Was the fall of the Roman Republic inevitable after 133 BCE?", "Thesis | Structural strains made it likely, not inevitable.", "Structures | Land, armies, empire's wealth.", "Choices | Caesar, Pompey, the Senate's refusal to compromise.", "Counterpoint (Gruen) | Institutions still functioned in the 60s BCE.", "Augustus | Kept republican forms while ruling alone.", "Conclusion | Contingent collapse on a weak foundation."), "Structure vs contingency."),
          C("Flashcards", "Spaced review cards.", FC(["Rubicon", "Caesar crossed it in 49 BCE, starting civil war"], ["Ides of March", "Caesar killed, March 15, 44 BCE"], ["Syme's thesis", "The Roman Revolution (1939): faction politics"], ["Principate", "Augustus's system: monarchy in republican form"]), "Events and theses."),
        ],
        quiz: [
          q("Who wrote The Roman Revolution (1939)?", ["Gibbon", "Syme", "Gruen", "Beard"], 1, "Ronald Syme."),
          ord("Put in order", ["Tiberius Gracchus killed", "Sulla's dictatorship", "Caesar crosses the Rubicon", "Augustus takes the title"], "133, 82, 49, 27 BCE."),
          q("Gruen argued the Republic…", ["was doomed from 133", "was still functioning before civil war", "was never real", "fell to invasion"], 1, "Last Generation, 1974."),
        ],
        links: [["gov-pres", "Debates over executive power often cite Caesar and Augustus."], ["hist-early", "The Founders' fear of a 'Caesar' shaped the presidency's limits."]],
        refs: ["Beard, Mary. SPQR: A History of Ancient Rome. Profile Books, 2015.", "Syme, Ronald. The Roman Revolution. Oxford: Clarendon Press, 1939.", "Gruen, Erich S. The Last Generation of the Roman Republic. University of California Press, 1974.", "Millar, Fergus. The Crowd in Rome in the Late Republic. University of Michigan Press, 1998."],
      },
      {
        id: "r-empire", title: "Empire & Pax Romana", sub: "Augustus to the crisis of the third century", tier: 2,
        cards: [
          C("Timeline", "About two centuries of relative peace inside the empire [1].", TL(["27 BCE", "Augustus"], ["43 CE", "Conquest of Britain begins"], ["79 CE", "Vesuvius buries Pompeii"], ["117 CE", "Empire at its largest under Trajan"], ["212 CE", "Caracalla grants citizenship to almost all free inhabitants"], ["235–284 CE", "Crisis of the third century"]), "Peace, citizenship, then crisis."),
          C("Primary source: Tacitus", "Tacitus puts this speech in the mouth of Calgacus, a British leader, before a battle in 83 CE. It is the Roman historian imagining an enemy's critique of empire [2]. Translation: Church & Brodribb (1877), checked against the Perseus Digital Library text.", PS("To robbery, slaughter, plunder, they give the lying name of empire; they make a solitude and call it peace.", "Tacitus, Agricola 30 (trans. Church & Brodribb)"), "Romans could critique their own empire."),
          C("Flashcards", "Spaced review cards.", FC(["Pax Romana", "c. 27 BCE–180 CE relative peace"], ["Constitutio Antoniniana", "212 CE: citizenship for nearly all free people"], ["Trajan", "Emperor at the empire's greatest extent, 117 CE"], ["Agricola 30", "'They make a solitude and call it peace'"]), "Peace and its critics."),
        ],
        quiz: [
          fill("Caracalla extended citizenship in ___ CE", ["212"], "Constitutio Antoniniana."),
          q("The Calgacus speech is written by…", ["Calgacus himself", "Tacitus", "Polybius", "Augustus"], 1, "A Roman imagining a critic."),
          q("The crisis of the third century ran from…", ["27 BCE–14 CE", "235–284 CE", "410–476 CE", "1204–1261"], 1, "About 26 emperors."),
        ],
        links: [["hist-ww1", "Modern imperialists cited Rome as a model, and critics cited Tacitus against them."]],
        refs: ["Beard, Mary. SPQR: A History of Ancient Rome. Profile Books, 2015.", "Tacitus. Agricola and Germania. Trans. A. J. Church & W. J. Brodribb. London: Macmillan, 1877."],
      },
      {
        id: "r-late", title: "Late Antiquity & Byzantium", sub: "Constantine to 1453", tier: 3,
        cards: [
          C("Timeline", "The Roman Empire continued in the East for a thousand years after 476 [1].", TL(["313", "Edict of Milan: tolerance for Christians"], ["330", "Constantinople founded"], ["395", "Permanent East–West division"], ["527–565", "Justinian; codifies Roman law"], ["988", "Vladimir of Kiev baptized into Byzantine Orthodoxy"], ["1054", "East–West church schism"], ["1204", "Fourth Crusade sacks Constantinople"], ["1453", "Ottoman conquest"]), "Rome did not end in 476."),
          C("Connections: Roman to Russian", "Kievan Rus' took Orthodox Christianity, the Cyrillic alphabet's Byzantine Greek models, and imperial ideas from Constantinople [2]. After 1453, Muscovite writers called Moscow the 'Third Rome'.", F("Rome | first capital", "Constantinople | 'New Rome', 330–1453", "Conversion of Rus' (988) | Orthodox world", "1453 | Constantinople falls", "Moscow | 'Third Rome' idea, early 1500s", "Tsar | from 'Caesar'"), "An imperial idea traveled to Moscow."),
          C("Historians debate", "Decline or transformation?", DB(["Edward Gibbon (1776–89)", "Byzantium as a long, decadent decline [3]."], ["Peter Brown (1971)", "'Late antiquity' as a creative era of religious and cultural change [4]."], ["Judith Herrin (2007)", "Byzantium shielded Europe and transmitted Greek learning; not merely 'decline' [1]."]), "Recasting a 'decadent' empire."),
          C("Worked: continuity or collapse?", "Apply two frameworks to one region [3][4].", ST("Pick a case: Gaul around 500 CE | the test", "Brown's lens: Christian bishops keep Roman culture | transformation [4]", "Gibbon's lens: barbarians and religion weaken Rome | decline [3]", "Evidence: Latin, law, villas, coins | mixed", "Conclusion: elite culture continues, economy contracts | both partly right"), "Frameworks as tools."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Why did the Eastern Empire outlast the West?", ["Richer cities and taxes", "Defensible capital (Constantinople)", "Shorter, more manageable frontiers"], "Resources and geography [1]"],
            ["Hard", "What does Obolensky mean by a 'Byzantine Commonwealth'?", ["Shared Orthodox culture across Slavic Europe", "Not formal rule"], "Cultural sphere of influence [2]"]
          ), "Explain endurance."),
          C("Essay practice", "Plan first.", ES("Was Late Antiquity a decline or a transformation?", "Thesis | Both, by region and class.", "Decline | Gibbon; Ward-Perkins' archaeology.", "Transformation | Brown's religious culture [4].", "East | Byzantine continuity [1].", "Conclusion | Ask 'for whom?'"), "Historiography."),
          C("Flashcards", "Spaced review cards.", FC(["Corpus Juris Civilis", "Justinian's codification of Roman law"], ["1054", "Great Schism between Rome and Constantinople"], ["988", "Vladimir's baptism; Rus' becomes Orthodox"], ["Third Rome", "Moscow as heir of Rome and Constantinople"]), "Continuity."),
        ],
        quiz: [
          q("Constantinople fell to the Ottomans in…", ["476", "1054", "1204", "1453"], 3, "Mehmed II."),
          q("Which ruler codified Roman law?", ["Constantine", "Justinian", "Augustus", "Vladimir"], 1, "6th century."),
          q("Peter Brown's concept is…", ["decline and fall", "late antiquity", "the Third Rome", "feudalism"], 1, "1971."),
        ],
        links: [["ru-kiev", "Byzantium gave Rus' its faith, its church, and its ideas of rule."], ["ru-mongol", "After 1453, Muscovy claimed the 'Third Rome' inheritance."]],
        refs: ["Herrin, Judith. Byzantium: The Surprising Life of a Medieval Empire. Allen Lane, 2007.", "Obolensky, Dimitri. The Byzantine Commonwealth: Eastern Europe, 500–1453. Weidenfeld & Nicolson, 1971.", "Gibbon, Edward. The History of the Decline and Fall of the Roman Empire. 6 vols. London: Strahan & Cadell, 1776–1789.", "Brown, Peter. The World of Late Antiquity, AD 150–750. Thames & Hudson, 1971."],
      },
      {
        id: "r-front", title: "Frontiers in Roman History", sub: "Climate, disease, economy, collapse", tier: 4,
        cards: [
          C("New evidence", "Science is reshaping Roman history.", TI(["Ice cores", "Lead pollution tracks mining and the economy"], ["Ancient DNA", "Confirms Yersinia pestis in the Justinianic Plague"], ["Climate proxies", "A 'Roman Climate Optimum', then cooling"], ["Skeletons", "Height and health as living-standard data"]), "Natural science meets history."),
          C("Historians debate", "What caused the end of the Western Empire?", DB(["Peter Heather (2005)", "Hunnic pressure pushed Goths into the empire; external shocks were decisive [1]."], ["Bryan Ward-Perkins (2005)", "The archaeology shows a real material collapse [2]."], ["Kyle Harper (2017)", "Climate change and pandemics (Antonine, Cyprian, Justinianic plagues) were central [3]."], ["Keith Hopkins (1978)", "Conquest and slavery transformed the Roman economy and society [4]."]), "Barbarians, collapse, or nature?"),
          C("Essay practice", "Plan first.", ES("How has scientific evidence changed explanations for the fall of Rome?", "Thesis | Science adds environmental causes without replacing political ones.", "Climate | Harper's cooling and drought evidence.", "Disease | aDNA confirms plague.", "Material collapse | Ward-Perkins' pottery and coins.", "Limits | Correlation vs causation; human choices.", "Conclusion | A multi-causal model."), "Evaluate new evidence."),
          C("Worked: using climate data", "How Harper's thesis is built [3].", ST("Proxy data: ice cores, tree rings | climate", "Pathogen DNA from skeletons | plague", "Match to written sources | Antonine Plague, Plague of Justinian", "Model the demographic shock | population", "Critiques: correlation and dating precision | caution"), "New evidence, old question."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "What is Ward-Perkins' main evidence?", ["Pottery quality, roof tiles, coins, cattle size", "Material decline after 400"], "Archaeology of living standards [2]"],
            ["Hard", "How did slavery shape Rome's economy per Hopkins?", ["Conquest brought slaves", "Large estates displaced small farmers"], "Conquest and slave agriculture [4]"]
          ), "Evidence types."),
          C("Flashcards", "Spaced review cards.", FC(["The Fate of Rome", "Kyle Harper, 2017: climate and disease"], ["Ward-Perkins' evidence", "Pottery, coins, cattle size: material decline"], ["Heather's thesis", "Huns and Goths as the external trigger"], ["Justinianic Plague", "541 CE onward; Yersinia pestis"]), "Debates and evidence."),
        ],
        quiz: [
          q("Who stresses climate and pandemics?", ["Heather", "Harper", "Gibbon", "Syme"], 1, "The Fate of Rome."),
          q("Ancient DNA confirmed the Justinianic Plague was…", ["smallpox", "Yersinia pestis", "measles", "malaria"], 1, "Bubonic plague bacterium."),
          q("Ward-Perkins relies mainly on…", ["sermons", "archaeology", "poetry", "law codes"], 1, "Material evidence."),
        ],
        links: [["bio-eco", "Climate and disease ecology are the biological side of the Roman collapse debate."], ["hist-ancient", "Compare with the classic causes of the West's fall."]],
        refs: ["Heather, Peter. The Fall of the Roman Empire: A New History. Macmillan, 2005.", "Ward-Perkins, Bryan. The Fall of Rome and the End of Civilization. Oxford University Press, 2005.", "Harper, Kyle. The Fate of Rome: Climate, Disease, and the End of an Empire. Princeton University Press, 2017.", "Hopkins, Keith. Conquerors and Slaves. Cambridge University Press, 1978."],
      },
      { id: "r-ol1", title: "Roman Law & Society", sub: "Slavery, family, citizenship", tier: 2, outline: ["Roman slavery and manumission", "Family and the paterfamilias", "Law from the Twelve Tables to Justinian"] },
    ],
  },
  {
    id: "asian", name: "Asian History", c: "#DB2777", on: "#FFFFFF", g: ["#EC4899", "#BE185D"], icon: IC.hist,
    blurb: "China, Japan, India, and Southeast Asia, from classical empires to theory.",
    units: [
      {
        id: "a-china", title: "Classical China", sub: "Dynasties, Confucius, and the imperial state", tier: 1,
        cards: [
          C("Timeline", "China's imperial state took shape under the Qin and Han [1].", TL(["c. 1600–1046 BCE", "Shang: oracle bones, earliest Chinese writing"], ["1046–256 BCE", "Zhou; Mandate of Heaven"], ["551–479 BCE", "Confucius (traditional dates)"], ["221 BCE", "Qin unifies China; first emperor"], ["206 BCE–220 CE", "Han dynasty; Silk Road"], ["605", "Sui: civil service exams begin (traditionally dated)"], ["618–907", "Tang dynasty"]), "Unification and bureaucracy."),
          C("Primary source: the Analects", "The Analects are the sayings of Confucius as compiled by his disciples [2]. Translation: James Legge (1861), checked against the Project Gutenberg text.", PS("What you do not want done to yourself, do not do to others.", "Confucius, Analects 15.23 (trans. Legge)"), "Ethics of reciprocity and ritual order."),
          C("Dynastic cycle", "Traditional Chinese historiography explained rise and fall through the Mandate of Heaven.", CY("Virtuous founder | gains Mandate", "Prosperity | strong government", "Corruption & taxes | decline", "Disasters, revolts | Mandate lost", "New dynasty | claims Mandate"), "The ruler's legitimacy depends on good government."),
          C("Flashcards", "Spaced review cards.", FC(["Mandate of Heaven", "Heaven grants rule to virtuous dynasties and withdraws it from bad ones"], ["221 BCE", "Qin unification"], ["Han dynasty", "206 BCE–220 CE; Confucian state, Silk Road"], ["Analects 15.23", "Reciprocity: do not do to others what you would not want"]), "Core terms."),
        ],
        quiz: [
          q("China was first unified by the…", ["Han", "Qin", "Zhou", "Tang"], 1, "221 BCE."),
          q("The Mandate of Heaven explains…", ["trade", "dynastic legitimacy", "Buddhism", "writing"], 1, "Rise and fall of dynasties."),
          fill("The Han dynasty began in ___ BCE", ["206"], "And lasted to 220 CE."),
        ],
        links: [["a-mongol", "The Mongols conquered China and ruled it as the Yuan dynasty (1271–1368)."], ["g-phil", "Confucius and Socrates lived in the same 'Axial Age'."]],
        refs: ["Fairbank, John King & Merle Goldman. China: A New History. 2nd enlarged ed. Harvard University Press, 2006.", "Confucius. The Chinese Classics, Vol. 1: Confucian Analects. Trans. James Legge. London: Trübner, 1861."],
      },
      {
        id: "a-india", title: "Classical India & Southeast Asia", sub: "Maurya, Gupta, and the Indianized states", tier: 1,
        cards: [
          C("Timeline", "South Asia's classical empires and their influence across Southeast Asia [1].", TL(["c. 2600–1900 BCE", "Indus (Harappan) cities"], ["c. 563–483 BCE", "Buddha (traditional dates; debated)"], ["c. 321 BCE", "Chandragupta founds the Maurya Empire"], ["c. 268–232 BCE", "Ashoka; edicts on dhamma"], ["c. 320–550 CE", "Gupta 'classical age'"], ["c. 1113–1150", "Angkor Wat built (Khmer)"]), "Empires and cultural reach."),
          C("Key ideas", "Indian religions and states shaped much of Asia.", TI(["Ashoka", "After the Kalinga war, promoted dhamma through rock edicts"], ["Buddhism", "Spread to Sri Lanka, China, Japan, Southeast Asia"], ["Gupta science", "Decimal place-value system with zero developed in India"], ["Indianized states", "Funan, Srivijaya, Angkor used Sanskrit and Hindu-Buddhist kingship"]), "Ideas traveled by trade, not conquest."),
          C("Historians debate", "How to write early Indian history.", DB(["Colonial historians (e.g., James Mill, 1817)", "Portrayed India as static and despotic."], ["Romila Thapar (2002)", "Early India as dynamic, with social and economic change [1]."], ["Southeast Asianists", "'Indianization' was local choice and adaptation, not colonization."]), "Rejecting the 'unchanging East'."),
          C("Flashcards", "Spaced review cards.", FC(["Ashoka", "Mauryan emperor; edicts promoting dhamma"], ["Gupta Empire", "c. 320–550 CE"], ["Angkor Wat", "Khmer temple, early 12th century"], ["Place-value zero", "Developed in India; reached Europe via Arabic texts"]), "Empires and ideas."),
        ],
        quiz: [
          q("Ashoka ruled the…", ["Gupta", "Maurya", "Mughal", "Khmer"], 1, "3rd century BCE."),
          q("Angkor Wat was built by the…", ["Khmer", "Gupta", "Mongols", "Tang"], 0, "Cambodia."),
          fill("Our 'Arabic' numerals with zero came from ___", ["India"], "Through Arabic scholars."),
        ],
        links: [["al-poly", "Place-value notation from India is the foundation of algebra."], ["g-hellen", "Alexander's invasion and Greco-Bactrian kingdoms linked India to the Greek world."]],
        refs: ["Thapar, Romila. Early India: From the Origins to AD 1300. Allen Lane, 2002.", "Lieberman, Victor. Strange Parallels: Southeast Asia in Global Context, c. 800–1830. Vol. 1. Cambridge University Press, 2003."],
      },
      {
        id: "a-mongol", title: "The Mongol Empire", sub: "Eurasia connected, 1206–1368", tier: 2,
        cards: [
          C("Timeline", "The largest contiguous land empire in history [1].", TL(["1206", "Temüjin proclaimed Chinggis Khan"], ["1219–21", "Khwarazm destroyed"], ["1237–40", "Conquest of the Rus' principalities; Kiev falls 1240"], ["1258", "Baghdad sacked"], ["1260", "Ain Jalut: Mamluks stop the Mongols"], ["1271", "Kublai founds the Yuan dynasty"], ["1368", "Ming expel the Yuan"]), "From Korea to Hungary."),
          C("Connections: Asian to Russian", "The Golden Horde ruled the Rus' lands through tribute for about 240 years, until 1480 [2]. Muscovy rose as the Horde's tax collector.", F("Mongol conquest (1237–40) | Rus' principalities submit", "Golden Horde | tribute, yarlyk patents for princes", "Moscow princes | collect tribute, gain power", "Kulikovo (1380) | first major Rus' victory", "1480 | Ivan III ends tribute"), "The Mongols shaped Muscovite state-building."),
          C("Historians debate", "Destroyers or connectors?", DB(["Older view", "Mongol conquest as catastrophic destruction (Baghdad, Kiev)."], ["Thomas Allsen (2001)", "The Mongols moved experts, goods, and knowledge across Eurasia [3]."], ["'Pax Mongolica'", "Secure trade routes (Marco Polo) but also spread of plague in the 1340s."]), "Both violent and connective."),
          C("Flashcards", "Spaced review cards.", FC(["1206", "Chinggis Khan proclaimed"], ["Golden Horde", "Mongol khanate ruling the Rus' lands"], ["Ain Jalut (1260)", "Mamluk victory over the Mongols"], ["Yuan dynasty", "Mongol rule in China, 1271–1368"]), "Dates and khanates."),
        ],
        quiz: [
          q("Who stopped the Mongols at Ain Jalut?", ["Rus'", "Mamluks", "Song", "Byzantines"], 1, "1260."),
          q("Kiev fell to the Mongols in…", ["988", "1240", "1380", "1480"], 1, "Batu's campaign."),
          fill("The Mongol dynasty in China was the ___", ["Yuan"], "1271–1368."),
        ],
        links: [["ru-mongol", "Muscovy grew under the Golden Horde."], ["a-china", "The Yuan were one dynasty in China's long dynastic cycle."]],
        refs: ["Weatherford, Jack. Genghis Khan and the Making of the Modern World. Crown, 2004.", "Halperin, Charles J. Russia and the Golden Horde. Indiana University Press, 1985.", "Allsen, Thomas T. Culture and Conquest in Mongol Eurasia. Cambridge University Press, 2001."],
      },
      {
        id: "a-modern", title: "Modern East Asia", sub: "Opium Wars, Meiji, war, and revolution", tier: 2,
        cards: [
          C("Timeline", "Western imperialism provoked very different responses [1][2].", TL(["1839–42", "First Opium War; Treaty of Nanjing"], ["1850–64", "Taiping Rebellion"], ["1853", "Perry's ships reach Japan"], ["1868", "Meiji Restoration"], ["1894–95", "Sino-Japanese War"], ["1911", "Qing dynasty falls"], ["1937–45", "Japan's war in China"], ["1949", "People's Republic of China"], ["1945–54", "Vietnam's war for independence from France"]), "Imperialism, reform, revolution."),
          C("Compare responses", "Why did Japan industrialize fast while Qing China struggled?", SP(["Japan (Meiji)", ["New elite abolished feudal domains", "Borrowed Western institutions selectively", "Conscript army, railways, schools", "Became an imperial power itself"]], ["Qing China", ["Huge, rebellion-torn empire", "Self-Strengthening limited to arms", "Unequal treaties, indemnities", "Dynasty fell in 1911"]]), "State capacity and elite unity."),
          C("Historians debate", "How to explain Asia's modern path.", DB(["Fairbank's 'impact-response' (1950s)", "China changed mainly in response to the West."], ["Paul Cohen (1984)", "'China-centered' history: internal dynamics mattered most."], ["John Dower (1999)", "Postwar Japan's democracy was co-created by Americans and Japanese [3]."]), "Western impact vs internal drivers."),
          C("Flashcards", "Spaced review cards.", FC(["Treaty of Nanjing", "1842; Hong Kong ceded, treaty ports"], ["Meiji Restoration", "1868; Japan's rapid modernization"], ["Taiping Rebellion", "1850–64; one of history's deadliest civil wars"], ["1949", "Founding of the People's Republic of China"]), "Turning points."),
        ],
        quiz: [
          q("The Meiji Restoration was in…", ["1842", "1853", "1868", "1911"], 2, "Japan."),
          q("Paul Cohen urged a…", ["Western-impact view", "China-centered history", "Marxist-only view", "Japan-first view"], 1, "Discovering History in China, 1984."),
          ord("Put in order", ["First Opium War", "Meiji Restoration", "Qing falls", "PRC founded"], "1839, 1868, 1911, 1949."),
        ],
        links: [["hist-ww2", "Japan's war in China and the Pacific was half of World War II."], ["hist-cold", "Korea and Vietnam were Cold War battlegrounds."]],
        refs: ["Spence, Jonathan D. The Search for Modern China. W. W. Norton, 1990.", "Jansen, Marius B. The Making of Modern Japan. Harvard University Press, 2000.", "Dower, John W. Embracing Defeat: Japan in the Wake of World War II. W. W. Norton, 1999."],
      },
      {
        id: "a-diverg", title: "The Great Divergence", sub: "Why Europe, not China, industrialized first", tier: 3,
        cards: [
          C("The question", "Around 1750, the Yangzi Delta and England had similar living standards by many measures. Why did industrialization start in Britain [1]?", F("Similar 'core' regions c. 1750 | markets, commerce", "Ecological limits | land, fuel, fiber", "Britain's advantages | coal near cities; New World land and slavery", "Industrialization | steam, cotton", "Divergence | after c. 1800"), "Late and contingent divergence."),
          C("Historians debate", "One of the biggest debates in global history.", DB(["Kenneth Pomeranz (2000)", "Coal and colonies (with Atlantic slavery) let Britain escape ecological limits [1]."], ["Joseph Needham (1954)", "Why didn't China's early science lead to a scientific revolution? (the 'Needham question') [2]."], ["Robert Allen (2009)", "High wages and cheap energy made labor-saving machines profitable in Britain [3]."], ["Joel Mokyr (2016)", "A 'culture of growth' and the Industrial Enlightenment in Europe [4]."]), "Resources, prices, or culture?"),
          C("Essay practice", "Plan first.", ES("Evaluate Pomeranz's explanation of the Great Divergence.", "Thesis | Strong on resources, weaker on institutions and knowledge.", "Evidence for | Coal, Atlantic land, slavery's cotton.", "Allen | Prices: high wages, cheap coal.", "Mokyr | Culture and knowledge.", "Data critiques | Wage and output comparisons (Broadberry and others).", "Conclusion | Combine material and cultural factors."), "Weigh rival models."),
          C("Worked: comparing living standards", "Allen's real-wage method [3].", ST("Collect nominal wages for laborers | London, Beijing, Delhi", "Price a consumption basket | grain, cloth, fuel", "Real wage = wage ÷ basket cost | welfare ratio", "Compare over time | 1500–1850", "Finding: high British wages and cheap coal favored labor-saving machines | induced innovation"), "Numbers behind the debate."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Pomeranz's two 'windfalls' for Britain?", ["Coal near industry", "New World land and resources"], "Coal and colonies [1]"],
            ["Hard", "What is the 'Needham question'?", ["Why didn't science and industrialization arise first in China?", "Despite early technical lead [2]"], "Why not China?"]
          ), "Key claims."),
          C("Flashcards", "Spaced review cards.", FC(["The Great Divergence", "Pomeranz, 2000"], ["Needham question", "Why no scientific revolution in China?"], ["Allen's high-wage thesis", "Expensive labor plus cheap coal led to machines"], ["Mokyr", "A Culture of Growth, 2016"]), "Authors and theses."),
        ],
        quiz: [
          q("Pomeranz emphasizes…", ["Confucian culture", "coal and colonies", "climate only", "religion"], 1, "Ecological relief."),
          q("Allen's explanation is mainly about…", ["relative prices", "religion", "war", "climate"], 0, "Wages and energy."),
          q("The 'Needham question' concerns…", ["Chinese science", "Mongol trade", "Indian textiles", "Japanese guns"], 0, "Science and Civilisation in China."),
        ],
        links: [["hist-ind", "The British side of the same story."], ["af-slave", "Pomeranz links British growth to Atlantic slavery."]],
        refs: ["Pomeranz, Kenneth. The Great Divergence: China, Europe, and the Making of the Modern World Economy. Princeton University Press, 2000.", "Needham, Joseph. Science and Civilisation in China, Vol. 1. Cambridge University Press, 1954.", "Allen, Robert C. The British Industrial Revolution in Global Perspective. Cambridge University Press, 2009.", "Mokyr, Joel. A Culture of Growth: The Origins of the Modern Economy. Princeton University Press, 2016."],
      },
      {
        id: "a-front", title: "Frontiers in Asian History", sub: "Orientalism, subaltern studies, Zomia", tier: 4,
        cards: [
          C("Theory debates", "Three theoretical interventions that reshaped the field.", DB(["Edward Said (1978)", "Orientalism: Western scholarship built an image of the 'East' that served imperial power [1]."], ["Subaltern Studies (Ranajit Guha, 1982–)", "History of colonial India from below, beyond elite nationalists [2]."], ["James C. Scott (2009)", "The Art of Not Being Governed: upland Southeast Asian peoples ('Zomia') deliberately evaded states [3]."], ["Benedict Anderson (1983)", "Nations as 'imagined communities', using Southeast Asian cases [4]."]), "Who writes history, and from where?"),
          C("Research frontiers", "Active questions today.", TI(["Inter-Asian connections", "Indian Ocean networks before Europe"], ["Environmental history", "Monsoons, rivers, the Little Ice Age in China"], ["Digital archives", "Qing records and Japanese colonial files"], ["Postcolonial nationalism", "How states write official histories"]), "Connections and archives."),
          C("Essay practice", "Plan first.", ES("Has postcolonial theory improved or distorted the study of Asian history?", "Thesis | Improved by exposing bias, with risks of new overgeneralization.", "Said | Exposed imperial knowledge.", "Subaltern Studies | Recovered non-elite agency.", "Critiques | Essentializing the 'West'; neglect of Asian empires.", "Scott/Anderson | Theory grounded in Southeast Asian evidence.", "Conclusion | Indispensable but debated."), "Evaluate theory with evidence."),
          C("Worked: subaltern method", "Reading archives against the grain [2].", ST("Colonial archive written by officials | bias", "Look for peasant voices in court records, rumors | traces", "Ask what the record omits | silences", "Reconstruct agency | rebellion as politics", "Limits: can the subaltern 'speak'? | Spivak's challenge"), "Method from the margins."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Anderson's definition of a nation?", ["Imagined political community", "Print capitalism spreads it"], "Imagined community [4]"],
            ["Hard", "Scott's 'Zomia' argument?", ["Highland peoples fled states", "Statelessness as a choice"], "The art of not being governed [3]"]
          ), "Concepts."),
          C("Flashcards", "Spaced review cards.", FC(["Orientalism", "Said, 1978"], ["Subaltern Studies", "Ranajit Guha and collaborators, from 1982"], ["Zomia", "Upland Southeast Asian zone beyond states (Scott)"], ["Imagined Communities", "Anderson, 1983"]), "Theorists."),
        ],
        quiz: [
          q("Orientalism (1978) was written by…", ["Anderson", "Said", "Scott", "Guha"], 1, "Edward Said."),
          q("'Zomia' refers to…", ["a Japanese clan", "upland Southeast Asia beyond states", "Indian caste", "a Mongol khanate"], 1, "James C. Scott."),
          q("Imagined Communities is about…", ["nationalism", "trade", "religion", "climate"], 0, "Benedict Anderson."),
        ],
        links: [["af-front", "African studies faces the same question of who writes history and from where."], ["gov-front", "Anderson's theory of nationalism is central to comparative politics."]],
        refs: ["Said, Edward W. Orientalism. Pantheon Books, 1978.", "Guha, Ranajit, ed. Subaltern Studies I. Oxford University Press, 1982.", "Scott, James C. The Art of Not Being Governed. Yale University Press, 2009.", "Anderson, Benedict. Imagined Communities. Verso, 1983."],
      },
      { id: "a-ol1", title: "Islamic & Mughal South Asia", sub: "Delhi Sultanate to the British Raj", tier: 2, outline: ["Delhi Sultanate", "Mughal Empire (1526–1857)", "1857 rebellion and the Raj"] },
    ],
  },
  {
    id: "russian", name: "Russian History", c: "#4F46E5", on: "#FFFFFF", g: ["#6366F1", "#312E81"], icon: IC.hist,
    blurb: "From Kievan Rus' to the post-Soviet era.",
    units: [
      {
        id: "ru-kiev", title: "Kievan Rus' & Byzantium", sub: "Origins, conversion, and Orthodoxy, 862–1240", tier: 1,
        cards: [
          C("Timeline", "The first East Slavic state centered on Kiev [1].", TL(["862", "Rurik invited to Novgorod (Primary Chronicle, traditional)"], ["882", "Oleg takes Kiev"], ["988", "Vladimir converts to Orthodox Christianity"], ["1019–54", "Yaroslav the Wise; Russkaya Pravda law code"], ["1054", "Christian schism; Rus' follows Constantinople"], ["1240", "Mongols sack Kiev"]), "Norse origins, Byzantine faith."),
          C("Connections: Byzantine to Rus'", "Conversion made Rus' part of the Orthodox 'Byzantine Commonwealth' [2].", TI(["Religion", "Orthodox Christianity, Church Slavonic liturgy"], ["Writing", "Cyrillic, from Byzantine missionaries' tradition"], ["Art", "Icons, domed churches (St. Sophia, Kiev)"], ["Politics", "Later, tsar from 'Caesar'"]), "Byzantium's longest-lasting legacy."),
          C("Historians debate: the Normanist controversy", "Who founded Rus'?", DB(["Normanists (18th c. onward)", "Scandinavian Varangians founded the state, as the Primary Chronicle says."], ["Anti-Normanists (esp. Soviet historians)", "Slavs built their own state; the Norse role was exaggerated."], ["Current view", "Scandinavian elites merged with Slavic and Finnic populations; archaeology supports a mixed origin."]), "National pride shaped scholarship."),
          C("Flashcards", "Spaced review cards.", FC(["988", "Vladimir's conversion of Rus'"], ["Varangians", "Norse traders and warriors in Rus'"], ["Russkaya Pravda", "Early Rus' law code"], ["Normanist controversy", "Debate over Scandinavian origins of Rus'"]), "Origins."),
        ],
        quiz: [
          q("Rus' adopted Christianity from…", ["Rome", "Constantinople", "Baghdad", "Sweden"], 1, "988."),
          q("The Normanist debate concerns…", ["the Mongols", "Scandinavian origins of Rus'", "Peter the Great", "1917"], 1, "Founding of the state."),
          fill("Kiev was sacked by the Mongols in ___", ["1240"], "Batu's campaign."),
        ],
        links: [["r-late", "Constantinople was the source of Rus' religion and political ideas."], ["a-mongol", "The Mongol conquest ended Kievan Rus'."]],
        refs: ["Riasanovsky, Nicholas V. A History of Russia. Oxford University Press, 1963.", "Obolensky, Dimitri. The Byzantine Commonwealth: Eastern Europe, 500–1453. Weidenfeld & Nicolson, 1971."],
      },
      {
        id: "ru-mongol", title: "Mongol Rule & the Rise of Moscow", sub: "Golden Horde, Third Rome, Ivan IV", tier: 2,
        cards: [
          C("Timeline", "Moscow grew from a minor town into the center of a new state [1].", TL(["1237–40", "Mongol conquest"], ["1327–40", "Ivan I 'Kalita' collects tribute for the Horde"], ["1380", "Kulikovo"], ["1453", "Constantinople falls"], ["1480", "Standoff on the Ugra River ends tribute"], ["1547", "Ivan IV crowned tsar"], ["1598–1613", "Time of Troubles; Romanovs from 1613"]), "From tributary to tsardom."),
          C("The 'Third Rome'", "In letters attributed to the monk Philotheus of Pskov (early 1500s), Moscow is described as the third and final Rome after Rome and Constantinople [2]. Poe shows it was a monk's warning that won wide fame only when 19th-century writers recast it as imperial destiny [2].", F("Rome | fell to heresy (Orthodox view)", "Constantinople | fell in 1453", "Moscow | the 'Third Rome'", "Tsar | protector of Orthodoxy"), "A religious idea became a political one."),
          C("Historians debate", "How much did the Mongols shape Russia?", DB(["Charles Halperin (1985)", "The Horde's influence was real but Russian sources downplayed it, the 'ideology of silence' [3]."], ["Donald Ostrowski (1998)", "Muscovy borrowed key institutions from the Mongols, such as tribute and post systems [4]."], ["Older Russian nationalist view", "The 'Tatar Yoke' only held Russia back."]), "Influence vs 'yoke'."),
          C("Flashcards", "Spaced review cards.", FC(["Ivan Kalita", "Moscow prince who collected tribute for the Horde"], ["1480", "Ugra River: end of Horde tribute"], ["Third Rome", "Moscow as heir of Rome and Constantinople"], ["Time of Troubles", "1598–1613 crisis; Romanovs from 1613"]), "Key terms."),
        ],
        quiz: [
          q("Who argued Muscovy borrowed Mongol institutions?", ["Ostrowski", "Pipes", "Gibbon", "Kotkin"], 0, "Muscovy and the Mongols, 1998."),
          q("Ivan IV was crowned tsar in…", ["1380", "1480", "1547", "1613"], 2, "First crowned tsar."),
          ord("Put in order", ["Mongol conquest", "Kulikovo", "Fall of Constantinople", "Ivan IV crowned"], "1240, 1380, 1453, 1547."),
        ],
        links: [["a-mongol", "Same Golden Horde, seen from the Mongol side."], ["r-late", "The 'Third Rome' claimed the inheritance of Constantinople."]],
        refs: ["Riasanovsky, Nicholas V. A History of Russia. Oxford University Press, 1963.", "Poe, Marshall. \"Moscow, the Third Rome: The Origins and Transformations of a 'Pivotal Moment'.\" Jahrbücher für Geschichte Osteuropas 49, no. 3 (2001): 412–429.", "Halperin, Charles J. Russia and the Golden Horde. Indiana University Press, 1985.", "Ostrowski, Donald. Muscovy and the Mongols. Cambridge University Press, 1998."],
      },
      {
        id: "ru-imperial", title: "Imperial Russia", sub: "Peter the Great to Emancipation, 1682–1881", tier: 1,
        cards: [
          C("Timeline", "Modernization from above, plus serfdom [1].", TL(["1682–1725", "Peter the Great"], ["1703", "St. Petersburg founded"], ["1721", "Russia proclaimed an empire"], ["1762–96", "Catherine the Great"], ["1812", "Napoleon's invasion fails"], ["1825", "Decembrist revolt"], ["1853–56", "Crimean War defeat"], ["1861", "Emancipation of the serfs"], ["1881", "Alexander II assassinated"]), "Reform from above, revolt from below."),
          C("Cause & effect: Emancipation", "Defeat exposed backwardness [2].", DO("Crimean War defeat | outdated army, no railways", "Serfdom seen as obstacle | about 23 million privately owned serfs", "Emancipation (1861) | serfs freed, pay redemption", "Great Reforms | zemstvos, courts, army", "Disappointment | land hunger, radicalism", "Assassination (1881) | reaction"), "Reform without political freedom."),
          C("Flashcards", "Spaced review cards.", FC(["Peter the Great", "Westernizing tsar; St. Petersburg"], ["1861", "Emancipation of the serfs"], ["Decembrists", "1825 officers' revolt for a constitution"], ["Zemstvo", "Local self-government body after 1864"]), "Reforms."),
        ],
        quiz: [
          q("St. Petersburg was founded in…", ["1547", "1703", "1812", "1861"], 1, "By Peter."),
          q("What defeat pushed Alexander II to reform?", ["1812", "Crimean War", "Russo-Japanese War", "WWI"], 1, "1853–56."),
          fill("Serfs were emancipated in ___", ["1861"], "Same era as U.S. emancipation."),
        ],
        links: [["hist-civil", "Russia freed its serfs in 1861; the U.S. abolished slavery in 1865. Compare the two."], ["hist-ind", "Russia's late industrialization was a response to Western industrial power."]],
        refs: ["Hughes, Lindsey. Russia in the Age of Peter the Great. Yale University Press, 1998.", "Kolchin, Peter. Unfree Labor: American Slavery and Russian Serfdom. Harvard University Press, 1987."],
      },
      {
        id: "ru-rev", title: "Revolutions of 1917", sub: "From tsar to Bolsheviks, 1905–1921", tier: 2,
        cards: [
          C("Timeline", "Two revolutions in one year (Old Style dates in parentheses where relevant) [1].", TL(["1905", "Bloody Sunday; revolution; October Manifesto"], ["1914", "War with Germany"], ["Mar 1917 (Feb O.S.)", "February Revolution; Nicholas II abdicates"], ["Nov 1917 (Oct O.S.)", "Bolsheviks seize power"], ["Mar 1918", "Treaty of Brest-Litovsk"], ["1918–21", "Civil War; War Communism"], ["1922", "USSR formed"]), "War broke the old regime."),
          C("Historians debate", "Coup or popular revolution?", DB(["Richard Pipes (1990)", "A conspiratorial seizure of power by a minority party [1]."], ["Sheila Fitzpatrick (1982)", "Revisionist social history: workers and soldiers radicalized from below [2]."], ["Orlando Figes (1996)", "A 'people's tragedy': popular revolution hijacked by violence [3]."]), "Top-down vs bottom-up."),
          C("Essay practice", "Plan first.", ES("Why did the Bolsheviks, a small party in early 1917, take and hold power?", "Thesis | War, a weak Provisional Government, and Bolshevik organization.", "War | Defeats, desertion, food crisis.", "Dual power | Provisional Government vs Soviets.", "Bolshevik slogans | 'Peace, Land, Bread'.", "Civil War | Red Army, terror, White divisions.", "Conclusion | Opportunity plus ruthlessness."), "Causes of success."),
          C("Flashcards", "Spaced review cards.", FC(["Bloody Sunday", "January 1905 massacre of petitioners"], ["Dual power", "Provisional Government and Petrograd Soviet, 1917"], ["Brest-Litovsk", "March 1918 peace with Germany"], ["War Communism", "1918–21 requisition economy"]), "Terms."),
        ],
        quiz: [
          q("Pipes saw October 1917 mainly as…", ["a mass uprising", "a coup", "a peasant revolt", "a German plot only"], 1, "The Russian Revolution, 1990."),
          ord("Put in order", ["Bloody Sunday", "February Revolution", "Bolshevik seizure", "USSR formed"], "1905, 1917, 1917, 1922."),
          q("Fitzpatrick's approach is…", ["totalitarian model", "social history from below", "great-man", "economic determinism"], 1, "Revisionist."),
        ],
        links: [["hist-ww1", "World War I destroyed the tsarist regime."], ["ru-stalin", "The Civil War state led to Stalinism."]],
        refs: ["Pipes, Richard. The Russian Revolution. Alfred A. Knopf, 1990.", "Fitzpatrick, Sheila. The Russian Revolution. Oxford University Press, 1982.", "Figes, Orlando. A People's Tragedy: The Russian Revolution, 1891–1924. Jonathan Cape, 1996."],
      },
      {
        id: "ru-stalin", title: "Stalinism", sub: "Industrialization, terror, and the historians", tier: 3,
        cards: [
          C("Timeline", "Revolution from above [1].", TL(["1928", "First Five-Year Plan"], ["1929–33", "Forced collectivization"], ["1932–33", "Famine, including the Holodomor in Ukraine"], ["1936–38", "Great Terror; show trials"], ["1939", "Nazi-Soviet Pact"], ["1941–45", "War with Germany; enormous Soviet losses"], ["1953", "Stalin dies"]), "Industrial power at catastrophic cost."),
          C("Historians debate", "One of the sharpest debates in modern history.", DB(["Robert Conquest (1968)", "The Great Terror: a top-down, Stalin-directed totalitarian terror [2]."], ["J. Arch Getty (1985)", "Revisionist: chaos, local conflicts, and center-periphery tensions drove the purges [3]."], ["Stephen Kotkin (1995)", "'Speaking Bolshevik': Stalinism as a civilization people lived inside and helped make [4]."], ["Archival era (after 1991)", "Opened archives confirmed both central orders and local initiative."]), "Totalitarian, revisionist, post-revisionist."),
          C("Essay practice", "Plan first.", ES("To what extent was the Great Terror directed by Stalin personally?", "Thesis | Directed from the top, but amplified by local dynamics.", "Central orders | NKVD Order No. 00447 quotas (1937).", "Stalin's role | Signed execution lists.", "Local dynamics | Denunciations, settling scores (Getty).", "Archives | Support a combined model.", "Conclusion | Top-down initiation, bottom-up escalation."), "Weigh agency."),
          C("Worked: counting the victims", "How archives changed the numbers [2][3].", ST("Before 1991: estimates from emigrés and demography | wide ranges", "After 1991: NKVD archives opened | records", "Great Terror 1937–38: ~680 000 executions recorded | archival", "Famine 1932–33: millions dead | demographic estimates", "Debates: what records miss | deaths in transit and camps"), "Archives narrow but don't close debates."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Conquest vs Getty on the purges?", ["Conquest: top-down terror directed by Stalin [2]", "Getty: chaos and local dynamics [3]"], "Intent vs structure"],
            ["Hard", "What does 'Stalinism as a civilization' mean?", ["Everyday life in Magnitogorsk", "People 'spoke Bolshevik' to survive"], "Ideology lived socially [4]"]
          ), "Historians' positions."),
          C("Flashcards", "Spaced review cards.", FC(["Five-Year Plan", "From 1928; forced industrialization"], ["Collectivization", "Peasant farms forced into collectives, 1929–33"], ["Holodomor", "1932–33 famine in Ukraine"], ["Order No. 00447", "1937 NKVD order setting quotas for arrests and executions"]), "Policies."),
        ],
        quiz: [
          q("The Great Terror peaked in…", ["1921–22", "1936–38", "1945–47", "1953–56"], 1, "Show trials."),
          q("Getty's 1985 view is…", ["totalitarian", "revisionist", "Marxist-Leninist", "Normanist"], 1, "Origins of the Great Purges."),
          q("Kotkin's Magnetic Mountain studies…", ["Moscow trials", "Magnitogorsk as Stalinist civilization", "the Red Army", "Ukraine famine"], 1, "1995."),
        ],
        links: [["hist-cold", "Stalin's USSR became the Cold War adversary."], ["gov-front", "Totalitarianism theory remains a political-science debate."]],
        refs: ["Kotkin, Stephen. Stalin, Vol. 1: Paradoxes of Power, 1878–1928. Penguin Press, 2014.", "Conquest, Robert. The Great Terror. Macmillan, 1968.", "Getty, J. Arch. Origins of the Great Purges. Cambridge University Press, 1985.", "Kotkin, Stephen. Magnetic Mountain: Stalinism as a Civilization. University of California Press, 1995."],
      },
      {
        id: "hist-cold", title: "The Cold War", sub: "1947–1991",
        cards: [
          C("Timeline", "Superpower rivalry without direct war.", TL(["1947", "Truman Doctrine; Marshall Plan"], ["1948–49", "Berlin Airlift"], ["1949", "NATO; Soviet A-bomb; China's revolution"], ["1950–53", "Korean War"], ["1957", "Sputnik"], ["1962", "Cuban Missile Crisis"], ["1964–73", "Major U.S. war in Vietnam"], ["1972", "Nixon in China; SALT I"], ["1989", "Berlin Wall falls"], ["1991", "USSR dissolves"]), "Containment from 1947 to 1991."),
          C("Containment in action", "The U.S. strategy was to stop Soviet expansion, not roll it back.", TI(["Economic", "Marshall Plan rebuilt Western Europe"], ["Military", "NATO 1949; Korea; Vietnam"], ["Nuclear", "Deterrence, arms race, MAD"], ["Home front", "Red Scare; McCarthyism"], ["Space", "Sputnik → NASA → Moon 1969"], ["Détente", "1970s arms control"]), "Contain, deter, compete."),
          C("Primary source", "President Harry Truman asked Congress for aid to Greece and Turkey on March 12, 1947; the speech became the Truman Doctrine.", PS("I believe that it must be the policy of the United States to support free peoples who are resisting attempted subjugation by armed minorities or by outside pressures.", "Harry S. Truman, address to Congress, 1947"), "A global commitment to containment."),
          C("Historians debate", "Who started the Cold War?", DB(["Orthodox (1940s–50s)", "Soviet expansion forced a U.S. response."], ["Revisionist (William Appleman Williams [1], 1959)", "U.S. economic expansion and its push for open markets provoked Moscow."], ["Post-revisionist (John Lewis Gaddis [2])", "Shared misperception; after Soviet archives opened, Gaddis (1997) put more weight on Stalin."]), "Blame has shifted with the evidence."),
          C("Essay practice", "Plan before you reveal.", ES("Why did the Cold War end peacefully in 1989–1991?", "Thesis | Soviet economic decline plus Gorbachev's reforms, with Western pressure.", "Economy | Stagnation, oil prices, Afghanistan costs.", "Gorbachev | Glasnost, perestroika; refused to use force in Eastern Europe.", "Western pressure | Reagan buildup, then INF Treaty 1987.", "People power | Solidarity in Poland; crowds in Berlin, 1989.", "Conclusion | Internal causes decisive; diplomacy kept it peaceful."), "Internal vs external causes."),
          C("Flashcards", "Spaced review cards.", FC(["Containment", "George Kennan's strategy to stop Soviet expansion"], ["Marshall Plan", "1948–52 U.S. aid to rebuild Europe"], ["Cuban Missile Crisis", "Oct 1962; 13 days; Soviet missiles removed"], ["Gulf of Tonkin Resolution", "1964; expanded U.S. war in Vietnam"], ["Glasnost & perestroika", "Gorbachev's openness and restructuring"]), "Policies and crises."),
        ],
        quiz: [
          q("The Marshall Plan was…", ["a military alliance", "economic aid to Europe", "a nuclear treaty", "a Soviet plan"], 1, "About $13 billion."),
          ord("Put in order", ["Berlin Airlift", "Cuban Missile Crisis", "Nixon visits China", "Berlin Wall falls"], "1948, 1962, 1972, 1989."),
          q("Revisionist historians emphasized…", ["Soviet aggression", "U.S. economic expansion", "nuclear accidents", "British policy"], 1, "Williams, 1959."),
          fill("The USSR dissolved in ___", ["1991"], "December 1991."),
        ],
      },
      {
        id: "ru-front", title: "Frontiers: Soviet Collapse & After", sub: "1985–present debates", tier: 4,
        cards: [
          C("Timeline", "The end of the USSR and its afterlife [1].", TL(["1985", "Gorbachev; glasnost and perestroika"], ["1989", "Eastern European revolutions"], ["Aug 1991", "Failed hard-line coup"], ["Dec 1991", "USSR dissolves into 15 states"], ["1990s", "Shock therapy; economic collapse"], ["2000", "Putin becomes president"], ["2014", "Crimea annexed"], ["2022", "Full-scale invasion of Ukraine"]), "Collapse, then authoritarian revival."),
          C("Historians debate", "Why did the USSR collapse?", DB(["Stephen Kotkin (2001)", "Armageddon Averted: the system was bankrupt; the elite let it go [2]."], ["Serhii Plokhy (2014)", "The Last Empire: nationalism in the republics, especially Ukraine, ended the Union [1]."], ["Economic explanations", "Oil-price collapse and failed reforms (e.g., Yegor Gaidar, Collapse of an Empire, 2007) [3]."]), "Economy, elites, or nations?"),
          C("Essay practice", "Plan first.", ES("Was the Soviet collapse caused more by economic failure or by nationalism?", "Thesis | Economic failure opened the door; nationalism pushed the Union through it.", "Economy | Stagnation, oil, perestroika's failures.", "Nationalism | Baltic and Ukrainian independence votes (Dec 1991).", "Elites | Coup failure; Yeltsin.", "Legacy | Debates over Russian revisionism today.", "Conclusion | Interaction, not one cause."), "Weigh causes."),
          C("Worked: why did the USSR collapse?", "Weigh causes [1][2][3].", ST("Economic: falling oil prices, grain imports | Gaidar [3]", "Political: Gorbachev's reforms unleashed nationalism | Plokhy [1]", "Elite: Soviet elites cashed in rather than fought | Kotkin [2]", "International: Cold War pressures | contested", "Weighing: structural weakness plus contingent choices | synthesis"), "Multi-causal explanation."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Why does Plokhy stress Ukraine?", ["Its December 1991 independence vote", "Made union impossible"], "Republics ended the union [1]"],
            ["Hard", "Kotkin's 'armageddon averted' means?", ["A nuclear superpower dissolved without major war", "Elites chose not to use force"], "Peaceful collapse [2]"]
          ), "Interpretation."),
          C("Flashcards", "Spaced review cards.", FC(["Glasnost", "Openness"], ["Perestroika", "Restructuring"], ["Belovezha Accords", "Dec 1991: Russia, Ukraine, Belarus end the USSR"], ["Shock therapy", "Rapid 1990s market reforms"]), "Terms."),
        ],
        quiz: [
          q("Plokhy emphasizes…", ["oil", "nationalism in the republics", "Reagan", "religion"], 1, "The Last Empire."),
          fill("The USSR dissolved in December ___", ["1991"], "15 states."),
          q("Kotkin's 2001 book is…", ["Magnetic Mountain", "Armageddon Averted", "The Great Terror", "Black Athena"], 1, "Collapse study."),
        ],
        links: [["hist-cold", "The Western side of the Cold War's end."], ["hist-mod", "The post-1991 world order."]],
        refs: ["Plokhy, Serhii. The Last Empire: The Final Days of the Soviet Union. Basic Books, 2014.", "Kotkin, Stephen. Armageddon Averted: The Soviet Collapse, 1970–2000. Oxford University Press, 2001.", "Gaidar, Yegor. Collapse of an Empire: Lessons for Modern Russia. Brookings Institution Press, 2007."],
      },
      { id: "ru-ol1", title: "Russian Empire & Its Peoples", sub: "Expansion into Siberia, Central Asia, the Caucasus", tier: 2, outline: ["Siberian conquest", "Central Asia and the Caucasus", "Empire vs nation debates"] },
    ],
  },
  {
    id: "african", name: "African History", c: "#15803D", on: "#FFFFFF", g: ["#16A34A", "#A16207"], icon: IC.hist,
    blurb: "Early states to independence, plus the debates over Africa's past.",
    units: [
      {
        id: "af-early", title: "Early Africa", sub: "Nile, Aksum, and the Bantu expansion", tier: 1,
        cards: [
          C("Timeline", "Africa is humanity's birthplace and home to some of its oldest states [1].", TL(["c. 300,000 years ago", "Early Homo sapiens (Jebel Irhoud, Morocco)"], ["c. 3100 BCE", "Egypt unified"], ["c. 1000 BCE onward", "Bantu-speaking migrations spread farming and iron"], ["c. 750 BCE", "Kush (Nubia) rules Egypt (25th Dynasty)"], ["c. 100–940 CE", "Aksum; Christian from the 4th century"], ["c. 1100–1450", "Great Zimbabwe"]), "Many centers, not one."),
          C("Key ideas", "Environment shaped African societies [1].", TI(["Ecology", "Sparse population, tropical disease, poor soils in many regions"], ["Bantu expansion", "Language spread across central and southern Africa"], ["Iron", "Independent early ironworking in West Africa"], ["Aksum", "Red Sea trade, coins, Ge'ez script"]), "People were scarce; land was plentiful."),
          C("Flashcards", "Spaced review cards.", FC(["Aksum", "Ethiopian-Eritrean kingdom; Christian from the 4th century"], ["Bantu expansion", "Spread of Bantu languages and farming over centuries"], ["Kush", "Nubian kingdom that ruled Egypt as the 25th Dynasty"], ["Great Zimbabwe", "Stone city, c. 1100–1450"]), "Places."),
        ],
        quiz: [
          q("Aksum adopted…", ["Islam in 300", "Christianity in the 4th century", "Buddhism", "Judaism only"], 1, "King Ezana."),
          q("Bantu expansion spread…", ["Arabic", "farming, iron, and languages", "Christianity", "camels"], 1, "Over centuries."),
          fill("The 25th Dynasty of Egypt was from ___", ["Kush", "Nubia"], "Nubian kings."),
        ],
        links: [["g-front", "The 'Black Athena' debate asks how Egypt shaped Greece."], ["bio-evo", "Human evolution and genetic diversity are rooted in Africa."]],
        refs: ["Iliffe, John. Africans: The History of a Continent. Cambridge University Press, 1995."],
      },
      {
        id: "af-sahel", title: "Ghana, Mali & Songhai", sub: "Gold, salt, and Islam across the Sahara", tier: 1,
        cards: [
          C("Timeline", "Trans-Saharan trade built West African empires [1].", TL(["c. 300–1100", "Ghana (Wagadu)"], ["c. 1235", "Sundiata founds Mali"], ["1324", "Mansa Musa's pilgrimage to Mecca via Cairo"], ["14th–16th c.", "Timbuktu as a center of Islamic learning"], ["c. 1464–92", "Sunni Ali expands Songhai"], ["1591", "Moroccan invasion; Tondibi"]), "Gold for salt."),
          C("Cause & effect", "How trade made empires.", DO("Camels (early first millennium CE) | regular Saharan crossings", "Gold from the south, salt from the north | rulers tax trade", "Islam via merchants | literacy, scholars, links to Mecca", "Empires | Ghana, Mali, Songhai", "Atlantic trade (after 1500) | routes shift to the coast"), "Trade, faith, and states together."),
          C("Flashcards", "Spaced review cards.", FC(["Mansa Musa", "Mali ruler; 1324 hajj famous for gold"], ["Timbuktu", "Mali/Songhai center of trade and scholarship"], ["Sundiata", "Founder of Mali, c. 1235"], ["Tondibi (1591)", "Moroccan defeat of Songhai"]), "Rulers and places."),
        ],
        quiz: [
          q("Mansa Musa's famous pilgrimage was in…", ["1076", "1324", "1492", "1591"], 1, "Via Cairo."),
          q("The trans-Saharan trade exchanged mainly…", ["silk for tea", "gold for salt", "slaves for guns only", "cotton for iron"], 1, "Plus other goods."),
          fill("Songhai fell to ___ in 1591", ["Morocco"], "Battle of Tondibi."),
        ],
        links: [["a-mongol", "Compare: Mali and the Mongols both linked their worlds through trade routes in the 1300s."]],
        refs: ["Levtzion, Nehemia. Ancient Ghana and Mali. Methuen, 1973."],
      },
      {
        id: "af-slave", title: "The Atlantic Slave Trade", sub: "Africa, the Americas, and Europe, 1500–1867", tier: 2,
        cards: [
          C("Scale", "About 12.5 million Africans were embarked for the Americas between about 1500 and 1867, and roughly 10.7 million survived the Middle Passage [1]. Most went to Brazil and the Caribbean; about 4% went to mainland North America.", TI(["Embarked", "≈12.5 million"], ["Arrived", "≈10.7 million"], ["Largest destination", "Brazil (≈40%)"], ["Mainland North America", "≈400,000 arrivals"]), "Use the Trans-Atlantic Slave Trade Database (slavevoyages.org)."),
          C("Primary source: Equiano", "Olaudah Equiano's autobiography (1789) was a bestseller of British abolitionism. Scholars debate whether he was born in Africa or in South Carolina, a disagreement known as the Carretta debate [2][3]. Text checked against the Project Gutenberg edition.", PS("The first object which saluted my eyes when I arrived on the coast was the sea, and a slave ship, which was then riding at anchor, and waiting for its cargo.", "Olaudah Equiano, The Interesting Narrative, 1789"), "A Black voice at the center of abolition."),
          C("Connections: African to American", "The trade linked three continents [1].", F("African states and merchants | war captives sold at the coast", "European ships | Middle Passage", "American plantations | sugar, tobacco, cotton", "Colonial Virginia | slave codes (1660s–1705)", "U.S. Civil War | slavery's end, 1865"), "American slavery began in Africa's Atlantic trade."),
          C("Historians debate", "Effects on Africa.", DB(["Walter Rodney (1972)", "The trade and colonialism caused Africa's underdevelopment [4]."], ["John Thornton (1992)", "African rulers were active participants, not passive victims [5]."], ["Paul Lovejoy (1983)", "The trade transformed slavery within Africa itself [6]."]), "Victims, agents, or both?"),
          C("Flashcards", "Spaced review cards.", FC(["≈12.5 million", "Africans embarked in the transatlantic trade"], ["Middle Passage", "Atlantic crossing of enslaved Africans"], ["Equiano", "Author of The Interesting Narrative (1789)"], ["1807–08", "Britain and the U.S. ban the trade"]), "Numbers and names."),
        ],
        quiz: [
          q("The largest destination of enslaved Africans was…", ["British North America", "Brazil", "Spain", "Canada"], 1, "About 40%."),
          q("Thornton emphasizes…", ["African agency", "European guilt only", "climate", "Islam"], 0, "Africa and Africans, 1992."),
          fill("About ___ million Africans were embarked (12.5)", ["12.5", "12"], "Eltis & Richardson."),
        ],
        links: [["hist-colonial", "Colonial slave codes built racial slavery in Virginia."], ["hist-civil", "The U.S. Civil War destroyed slavery that began with this trade."], ["a-diverg", "Pomeranz ties British growth to Atlantic slavery."]],
        refs: ["Eltis, David & David Richardson. Atlas of the Transatlantic Slave Trade. Yale University Press, 2010.", "Equiano, Olaudah. The Interesting Narrative of the Life of Olaudah Equiano. London, 1789.", "Carretta, Vincent. Equiano, the African: Biography of a Self-Made Man. University of Georgia Press, 2005.", "Rodney, Walter. How Europe Underdeveloped Africa. Bogle-L'Ouverture Publications, 1972.", "Thornton, John. Africa and Africans in the Making of the Atlantic World, 1400–1680. Cambridge University Press, 1992.", "Lovejoy, Paul E. Transformations in Slavery: A History of Slavery in Africa. Cambridge University Press, 1983."],
      },
      {
        id: "hist-ww1", title: "Imperialism & World War I", sub: "Empires collide",
        cards: [
          C("The new imperialism", "From about 1870 to 1914, Europe claimed most of Africa; the Berlin Conference (1884–85) set rules for the scramble. [3]", TI(["Economic", "raw materials, new markets"], ["Political", "prestige, strategic bases"], ["Ideological", "Social Darwinism, 'civilizing mission'"], ["Technological", "steamships, telegraph, quinine, machine guns"]), "Industry drove empire."),
          C("Causes: MAIN", "Long-term tensions met a sudden spark.", DO("Militarism | arms race, Anglo-German naval race", "Alliances | Triple Entente vs Triple Alliance", "Imperialism | colonial rivalries", "Nationalism | Balkan Slavic nationalism", "Spark | Franz Ferdinand assassinated, June 28, 1914"), "MAIN loaded the gun; Sarajevo pulled the trigger."),
          C("Key moments", "1917 reshaped the war: the U.S. came in and Russia fell into revolution.", TL(["Aug. 1914", "Alliances pull Europe into war"], ["1914–18", "Trench stalemate on the Western Front"], ["May 1915", "Lusitania sunk"], ["1917", "Zimmermann Telegram; U.S. enters in April; Russian Revolution"], ["Nov. 11, 1918", "Armistice"], ["1919", "Treaty of Versailles"]), "U.S. in, Russia out."),
          C("The treaty's legacy", "A harsh peace planted seeds of the next war.", F("Versailles | Germany accepts war guilt (Article 231)", "Reparations | heavy payments strain Germany", "Territory | colonies lost; new nations formed", "League of Nations | U.S. Senate never ratifies", "Resentment | helps fuel Hitler's rise"), "Versailles → resentment → WWII."),
          // deep:hist-ww1
          C("Key people", "Leaders of the war and the peace.", TI(["Franz Ferdinand", "Assassinated in Sarajevo, June 28, 1914"], ["Kaiser Wilhelm II", "German emperor"], ["Woodrow Wilson", "Fourteen Points; League of Nations"], ["Georges Clemenceau", "France: harsh peace"], ["David Lloyd George", "Britain at Versailles"], ["Vladimir Lenin", "Bolshevik Revolution 1917; Russia exits the war"]), "War leaders and peacemakers."),
          C("Primary sources", "Wilson asked Congress to declare war on Germany on April 2, 1917, after unrestricted submarine warfare and the Zimmermann Telegram. Article 231 of the Treaty of Versailles (1919) assigned responsibility.", PS("The world must be made safe for democracy. — and — The Allied and Associated Governments affirm and Germany accepts the responsibility of Germany and her allies for causing all the loss and damage…", "Woodrow Wilson, war message, 1917; Treaty of Versailles, Art. 231, 1919"), "Idealism and blame, side by side."),
          C("Historians debate", "Who caused the war?", DB(["Versailles (1919)", "Germany and its allies were responsible."], ["Fritz Fischer (1961) [1]", "Germany sought war to become a world power."], ["Christopher Clark (2012) [2]", "The Sleepwalkers: leaders across Europe shared the blame through miscalculation."]), "German aims or shared blindness?"),
          C("Essay practice", "Plan before you reveal.", ES("To what extent did the Treaty of Versailles cause World War II?", "Thesis | A major cause, but the Depression and appeasement made it fatal.", "Grievances | War guilt, reparations, lost territory, army limits.", "Weak enforcement | League without the U.S.; no force.", "Depression | Unemployment helped Hitler rise.", "Choices | Appeasement at Munich 1938; Nazi aggression.", "Conclusion | Necessary condition, not sufficient."), "Weigh several causes."),
          C("Flashcards", "Spaced review cards.", FC(["MAIN causes", "Militarism, Alliances, Imperialism, Nationalism"], ["June 28, 1914", "Franz Ferdinand assassinated"], ["Zimmermann Telegram", "1917 German offer to Mexico; pushed U.S. toward war"], ["Fourteen Points", "Wilson's peace plan; League of Nations"], ["Nov 11, 1918", "Armistice ends the fighting"]), "Causes and turning points."),
        ],
        quiz: [
          q("The immediate trigger of WWI was…", ["the Lusitania", "Franz Ferdinand's assassination", "the Berlin Conference", "the Russian Revolution"], 1, "Sarajevo, June 28, 1914."),
          fill("In MAIN, the 'A' stands for ___.", ["alliances", "alliance"], "Entente vs Alliance."),
          ord("Put these in order", ["Berlin Conference", "Franz Ferdinand assassinated", "U.S. enters the war", "Treaty of Versailles"], "1884–85, 1914, 1917, 1919."),
          q("Article 231 of Versailles…", ["created the League", "made Germany accept war guilt", "gave Germany land", "ended reparations"], 1, "The 'war guilt' clause."),
          q("Why didn't the U.S. join the League?", ["Not invited", "Senate wouldn't ratify", "Wilson opposed it", "Britain vetoed"], 1, "Wilson championed it; the Senate refused."),
        ],
      },
      {
        id: "af-colon", title: "Colonial Rule & Independence", sub: "Scramble, indirect rule, decolonization", tier: 3,
        cards: [
          C("Timeline", "From conquest to independence in under a century [1].", TL(["1884–85", "Berlin Conference"], ["1885–1908", "Congo Free State under Leopold II"], ["1896", "Adwa: Ethiopia defeats Italy"], ["1957", "Ghana independent (Nkrumah)"], ["1960", "'Year of Africa'"], ["1952–60", "Mau Mau uprising, Kenya"], ["1994", "End of apartheid"]), "Colonial rule lasted about one lifetime."),
          C("Historians debate", "What did colonial rule do to African states?", DB(["Mahmood Mamdani (1996)", "Citizen and Subject: indirect rule created 'decentralized despotism' through chiefs [2]."], ["Frederick Cooper (2002)", "Africa since 1940: colonial states were 'gatekeeper states' controlling the links between the colony and the world [1]."], ["Jeffrey Herbst (2000)", "Low population density made projecting state power hard, before and after colonialism [3]."]), "Legacies of indirect rule."),
          C("Essay practice", "Plan first.", ES("How far did colonial rule shape postcolonial African politics?", "Thesis | Strongly, through borders, institutions, and economies; local agency also mattered.", "Borders | Berlin Conference lines.", "Institutions | Indirect rule and chiefs (Mamdani).", "Economy | Export enclaves, gatekeeper states (Cooper).", "Agency | Nationalist movements, Pan-Africanism.", "Conclusion | Constraints, not destiny."), "Legacy vs agency."),
          C("Worked: indirect rule", "Mamdani's analysis [2].", ST("Colonial states ruled via 'customary' chiefs | indirect rule", "Customs were codified and hardened by colonial law | invented tradition", "Two systems: citizens (urban, civil law) and subjects (rural, customary) | bifurcated state", "After independence, structures persisted | legacy", "Consequence: ethnic politics | 'decentralized despotism'"), "Colonial institutions outlived empire."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Herbst's main problem for African states?", ["Low population density", "Hard to project power over distance"], "Broadcasting power [3]"],
            ["Hard", "Cooper's 'gatekeeper state'?", ["States controlled the link between inside and outside (customs, aid)", "Weak inside"], "Gatekeeper state [1]"]
          ), "Concepts."),
          C("Flashcards", "Spaced review cards.", FC(["Adwa (1896)", "Ethiopia defeats Italy"], ["Indirect rule", "Governing through local chiefs (Lugard)"], ["Gatekeeper state", "Cooper's term for states controlling the colony-world interface"], ["1957", "Ghana's independence"]), "Terms."),
        ],
        quiz: [
          q("Which African state defeated Italy in 1896?", ["Ghana", "Ethiopia", "Kenya", "Mali"], 1, "Battle of Adwa."),
          q("Mamdani's term for indirect rule is…", ["gatekeeper state", "decentralized despotism", "Zomia", "dual power"], 1, "Citizen and Subject."),
          fill("Ghana became independent in ___", ["1957"], "Kwame Nkrumah."),
        ],
        links: [["hist-ww1", "The Scramble for Africa was part of the imperialism behind WWI."], ["hist-mod", "Decolonization reshaped the postwar world."]],
        refs: ["Cooper, Frederick. Africa since 1940: The Past of the Present. Cambridge University Press, 2002.", "Mamdani, Mahmood. Citizen and Subject. Princeton University Press, 1996.", "Herbst, Jeffrey. States and Power in Africa. Princeton University Press, 2000."],
      },
      {
        id: "af-front", title: "Frontiers: History & Development", sub: "Persistence studies and their critics", tier: 4,
        cards: [
          C("The persistence literature", "Economists use historical data to test long-run effects [1][2].", TI(["Nunn (2008)", "Areas that lost more people to the slave trades are poorer today"], ["Acemoglu, Johnson & Robinson (2001)", "Settler mortality → institutions → income"], ["Nunn & Wantchekon (2011)", "The slave trade lowered trust within communities"], ["Michalopoulos & Papaioannou (2013)", "Precolonial centralization predicts development"]), "History as a natural experiment."),
          C("Historians debate", "Can regressions capture history?", DB(["Economists (Nunn; AJR)", "Long-run causal effects of the slave trade and colonial institutions [1][2]."], ["Critics (e.g., Gareth Austin, 2008)", "'Compression of history': regressions flatten complex, changing processes [3]."], ["Data critiques (Albouy, 2012)", "Questioned AJR's settler-mortality data [4]."]), "Persistence vs process."),
          C("Essay practice", "Plan first.", ES("Can quantitative 'persistence' studies explain African underdevelopment?", "Thesis | They reveal patterns, but need historians' context.", "Evidence | Nunn 2008; AJR 2001.", "Mechanisms | Trust, institutions, ethnicity.", "Critiques | Austin; Albouy's data.", "Synthesis | Mixed-methods history.", "Conclusion | Useful, not sufficient."), "Method debate."),
          C("Worked: instrumental variables in history", "How AJR and Nunn argue causally [1][2].", ST("Problem: institutions and income cause each other | endogeneity", "Instrument: settler mortality shapes institutions, not today's income directly | AJR [2]", "First stage: mortality → institutions | strong", "Second stage: predicted institutions → GDP | effect", "Critique: Albouy's data revisions weaken it [4]; Austin calls it 'compression of history' [3]"), "Econometrics meets history."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Nunn's main finding?", ["More slaves exported", "Lower income today"], "Negative long-run effect [1]"],
            ["Hard", "Why might an instrument fail?", ["Exclusion restriction: it may affect outcomes through other channels", "e.g., disease affects income directly"], "Violated exclusion"]
          ), "Method."),
          C("Flashcards", "Spaced review cards.", FC(["Nunn (2008)", "QJE: slave trades and today's development"], ["AJR (2001)", "AER: colonial origins of comparative development"], ["Compression of history", "Austin's critique of persistence studies"], ["Albouy (2012)", "AER comment on settler-mortality data"]), "Papers."),
        ],
        quiz: [
          q("Nunn (2008) appeared in…", ["Nature", "Quarterly Journal of Economics", "Journal of African History", "Science"], 1, "QJE 123(1)."),
          q("AJR's instrument was…", ["rainfall", "settler mortality", "slave exports", "distance to coast"], 1, "Colonial Origins, 2001."),
          q("Austin's critique is called…", ["Great Divergence", "compression of history", "Black Athena", "Normanism"], 1, "2008."),
        ],
        links: [["biz-front", "These are econometric methods, the same family as finance research."], ["a-front", "Postcolonial critiques of how African and Asian history are written."]],
        refs: ["Nunn, Nathan. \"The Long-Term Effects of Africa's Slave Trades.\" Quarterly Journal of Economics 123, no. 1 (2008): 139–176.", "Acemoglu, Daron, Simon Johnson & James A. Robinson. \"The Colonial Origins of Comparative Development.\" American Economic Review 91, no. 5 (2001): 1369–1401.", "Austin, Gareth. \"The 'Reversal of Fortune' Thesis and the Compression of History.\" Journal of International Development 20, no. 8 (2008): 996–1027.", "Albouy, David Y. \"The Colonial Origins of Comparative Development: An Empirical Investigation: Comment.\" American Economic Review 102, no. 6 (2012): 3059–3076."],
      },
      { id: "af-ol1", title: "East Africa & the Indian Ocean", sub: "Swahili coast, Great Lakes kingdoms", tier: 2, outline: ["Swahili city-states", "Great Lakes kingdoms", "Indian Ocean trade networks"] },
    ],
  },
  {
    id: "hist", name: "American History", c: "#E08A00", on: "#2B1600", g: ["#F7B500", "#F08C00"], icon: IC.hist,
    blurb: "Colonial America to the present, with primary sources and historiography.",
    units: [
      {
        id: "hist-colonial", title: "Colonial America", sub: "Encounter, settlement, and slavery, 1492–1763", tag: "New",
        cards: [
          C("Timeline", "Europeans arrived in a continent already home to millions of Native people; disease and conquest reshaped it.", TL(["1492", "Columbus reaches the Caribbean"], ["1565", "St. Augustine: Spanish Florida"], ["1607", "Jamestown, Virginia"], ["1619", "First enslaved Africans recorded in Virginia; House of Burgesses meets"], ["1620", "Mayflower Compact; Plymouth"], ["1630", "Massachusetts Bay Puritans"], ["1676", "Bacon's Rebellion"], ["1754–63", "French and Indian War"]), "1607 Jamestown, 1620 Plymouth."),
          C("Three regions", "Geography and purpose shaped each region's society.", TI(["New England", "Puritan towns, family farms, fishing, town meetings"], ["Middle colonies", "Grain, trade, religious diversity (Pennsylvania Quakers)"], ["Chesapeake", "Tobacco, indentured servants, then slavery"], ["Lower South", "Rice and indigo plantations; Black majority in South Carolina"]), "Economy shaped society."),
          C("Cause & effect: the turn to slavery", "Virginia shifted from indentured servants to enslaved Africans in the late 1600s.", DO("Tobacco boom | huge labor demand", "Indentured servants | free after 4–7 years, wanted land", "Bacon's Rebellion (1676) | poor whites and servants revolt", "Planters fear free poor whites | servants cost more as supply falls", "Slave codes (1660s–1705) | slavery becomes hereditary and racial"), "Labor + fear → racial slavery."),
          C("Primary sources", "Two founding visions. The Mayflower Compact (1620) was signed aboard ship by Pilgrim men before landing at Plymouth; John Winthrop's sermon 'A Model of Christian Charity' (1630) addressed Puritans bound for Massachusetts Bay.", PS("…covenant and combine ourselves together into a civil body politic, for our better ordering and preservation… — and — For we must consider that we shall be as a city upon a hill. The eyes of all people are upon us.", "Mayflower Compact, 1620 (modern spelling); John Winthrop, 1630"), "Self-government and a sense of mission."),
          C("Historians debate", "How did freedom and slavery grow together?", DB(["Perry Miller (1939–53) [2]", "Puritan ideas were the intellectual root of American culture."], ["Edmund Morgan (1975) [1]", "American Slavery, American Freedom: Virginia's planters bought white unity, and republican liberty, with Black slavery."], ["Recent Atlantic/Native history", "Colonial America was one corner of an Atlantic world built on Native land, the slave trade, and empire."]), "Ideas, labor, or empire?"),
          C("Essay practice", "Plan before you reveal.", ES("Compare the development of New England and the Chesapeake colonies before 1700.", "Thesis | Religion and family settlement shaped New England; profit and tobacco shaped the Chesapeake.", "Motives | Puritan 'city upon a hill' vs Virginia Company profit.", "Society | Families and towns vs young single men, high death rates.", "Labor | Family farms vs indentured servants, then slavery after Bacon's Rebellion.", "Government | Town meetings vs House of Burgesses run by planters.", "Conclusion | Two models that later shaped North and South."), "Compare with matched categories."),
          C("Flashcards", "Spaced review cards.", FC(["1607", "Jamestown founded"], ["Mayflower Compact", "1620 agreement to form a self-governing 'civil body politic'"], ["Bacon's Rebellion", "1676 Virginia uprising; pushed planters toward slavery"], ["Mercantilism", "Colonies exist to enrich the mother country (Navigation Acts)"], ["Great Awakening", "1730s–40s religious revival; Jonathan Edwards, George Whitefield"]), "Who, when, why it mattered."),
        ],
        quiz: [
          q("The first permanent English colony was…", ["Plymouth", "Jamestown", "Roanoke", "Boston"], 1, "Jamestown, 1607."),
          q("Bacon's Rebellion (1676) helped push Virginia toward…", ["indentured servitude", "racial slavery", "religious freedom", "independence"], 1, "Planters turned to enslaved Africans."),
          ord("Put in order", ["Jamestown", "Mayflower Compact", "Bacon's Rebellion", "French and Indian War begins"], "1607, 1620, 1676, 1754."),
          fill("Winthrop: 'we shall be as a city upon a ___'", ["hill"], "1630 sermon."),
        ],
      },
      {
        id: "hist-rev", title: "The Age of Revolutions", sub: "America, France, Haiti",
        cards: [
          C("Road to independence", "Debt led to taxes, taxes to protest, protest to punishment, punishment to war.", DO("French and Indian War (1754–63) | Britain wins, deep in debt", "New taxes | Stamp Act 1765, Townshend 1767, Tea Act 1773", "Resistance | Boston Massacre 1770, Tea Party 1773", "Intolerable Acts (1774) | First Continental Congress", "War | Lexington and Concord, April 1775", "Independence | Declaration, July 4, 1776"), "Debt → taxes → protest → punishment → war."),
          C("Winning the war", "Saratoga brought France, with its navy and money, into the war.", TL(["1776", "Declaration; Washington crosses the Delaware"], ["1777", "Saratoga"], ["1777–78", "Valley Forge"], ["1778", "French alliance"], ["1781", "Yorktown: Cornwallis surrenders"], ["1783", "Treaty of Paris"]), "Saratoga = turning point. Yorktown = the end."),
          C("The French Revolution", "Debt, unfair taxes, and Enlightenment ideas toppled a monarchy; it radicalized and ended under a military ruler.", TL(["May 1789", "Estates-General; National Assembly forms"], ["July 14, 1789", "Storming of the Bastille"], ["Aug. 1789", "Declaration of the Rights of Man"], ["1793", "Louis XVI executed; Terror begins"], ["1794", "Robespierre executed"], ["1799", "Napoleon's coup"], ["1804", "Napoleon crowned emperor"]), "Moderate → radical → reaction → strongman."),
          C("The revolutionary cycle", "Crane Brinton compared revolutions to a fever. France fits closely; America and Haiti (1791–1804, the first nation founded by a successful slave revolt) fit in parts.", CY("Common\npattern", "Enlightenment\nideas", "Grievances\n& crisis", "Moderate\nphase", "Radical\nphase", "Reaction &\nconsolidation"), "Compare with the pattern; don't force-fit."),
          // deep:hist-rev
          C("Key people", "Revolutionary leaders across the Atlantic.", TI(["Thomas Jefferson", "Drafted the Declaration, 1776"], ["George Washington", "Continental Army commander"], ["Thomas Paine", "Common Sense, January 1776"], ["Maximilien Robespierre", "Led the Terror, 1793–94"], ["Napoleon Bonaparte", "Seized power 1799"], ["Toussaint Louverture", "Led the Haitian Revolution"]), "One name per revolution stage."),
          C("Primary sources", "The Declaration of Independence (July 4, 1776) justified separation by natural rights. France's Declaration of the Rights of Man and of the Citizen (August 1789) made a similar claim.", PS("We hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness. — and — Men are born and remain free and equal in rights.", "Declaration of Independence, 1776; Declaration of the Rights of Man, Art. 1, 1789"), "Universal words, limited practice at first."),
          C("Historians debate", "How radical was the American Revolution?", DB(["Progressive historians (Carl Becker [3], 1909)", "Two fights: home rule, and who should rule at home."], ["Bernard Bailyn (1967) [1]", "Ideology: colonists truly feared a conspiracy against liberty."], ["Gordon Wood (1991) [2]", "Radical: it destroyed monarchy and hierarchy, creating a democratic society."], ["Gary Nash and others", "Unfinished: women, the enslaved, and Native peoples were left out."]), "Ideas, class, or social change?"),
          C("Essay practice", "Plan before you reveal.", ES("Compare the causes and results of the American and Haitian Revolutions.", "Thesis | Both used Enlightenment rights; Haiti's went further by ending slavery.", "Causes | Taxation and representation vs a slave revolt against brutal plantation rule.", "Leaders | Washington/Jefferson vs Toussaint Louverture/Dessalines.", "Results | New republic that kept slavery vs first free Black republic (1804).", "Global impact | Inspired others; Haiti frightened slaveholders everywhere.", "Conclusion | Same language, different reach."), "Compare cause, process, outcome."),
          C("Flashcards", "Spaced review cards.", FC(["1776", "Declaration of Independence"], ["1789", "Storming of the Bastille; French Revolution begins"], ["1804", "Haiti declares independence"], ["Common Sense", "Thomas Paine's 1776 pamphlet for independence"], ["Reign of Terror", "1793–94; mass executions under Robespierre"]), "Dates of three revolutions."),
        ],
        quiz: [
          ord("Put the road to revolution in order", ["French and Indian War", "Stamp Act", "Boston Tea Party", "Lexington and Concord", "Declaration of Independence"], "1754–63, 1765, 1773, 1775, 1776."),
          q("Which battle brought France in?", ["Lexington", "Yorktown", "Saratoga", "Bunker Hill"], 2, "1777."),
          fill("The Bastille was stormed on July 14, ___.", ["1789"], "France's national holiday."),
          q("Which revolution founded a nation after a successful slave revolt?", ["American", "French", "Haitian", "Mexican"], 2, "Haiti, 1804."),
          q("Why did Britain tax the colonies after 1763?", ["Westward expansion", "War debt", "Punish the Tea Party", "Fund the Revolution"], 1, "The French and Indian War."),
        ],
      },
      {
        id: "hist-early", title: "Constitution & Early Republic", sub: "Building a nation, 1781–1848", tag: "New",
        cards: [
          C("Timeline", "From a weak league of states to a continental republic.", TL(["1781", "Articles of Confederation"], ["1786–87", "Shays' Rebellion"], ["1787", "Constitutional Convention"], ["1791", "Bill of Rights"], ["1803", "Marbury v. Madison; Louisiana Purchase"], ["1812–15", "War of 1812"], ["1820", "Missouri Compromise"], ["1830", "Indian Removal Act"], ["1846–48", "Mexican-American War"]), "Weak government → Constitution → expansion."),
          C("Cause & effect: why a new Constitution", "The Articles failed in practice.", DO("Articles | no power to tax or regulate trade", "Debt and depression | states print money, farmers lose land", "Shays' Rebellion | Congress can't respond", "Convention 1787 | compromises on representation and slavery", "Constitution | stronger federal government, checks and balances", "Bill of Rights | promised to win Anti-Federalist votes"), "Weakness → crisis → compromise."),
          C("Key compromises & people", "How the Convention got to yes.", TI(["Great Compromise", "House by population, Senate equal"], ["Three-Fifths Compromise", "Enslaved people counted as 3/5 for representation"], ["James Madison", "'Father of the Constitution'"], ["Alexander Hamilton", "Federalist; national bank"], ["John Marshall", "Judicial review, 1803"], ["Andrew Jackson", "Mass democracy; Indian removal"]), "Compromise built the system, including on slavery."),
          C("Primary sources", "The Preamble states the Constitution's purposes. In Federalist No. 51 (1788), James Madison defended checks and balances to New York voters.", PS("We the People of the United States, in Order to form a more perfect Union, establish Justice, insure domestic Tranquility, provide for the common defence, promote the general Welfare, and secure the Blessings of Liberty to ourselves and our Posterity… — and — If men were angels, no government would be necessary.", "U.S. Constitution, Preamble, 1787; Federalist No. 51, 1788"), "Power must check power."),
          C("Historians debate", "Why did the Framers write the Constitution?", DB(["Charles Beard (1913) [1]", "Economic interests: creditors and property holders protected their wealth."], ["Forrest McDonald (1958) [2]", "The data don't fit Beard; interests were too varied."], ["Gordon Wood (1969) [3]", "Ideology: a shift from classical virtue to balancing interests."]), "Money or ideas?"),
          C("Essay practice", "Plan before you reveal.", ES("Evaluate the extent to which the Constitution fixed the weaknesses of the Articles of Confederation.", "Thesis | Largely fixed national power, while postponing the slavery question.", "Taxes & trade | Congress gets power to tax and regulate commerce.", "Executive & courts | President and federal courts added.", "Federalism | Supremacy clause; still debated (Hamilton vs Jefferson).", "Limits | Three-Fifths and slave-trade clauses deferred conflict to 1861.", "Conclusion | Durable framework, unresolved moral flaw."), "Evaluate = how far, with limits."),
          C("Flashcards", "Spaced review cards.", FC(["Marbury v. Madison (1803)", "Established judicial review"], ["Great Compromise", "Bicameral Congress: House by population, Senate equal"], ["Missouri Compromise (1820)", "Maine free, Missouri slave, 36°30′ line"], ["Louisiana Purchase", "1803, from France; doubled U.S. size"], ["Trail of Tears", "Forced Cherokee removal, 1838–39"]), "Court, compromises, expansion."),
        ],
        quiz: [
          q("Shays' Rebellion showed…", ["Britain's power", "the Articles' weakness", "Jackson's popularity", "the need for slavery"], 1, "Congress couldn't respond."),
          q("The Great Compromise created…", ["the Bill of Rights", "a two-house Congress", "the Electoral College only", "judicial review"], 1, "House by population, Senate equal."),
          ord("Put in order", ["Articles of Confederation", "Constitutional Convention", "Bill of Rights ratified", "Louisiana Purchase"], "1781, 1787, 1791, 1803."),
          fill("Madison: 'If men were ___, no government would be necessary.'", ["angels"], "Federalist No. 51."),
        ],
      },
      {
        id: "hist-civil", title: "Civil War & Reconstruction", sub: "The U.S., 1820–1877",
        cards: [
          C("Causes: the slavery crisis", "Each compromise over slavery's expansion broke down.", TL(["1820", "Missouri Compromise: 36°30′ line"], ["1850", "Compromise of 1850; Fugitive Slave Act"], ["1854", "Kansas–Nebraska Act: 'Bleeding Kansas'"], ["1857", "Dred Scott v. Sandford"], ["1860", "Lincoln elected; South Carolina secedes"], ["April 1861", "Fort Sumter: war begins"]), "The core issue was slavery and its expansion."),
          C("Turning points", "Gettysburg ended Lee's invasion; Vicksburg split the Confederacy along the Mississippi.", TL(["Sept. 1862", "Antietam; preliminary Emancipation Proclamation"], ["Jan. 1, 1863", "Emancipation Proclamation takes effect"], ["July 1863", "Gettysburg (1–3) and Vicksburg (4)"], ["Sept. 1864", "Sherman takes Atlanta"], ["April 9, 1865", "Lee surrenders at Appomattox"], ["April 14, 1865", "Lincoln shot; dies the next day"]), "1863 is the hinge year."),
          C("Reconstruction amendments", "The 14th later grounded incorporation and Brown v. Board.", TI(["13th (1865)", "abolishes slavery"], ["14th (1868)", "citizenship, equal protection, due process"], ["15th (1870)", "no race-based denial of voting"]), "Free (13), citizen (14), vote (15)."),
          C("Why Reconstruction ended", "Real gains, fragile without enforcement.", DO("Northern fatigue | Panic of 1873", "Violence | KKK terrorizes Black voters", "Disputed 1876 election | Hayes vs Tilden", "Compromise of 1877 | federal troops leave", "Jim Crow | decades of segregation"), "Rights on paper need enforcement."),
          // deep:hist-civil
          C("Key people", "Who shaped the war and its aftermath.", TI(["Abraham Lincoln", "President 1861–65; Emancipation Proclamation"], ["Frederick Douglass", "Abolitionist, formerly enslaved"], ["Harriet Tubman", "Underground Railroad conductor"], ["Jefferson Davis", "Confederate president"], ["Ulysses S. Grant", "Union general; president 1869–77"], ["Andrew Johnson", "Lenient Reconstruction; impeached 1868"]), "Leaders, abolitionists, generals."),
          C("Primary sources", "Lincoln's 'House Divided' speech (June 16, 1858) opened his Senate race against Stephen Douglas. The 13th Amendment (ratified December 1865) ended slavery.", PS("A house divided against itself cannot stand. I believe this government cannot endure, permanently half slave and half free. — and — Neither slavery nor involuntary servitude, except as a punishment for crime whereof the party shall have been duly convicted, shall exist within the United States, or any place subject to their jurisdiction.", "Abraham Lincoln, 1858; 13th Amendment, §1, 1865"), "Note the 13th Amendment's punishment exception."),
          C("Historians debate", "Causes of the war and the meaning of Reconstruction.", DB(["'Lost Cause' writers (after 1865)", "Claimed the war was about states' rights; historians reject this. Secession documents cite slavery."], ["James McPherson (1988) [1]", "Battle Cry of Freedom: slavery was the root cause; the war became a war of liberation."], ["Dunning School (early 1900s)", "Called Reconstruction a corrupt failure; now discredited as racist."], ["W. E. B. Du [3] Bois (1935), Eric Foner (1988) [2]", "Reconstruction was a bold democratic experiment, defeated by violence."]), "Slavery caused the war; Reconstruction was an unfinished revolution."),
          C("Essay practice", "Plan before you reveal.", ES("Why did Reconstruction fail to secure lasting equality for formerly enslaved people?", "Thesis | Northern retreat plus Southern violence undid legal gains.", "Gains | 13th, 14th, 15th Amendments; Black officeholders; schools.", "Resistance | Black Codes; Ku Klux Klan terror.", "Northern retreat | Depression of 1873; fatigue; Compromise of 1877 removes troops.", "Results | Sharecropping, Jim Crow, disenfranchisement.", "Conclusion | Rights on paper, not enforced for 90 years."), "Gains, resistance, retreat."),
          C("Flashcards", "Spaced review cards.", FC(["Dred Scott v. Sandford (1857)", "Black Americans not citizens; Congress can't ban slavery in territories"], ["Emancipation Proclamation", "Jan 1, 1863; freed enslaved people in Confederate-held areas"], ["14th Amendment (1868)", "Citizenship and equal protection"], ["15th Amendment (1870)", "Voting can't be denied by race"], ["Compromise of 1877", "Hayes becomes president; federal troops leave the South"]), "Court cases and amendments."),
        ],
        quiz: [
          ord("Put these in order", ["Missouri Compromise", "Kansas–Nebraska Act", "Dred Scott decision", "Fort Sumter"], "1820, 1854, 1857, 1861."),
          q("Dred Scott (1857) ruled that…", ["slavery was unconstitutional", "Black Americans weren't citizens; Congress couldn't ban slavery in territories", "Kansas was free", "the Fugitive Slave Act was void"], 1, "It inflamed the North."),
          fill("The ___ Amendment abolished slavery.", ["13th", "13", "thirteenth"], "Ratified 1865."),
          q("Why did Vicksburg matter?", ["Confederate capital", "Union control of the Mississippi", "Lee surrendered there", "Ended slavery"], 1, "It split the Confederacy."),
          q("Reconstruction ended with…", ["Emancipation Proclamation", "Compromise of 1877", "15th Amendment", "Plessy"], 1, "Troops withdrew."),
        ],
      },
      {
        id: "hist-ind", title: "The Industrial Revolution", sub: "Machines remake the world",
        cards: [
          C("Why Britain first", "Industrialization began in Britain around 1760 because several advantages lined up.", TI(["Coal & iron", "plentiful and close together"], ["Capital", "profits from trade and empire"], ["Farm revolution", "more food; enclosure pushed workers to towns"], ["Markets", "colonies supplied cotton and bought goods"], ["Stable government", "property rights, patents"]), "Resources + capital + labor + markets."),
          C("The innovation chain", "Each invention created demand for the next.", TL(["c. 1764", "Spinning jenny (Hargreaves)"], ["1769", "Watt patents his improved steam engine"], ["1793", "Cotton gin (Whitney) expands cotton and slavery"], ["1830", "Liverpool–Manchester Railway"], ["1856", "Bessemer process: cheap steel"], ["1879", "Edison's practical light bulb"]), "Textiles → steam → rail → steel → electricity."),
          C("Effects on society", "Britain's Factory Act of 1833 began limiting child labor.", F("Factories | work leaves the home", "Urbanization | crowded cities", "New classes | middle class and working class", "Harsh conditions | long hours, child labor, pollution", "Reform | unions, labor laws, public health"), "Industry → cities → classes → reform."),
          C("New ideas in response", "Industry sparked two centuries of economic debate.", SP(["Capitalism", ["Adam Smith [3], Wealth of Nations (1776)", "free markets, 'invisible hand'", "private ownership"]], ["Socialism", ["Marx & Engels, Communist Manifesto (1848)", "class struggle", "collective ownership"]]), "Markets vs collective ownership."),
          // deep:hist-ind
          C("Key people", "Inventors and thinkers.", TI(["James Watt", "Improved steam engine, 1760s–70s"], ["Richard Arkwright", "Water frame; factory system"], ["Adam Smith", "Wealth of Nations, 1776"], ["Karl Marx & Friedrich Engels", "Communist Manifesto, 1848"], ["Eli Whitney", "Cotton gin, 1793"], ["Robert Owen", "Reformer, model mill town"]), "Machines and ideas."),
          C("Primary sources", "Two rival explanations of the new economy. Adam Smith (1776) argued self-interest in markets produces prosperity; Marx and Engels (1848, English translation 1888) argued industrial capitalism creates class conflict.", PS("It is not from the benevolence of the butcher, the brewer, or the baker, that we expect our dinner, but from their regard to their own interest. — and — The history of all hitherto existing society is the history of class struggles.", "Adam Smith, The Wealth of Nations, 1776; Marx & Engels, The Communist Manifesto, 1848"), "Markets as harmony vs markets as conflict."),
          C("Historians debate", "Why Britain, and was life better?", DB(["Optimists (e.g., R. M. Hartwell)", "Living standards rose overall as output grew."], ["Pessimists (e.g., E. J. Hobsbawm, E. P. Thompson [1])", "Workers lost wages, health, and control; growth's gains came later."], ["Kenneth Pomeranz (2000) [2]", "The Great Divergence: Britain's cheap coal and colonies explain why it, not China, industrialized first."]), "Better for whom, and when?"),
          C("Essay practice", "Plan before you reveal.", ES("Analyze the effects of industrialization on workers in Britain, 1750–1850.", "Thesis | Long-run gains came with short-run hardship and new protest.", "Work | Factory discipline, child labor, long hours.", "Cities | Crowding, disease (Manchester).", "Responses | Luddites, unions, Factory Act 1833, Chartists.", "Long run | Cheaper goods, rising real wages after about 1840.", "Conclusion | Painful transition, reform followed."), "Analyze = causes and effects."),
          C("Flashcards", "Spaced review cards.", FC(["Why Britain first?", "Coal, iron, capital, colonies, rivers, enclosure"], ["Factory Act 1833", "Limited child labor in British textile mills"], ["Luddites", "1810s workers who smashed machines"], ["Cotton gin (1793)", "Expanded cotton slavery in the U.S. South"], ["Communist Manifesto", "1848, Marx and Engels"]), "Causes and consequences."),
        ],
        quiz: [
          q("The Industrial Revolution began in…", ["France", "Germany", "Britain", "the U.S."], 2, "Around 1760."),
          ord("Order these inventions", ["Spinning jenny", "Watt's steam engine patent", "Cotton gin", "Bessemer process"], "c. 1764, 1769, 1793, 1856."),
          fill("The movement of people from farms to cities is ___.", ["urbanization", "urbanisation"], "Factories drew workers to towns."),
          q("The Communist Manifesto was written by…", ["Adam Smith", "Marx and Engels", "John Locke", "Robert Owen"], 1, "1848."),
          q("The cotton gin's effect in the South:", ["ended slavery", "expanded cotton and slavery", "started railroads", "cut exports"], 1, "Cotton became far more profitable."),
        ],
      },
      {
        id: "hist-gilded", title: "Gilded Age & Progressive Era", sub: "Industry, immigration, reform, 1877–1920", tag: "New",
        cards: [
          C("Timeline", "Big business rose; reformers pushed back.", TL(["1869", "Transcontinental railroad"], ["1882", "Chinese Exclusion Act"], ["1886", "Haymarket affair; AFL founded"], ["1890", "Sherman Antitrust Act; Wounded Knee"], ["1892", "Ellis Island opens"], ["1896", "Plessy v. Ferguson"], ["1898", "Spanish-American War"], ["1906", "Meat Inspection, Pure Food and Drug Acts"], ["1920", "19th Amendment: women's suffrage"]), "Growth, conflict, reform."),
          C("Key people", "Builders, critics, reformers.", TI(["Andrew Carnegie", "Steel; 'Gospel of Wealth'"], ["John D. Rockefeller", "Standard Oil trust"], ["Jane Addams", "Hull House settlement, Chicago"], ["Ida B. Wells", "Anti-lynching journalism"], ["Theodore Roosevelt", "Trust-busting, conservation"], ["Upton Sinclair", "The Jungle (1906)"]), "Capital vs reform."),
          C("Cause & effect", "Problems of industrial capitalism drove Progressive reform.", DO("Industrial boom | railroads, steel, oil", "Monopolies and trusts | prices, political influence", "Workers and immigrants | low wages, dangerous jobs, slums", "Muckrakers expose abuses | Sinclair, Ida Tarbell, Jacob Riis", "Progressive laws | antitrust, food safety, 16th–19th Amendments"), "Exposure → reform."),
          C("Primary sources", "Emma Lazarus wrote 'The New Colossus' (1883) to raise money for the Statue of Liberty's pedestal. In Plessy v. Ferguson (1896), Justice John Marshall Harlan dissented alone from the ruling that upheld segregation.", PS("Give me your tired, your poor, / Your huddled masses yearning to breathe free… — and — Our Constitution is color-blind, and neither knows nor tolerates classes among citizens.", "Emma Lazarus, 1883; Justice Harlan, Plessy v. Ferguson dissent, 1896"), "Ideals of welcome and equality, against exclusion and Jim Crow."),
          C("Historians debate", "Robber barons and reformers.", DB(["Matthew Josephson (1934) [1]", "The Robber Barons: industrialists got rich through fraud and monopoly."], ["Allan Nevins (1940)", "Industrial statesmen: they built the efficient economy that made the U.S. strong."], ["Richard Hofstadter (1955) [2]", "Progressives were an anxious middle class losing status."], ["Robert Wiebe (1967) [3]", "Progressives were new professionals seeking order and expertise."]), "Villains or builders; status or order?"),
          C("Essay practice", "Plan before you reveal.", ES("To what extent did Progressive Era reforms address the problems of industrialization?", "Thesis | Significant reforms for the middle class; limited for Black Americans and many workers.", "Business | Sherman Act enforcement, trust-busting, Federal Reserve 1913.", "Consumers & workers | Pure Food and Drug Act; state labor laws; Triangle fire reforms.", "Democracy | 17th (direct Senate election) and 19th Amendments.", "Limits | Jim Crow untouched; Chinese exclusion; weak unions.", "Conclusion | Real but uneven reform."), "Extent: successes and limits."),
          C("Flashcards", "Spaced review cards.", FC(["Sherman Antitrust Act", "1890; outlawed monopolies and trusts in restraint of trade"], ["Plessy v. Ferguson", "1896; 'separate but equal' upheld"], ["Muckrakers", "Journalists exposing corruption and abuse"], ["16th Amendment", "1913; federal income tax"], ["19th Amendment", "1920; women's right to vote"]), "Laws and amendments."),
        ],
        quiz: [
          q("Plessy v. Ferguson (1896)…", ["ended segregation", "upheld 'separate but equal'", "created unions", "banned immigration"], 1, "Overturned by Brown in 1954."),
          q("The Jungle led to…", ["the 19th Amendment", "the Meat Inspection Act", "the Sherman Act", "Chinese Exclusion"], 1, "1906 food-safety laws."),
          ord("Put in order", ["Chinese Exclusion Act", "Sherman Antitrust Act", "Plessy v. Ferguson", "19th Amendment"], "1882, 1890, 1896, 1920."),
          fill("Jane Addams founded ___ House.", ["Hull"], "Chicago settlement house, 1889."),
        ],
      },
      {
        id: "hist-dep", title: "Depression & New Deal", sub: "Collapse and response, 1929–1941",
        cards: [
          C("Timeline", "From boom to bust to a new role for government.", TL(["Oct 1929", "Stock market crash"], ["1930", "Smoot-Hawley Tariff"], ["1930–33", "About 9,000 banks fail"], ["1932", "Bonus Army; FDR elected"], ["1933", "Bank holiday; First Hundred Days"], ["1933", "Hitler takes power in Germany"], ["1935", "Social Security Act; Wagner Act"], ["1937–38", "Recession within the Depression"]), "Crash → collapse → New Deal."),
          C("Cause & effect", "Why a crash became a decade-long depression.", DO("1920s weaknesses | farm debt, unequal income, speculation on margin", "Crash (1929) | wealth and confidence vanish", "Bank failures | savings lost, credit shrinks", "Money supply falls | Fed doesn't stop it; gold standard", "Trade collapses | Smoot-Hawley and retaliation", "Unemployment ~25% (1933) | worldwide depression"), "Banks and money turned a crash into a depression."),
          C("The New Deal: 3 Rs", "FDR's programs aimed at relief, recovery, and reform.", TI(["Relief", "CCC, WPA: jobs for the unemployed"], ["Recovery", "AAA (farms), NIRA (industry)"], ["Reform", "FDIC, SEC, Glass-Steagall"], ["Social Security", "Old-age pensions, unemployment insurance"], ["Labor", "Wagner Act: right to unionize"], ["Critics", "Huey Long (left), Liberty League (right), Court"]), "Relief, recovery, reform."),
          C("Primary source", "Franklin D. Roosevelt's First Inaugural Address (March 4, 1933), delivered as banks closed across the country.", PS("So, first of all, let me assert my firm belief that the only thing we have to fear is fear itself—nameless, unreasoning, unjustified terror which paralyzes needed efforts to convert retreat into advance.", "Franklin D. Roosevelt, First Inaugural Address, 1933"), "Restoring confidence was itself policy."),
          C("Historians debate", "Causes and the New Deal's record.", DB(["Milton Friedman [1] & Anna Schwartz (1963)", "The Fed let the money supply collapse; monetary failure caused the Great Contraction."], ["Keynesians", "Collapsing demand and spending; government should have spent more."], ["Barry Eichengreen (1992) [2]", "Golden Fetters: the gold standard spread and deepened the Depression."], ["New Left critics (Barton Bernstein, 1968)", "The New Deal saved capitalism but did little to redistribute power."]), "Money, demand, or gold?"),
          C("Essay practice", "Plan before you reveal.", ES("Evaluate the effectiveness of the New Deal in responding to the Great Depression.", "Thesis | Effective at relief and reform; recovery stayed incomplete until WWII spending.", "Relief | Millions employed by the CCC and WPA.", "Reform | FDIC ended bank runs; SEC; Social Security lasts.", "Recovery limits | 1937–38 recession; unemployment still high in 1939.", "Exclusions | Farm and domestic workers (many Black workers) left out of Social Security at first.", "Conclusion | Changed government's role permanently."), "Separate relief, recovery, reform."),
          C("Flashcards", "Spaced review cards.", FC(["Black Tuesday", "Oct 29, 1929, stock crash"], ["FDIC", "Federal deposit insurance, 1933"], ["Social Security Act", "1935; pensions and unemployment insurance"], ["Dust Bowl", "1930s Plains drought and dust storms"], ["Court-packing plan", "FDR's failed 1937 attempt to add justices"]), "Programs and events."),
        ],
        quiz: [
          q("Which New Deal program insures bank deposits?", ["WPA", "FDIC", "AAA", "CCC"], 1, "Created 1933."),
          q("Friedman and Schwartz blamed the Depression mainly on…", ["tariffs", "the Fed's monetary contraction", "the Dust Bowl", "World War I debts"], 1, "Money supply fell about a third."),
          ord("Put in order", ["Stock market crash", "FDR elected", "Social Security Act", "Recession of 1937–38"], "1929, 1932, 1935, 1937."),
          fill("FDR: 'the only thing we have to fear is ___ itself'", ["fear"], "1933 inaugural."),
        ],
      },
      {
        id: "hist-ww2", title: "World War II", sub: "1939–1945",
        cards: [
          C("Timeline", "Global war in Europe and the Pacific.", TL(["1938", "Munich Agreement (appeasement)"], ["Sept 1, 1939", "Germany invades Poland"], ["June 1941", "Germany invades the USSR"], ["Dec 7, 1941", "Pearl Harbor"], ["June 1942", "Midway"], ["1942–43", "Stalingrad"], ["June 6, 1944", "D-Day"], ["May 8, 1945", "V-E Day"], ["Aug 6 & 9, 1945", "Hiroshima, Nagasaki"], ["Sept 2, 1945", "Japan surrenders"]), "Poland → Pearl Harbor → D-Day → surrender."),
          C("Cause & effect", "How the 1930s led to war.", DO("Versailles grievances + Depression | extremism grows", "Fascist expansion | Manchuria 1931, Ethiopia 1935", "Appeasement | Rhineland 1936, Munich 1938", "Nazi-Soviet Pact | Aug 1939", "Invasion of Poland | Britain and France declare war", "Pearl Harbor | U.S. enters"), "Aggression met appeasement until 1939."),
          C("Key people & the Holocaust", "The Nazi regime murdered about six million Jews, along with Roma, disabled people, and others. The 'Final Solution' was coordinated at the Wannsee Conference (January 1942).", TI(["Adolf Hitler", "Nazi dictator"], ["Winston Churchill", "British PM from 1940"], ["Franklin D. Roosevelt", "U.S. president to April 1945"], ["Joseph Stalin", "Soviet leader"], ["Hideki Tojo", "Japanese PM"], ["Harry Truman", "Ordered atomic bombings"]), "Total war, genocide, and a new world order."),
          C("Primary source", "Franklin D. Roosevelt's address to Congress on December 8, 1941, asking for a declaration of war on Japan.", PS("Yesterday, December 7th, 1941—a date which will live in infamy—the United States of America was suddenly and deliberately attacked by naval and air forces of the Empire of Japan.", "Franklin D. Roosevelt, address to Congress, 1941"), "Pearl Harbor ended American isolationism."),
          C("Historians debate", "Two long arguments.", DB(["Intentionalists", "The Holocaust followed from Hitler's long-held plan."], ["Functionalists", "It escalated step by step through competing Nazi agencies and the war."], ["Orthodox view on the bomb (Stimson [2], 1947)", "Atomic bombs ended the war and saved lives an invasion would have cost."], ["Revisionists (Gar Alperovitz [1], 1965)", "Japan was near surrender; the bomb was also meant to impress the USSR."]), "Plan vs escalation; necessity vs diplomacy."),
          C("Essay practice", "Plan before you reveal.", ES("Explain why the Allies won World War II.", "Thesis | Industrial capacity and the Soviet front, combined with coalition strategy.", "Production | U.S. 'arsenal of democracy'; Lend-Lease.", "Eastern Front | Most German losses; Stalingrad turning point.", "Turning points | Midway, El Alamein, D-Day.", "Axis mistakes | Two-front war; invading the USSR; Pearl Harbor.", "Conclusion | Resources and alliance beat early Axis gains."), "Several causes, ranked."),
          C("Flashcards", "Spaced review cards.", FC(["Munich Agreement", "1938 appeasement; Sudetenland given to Germany"], ["Pearl Harbor", "Dec 7, 1941"], ["Midway", "June 1942; Pacific turning point"], ["D-Day", "June 6, 1944, Normandy landings"], ["Japanese American internment", "Executive Order 9066, 1942"]), "Battles and decisions."),
        ],
        quiz: [
          fill("Germany invaded Poland on Sept 1, ___", ["1939"], "Britain and France declared war."),
          q("Turning point in the Pacific", ["Midway", "Stalingrad", "El Alamein", "Dunkirk"], 0, "June 1942."),
          ord("Put in order", ["Munich Agreement", "Pearl Harbor", "D-Day", "Japan surrenders"], "1938, 1941, 1944, 1945."),
          q("Revisionists on the atomic bomb argue…", ["it saved a million lives", "it was partly aimed at the USSR", "Japan attacked first", "Germany built it"], 1, "Alperovitz, Atomic Diplomacy."),
        ],
      },
      {
        id: "hist-crm", title: "Civil Rights Movement", sub: "Making the 14th Amendment real",
        cards: [
          C("Timeline", "Courts, protest, and federal law.", TL(["1948", "Truman desegregates the military"], ["1954", "Brown v. Board [1] of Education"], ["1955", "Emmett Till murdered; Montgomery Bus Boycott begins"], ["1957", "Little Rock Nine"], ["1960", "Greensboro sit-ins; SNCC"], ["1961", "Freedom Rides"], ["1963", "Birmingham; March on Washington"], ["1964", "Civil Rights Act"], ["1965", "Selma; Voting Rights Act"], ["1968", "King assassinated; Fair Housing Act"]), "Brown → boycott → sit-ins → laws."),
          C("Strategies & people", "Many strategies, many leaders.", TI(["Thurgood Marshall", "NAACP lawyer; won Brown"], ["Rosa Parks", "Arrest sparked the boycott"], ["Martin Luther King Jr.", "Nonviolent direct action"], ["Ella Baker", "Grassroots organizer; helped found SNCC"], ["Fannie Lou Hamer", "Voting rights, Mississippi"], ["Malcolm X", "Black nationalism, self-defense"]), "Courts, nonviolence, grassroots, Black Power."),
          C("Primary source", "Chief Justice Earl Warren wrote for a unanimous Supreme Court in Brown v. Board of Education (May 17, 1954), overturning Plessy for public schools.", PS("We conclude that in the field of public education the doctrine of \"separate but equal\" has no place. Separate educational facilities are inherently unequal.", "Brown v. Board of Education, 347 U.S. 483 (1954)"), "Law changed first; enforcement took protest."),
          C("Historians debate", "Who made the movement?", DB(["Top-down", "Supreme Court rulings, national leaders, and federal laws drove change."], ["Bottom-up (local studies)", "Local people, churches, students, and women organizers did the work."], ["Jacquelyn Dowd Hall (2005) [2]", "The 'long civil rights movement' began in the 1930s–40s and reached past 1968 and the South."]), "Leaders, locals, or a longer story?"),
          C("Essay practice", "Plan before you reveal.", ES("Evaluate the relative importance of the courts and grassroots activism in the civil rights movement.", "Thesis | Courts set the legal foundation; activism forced enforcement and new laws.", "Courts | Brown (1954); Browder v. Gayle ended bus segregation.", "Activism | Boycott, sit-ins, Freedom Rides, Birmingham, Selma.", "Federal response | 1964 and 1965 Acts after televised violence.", "Limits | Northern segregation, economic inequality persisted.", "Conclusion | Interdependent, activism decisive for enforcement."), "Weigh both factors."),
          C("Flashcards", "Spaced review cards.", FC(["Brown v. Board", "1954; school segregation unconstitutional"], ["Montgomery Bus Boycott", "1955–56; 381 days"], ["Civil Rights Act of 1964", "Banned discrimination in public accommodations and jobs"], ["Voting Rights Act of 1965", "Federal oversight; banned literacy tests"], ["24th Amendment", "1964; banned poll taxes in federal elections"]), "Cases, campaigns, laws."),
        ],
        quiz: [
          q("Brown v. Board overturned…", ["Dred Scott", "Plessy v. Ferguson", "Marbury v. Madison", "Roe v. Wade"], 1, "For public schools."),
          ord("Put in order", ["Brown v. Board", "Greensboro sit-ins", "March on Washington", "Voting Rights Act"], "1954, 1960, 1963, 1965."),
          q("Which law banned literacy tests for voting?", ["Civil Rights Act 1957", "Voting Rights Act 1965", "Fair Housing Act", "24th Amendment"], 1, "Plus federal oversight."),
          fill("'Separate educational facilities are inherently ___'", ["unequal"], "Brown, 1954."),
        ],
      },
      {
        id: "hist-mod", title: "The Modern World", sub: "Decolonization to the present",
        cards: [
          C("Timeline", "From empire's end to a connected, contested world.", TL(["1947", "India and Pakistan independent"], ["1960", "'Year of Africa': 17 nations independent"], ["1973", "Oil embargo"], ["1974", "Nixon resigns (Watergate)"], ["1979", "Iranian Revolution; China's reforms begin"], ["1989", "Berlin Wall falls"], ["1994", "End of apartheid in South Africa"], ["2001", "September 11 attacks"], ["2008", "Global financial crisis"], ["2020", "COVID-19 pandemic"]), "Decolonization, globalization, new conflicts."),
          C("Themes", "The big patterns since 1945.", TI(["Decolonization", "India 1947; Africa 1950s–70s"], ["Globalization", "Trade, WTO 1995, supply chains"], ["U.S. politics", "Watergate, Reagan Revolution, polarization"], ["Integration", "European Union 1993"], ["Tech", "Internet, smartphones, social media"], ["Conflict", "Terrorism, Iraq and Afghanistan wars"]), "Connected and contested."),
          C("Cause & effect: 1970s to now in the U.S.", "How trust and the economy shifted politics.", DO("Vietnam + Watergate | trust in government falls", "Stagflation (1970s) | inflation plus unemployment", "Reagan (1981) | tax cuts, deregulation, defense buildup", "End of the Cold War | 'unipolar moment'", "9/11 (2001) | War on Terror", "2008 crisis | Great Recession, bank rescue"), "Crisis reshapes politics each decade."),
          C("Primary source", "President Ronald Reagan spoke at the Brandenburg Gate in West Berlin on June 12, 1987. The Wall fell on November 9, 1989.", PS("General Secretary Gorbachev, if you seek peace, if you seek prosperity for the Soviet Union and Eastern Europe, if you seek liberalization: Come here to this gate! Mr. Gorbachev, open this gate! Mr. Gorbachev, tear down this wall!", "Ronald Reagan, Berlin, 1987"), "Symbolic pressure near the Cold War's end."),
          C("Historians debate", "What kind of world followed the Cold War?", DB(["Francis Fukuyama (1989; book 1992) [1]", "'The End of History': liberal democracy had won the battle of ideas."], ["Samuel Huntington (1993; book 1996) [2]", "'Clash of Civilizations': culture and religion would drive future conflict."], ["Recent views", "A multipolar world: China's rise, renewed great-power rivalry."]), "Convergence or conflict?"),
          C("Essay practice", "Plan before you reveal.", ES("Analyze how globalization has changed the U.S. economy since 1980.", "Thesis | Cheaper goods and growth, with job losses in manufacturing.", "Trade | NAFTA 1994; China joins WTO 2001.", "Tech | Internet economy; automation.", "Losers | Rust Belt manufacturing decline; wage stagnation.", "Shocks | 2008 crisis; pandemic supply chains.", "Conclusion | Uneven gains drive today's politics."), "Benefits and costs."),
          C("Flashcards", "Spaced review cards.", FC(["Decolonization", "End of European empires, about 1945–1975"], ["Watergate", "Scandal; Nixon resigns Aug 1974"], ["Maastricht Treaty", "Created the EU, in force 1993"], ["9/11", "Sept 11, 2001; al-Qaeda attacks"], ["Great Recession", "2007–09; housing and financial collapse"]), "Recent turning points."),
        ],
        quiz: [
          q("India gained independence in…", ["1919", "1947", "1960", "1975"], 1, "And partition created Pakistan."),
          ord("Put in order", ["Nixon resigns", "Berlin Wall falls", "September 11", "Financial crisis"], "1974, 1989, 2001, 2008."),
          q("Fukuyama's 'End of History' argued…", ["civilizations will clash", "liberal democracy won the contest of ideas", "communism would return", "history is cyclical"], 1, "1989 essay."),
          fill("Apartheid ended in South Africa in ___", ["1994"], "Mandela elected."),
        ],
      },
      {
        id: "am-histog", title: "Writing American History", sub: "Frontier, consensus, and social history", tier: 3,
        cards: [
          C("Schools of interpretation", "Each generation rewrote the American story.", TL(["1893", "Frederick Jackson Turner: the frontier thesis [1]"], ["1913", "Charles Beard: economic interpretation of the Constitution"], ["1955", "Louis Hartz: liberal consensus [2]"], ["1960s–70s", "New social history: workers, women, the enslaved"], ["1987", "Patricia Limerick: the West as conquest [3]"], ["2000s", "Transnational and Atlantic history"]), "Frontier → conflict → consensus → social → global."),
          C("Historians debate", "What defines America?", DB(["Turner (1893)", "The frontier made Americans individualist and democratic [1]."], ["Hartz (1955)", "No feudal past, so Lockean liberal consensus dominates [2]."], ["Limerick (1987)", "The West was conquest of Native and Mexican peoples, not an empty frontier [3]."], ["Rogers Smith (1997)", "'Multiple traditions': liberalism coexisted with ascriptive, racial hierarchy [4]."]), "Consensus vs multiple traditions."),
          C("Essay practice", "Plan first.", ES("Is American history best understood as consensus or conflict?", "Thesis | Conflict over who belongs, within shared liberal language.", "Consensus | Hartz; shared constitutionalism.", "Conflict | Beard; slavery; labor.", "Synthesis | Smith's multiple traditions.", "Evidence | Civil War, Reconstruction, Civil Rights.", "Conclusion | Shared words, contested meanings."), "Historiographical essay."),
          C("Practice: schools of interpretation", "Reveal one step at a time.", PR(
            ["Medium", "Turner's frontier thesis in one line?", ["The frontier shaped American democracy and individualism"], "Frontier made Americans [1]"],
            ["Medium", "Limerick's critique?", ["West as conquest, not process", "Continuity after 1890"], "The West as a place [3]"],
            ["Hard", "Smith's 'multiple traditions' vs Hartz?", ["Hartz: liberal consensus [2]", "Smith: liberal, republican, and ascriptive (racial, gender) traditions"], "Illiberal traditions matter [4]"]
          ), "Know the schools."),
          C("Flashcards", "Spaced review cards.", FC(["Frontier thesis", "Turner, 1893"], ["Liberal consensus", "Hartz, The Liberal Tradition in America, 1955"], ["New Western History", "Limerick, The Legacy of Conquest, 1987"], ["Multiple traditions", "Rogers Smith, Civic Ideals, 1997"]), "Schools."),
        ],
        quiz: [
          q("Turner's thesis concerns…", ["slavery", "the frontier", "the Constitution", "immigration"], 1, "1893."),
          q("Hartz argued America lacked…", ["slavery", "a feudal past", "a frontier", "parties"], 1, "So liberalism dominated."),
          q("Rogers Smith's view is…", ["frontier", "multiple traditions", "economic", "consensus"], 1, "Civic Ideals."),
        ],
        links: [["gov-theory", "Liberalism and civic republicanism are also central topics in political theory."], ["hist-early", "Beard's interpretation of the Constitution."]],
        refs: ["Turner, Frederick Jackson. \"The Significance of the Frontier in American History.\" Annual Report of the American Historical Association for 1893 (1894).", "Hartz, Louis. The Liberal Tradition in America. Harcourt, Brace, 1955.", "Limerick, Patricia Nelson. The Legacy of Conquest. W. W. Norton, 1987.", "Smith, Rogers M. Civic Ideals. Yale University Press, 1997."],
      },
      {
        id: "am-front", title: "Frontiers: Slavery & Capitalism", sub: "The 'New History of Capitalism' debate", tier: 4,
        cards: [
          C("The debate", "Was slavery central to American capitalism? This is one of the most contested questions in the field today.", DB(["Edward Baptist (2014)", "Rising cotton output came from violent 'pushing' of enslaved workers [1]."], ["Sven Beckert (2014)", "'War capitalism': cotton empire built on slavery and expropriation [2]."], ["Olmstead & Rhode (2018)", "Economic historians: productivity came mostly from better cotton seed varieties; criticized Baptist's data [3]."], ["Fogel & Engerman (1974)", "Time on the Cross: slavery was profitable and efficient. Hotly contested, especially on its treatment of the enslaved [4]."]), "History vs economics on slavery's role."),
          C("Method lesson", "Why the two disciplines disagree.", SP(["Historians (NHC)", ["Narrative, archives, violence", "Capitalism as a system", "Qualitative evidence"]], ["Economic historians", ["Quantitative data", "Counterfactuals (cliometrics)", "Productivity accounting"]]), "Same evidence, different tools."),
          C("Essay practice", "Plan first.", ES("Evaluate the claim that slavery was the foundation of American economic growth.", "Thesis | Central to cotton and finance, but not the only source of growth.", "Cotton | Largest export before 1860.", "Productivity | Baptist vs Olmstead-Rhode.", "Finance | Mortgages on enslaved people.", "Counterpoint | Northern industry, immigration, land.", "Conclusion | Central, not sole."), "Interdisciplinary debate."),
          C("Worked: the cotton productivity debate", "Testing Baptist's claim [1][3].", ST("Claim: torture ('whipping machine') raised picking rates | Baptist [1]", "Counter: new seed varieties raised productivity | Olmstead & Rhode [3]", "Data: picking records over time by seed type | evidence", "Result: improved varieties explain most gains | economists", "Shared ground: slavery was central to capitalism, its brutality undeniable | synthesis"), "Evidence decides mechanism."),
          C("Practice", "Reveal one step at a time.", PR(
            ["Medium", "Fogel & Engerman's controversial claim?", ["Slave agriculture was efficient and profitable"], "Time on the Cross [4]"],
            ["Hard", "Beckert's 'war capitalism'?", ["Violent expropriation of land and labor", "Preceded industrial capitalism"], "Empire of Cotton [2]"]
          ), "Positions."),
          C("Flashcards", "Spaced review cards.", FC(["The Half Has Never Been Told", "Baptist, 2014"], ["Empire of Cotton", "Beckert, 2014"], ["Time on the Cross", "Fogel & Engerman, 1974"], ["Olmstead & Rhode", "Biological innovation (cotton seed) critique, 2018"]), "Books."),
        ],
        quiz: [
          q("Olmstead & Rhode attribute cotton productivity mainly to…", ["violence", "seed varieties", "railroads", "tariffs"], 1, "Biological innovation."),
          q("Beckert's term is…", ["war capitalism", "gatekeeper state", "liberal consensus", "dual power"], 0, "Empire of Cotton."),
          fill("Time on the Cross was published in ___", ["1974"], "Fogel & Engerman."),
        ],
        links: [["af-slave", "The African side of the same economy."], ["biz-front", "Productivity accounting uses tools from finance and economics."]],
        refs: ["Baptist, Edward E. The Half Has Never Been Told. Basic Books, 2014.", "Beckert, Sven. Empire of Cotton: A Global History. Alfred A. Knopf, 2014.", "Olmstead, Alan L. & Paul W. Rhode. \"Cotton, Slavery, and the New History of Capitalism.\" Explorations in Economic History 67 (2018): 1–17.", "Fogel, Robert W. & Stanley L. Engerman. Time on the Cross. Little, Brown, 1974."],
      },
      { id: "am-ol1", title: "The Early Republic's Expansion", sub: "Jacksonian democracy, Manifest Destiny", tier: 2, outline: ["Jacksonian democracy and the Second Party System", "Indian Removal (1830) and its historiography", "Manifest Destiny and the Mexican-American War"] },
      { id: "am-ol2", title: "America since 2008", sub: "Recent history and its debates", tier: 2, outline: ["The Great Recession and its politics", "Polarization research", "Writing recent history: sources and limits"] },
    ],
  },
  {
    id: "biz", name: "Business (MBA)", c: "#0D9488", on: "#FFFFFF", g: ["#14B8A6", "#0369A1"], icon: IC.biz,
    blurb: "A full MBA path that starts with buying a small business. Track A walks through a laundromat deal financed with an SBA 7(a) loan; Track B is the MBA core; Track C holds electives.",
    units: [
      {
        id: "biz-fin", track: "Track A · Buying a Small Business", course: "Deal Track", title: "Reading the Financials", sub: "P&L, balance sheet, cash flow, and how they connect", tag: "Start here",
        cards: [
          C("Three statements, three questions", "Every deal starts with three reports. The P&L asks “did we make money this year?” The balance sheet asks “what do we own and owe today?” The cash flow statement asks “where did the cash actually go?” Watch how one laundromat's numbers flow between them.", AN("statements"), "P&L = a period's results. Balance sheet = one moment. Cash flow = the cash story that connects them."),
          C("A laundromat P&L", "Sample store, one year. Revenue minus every expense leaves net income. Some lines are real operating costs; others (owner pay, interest, depreciation, one-time items) get added back later when you value the business.", TI(["Revenue $300,000", "self-serve wash/dry $255k · wash-and-fold $35k · vending $10k"], ["Utilities $75,000", "water/sewer, gas, electric: about 25% of revenue"], ["Rent $48,000", "plus attendant wages $36,000"], ["Owner salary $40,000", "the seller pays himself through payroll"], ["Other costs $36,000", "repairs & supplies, insurance, card fees, a one-time $5k flood repair, $4k personal car/phone"], ["D&A + interest $28,000", "depreciation $20k · interest on an equipment loan $8k"], ["Net income $33,000", "$300,000 − $267,000 of expenses"]), "Net income = revenue − all expenses = $33,000."),
          C("Cash flow ties it together", "Start from net income, add back non-cash depreciation, then subtract cash spent on equipment, debt principal, and owner draws. The ending cash lands on the balance sheet.", ST("Operating: $33,000 + @n{$20,000} = $53,000 | net income + depreciation (non-cash)", "Investing: @n{−$12,000} | bought a new dryer (capex)", "Financing: −$15,000 − $20,000 = @n{−$35,000} | loan principal + owner distributions", "Net change: 53,000 − 12,000 − 35,000 = @n{+$6,000} | cash went from $14,000 to $20,000", "Balance sheet: Assets = Liabilities + Equity | $166k = $60k loan + $106k equity"), "Profit isn't cash. Depreciation, capex, and principal payments make them differ."),
          C("Deal lingo cheat sheet", "You'll hear these on every broker call. Each one gets its own lesson in this track; the full glossary is on the Business page.", TI(["SDE", "Seller's Discretionary Earnings: total benefit to one owner-operator"], ["EBITDA", "earnings before interest, taxes, depreciation, amortization"], ["Add-back", "an expense added back because a new owner won't have it"], ["DSCR", "cash flow ÷ annual debt payments"], ["LOI", "letter of intent: the non-binding offer that starts diligence"], ["FF&E", "furniture, fixtures & equipment: washers, dryers, carts, change machines"]), "Learn the six words first: SDE, EBITDA, add-back, DSCR, LOI, FF&E."),
        ],
        quiz: [
          q("Which statement shows what the business owns and owes on one date?", ["P&L", "Balance sheet", "Cash flow statement", "Tax return"], 1, "Assets = liabilities + equity, at a moment in time."),
          fill("Revenue $300,000, expenses $267,000. Net income = $___", ["33000", "33,000", "$33,000"], "300,000 − 267,000 = 33,000."),
          q("Why is depreciation added back in operating cash flow?", ["It's illegal to deduct", "It's an expense that uses no cash this year", "Lenders require it", "It's paid by the seller"], 1, "The cash left when the machine was bought; depreciation spreads that cost out on paper."),
          q("Buying a $12,000 dryer appears in which cash flow section?", ["Operating", "Investing", "Financing", "It doesn't"], 1, "Capital expenditures are investing activities."),
          ord("Order the cash flow statement", ["Operating activities", "Investing activities", "Financing activities", "Net change in cash"], "Operating, investing, financing, then the net change that hits the balance sheet."),
        ],
      },
      {
        id: "biz-sde", track: "Track A · Buying a Small Business", course: "Deal Track", title: "SDE vs EBITDA & Add-backs", sub: "What the business really earns for you",
        cards: [
          C("Two ways to measure earnings", "Small, owner-run businesses are usually priced on SDE. Larger ones with a paid manager use EBITDA. The difference is mostly the owner's own pay.", SP(["SDE", ["total benefit to one full-time owner", "adds back the owner's salary and perks", "common for deals under roughly $1–2M", "most laundromat listings use it"]], ["EBITDA", ["assumes a paid manager runs it", "keeps a market-rate manager salary as a cost", "used for larger deals and by lenders", "“adjusted EBITDA” adds back one-time items"]]), "SDE = adjusted EBITDA + one owner's salary and benefits."),
          C("The waterfall: $33k to $110k", "Same laundromat. Start at net income and add back items a new owner won't pay or that don't reflect ongoing operations.", AN("waterfall"), "Net income $33k → EBITDA $61k → adjusted EBITDA $70k → SDE $110k."),
          C("Do the math", "Each add-back needs proof: a receipt, a payroll record, a bank statement.", ST("EBITDA = 33,000 + @n{8,000} + @n{20,000} = 61,000 | + interest + depreciation (no income tax at this pass-through)", "Adjusted EBITDA = 61,000 + @n{5,000} + @n{4,000} = 70,000 | + one-time flood repair + personal car/phone", "SDE = 70,000 + @n{40,000} = @n{110,000} | + the owner's salary"), "Every add-back must be documented and non-recurring or truly discretionary."),
          C("Legit add-back or red flag?", "Brokers love add-backs because they raise SDE, and the price rises with it. Push back on anything a new owner will still have to pay.", SP(["Usually legit", ["owner's salary and payroll taxes (counted once, for one owner)", "true one-time costs with receipts", "personal expenses run through the business", "interest and depreciation (but see capex)"]], ["Red flags", ["“unreported cash revenue”: you can't verify it, and lenders won't count it", "family on payroll who actually work", "repairs that recur every year", "depreciation on worn machines you must replace soon"]]), "If you'd still pay it after closing, it's not an add-back."),
        ],
        quiz: [
          fill("Net income $33k, interest $8k, depreciation $20k. EBITDA = $___k", ["61", "61k", "$61k", "61000", "61,000"], "33 + 8 + 20 = 61."),
          q("SDE differs from adjusted EBITDA mainly by…", ["income taxes", "one owner's salary and benefits", "rent", "depreciation"], 1, "SDE adds back the owner-operator's compensation."),
          q("The seller says the store makes $30k of unreported cash. How should you treat it?", ["Add it to SDE", "Pay extra for it", "Ignore it for valuation; you can't verify it", "Split it 50/50"], 2, "Unverifiable income isn't bankable, and claiming it means taxes weren't paid on it."),
          q("Which is the best add-back?", ["Annual machine repairs", "A one-time $5k flood repair with receipts", "Utilities", "Attendant wages you'll keep paying"], 1, "Non-recurring and documented."),
          ord("Order the waterfall", ["Net income", "+ interest, taxes, D&A = EBITDA", "+ one-time and personal items = adjusted EBITDA", "+ owner's salary = SDE"], "Each step adds one layer of add-backs."),
        ],
      },
      {
        id: "biz-val", track: "Track A · Buying a Small Business", course: "Deal Track", title: "Valuation & Multiples", sub: "What a fair price looks like",
        cards: [
          C("Price = earnings × multiple", "Most small businesses sell for a multiple of SDE. Treat these as rough, often-quoted ranges, not market data: many Main Street businesses trade around 2–3.5× SDE, and laundromats with long leases and newer machines are often quoted higher, roughly 3–5×+. For our $110k SDE store, each turn of the multiple moves the price $110k.", AN("multiple"), "@f{Price}{SDE} = multiple. $385,000 ÷ $110,000 = 3.5×."),
          C("Asset value vs earnings value", "Two floors and ceilings. Asset value is what the equipment (FF&E) would sell for. Earnings value is what the cash flow supports. A healthy business sells above its asset value; you're paying for earnings plus goodwill.", SP(["Asset value", ["used value of washers, dryers, change machines", "say $120,000 for this store", "a floor: it's what you'd recover in a sale", "matters most for weak earners"]], ["Earnings value", ["SDE × a market multiple", "$110k × 3.5 = $385,000", "includes goodwill (customers, location, lease)", "must be supported by debt service"]]), "Price − asset value = what you pay for goodwill. Here about $265k."),
          C("What moves the multiple", "Laundromat buyers mostly pay for a reliable location. These factors push the multiple up or down.", F("Lease ↑↓ | 10+ years left with options → higher; short or unassignable → much lower", "Equipment age ↑↓ | newer, efficient machines → higher; 15–20-year-old machines → lower (capex ahead)", "Verifiable revenue ↑↓ | card systems and utility bills that match the books → higher; cash-only, no records → lower", "Owner dependence ↑↓ | semi-absentee with an attendant team → higher", "Growth room ↑↓ | wash-and-fold, delivery, commercial accounts not yet tapped → higher"), "Lease length and equipment age drive laundromat value more than almost anything else."),
          C("Sanity-check the price", "A price only works if the business can pay its debt. That's the next lesson: the lender's DSCR test usually sets the real ceiling.", EQ("Price $385,000 = 3.5 × SDE = 5.5 × adjusted EBITDA", "@f{385,000}{110,000} = 3.5 · @f{385,000}{70,000} = 5.5", "Ceiling = what cash flow can repay with a cushion"), "Multiples start the conversation; cash flow ends it."),
        ],
        quiz: [
          fill("SDE $110,000 at a 3× multiple = $___", ["330000", "330,000", "$330,000", "330k"], "110,000 × 3 = 330,000."),
          q("Which most likely lowers a laundromat's multiple?", ["15 years left on the lease", "2 years left, no renewal option", "New card-operated machines", "Utility bills that match reported revenue"], 1, "Without a lease, the location (the business) can disappear."),
          q("Asset value is best described as…", ["SDE × multiple", "what the equipment would sell for", "the asking price", "annual revenue"], 1, "Used market value of the FF&E."),
          q("Price $385k, asset value $120k. The rest is roughly…", ["working capital", "goodwill", "debt", "depreciation"], 1, "$265k of goodwill: customers, location, reputation."),
        ],
      },
      {
        id: "biz-dscr", track: "Track A · Buying a Small Business", course: "Deal Track", title: "Debt Service & DSCR", sub: "Can the business pay the loan?",
        cards: [
          C("The loan payment formula", "A fully amortizing loan has equal monthly payments. L is the loan amount, r the monthly rate (annual ÷ 12), n the number of months.", ST("Payment = L · @f{r(1 + r)ⁿ}{(1 + r)ⁿ − 1} | standard amortization formula", "L = $360,000 · r = @f{0.105}{12} = 0.00875 · n = 120 | 10.5% for 10 years (illustrative rate)", "Payment ≈ @n{$4,858 / month} | about $58,292 per year of debt service"), "Annual debt service = monthly payment × 12."),
          C("DSCR: the lender's test", "Debt service coverage ratio = cash flow available for debt ÷ annual debt payments. At 1.00× every dollar goes to the bank. Lenders want a cushion: SBA's floor for standard 7(a) loans (over $350k) is 1.15×, measured on EBITDA-style operating cash flow, and many lenders' own policies want 1.20–1.25× or more.", EQ("DSCR = @f{cash flow available}{annual debt service}", "@f{$70,000}{$58,292} = @n{1.20×}", "below a 1.25× target: price, terms, or structure must change"), "Our deal at $385k misses a 1.25× target by a little."),
          C("Try it: deal calculator", "Slide the price, rate, term, and cash flow. The loan assumes 10% down on the price plus $15k of closing costs and working capital. Find the price that clears 1.25×.", AN("dscr"), "At 10.5% over 10 years, 1.25× supports a loan of about $346k: a price near $369k."),
          C("Ways to fix a thin DSCR", "When the numbers don't clear, you have levers.", F("Lower the price | the most direct fix: here about $369k clears 1.25×", "Seller note on standby | part of the price paid later; no payments during the SBA loan term", "More equity | a smaller loan means smaller payments", "Longer term | only if real estate is included (up to 25 years)", "Verify more cash flow | documented add-backs the lender accepts"), "Price and structure are both negotiable; the DSCR is not."),
        ],
        quiz: [
          fill("Cash flow $70,000, annual debt service $56,000. DSCR = ___", ["1.25", "1.25x", "1.25×"], "70,000 ÷ 56,000 = 1.25."),
          q("A DSCR of 0.95 means…", ["comfortable coverage", "cash flow doesn't cover the payments", "the loan is paid off", "a 95% down payment"], 1, "Below 1.0, the business can't make its payments from operations."),
          q("In the payment formula, r for a 9% annual rate is…", ["0.09", "9", "0.0075", "0.9"], 2, "0.09 ÷ 12 = 0.0075 per month."),
          q("Which change raises DSCR?", ["Higher interest rate", "Shorter term", "Lower purchase price", "Adding a seller note with monthly payments"], 2, "A smaller loan means a smaller annual debt service."),
        ],
      },
      {
        id: "biz-sba", track: "Track A · Buying a Small Business", course: "Deal Track", title: "SBA 7(a) Basics", sub: "How most small-business purchases get financed",
        cards: [
          C("The capital stack", "An SBA 7(a) loan is made by a bank and partly guaranteed by the SBA, so lenders will finance deals with little hard collateral. For a buyer taking over a business, SBA's rules (SOP 50 10 8.1, effective Oct 1, 2026) require at least 10% equity injection on the total project cost.", AN("stack"), "Total project $400k: SBA loan $360k (90%) + equity $40k (10%)."),
          C("Seller notes & standby", "A seller note means the seller finances part of the price. Under the current SOP, a seller note counts toward your 10% only if it's on full standby: no principal or interest payments for the entire life of the SBA loan (interest can accrue). Even then it can cover at most half of the required injection. A seller note with payments is allowed but counts as debt that DSCR must cover.", SP(["Full standby note", ["no payments for the whole 7(a) term", "can count for up to half of the 10%", "e.g. $20k of the $40k", "interest may accrue, paid after the SBA loan"]], ["Regular seller note", ["paid monthly alongside the SBA loan", "doesn't count as equity", "adds to annual debt service", "lowers DSCR"]]), "Standby = the seller waits until the bank is fully repaid."),
          C("Veteran exception (check this)", "Reported in SBA Procedural Notice guidance: when veterans will own at least 50% of the buyer, and the loan gets its SBA number between Nov 11, 2026 and Sept 30, 2027, limited sources like a standby seller note may supply up to all of the 10% injection. As a veteran, ask your SBA lender to confirm it applies to your deal before you count on it.", TI(["Normal rule", "at least half of the 10% from your own unborrowed cash"], ["Veteran exception", "standby seller debt may cover up to 100% of the 10% (temporary)"], ["Still required", "full standby, lender approval, valuation support"]), "Confirm eligibility and dates with the lender in writing."),
          C("Guarantees, collateral, terms", "The fine print every borrower signs.", TI(["Personal guarantee (PG)", "anyone owning 20% or more must guarantee the loan personally"], ["Collateral", "lender takes available business assets; may also lien a home with real equity; SBA won't decline solely for thin collateral"], ["Term", "up to 10 years for a business purchase; up to 25 with real estate"], ["Rate", "set by the lender within SBA caps, usually variable off Prime"], ["Size", "7(a) loans go up to $5 million"], ["Fees", "an upfront SBA guarantee fee, often financed into the loan"]), "PG + 10% down + 10-year term is the typical small-acquisition shape."),
        ],
        quiz: [
          fill("Total project $400,000. Minimum equity injection at 10% = $___", ["40000", "40,000", "$40,000", "40k"], "10% of 400,000."),
          q("For a seller note to count toward the equity injection, it must be…", ["paid monthly", "interest-only", "on full standby for the life of the SBA loan", "under $10,000"], 2, "No principal or interest payments during the 7(a) term."),
          q("Who must give a personal guarantee?", ["Only the CEO", "Owners of 20% or more", "Only if the loan is over $5M", "Nobody"], 1, "SBA requires guarantees from 20%+ owners."),
          q("Max term for a business acquisition without real estate?", ["5 years", "10 years", "25 years", "30 years"], 1, "Real estate can stretch to 25 years."),
          ord("Order a typical SBA deal", ["Sign an LOI", "Due diligence and lender underwriting", "SBA loan approval", "Closing"], "LOI first, then diligence and underwriting, approval, closing."),
        ],
      },
      { id: "biz-dd", track: "Track A · Buying a Small Business", course: "Deal Track", title: "Due Diligence Checklist", sub: "Verify before you buy", outline: ["Utility bills as a revenue proxy: water use per load should match reported loads", "Tax returns vs the books vs bank deposits (3 years)", "Equipment list: brand, age, condition, who services it", "Card-system and coin-counter reports; vending and wash-and-fold logs", "Permits, sewer/water capacity, pending rate hikes, environmental issues", "Staff, reviews, competitors within a few miles"] },
      { id: "biz-lease", track: "Track A · Buying a Small Business", course: "Deal Track", title: "Lease & Real Estate", sub: "The lease is the business", outline: ["Term remaining plus renewal options (lenders often want the lease to cover the loan term)", "Assignment clause: landlord consent, personal guarantee on the lease", "Rent escalations, CAM charges, who pays for plumbing and HVAC", "Exclusive-use clause so a rival can't open in the same center", "Buying the building: SBA term up to 25 years, different valuation"] },
      { id: "biz-unit", track: "Track A · Buying a Small Business", course: "Deal Track", title: "Working Capital & Unit Economics", sub: "Turns, cost per load, cash on hand", outline: ["Turns per day = loads per machine per day (a key laundromat metric)", "Revenue per machine and per square foot", "Cost per load: water, sewer, gas, electric, soap", "Working capital peg: the cash and supplies left in the business at closing", "Seasonality and cash reserves for repairs"] },
      { id: "biz-ops", track: "Track A · Buying a Small Business", course: "Deal Track", title: "Operations & Growth", sub: "Making the store earn more", outline: ["Wash-and-fold priced per pound", "Pickup and delivery routes and apps", "Commercial accounts: gyms, salons, Airbnb hosts, clinics", "Card/app payment systems and remote monitoring", "Pricing tests, machine mix upgrades, hours and attendants"] },
      {
        id: "mba-fa1", track: "Track B · MBA Core", course: "Financial Accounting", title: "Financial Accounting: The Accounting Equation", sub: "Debits, credits, and why the books balance",
        cards: [
          C("Everything balances", "Every transaction touches at least two accounts and keeps Assets = Liabilities + Equity true. Watch the laundromat buy a $12,000 dryer with $2,000 cash and a $10,000 loan.", AN("ledger"), "Assets = Liabilities + Equity, after every transaction."),
          C("Debits and credits", "Debit means left side, credit means right side; neither means good or bad. Each entry's debits equal its credits.", TI(["Assets", "increase with a debit"], ["Expenses", "increase with a debit"], ["Liabilities", "increase with a credit"], ["Equity", "increases with a credit"], ["Revenue", "increases with a credit"]), "DEA up with debits; LER up with credits (Dividends/draws, Expenses, Assets vs Liabilities, Equity, Revenue)."),
          C("Journal entries, step by step", "Record the dryer purchase, then a day of sales.", ST("Dr Equipment @n{12,000} | asset up", "Cr Cash 2,000 · Cr Notes payable 10,000 | asset down, liability up", "Dr Cash 900 · Cr Laundry revenue 900 | a day's card and coin sales", "Debits 12,900 = Credits 12,900 ✓ | the books balance"), "Total debits always equal total credits."),
          C("Accrual vs cash basis", "Many small businesses keep cash-basis books; GAAP uses accrual. Know which one you're reading in diligence.", SP(["Cash basis", ["record when cash moves", "simple; common for small owners", "can shift income between years"]], ["Accrual (GAAP)", ["record when earned or incurred", "matches revenue with its costs", "required for audited statements"]]), "Accrual matches costs to the revenue they produce."),
        ],
        quiz: [
          q("Buying equipment with a loan increases…", ["assets and equity", "assets and liabilities", "expenses and revenue", "only cash"], 1, "Equipment (asset) and notes payable (liability) both go up."),
          q("Revenue increases with a…", ["debit", "credit", "either", "neither"], 1, "Revenue is on the credit side."),
          fill("Assets $166k, liabilities $60k. Equity = $___k", ["106", "106k", "$106k"], "166 − 60 = 106."),
          q("Accrual accounting records revenue when…", ["cash arrives", "it's earned", "the year ends", "taxes are filed"], 1, "When earned, regardless of when cash moves."),
        ],
      },
      { id: "mba-fa2", track: "Track B · MBA Core", course: "Financial Accounting", title: "Financial Accounting: The Rest of the Course", sub: "Course path", outline: ["Revenue recognition and the matching principle", "Inventory, depreciation methods, and PP&E", "Liabilities, leases (ASC 842), and debt", "Ratio analysis: margins, ROA, ROE, current ratio, leverage", "Quality of earnings: what auditors and QoE reports check"] },
      {
        id: "mba-ma1", track: "Track B · MBA Core", course: "Managerial Accounting", title: "Managerial Accounting: Break-even", sub: "Fixed vs variable costs and contribution margin",
        cards: [
          C("Cost behavior", "Fixed costs stay flat as volume changes (rent, insurance, attendant schedule, loan payments). Variable costs rise with every load (water, sewer, gas, electric).", SP(["Fixed (per month)", ["rent $4,000", "attendants $3,000", "insurance and other $2,000", "debt payments $3,000", "total $12,000"]], ["Variable (per load)", ["water and sewer", "gas for dryers", "electricity", "about $1.50 per load (wash + dry)"]]), "Fixed costs don't move with volume; variable costs do."),
          C("Contribution margin", "Each load brings in $4.50 on average (wash + dry) and costs $1.50 in utilities. The $3.00 left over contributes to fixed costs, then to profit.", ST("CM per load = price − variable cost | the core idea", "= $4.50 − $1.50 = @n{$3.00} | per wash-and-dry load", "CM ratio = @f{3.00}{4.50} ≈ @n{67%} | of each sales dollar"), "Contribution margin pays the fixed costs first."),
          C("Break-even chart", "Break-even is where total revenue meets total cost. Below it you lose money on every month; above it each load adds $3 of profit.", AN("breakeven"), "Break-even loads = @f{fixed costs}{CM per load} = @f{12,000}{3.00} = 4,000 loads/month."),
          C("Using it to decide", "Break-even answers “what if” questions fast.", F("Raise price to $5.00 | CM $3.50 → break-even ≈ 3,429 loads", "Water rate hike +$0.25/load | CM $2.75 → ≈ 4,364 loads", "Target $6,000/month profit | (12,000 + 6,000) ÷ 3 = 6,000 loads", "Margin of safety | (actual − break-even) ÷ actual"), "Profit target: (fixed + target profit) ÷ CM per load."),
        ],
        quiz: [
          fill("Fixed costs $9,000/month, CM $3.00/load. Break-even = ___ loads", ["3000", "3,000"], "9,000 ÷ 3 = 3,000."),
          q("Which is a variable cost for a laundromat?", ["Rent", "Insurance", "Gas for dryers", "Loan payment"], 2, "Gas use rises with each dryer load."),
          q("Price $4.50, variable cost $1.50. CM ratio ≈", ["33%", "50%", "67%", "150%"], 2, "3.00 ÷ 4.50 ≈ 0.67."),
          q("If variable cost per load rises, break-even volume…", ["falls", "rises", "stays the same", "becomes zero"], 1, "A smaller CM per load means more loads are needed."),
        ],
      },
      { id: "mba-ma2", track: "Track B · MBA Core", course: "Managerial Accounting", title: "Managerial Accounting: The Rest of the Course", sub: "Course path", outline: ["Job and process costing; overhead allocation", "Activity-based costing", "Budgets and variance analysis", "Relevant costs: make vs buy, keep vs drop", "Performance metrics and balanced scorecard"] },
      {
        id: "mba-cf1", track: "Track B · MBA Core", course: "Corporate Finance", title: "Corporate Finance: Time Value & NPV", sub: "A dollar today beats a dollar tomorrow",
        cards: [
          C("Discounting", "Money later is worth less than money now because you could invest it. Present value shrinks a future cash flow by the discount rate for each year it waits.", EQ("PV = @f{CF@s{t}}{(1 + r)ᵗ}", "@f{$12,000}{(1.10)⁵} ≈ @n{$7,451}", "the same $12,000 is worth less the longer you wait"), "Discount future cash at your required return."),
          C("NPV of new washers", "Spend $40,000 now on efficient washers that add $12,000 a year for 5 years. At a 10% required return, watch each year's cash shrink to today's dollars.", AN("npv"), "NPV = PV of inflows − cost = $45,489 − $40,000 ≈ +$5,489 → accept."),
          C("The NPV formula", "Sum every discounted cash flow and subtract the upfront cost.", ST("NPV = @sum{t=1}{n} @f{CF@s{t}}{(1 + r)ᵗ} − C@s{0} | definition", "= @f{12,000}{1.1} + @f{12,000}{1.1²} + … + @f{12,000}{1.1⁵} − 40,000 | plug in", "= 10,909 + 9,917 + 9,016 + 8,196 + 7,451 − 40,000 | each year's PV", "= @n{+$5,489} | positive → creates value"), "NPV > 0 means the project beats your required return."),
          C("IRR and payback", "IRR is the discount rate that makes NPV exactly zero. Here it's about 15.2%, above the 10% hurdle. Payback ignores the time value of money: $40,000 ÷ $12,000 ≈ 3.3 years.", TI(["NPV", "dollars of value created; the best decision rule"], ["IRR", "≈ 15.2%: accept if above your hurdle rate"], ["Payback", "≈ 3.3 years; simple but ignores later cash and discounting"], ["Hurdle rate", "your required return, often the cost of capital"]), "When NPV and IRR disagree, trust NPV."),
        ],
        quiz: [
          fill("PV of $11,000 received in 1 year at 10% = $___", ["10000", "10,000", "$10,000"], "11,000 ÷ 1.1 = 10,000."),
          q("A project has NPV = −$2,000. You should…", ["accept", "reject", "accept if IRR is positive", "double it"], 1, "Negative NPV destroys value at your required return."),
          q("IRR is the rate at which…", ["NPV = 0", "payback = 1 year", "cash flows double", "taxes are zero"], 0, "By definition."),
          q("Raising the discount rate makes NPV…", ["higher", "lower", "unchanged", "exactly zero"], 1, "Future cash is discounted more heavily."),
        ],
      },
      { id: "mba-cf2", track: "Track B · MBA Core", course: "Corporate Finance", title: "Corporate Finance: The Rest of the Course", sub: "Course path", outline: ["Risk and return; diversification; CAPM", "Cost of capital and WACC", "Capital structure: debt vs equity", "Valuation: DCF and comparables", "Working capital management and dividends"] },
      {
        id: "mba-ec1", track: "Track B · MBA Core", course: "Economics for Managers", title: "Economics: Supply & Demand", sub: "How prices and quantities move",
        cards: [
          C("Shifting curves", "A new 300-unit apartment complex without in-unit laundry opens nearby. More people want laundromat service at every price, so demand shifts right: the market price and the quantity both rise.", AN("sd"), "Demand shifts right → price ↑, quantity ↑."),
          C("Movement vs shift", "A price change moves you along a curve. Anything else that changes buying or selling plans shifts the whole curve.", SP(["Shifts demand", ["income, population, tastes", "price of substitutes (in-unit washers)", "price of complements (detergent)"]], ["Shifts supply", ["input costs (water, gas rates)", "technology (efficient machines)", "number of sellers (new laundromat opens)"]]), "Only the good's own price causes a movement along the curve."),
          C("Elasticity", "Elasticity measures how much quantity responds to price. Laundry is a near-necessity with few cheap substitutes for renters, so demand tends to be fairly inelastic, which is why modest price increases often raise revenue. Test it before assuming it.", EQ("elasticity = @f{% change in quantity}{% change in price}", "price +10%, loads −4% → @f{−4%}{10%} = −0.4", "|−0.4| < 1 → inelastic: revenue rises"), "Inelastic demand: raising price increases revenue."),
          C("Macro forces", "Your store also rides the wider economy.", TI(["Interest rates", "SBA loans are often variable: Prime moves your payment"], ["Inflation", "raises utility and repair costs; pricing power matters"], ["Employment", "more jobs nearby → more customers"], ["Population growth", "southern Nevada's growth supports demand"]), "Variable-rate debt ties your DSCR to the Fed."),
        ],
        quiz: [
          q("A water-rate hike for all laundromats shifts…", ["demand right", "demand left", "supply left", "supply right"], 2, "Higher input costs reduce supply at every price."),
          q("Demand shifts right with supply unchanged. Equilibrium price…", ["falls", "rises", "stays the same", "goes to zero"], 1, "And quantity rises too."),
          fill("Price up 10%, quantity down 20%. Elasticity magnitude = ___", ["2", "2.0", "-2", "−2"], "20 ÷ 10 = 2: elastic."),
          q("With inelastic demand, a price increase usually…", ["lowers revenue", "raises revenue", "has no effect", "eliminates demand"], 1, "Quantity falls proportionally less than price rises."),
        ],
      },
      { id: "mba-ec2", track: "Track B · MBA Core", course: "Economics for Managers", title: "Economics: The Rest of the Course", sub: "Course path", outline: ["Costs, economies of scale, and market structures", "Pricing power, price discrimination, bundling", "Game theory basics for competitors", "Macro: GDP, inflation, unemployment", "The Fed, interest rates, and the business cycle"] },
      {
        id: "mba-st1", track: "Track B · MBA Core", course: "Statistics & Data Analysis", title: "Statistics: Describing Data", sub: "Mean, spread, and what's normal",
        cards: [
          C("Ten days of revenue", "A seller's daily revenue report. The mean is the center; the standard deviation measures how much a typical day strays from it.", AN("stats"), "Mean $1,000 · standard deviation ≈ $178."),
          C("Compute the mean", "Add the values, divide by how many.", ST("820 + 910 + 760 + 1,040 + 1,180 + 1,320 + 990 + 870 + 940 + 1,170 | ten days", "= @n{10,000} | total", "mean = @f{10,000}{10} = @n{$1,000} | per day"), "Mean = sum ÷ count."),
          C("Spread matters", "Two stores can both average $1,000 a day; the one with a smaller standard deviation is more predictable, and lenders like predictable.", EQ("s = @sqrt{@f{Σ(x − x̄)²}{n − 1}}", "≈ $178 for these ten days", "about 2/3 of days fall within $1,000 ± $178 if roughly normal"), "Standard deviation = typical distance from the mean."),
          C("Correlation isn't causation", "Revenue might rise on hot weekends and with nearby events. A correlation is a clue to investigate, not proof.", TI(["Correlation", "two variables move together (r from −1 to 1)"], ["Causation", "one actually drives the other"], ["Confounder", "a third factor driving both"], ["Sample size", "ten days is a tiny sample; ask for 3 years"]), "Always ask: what else could explain it?"),
        ],
        quiz: [
          fill("Values 4, 6, 8. Mean = ___", ["6"], "18 ÷ 3 = 6."),
          q("Standard deviation measures…", ["the center", "the spread", "the maximum", "the trend"], 1, "How far values typically sit from the mean."),
          q("Ice-cream sales and sunburns rise together. Most likely…", ["ice cream causes sunburn", "a confounder: hot sunny weather", "sunburn causes ice cream", "pure coincidence"], 1, "Weather drives both."),
          q("Why ask for 3 years of data instead of 10 days?", ["Lenders like paper", "Small samples can mislead", "It's the law", "To find the mean"], 1, "Seasonality and noise hide in short samples."),
        ],
      },
      { id: "mba-st2", track: "Track B · MBA Core", course: "Statistics & Data Analysis", title: "Statistics: The Rest of the Course", sub: "Course path", outline: ["Probability and distributions", "Sampling and confidence intervals", "Hypothesis tests and A/B tests", "Regression: forecasting revenue from drivers", "Data visualization and dashboards"] },
      {
        id: "biz-stats", track: "Track B · MBA Core", course: "Statistics & Data Analysis", title: "Business Statistics: Regression, Testing & Forecasting", sub: "Decisions from data", tier: 3,
        cards: [
          C("The decision toolkit", "Statistics turns noisy data into decisions with stated uncertainty [1].", TI(["Descriptive", "Mean, median, standard deviation"], ["Inference", "Confidence intervals, hypothesis tests"], ["Regression", "How y moves with x, holding others fixed"], ["Forecasting", "Trend, seasonality, ARIMA, smoothing"]), "Estimate, test, predict."),
          C("Hypothesis testing", "Fisher popularized significance tests [2]; Neyman & Pearson framed tests as decisions with two error types [3].", ST("State H₀ and H₁ | e.g. new price doesn't change mean sales", "Choose α | usually 0.05 (Type I error rate)", "Compute a test statistic | t = (x̄ − μ₀) ÷ (s ÷ √n)", "Find the p-value | chance of data this extreme if H₀ is true", "Decide, then report the effect size | significance ≠ importance"), "Never stop at the p-value."),
          C("Regression", "Ordinary least squares picks the line minimizing squared errors; it's linear algebra and calculus [1].", EQ("ŷ = b₀ + b₁x", "b₁ = @f{Σ(x − x̄)(y − ȳ)}{Σ(x − x̄)²}", "b = (XᵀX)⁻¹Xᵀy (matrix form)", "R² = share of variance explained"), "Slope = covariance ÷ variance."),
          C("Worked: ad spend and sales", "Monthly ad spend x ($k): 1, 2, 3, 4, 5. Sales y ($k): 12, 15, 21, 24, 28.", ST("x̄ = 3, ȳ = 20 | means", "Σ(x − x̄)(y − ȳ) = 16 + 5 + 0 + 4 + 16 = 41 | cross-products", "Σ(x − x̄)² = 10 | spread", "b₁ = 4.1, b₀ = 20 − 4.1 × 3 = 7.7 | line", "Each extra $1k of ads ↔ $4.1k sales | correlation, not proof of causation"), "Interpret with care."),
          C("Forecasting", "Box & Jenkins (1970) built the ARIMA method [4]; modern practice compares many models on holdout data [5].", TI(["Naive", "Next = last value (the benchmark)"], ["Moving average", "Smooths noise"], ["Exponential smoothing", "Recent data weighted more"], ["ARIMA", "Autoregression + differencing + moving average"], ["Seasonality", "Repeating patterns (holidays)"], ["Accuracy", "MAE, MAPE on a holdout set"]), "Beat the naive forecast first."),
          C("Practice: easy → hard", "Reveal one step at a time.", PR(
            ["Easy", "n = 36 stores, mean daily sales $500, s = $60. Standard error?", ["SE = s ÷ √n", "60 ÷ 6"], "$10"],
            ["Medium", "95% confidence interval for the mean?", ["x̄ ± 1.96 × SE (large n)", "500 ± 19.6"], "$480.40 to $519.60"],
            ["Medium", "H₀: μ = 480. Test statistic?", ["t = (500 − 480) ÷ 10"], "t = 2.0; p ≈ 0.05, borderline"],
            ["Hard", "Exponential smoothing, α = 0.3: last forecast 100, actual 120. Next forecast?", ["F = αA + (1 − α)F_old", "0.3 × 120 + 0.7 × 100 = 36 + 70"], "106"]
          ), "Show the formula, then the numbers."),
          C("Debate: the p-value controversy", "Research methods.", DB(["Defenders", "Tests control error rates when designed in advance (Neyman–Pearson) [3]."], ["Critics", "p-hacking and 'p < 0.05' thresholds inflate false findings; the ASA's 2016 statement warned against misuse."], ["Alternatives", "Confidence intervals, Bayesian methods, and pre-registration."]), "Use judgment, not thresholds."),
          C("Flashcards", "Spaced review cards.", FC(["Standard error", "s ÷ √n"], ["Type I error", "Rejecting a true H₀ (rate α)"], ["OLS slope", "Cov(x, y) ÷ Var(x)"], ["R²", "Share of variance explained"], ["ARIMA", "Box–Jenkins time-series model"]), "Stats core."),
        ],
        quiz: [
          q("A p-value is…", ["P(H₀ true)", "P(data this extreme | H₀)", "the effect size", "1 − power"], 1, "Conditional on H₀."),
          q("Quadrupling n cuts the standard error by…", ["4×", "2×", "nothing", "16×"], 1, "√n."),
          q("A good forecast should first beat…", ["ARIMA", "the naive forecast", "regression", "R²"], 1, "Benchmark."),
        ],
        links: [["al-linear", "OLS is a projection: b = (XᵀX)⁻¹Xᵀy."], ["calc-apps", "Least squares minimizes a sum, an optimization problem."], ["calc-measure", "Probability rests on measure theory."], ["chem-anal", "Calibration curves are regression."], ["bio-gen", "Chi-square tests check Mendelian ratios."]],
        refs: ["Wooldridge, Jeffrey M. Introductory Econometrics: A Modern Approach. 7th ed. Cengage Learning, 2020.", "Fisher, R. A. Statistical Methods for Research Workers. Oliver & Boyd, 1925.", "Neyman, J. & E. S. Pearson. \"On the Problem of the Most Efficient Tests of Statistical Hypotheses.\" Philosophical Transactions of the Royal Society A 231 (1933): 289–337.", "Box, George E. P. & Gwilym M. Jenkins. Time Series Analysis: Forecasting and Control. Holden-Day, 1970.", "Hyndman, Rob J. & George Athanasopoulos. Forecasting: Principles and Practice. 3rd ed. OTexts, 2021."],
      },
      {
        id: "mba-mk1", track: "Track B · MBA Core", course: "Marketing Management", title: "Marketing: STP & the 4Ps", sub: "Who you serve and how you win them",
        cards: [
          C("Segment, target, position", "Marketing starts by choosing customers, not tactics. Then the 4Ps deliver the promise.", AN("fourp"), "STP picks the customer; the 4Ps serve them."),
          C("Laundromat segments", "Different customers want different things from the same store.", TI(["Renters without machines", "core weekly users; value, clean, safe, open late"], ["Busy professionals", "wash-and-fold, pickup and delivery"], ["Families", "large-capacity machines, Wi-Fi, kids' area"], ["Businesses", "gyms, salons, Airbnb hosts: commercial accounts"]), "Pick the segments you can serve best and profitably."),
          C("Positioning", "A positioning statement keeps every decision consistent.", EQ("For @1{busy renters near the store}", "who need @2{laundry done fast and safely},", "we are the @3{cleanest, card-enabled laundromat open until midnight}"), "For [target], who need [need], we are [difference]."),
          C("Customer lifetime value", "A regular who spends $25 a week for two years is worth far more than one visit.", ST("CLV ≈ spend per visit × visits per year × years | simple version", "= $25 × 52 × 2 = @n{$2,600} | in revenue", "× 67% contribution margin ≈ @n{$1,742} | in contribution"), "Spend on retention: regulars are the business."),
        ],
        quiz: [
          ord("Order STP", ["Segment", "Target", "Position"], "Divide the market, choose, then define your place in their mind."),
          q("Which is one of the 4Ps?", ["People", "Place", "Profit", "Process"], 1, "Product, Price, Place, Promotion."),
          q("Offering pickup and delivery to busy professionals is mainly…", ["a price change", "targeting a segment with a new product/place", "a financing choice", "an accounting entry"], 1, "A new offering aimed at a chosen segment."),
          fill("$20/visit × 50 visits/year × 3 years = $___ CLV (revenue)", ["3000", "3,000", "$3,000"], "20 × 50 × 3."),
        ],
      },
      { id: "mba-mk2", track: "Track B · MBA Core", course: "Marketing Management", title: "Marketing: The Rest of the Course", sub: "Course path", outline: ["Customer research and jobs-to-be-done", "Pricing strategy and price testing", "Branding and local SEO (Google Business Profile, reviews)", "Channels and customer acquisition cost", "Retention, loyalty programs, and referrals"] },
      {
        id: "mba-op1", track: "Track B · MBA Core", course: "Operations & Supply Chain", title: "Operations: Bottlenecks & Little's Law", sub: "Capacity is set by the slowest step",
        cards: [
          C("Find the bottleneck", "A load passes through washers, then dryers. 20 washers on ~30-minute cycles handle 40 loads an hour; 24 dryers on ~45-minute cycles handle 32. The dryers cap the whole store at 32 loads an hour on a busy Saturday.", AN("bottleneck"), "System capacity = capacity of the slowest step."),
          C("Little's Law", "Average items in a system = arrival rate × average time in the system.", ST("L = λ · W | inventory = throughput × flow time", "λ = 24 loads/hour, W = 1.5 hours | a busy afternoon", "L = 24 × 1.5 = @n{36 loads} in the store at once | wash, dry, fold"), "L = λW works for any stable process."),
          C("Fixing a bottleneck", "Improve the constraint first; speeding up washers alone does nothing.", F("Identify | dryers at 32 loads/hour", "Exploit | keep dryers full: signage, alerts when cycles end", "Subordinate | don't push more washes than dryers can take", "Elevate | add stacked dryers or faster high-efficiency units", "Repeat | find the next constraint (maybe folding tables)"), "Theory of constraints: identify, exploit, subordinate, elevate, repeat."),
          C("Utilization and waiting", "As a resource nears 100% busy, waiting times explode, not gradually but sharply. Leave headroom at peak hours.", TI(["50% busy", "short waits"], ["80% busy", "noticeable waits"], ["95% busy", "long lines; customers leave"], ["Fix", "price off-peak, add capacity, smooth demand"]), "High utilization → long queues."),
        ],
        quiz: [
          q("Washers handle 40 loads/hour, dryers 32. Store capacity is…", ["72", "40", "32", "36"], 2, "The bottleneck sets the pace."),
          fill("λ = 10 customers/hour, W = 0.5 hours. L = ___", ["5"], "10 × 0.5 = 5."),
          q("Adding more washers when dryers are the bottleneck…", ["raises capacity", "does nothing for capacity", "lowers capacity", "removes the bottleneck"], 1, "The constraint is unchanged."),
          q("As utilization approaches 100%, waiting time…", ["falls", "stays flat", "rises sharply", "becomes zero"], 2, "Queues explode near full utilization."),
        ],
      },
      { id: "mba-op2", track: "Track B · MBA Core", course: "Operations & Supply Chain", title: "Operations: The Rest of the Course", sub: "Course path", outline: ["Process mapping and capacity planning", "Quality: Six Sigma and lean", "Inventory: EOQ and safety stock (soap, vending)", "Supply chain and supplier relationships", "Maintenance planning and equipment replacement"] },
      {
        id: "mba-ob1", track: "Track B · MBA Core", course: "Organizational Behavior & Leadership", title: "Leadership: Motivation & Teams", sub: "Getting great work from people",
        cards: [
          C("Two kinds of factors", "Herzberg's two-factor theory: hygiene factors prevent dissatisfaction; motivators create real engagement.", SP(["Hygiene factors", ["fair pay", "safe, clean workplace", "reasonable schedules", "absence causes dissatisfaction"]], ["Motivators", ["recognition", "responsibility", "growth and achievement", "presence creates motivation"]]), "Fix hygiene first, then build motivators."),
          C("Expectancy theory", "People put in effort when they believe effort leads to performance, performance leads to rewards, and they value the reward.", F("Expectancy | “If I try, can I hit it?”", "Instrumentality | “If I hit it, will I be rewarded?”", "Valence | “Do I care about that reward?”"), "Motivation = expectancy × instrumentality × valence."),
          C("Leadership styles", "Good leaders flex their style to the situation and person.", TI(["Directive", "clear instructions for new attendants"], ["Coaching", "explain why, build skills"], ["Supportive", "listen and encourage"], ["Delegating", "hand trusted staff full ownership"]), "Match the style to the person's skill and commitment."),
          C("Building a team", "Teams usually move through stages; expect the friction.", TL(["Forming", "polite, unclear roles"], ["Storming", "conflict over how to work"], ["Norming", "shared rules emerge"], ["Performing", "smooth, self-managing work"]), "Tuckman: forming, storming, norming, performing."),
        ],
        quiz: [
          q("In Herzberg's model, fair pay is a…", ["motivator", "hygiene factor", "valence", "norm"], 1, "Missing it causes dissatisfaction; having it doesn't inspire."),
          ord("Order Tuckman's stages", ["Forming", "Storming", "Norming", "Performing"], "Conflict comes before cohesion."),
          q("A new attendant on day one most needs…", ["delegating", "directive guidance", "no supervision", "a raise"], 1, "Low skill → clear direction."),
          q("Expectancy theory's “valence” is…", ["effort level", "how much the person values the reward", "the reward's cost", "team size"], 1, "Rewards must matter to the person."),
        ],
      },
      { id: "mba-ob2", track: "Track B · MBA Core", course: "Organizational Behavior & Leadership", title: "Leadership: The Rest of the Course", sub: "Course path", outline: ["Personality, perception, and decision biases", "Hiring, onboarding, and feedback", "Culture and change management", "Power, influence, and conflict", "Leading as a first-time owner"] },
      {
        id: "mba-sg1", track: "Track B · MBA Core", course: "Strategy", title: "Strategy: Porter's Five Forces", sub: "How attractive is this industry?",
        cards: [
          C("Five forces", "Michael Porter's model: five forces decide how much profit an industry can keep. Here they're scored for a neighborhood laundromat.", AN("porter"), "Weak forces → more profit stays with you."),
          C("Reading the forces", "Each force pressures margins in its own way.", TI(["Rivalry", "medium: other laundromats within a few miles"], ["New entrants", "medium: costly build-outs, and good leases are scarce"], ["Substitutes", "medium-high: in-unit washers, apartment laundry rooms, delivery apps"], ["Buyer power", "low-medium: individuals, but low switching costs"], ["Supplier power", "medium: few equipment brands; utilities are monopolies"]), "Strong substitutes and utility costs are the big laundromat risks."),
          C("Moats", "A moat is a lasting advantage that's hard to copy.", F("Location + long lease | the best corner can't be duplicated", "Scale | lower cost per load across several stores", "Switching costs | loyalty balances on a store card or app", "Brand and reviews | top-rated, clean, safe", "Commercial contracts | steady accounts competitors can't easily steal"), "For laundromats the strongest moat is often the lease."),
          C("Generic strategies", "Porter: win on cost, on difference, or by focusing on a niche.", SP(["Cost leadership", ["lowest cost per load", "efficient machines, low utilities", "compete on price"]], ["Differentiation / focus", ["premium: spotless, attended, Wi-Fi", "wash-and-fold and delivery", "a niche like commercial accounts"]]), "Don't get stuck in the middle."),
        ],
        quiz: [
          q("In-unit washers in new apartments are which force?", ["Rivalry", "Threat of substitutes", "Supplier power", "Buyer power"], 1, "They replace the need for the service."),
          q("Few equipment manufacturers raise…", ["buyer power", "supplier power", "rivalry", "entry barriers only"], 1, "Concentrated suppliers have pricing power."),
          q("A strong moat for a laundromat is often…", ["a long, assignable lease in a great location", "a new logo", "lower prices this month", "more vending snacks"], 0, "Location plus lease security is hard to copy."),
          fill("Porter's model has ___ forces.", ["5", "five"], "Rivalry, entrants, substitutes, buyers, suppliers."),
        ],
      },
      { id: "mba-sg2", track: "Track B · MBA Core", course: "Strategy", title: "Strategy: The Rest of the Course", sub: "Course path", outline: ["Value chain and resource-based view (VRIO)", "Competitive advantage and moats", "Growth strategies: roll-ups, adjacent services", "Platform and network effects", "Strategy execution and OKRs"] },
      {
        id: "mba-ng1", track: "Track B · MBA Core", course: "Negotiation", title: "Negotiation: BATNA, ZOPA & the LOI", sub: "Getting a deal that works",
        cards: [
          C("BATNA and ZOPA", "Your BATNA is your best alternative if this deal fails. Each side's walk-away price follows from it. The ZOPA (zone of possible agreement) is the overlap between the seller's minimum and your maximum.", AN("zopa"), "No overlap, no deal. Know your walk-away before you talk."),
          C("Anchoring", "The first number tends to pull the final price toward it. The seller anchors at $450k; respond with a reasoned counter tied to the numbers, not a split-the-difference move.", ST("Seller asks $450,000 | 4.1× SDE: a high anchor", "Counter with data: SDE $110k × 3.0 = @n{$330,000} | cite lease, machine age, DSCR", "Bank's DSCR at 1.25× supports about @n{$369,000} | an objective ceiling", "Close inside the ZOPA, maybe with a standby seller note | structure bridges gaps"), "Anchor with reasons; let objective criteria do the arguing."),
          C("The LOI", "A letter of intent is mostly non-binding, but it sets the deal's shape. Confidentiality and exclusivity clauses usually are binding.", F("Price and structure | cash at close, SBA loan, seller note terms", "What's included | FF&E, inventory, name, phone, website", "Working capital peg | cash and supplies left in the business", "Contingencies | financing, lease assignment, due diligence", "Exclusivity | 60–90 days no-shop while you investigate", "Transition | seller training period and a non-compete"), "The LOI's terms usually become the purchase agreement's terms."),
          C("Principled negotiation", "From Getting to Yes: separate people from the problem, focus on interests, invent options, use objective criteria.", TI(["People", "stay friendly; the seller built this"], ["Interests", "seller may want a fast close or for staff to keep jobs"], ["Options", "earn-out, standby note, training period"], ["Criteria", "multiples, DSCR, appraisal, equipment age"]), "Find what the seller really wants; it may not be price."),
        ],
        quiz: [
          q("BATNA stands for…", ["Best Alternative To a Negotiated Agreement", "Buyer's Asking Target", "Bank Approved Terms", "Balance After Taxes"], 0, "Your fallback if talks fail."),
          q("Seller's minimum $340k, buyer's maximum $380k. ZOPA =", ["$300–340k", "$340–380k", "$380–450k", "none"], 1, "The overlap between walk-away points."),
          q("Which LOI terms are usually binding?", ["Price", "Confidentiality and exclusivity", "Everything", "Nothing at all"], 1, "The rest is typically non-binding."),
          q("A strong response to a high anchor is…", ["split the difference", "a counter backed by objective criteria", "accept quickly", "walk out immediately"], 1, "Re-anchor with reasons."),
        ],
      },
      { id: "mba-ng2", track: "Track B · MBA Core", course: "Negotiation", title: "Negotiation: The Rest of the Course", sub: "Course path", outline: ["Distributive vs integrative bargaining", "Concessions, deadlines, and silence", "Negotiating the purchase agreement: reps, warranties, indemnities", "Landlord negotiations for lease assignment", "Ethics and reputation in repeat games"] },
      {
        id: "mba-lw1", track: "Track B · MBA Core", course: "Business Ethics & Law", title: "Law: Entities, Contracts & Deal Structure", sub: "Protecting yourself legally",
        cards: [
          C("Choosing an entity", "Most small acquisitions use an LLC; a CPA and attorney should confirm the tax election.", TI(["Sole proprietor", "no liability shield; simplest"], ["LLC", "liability shield, flexible; pass-through taxes"], ["S-corp election", "can reduce self-employment tax on part of profits"], ["C-corp", "double taxation; used for venture-backed companies"]), "LLC + the right tax election is the common small-business setup."),
          C("Asset vs stock purchase", "Most small-business sales are asset purchases.", SP(["Asset purchase", ["buy the equipment, name, contracts", "leave most old liabilities behind", "fresh depreciation for the buyer", "common for laundromats"]], ["Stock / equity purchase", ["buy the whole company", "inherit its history and liabilities", "keeps contracts and licenses intact", "needs stronger reps and indemnities"]]), "Asset deals usually protect buyers better."),
          C("What makes a contract", "A contract needs these elements to be enforceable.", F("Offer | a definite proposal", "Acceptance | agreement to its terms", "Consideration | something of value on both sides", "Capacity | parties are legally able", "Legality | a lawful purpose"), "Offer, acceptance, consideration, capacity, legality."),
          C("Ethics on day one", "Ethics problems in small deals often start with “everyone does it.”", TI(["Skimming cash", "tax fraud; also wrecks your valuation"], ["Misclassifying workers", "attendants are usually employees, not contractors"], ["Honest disclosures", "reps you make to a lender must be true"], ["Fair dealing", "honor the seller's staff and customers"]), "Your reputation and your PG are on the line."),
        ],
        quiz: [
          q("Which entity gives a liability shield with pass-through taxes?", ["Sole proprietorship", "LLC", "General partnership", "None"], 1, "LLCs separate business and personal liability."),
          q("Most small laundromat sales are…", ["stock purchases", "asset purchases", "mergers", "IPOs"], 1, "Buyers pick the assets and leave liabilities."),
          ord("Order the contract elements as listed", ["Offer", "Acceptance", "Consideration"], "Offer and acceptance, supported by consideration."),
          q("Skimming unreported cash is…", ["a smart add-back", "tax fraud", "a legal deduction", "required by SBA"], 1, "And unverifiable income can't support a valuation."),
        ],
      },
      { id: "mba-lw2", track: "Track B · MBA Core", course: "Business Ethics & Law", title: "Law: The Rest of the Course", sub: "Course path", outline: ["Employment law basics: wages, overtime, Nevada rules", "Leases and commercial real estate law", "Purchase agreement: reps, warranties, indemnification", "Intellectual property and non-competes", "Ethical decision frameworks"] },
      {
        id: "mba-en1", track: "Track B · MBA Core", course: "Entrepreneurship", title: "Entrepreneurship: Business Model & Lean Testing", sub: "Designing and testing an idea",
        cards: [
          C("Business model canvas", "Nine blocks describe how a business creates and captures value. Here it is for a laundromat with delivery.", TI(["Customers", "renters, busy professionals, small businesses"], ["Value proposition", "clean, fast, safe; we pick up"], ["Channels", "storefront, app, Google profile"], ["Relationships", "loyalty card, reviews, texts"], ["Revenue", "per load, per pound, subscriptions"], ["Key resources", "machines, lease, staff, van"], ["Key activities", "maintenance, folding, routes"], ["Partners", "equipment distributor, payment system"], ["Costs", "utilities, rent, labor, debt"]), "One page, nine blocks, every assumption visible."),
          C("Build, measure, learn", "Test assumptions cheaply before investing big.", CY("Validated\nlearning", "Build\nan MVP", "Measure\nresults", "Learn\nand decide"), "Small fast tests beat big slow guesses."),
          C("Testing delivery", "Before buying a van, run a minimum viable test.", F("Hypothesis | 30 households will pay $1.75/lb for pickup", "MVP | flyers + a sign-up form; owner drives his own car 2 days a week", "Measure | sign-ups, repeat rate, cost per order", "Decide | persevere, pivot (offices instead), or stop"), "Define what success looks like before you test."),
          C("Unit economics", "A growth idea only works if each order makes money.", EQ("profit per order = price − variable cost − delivery cost", "20 lb × $1.75 = $35 − $9 labor/supplies − $8 delivery = @n{$18}", "then subtract the cost to acquire each customer"), "Know your profit per order before you scale."),
        ],
        quiz: [
          ord("Order the lean loop", ["Build", "Measure", "Learn"], "Then repeat."),
          q("An MVP is…", ["a finished product", "the smallest test that teaches you something", "the most valuable player", "a marketing slogan"], 1, "Minimum viable product."),
          fill("20 lb at $2/lb, costs $12 + $8 delivery. Profit per order = $___", ["20", "$20"], "40 − 12 − 8 = 20."),
          q("How many blocks are in the business model canvas?", ["4", "5", "9", "12"], 2, "Nine."),
        ],
      },
      { id: "mba-en2", track: "Track B · MBA Core", course: "Entrepreneurship", title: "Entrepreneurship: The Rest of the Course", sub: "Course path", outline: ["Opportunity recognition and customer discovery", "Buying vs starting vs franchising", "Funding: SBA, seller financing, investors", "Building systems so the business runs without you", "Scaling to multiple locations"] },
      { id: "mba-el-re", track: "Track C · Electives", course: "Electives", title: "Elective: Real Estate Finance", sub: "Owning the building", outline: ["Cap rates and net operating income", "Buying the building with an SBA 7(a) or 504 loan", "Leases as assets: triple-net, escalations", "Valuing land and buildings vs the business"] },
      { id: "mba-el-pe", track: "Track C · Electives", course: "Electives", title: "Elective: Private Equity & Search Funds", sub: "Professional business buyers", outline: ["How search funds and self-funded searchers buy companies", "LBO math: leverage, returns, exit multiples", "Roll-ups: buying several laundromats", "Investor terms and governance"] },
      { id: "mba-el-dm", track: "Track C · Electives", course: "Electives", title: "Elective: Digital Marketing", sub: "Getting found online", outline: ["Google Business Profile and local SEO", "Review generation and reputation management", "Paid search and social for local services", "Tracking acquisition cost and lifetime value"] },
      { id: "mba-el-ma", track: "Track C · Electives", course: "Electives", title: "Elective: Mergers & Acquisitions", sub: "Buying and selling companies", outline: ["Deal process: teaser, CIM, LOI, diligence, close", "Quality of earnings and working capital pegs", "Earn-outs, escrows, and holdbacks", "Integration after closing"] },
      {
        id: "biz-front", track: "Track C · Electives", title: "Doctoral Seminar: Seminal Finance & Strategy Papers", sub: "The theory under MBA tools", tier: 4,
        cards: [
          C("Seminal papers", "The PhD reading list behind the MBA formulas [1][2][3][4][5].", TL(["1937", "Coase: why firms exist (transaction costs) [1]"], ["1958", "Modigliani–Miller: capital-structure irrelevance [2]"], ["1970", "Fama: efficient markets [3]"], ["1973", "Black–Scholes option pricing [4]"], ["1976", "Jensen–Meckling: agency costs [5]"], ["1979", "Kahneman–Tversky: prospect theory [6]"]), "Each MBA tool rests on one of these."),
          C("Worked: Modigliani–Miller", "In perfect markets (no taxes, no bankruptcy costs), firm value doesn't depend on leverage [2].", ST("Firm earns EBIT forever; V_U = EBIT/r | unlevered", "Investors can 'homemade' leverage by borrowing themselves | arbitrage", "⇒ V_L = V_U | Proposition I", "With corporate tax t: V_L = V_U + tD | tax shield", "Real world adds distress costs ⇒ trade-off theory | why DSCR matters"), "Irrelevance first, then frictions."),
          C("Debates", "Research disagreements.", DB(["Efficient markets (Fama)", "Prices reflect available information; hard to beat the market."], ["Behavioral finance (Shiller, Thaler)", "Bubbles and anomalies show systematic mispricing."], ["Strategy (Porter, 1980 vs resource-based view)", "Industry structure vs firm capabilities as the source of profit [7]."]), "Rational vs behavioral."),
          C("Practice: finance theory", "Reveal one step at a time.", PR(
            ["Medium", "Unlevered firm worth $100M; it borrows $40M at tax rate 25%. MM with taxes value?", ["V_L = V_U + tD", "100 + 0.25 × 40"], "$110M [2]"],
            ["Medium", "Weak-form efficiency says what can't beat the market?", ["Past prices and volume"], "Technical analysis [3]"],
            ["Hard", "Agency cost example?", ["Managers prefer perks and empire-building", "Shareholders bear costs"], "Owner–manager conflict [5]"]
          ), "Apply the papers."),
          C("Essay practice", "Plan first.", ES("Are markets efficient?", "Thesis | Mostly, with exploitable frictions.", "Fama | Prices reflect information [3].", "Behavioral | Kahneman–Tversky biases [6].", "Evidence | Few funds beat indexes after fees.", "Conclusion | Efficient enough to index."), "Theory and evidence."),
          C("Flashcards", "Spaced review cards.", FC(["Coase (1937)", "Firms exist because market transactions are costly"], ["MM Proposition I", "Value independent of leverage in perfect markets"], ["Agency costs", "Jensen–Meckling, 1976"], ["Prospect theory", "Losses loom larger than gains (Kahneman–Tversky, 1979)"]), "Papers."),
        ],
        quiz: [
          q("MM (1958) says, in perfect markets, leverage…", ["raises value", "doesn't change value", "lowers value", "doubles risk-free rate"], 1, "Proposition I."),
          q("Who explained why firms exist?", ["Fama", "Coase", "Porter", "Black"], 1, "1937."),
          q("Prospect theory is about…", ["option prices", "decisions under risk with loss aversion", "taxes", "inventory"], 1, "Kahneman–Tversky."),
        ],
        links: [["calc-measure", "Black–Scholes rests on stochastic calculus and measure-theoretic probability."], ["af-front", "The same econometric methods are used in economic-history research."], ["al-linear", "Portfolio math is linear algebra (covariance matrices)."]],
        refs: ["Coase, R. H. \"The Nature of the Firm.\" Economica 4, no. 16 (1937): 386–405.", "Modigliani, Franco & Merton H. Miller. \"The Cost of Capital, Corporation Finance and the Theory of Investment.\" American Economic Review 48, no. 3 (1958): 261–297.", "Fama, Eugene F. \"Efficient Capital Markets: A Review of Theory and Empirical Work.\" Journal of Finance 25, no. 2 (1970): 383–417.", "Black, Fischer & Myron Scholes. \"The Pricing of Options and Corporate Liabilities.\" Journal of Political Economy 81, no. 3 (1973): 637–654.", "Jensen, Michael C. & William H. Meckling. \"Theory of the Firm: Managerial Behavior, Agency Costs and Ownership Structure.\" Journal of Financial Economics 3, no. 4 (1976): 305–360.", "Kahneman, Daniel & Amos Tversky. \"Prospect Theory: An Analysis of Decision under Risk.\" Econometrica 47, no. 2 (1979): 263–291.", "Porter, Michael E. Competitive Strategy. Free Press, 1980."],
      },
    ],
  },
];

const META: Record<string, { tier?: number; links?: [string, string][]; refs?: string[] }> = {
"hist-ancient": {
"tier": 1,
"links": [
[
"g-archaic",
"The Greek city-states grew up alongside these river-valley civilizations."
],
[
"r-late",
"The Eastern Roman Empire lasted until 1453."
],
[
"r-front",
"New research on why the West fell."
]
],
"refs": [
"Code of Hammurabi. Trans. L. W. King, 1910.",
"Gibbon, Edward. The History of the Decline and Fall of the Roman Empire. London: Strahan & Cadell, 1776–1789.",
"Brown, Peter. The World of Late Antiquity. Thames & Hudson, 1971.",
"Ward-Perkins, Bryan. The Fall of Rome and the End of Civilization. Oxford University Press, 2005."
]
},
"hist-crm": {
"tier": 2,
"links": [
[
"gov-rights",
"Civil-rights law in government."
],
[
"am-front",
"Slavery's long legacy in American history."
]
],
"refs": [
"Brown v. Board of Education, 347 U.S. 483 (1954).",
"Hall, Jacquelyn Dowd. \"The Long Civil Rights Movement and the Political Uses of the Past.\" Journal of American History 91, no. 4 (2005): 1233–1263."
]
},
"calc-limits": {
"tier": 1,
"links": [
[
"calc-real",
"The rigorous ε–δ version."
],
[
"al-poly",
"Factoring skills used in the 0/0 playbook."
]
],
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 1. OpenStax, 2016.",
"Spivak, Michael. Calculus. 4th ed. Publish or Perish, 2008."
]
},
"calc-series": {
"tier": 2,
"links": [
[
"t-fourier",
"Series of sines and cosines."
],
[
"t-complex",
"Euler's formula comes from Taylor series."
]
],
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 2. OpenStax, 2016.",
"Taylor, Brook. Methodus Incrementorum Directa et Inversa. London, 1715."
]
},
"bio-dna": {
"links": [
[
"bio-front",
"CRISPR and AlphaFold."
]
],
"refs": [
"Urry, Lisa A., et al. Campbell Biology. 11th ed. Pearson, 2017.",
"Watson, J. D. & F. H. C. Crick. \"Molecular Structure of Nucleic Acids.\" Nature 171 (1953): 737–738.",
"Meselson, Matthew & Franklin W. Stahl. \"The Replication of DNA in Escherichia coli.\" Proceedings of the National Academy of Sciences 44 (1958): 671–682."
]
},
"gov-rights": {
"links": [
[
"hist-crm",
"The movement behind the laws."
]
],
"refs": [
"Plessy v. Ferguson, 163 U.S. 537 (1896).",
"Brown v. Board of Education, 347 U.S. 483 (1954)."
]
},
"hist-rev": {
"tier": 1,
"links": [
[
"g-democ",
"The revolutionaries cited Athens and Rome."
],
[
"gov-found",
"The Declaration's ideas became constitutional principles."
]
],
"refs": [
"Bailyn, Bernard. The Ideological Origins of the American Revolution. Harvard University Press, 1967.",
"Wood, Gordon S. The Radicalism of the American Revolution. Alfred A. Knopf, 1992.",
"Becker, Carl. The History of Political Parties in the Province of New York, 1760–1776. Bulletin of the University of Wisconsin, History Series 2. Madison, 1909."
]
},
"biz-val": {
"links": [
[
"calc-apps",
"Optimization and marginal analysis."
],
[
"al-linear",
"Matrix methods for portfolios."
]
]
},
"hist-colonial": {
"tier": 1,
"links": [
[
"af-slave",
"Enslaved Africans reached Virginia through the Atlantic slave trade."
]
],
"refs": [
"Morgan, Edmund S. American Slavery, American Freedom. W. W. Norton, 1975.",
"Miller, Perry. The New England Mind: The Seventeenth Century. Macmillan, 1939."
]
},
"calc-chain": {
"tier": 1,
"links": [
[
"t-right",
"Trig derivatives depend on radian measure."
]
],
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 1. OpenStax, 2016."
]
},
"bio-resp": {
"links": [
[
"chem-soln",
"Redox reactions power respiration."
]
],
"refs": [
"Urry, Lisa A., et al. Campbell Biology. 11th ed. Pearson, 2017.",
"Alberts, Bruce, et al. Molecular Biology of the Cell. 6th ed. Garland Science, 2015.",
"Krebs, H. A. & W. A. Johnson. \"The Role of Citric Acid in Intermediate Metabolism in Animal Tissues.\" Enzymologia 4 (1937): 148–156.",
"Mitchell, Peter. \"Coupling of Phosphorylation to Electron and Hydrogen Transfer by a Chemi-Osmotic Type of Mechanism.\" Nature 191 (1961): 144–148."
]
},
"calc-parts": {
"tier": 2,
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 1. OpenStax, 2016."
]
},
"hist-ww2": {
"tier": 1,
"links": [
[
"a-modern",
"Japan's war in Asia."
],
[
"ru-stalin",
"The Eastern Front and Stalin's USSR."
]
],
"refs": [
"Alperovitz, Gar. Atomic Diplomacy: Hiroshima and Potsdam. Simon & Schuster, 1965.",
"Stimson, Henry L. \"The Decision to Use the Atomic Bomb.\" Harper's Magazine, February 1947."
]
},
"hist-civil": {
"tier": 2,
"links": [
[
"af-slave",
"Where American slavery began."
],
[
"ru-imperial",
"Russia freed its serfs in 1861; compare emancipations."
]
],
"refs": [
"McPherson, James M. Battle Cry of Freedom. Oxford University Press, 1988.",
"Foner, Eric. Reconstruction: America's Unfinished Revolution, 1863–1877. Harper & Row, 1988.",
"Du Bois, W. E. B. Black Reconstruction in America. Harcourt, Brace, 1935."
]
},
"calc-apps": {
"tier": 1,
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 1. OpenStax, 2016."
],
"links": [
[
"biz-stats",
"Least squares is an optimization problem."
]
]
},
"calc-usub": {
"tier": 1,
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 1. OpenStax, 2016."
]
},
"hist-early": {
"tier": 1,
"links": [
[
"gov-found",
"The government built by the Constitution."
],
[
"r-republic",
"The Senate, checks and balances, and the fear of a 'Caesar' all came from Rome."
]
],
"refs": [
"Beard, Charles A. An Economic Interpretation of the Constitution of the United States. Macmillan, 1913.",
"McDonald, Forrest. We the People: The Economic Origins of the Constitution. University of Chicago Press, 1958.",
"Wood, Gordon S. The Creation of the American Republic, 1776–1787. University of North Carolina Press, 1969."
]
},
"biz-fin": {
"links": [
[
"al-poly",
"Logs and compound growth."
]
]
},
"hist-gilded": {
"tier": 2,
"links": [
[
"gov-rights",
"Plessy, the 14th Amendment, and civil-rights law."
]
],
"refs": [
"Josephson, Matthew. The Robber Barons. Harcourt, Brace, 1934.",
"Hofstadter, Richard. The Age of Reform. Alfred A. Knopf, 1955.",
"Wiebe, Robert H. The Search for Order, 1877–1920. Hill & Wang, 1967."
]
},
"chem-atoms": {
"links": [
[
"chem-qm",
"The quantum mechanics behind orbitals."
],
[
"bio-mol",
"Atoms build biomolecules."
]
],
"refs": [
"Brown, Theodore L., et al. Chemistry: The Central Science. 14th ed. Pearson, 2017.",
"Flowers, Paul, et al. Chemistry 2e. OpenStax, 2019.",
"Rutherford, E. \"The Scattering of α and β Particles by Matter and the Structure of the Atom.\" Philosophical Magazine 21 (1911): 669–688.",
"Bohr, N. \"On the Constitution of Atoms and Molecules.\" Philosophical Magazine 26 (1913): 1–25."
]
},
"hist-dep": {
"tier": 2,
"links": [
[
"biz-front",
"Monetary theory and finance behind the Depression debates."
]
],
"refs": [
"Friedman, Milton & Anna J. Schwartz. A Monetary History of the United States, 1867–1960. Princeton University Press, 1963.",
"Eichengreen, Barry. Golden Fetters: The Gold Standard and the Great Depression. Oxford University Press, 1992."
]
},
"bio-mol": {
"links": [
[
"chem-bonding",
"The chemistry of bonds."
]
],
"refs": [
"Urry, Lisa A., et al. Campbell Biology. 11th ed. Pearson, 2017.",
"Alberts, Bruce, et al. Molecular Biology of the Cell. 6th ed. Garland Science, 2015."
]
},
"hist-ww1": {
"tier": 2,
"links": [
[
"af-colon",
"Colonial rule after the Scramble for Africa."
],
[
"ru-rev",
"The war brought revolution in Russia."
]
],
"refs": [
"Fischer, Fritz. Griff nach der Weltmacht. Droste, 1961.",
"Clark, Christopher. The Sleepwalkers: How Europe Went to War in 1914. Allen Lane, 2012.",
"Pakenham, Thomas. The Scramble for Africa. Weidenfeld & Nicolson, 1991."
]
},
"hist-ind": {
"tier": 2,
"links": [
[
"a-diverg",
"Why Britain and not China? The Great Divergence."
]
],
"refs": [
"Thompson, E. P. The Making of the English Working Class. Victor Gollancz, 1963.",
"Pomeranz, Kenneth. The Great Divergence. Princeton University Press, 2000.",
"Smith, Adam. The Wealth of Nations. London: Strahan & Cadell, 1776."
]
},
"calc-de": {
"tier": 2,
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 2. OpenStax, 2016."
]
},
"gov-powers": {
"links": [
[
"r-republic",
"Polybius' mixed constitution, the ancestor of checks and balances."
]
],
"refs": [
"Hamilton, Alexander, James Madison & John Jay. The Federalist. New York, 1788.",
"Marbury v. Madison, 5 U.S. 137 (1803)."
]
},
"chem-bonding": {
"links": [
[
"bio-mol",
"Bonds hold biomolecules together."
],
[
"al-groups",
"Symmetry groups classify molecules."
]
],
"refs": [
"Brown, Theodore L., et al. Chemistry: The Central Science. 14th ed. Pearson, 2017.",
"Flowers, Paul, et al. Chemistry 2e. OpenStax, 2019.",
"Lewis, Gilbert N. \"The Atom and the Molecule.\" Journal of the American Chemical Society 38 (1916): 762–785."
]
},
"calc-tech": {
"tier": 2,
"links": [
[
"t-ident",
"The identities behind trig integrals and trig substitution."
]
],
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 2. OpenStax, 2016."
]
},
"calc-appint": {
"tier": 2,
"links": [
[
"ge-diff",
"Curvature generalizes arc length."
]
],
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 2. OpenStax, 2016."
]
},
"calc-polar": {
"tier": 2,
"links": [
[
"ge-coord",
"Conics in coordinates."
]
],
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 2. OpenStax, 2016."
]
},
"hist-cold": {
"tier": 2,
"links": [
[
"ru-stalin",
"The Soviet side: Stalinism."
],
[
"ru-front",
"How the USSR ended."
],
[
"g-pelop",
"Thucydides read as a Cold War text."
]
],
"refs": [
"Williams, William Appleman. The Tragedy of American Diplomacy. World Publishing, 1959.",
"Gaddis, John Lewis. We Now Know: Rethinking Cold War History. Oxford University Press, 1997."
]
},
"hist-mod": {
"tier": 2,
"links": [
[
"af-colon",
"Decolonization in Africa."
],
[
"ru-front",
"The post-1991 world."
]
],
"refs": [
"Fukuyama, Francis. The End of History and the Last Man. Free Press, 1992.",
"Huntington, Samuel P. The Clash of Civilizations and the Remaking of World Order. Simon & Schuster, 1996."
]
},
"gov-found": {
"links": [
[
"g-democ",
"Athenian democracy, and why the Framers preferred representation."
],
[
"hist-early",
"How the Constitution was made."
]
],
"refs": [
"Locke, John. Two Treatises of Government. London, 1689.",
"Montesquieu. The Spirit of the Laws. 1748.",
"Hamilton, Alexander, James Madison & John Jay. The Federalist. New York, 1788."
]
},
"chem-stoich": {
"links": [
[
"al-matrix",
"Balancing equations as linear systems."
]
],
"refs": [
"Brown, Theodore L., et al. Chemistry: The Central Science. 14th ed. Pearson, 2017.",
"Flowers, Paul, et al. Chemistry 2e. OpenStax, 2019."
]
},
"calc-ftc": {
"tier": 1,
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 1. OpenStax, 2016.",
"Spivak, Michael. Calculus. 4th ed. Publish or Perish, 2008."
]
},
"calc-implicit": {
"tier": 1,
"refs": [
"Stewart, James. Calculus: Early Transcendentals. 8th ed. Cengage Learning, 2016.",
"Strang, Gilbert & Edwin Herman. Calculus Volume 1. OpenStax, 2016."
]
},
"chem-trends": {
"refs": [
"Brown, Theodore L., et al. Chemistry: The Central Science. 14th ed. Pearson, 2017.",
"Flowers, Paul, et al. Chemistry 2e. OpenStax, 2019.",
"Pauling, Linus. \"The Nature of the Chemical Bond. IV.\" Journal of the American Chemical Society 54 (1932): 3570–3582."
]
},
"chem-soln": {
"refs": [
"Brown, Theodore L., et al. Chemistry: The Central Science. 14th ed. Pearson, 2017.",
"Flowers, Paul, et al. Chemistry 2e. OpenStax, 2019."
]
},
"chem-gases": {
"refs": [
"Brown, Theodore L., et al. Chemistry: The Central Science. 14th ed. Pearson, 2017.",
"Flowers, Paul, et al. Chemistry 2e. OpenStax, 2019.",
"Dalton, John. A New System of Chemical Philosophy. Manchester, 1808."
]
},
"chem-eq": {
"refs": [
"Brown, Theodore L., et al. Chemistry: The Central Science. 14th ed. Pearson, 2017.",
"Atkins, Peter & Julio de Paula. Atkins' Physical Chemistry. Oxford University Press."
]
},
"chem-acid": {
"refs": [
"Brown, Theodore L., et al. Chemistry: The Central Science. 14th ed. Pearson, 2017.",
"Flowers, Paul, et al. Chemistry 2e. OpenStax, 2019."
]
},
"chem-kin": {
"refs": [
"Brown, Theodore L., et al. Chemistry: The Central Science. 14th ed. Pearson, 2017.",
"Atkins, Peter & Julio de Paula. Atkins' Physical Chemistry. Oxford University Press."
]
},
"bio-cells": {
"refs": [
"Urry, Lisa A., et al. Campbell Biology. 11th ed. Pearson, 2017.",
"Alberts, Bruce, et al. Molecular Biology of the Cell. 6th ed. Garland Science, 2015.",
"Clark, Mary Ann, Matthew Douglas & Jung Choi. Biology 2e. OpenStax, 2018."
]
},
"bio-div": {
"refs": [
"Urry, Lisa A., et al. Campbell Biology. 11th ed. Pearson, 2017.",
"Alberts, Bruce, et al. Molecular Biology of the Cell. 6th ed. Garland Science, 2015."
]
},
"bio-evo": {
"refs": [
"Urry, Lisa A., et al. Campbell Biology. 11th ed. Pearson, 2017.",
"Darwin, Charles. On the Origin of Species. John Murray, 1859."
]
},
"bio-photo": {
"refs": [
"Urry, Lisa A., et al. Campbell Biology. 11th ed. Pearson, 2017.",
"Clark, Mary Ann, Matthew Douglas & Jung Choi. Biology 2e. OpenStax, 2018."
]
},
"bio-eco": {
"refs": [
"Urry, Lisa A., et al. Campbell Biology. 11th ed. Pearson, 2017.",
"Clark, Mary Ann, Matthew Douglas & Jung Choi. Biology 2e. OpenStax, 2018."
]
},
"gov-bill": {
"refs": [
"Constitution of the United States (1787)."
]
},
"gov-lib": {
"refs": [
"Schenck v. United States, 249 U.S. 47 (1919).",
"Gitlow v. New York, 268 U.S. 652 (1925).",
"Mapp v. Ohio, 367 U.S. 643 (1961).",
"Gideon v. Wainwright, 372 U.S. 335 (1963).",
"Miranda v. Arizona, 384 U.S. 436 (1966).",
"Tinker v. Des Moines Independent Community School District, 393 U.S. 503 (1969)."
]
},
"gov-cong": {
"refs": [
"Constitution of the United States (1787).",
"Hamilton, Alexander, James Madison & John Jay. The Federalist. New York, 1788."
]
},
"gov-pres": {
"refs": [
"Constitution of the United States (1787).",
"Hamilton, Alexander, James Madison & John Jay. The Federalist. New York, 1788."
]
},
"gov-elec": {
"refs": [
"Constitution of the United States (1787)."
]
},
"gov-policy": {
"refs": [
"Constitution of the United States (1787)."
]
},
"al-linear": {
"links": [
[
"biz-stats",
"Regression in matrix form: b = (XᵀX)⁻¹Xᵀy."
]
]
},
"al-matrix": {
"links": [
[
"biz-stats",
"Solving the normal equations is a matrix computation."
]
]
},
"calc-measure": {
"links": [
[
"biz-stats",
"Probability theory behind statistical inference."
]
]
},
"mba-st1": {
"links": [
[
"biz-stats",
"Next: regression, testing, and forecasting."
]
]
}
};
const UM: Record<string, { s: Subject; u: Unit; idx: number }> = {};
SUBJECTS.forEach((s) => s.units.forEach((u, idx) => { UM[u.id] = { s, u, idx }; }));
Object.keys(META).forEach((id) => { const m = UM[id]; if (m) { const e = META[id]; if (e.tier && !m.u.tier) m.u.tier = e.tier; if (e.links) m.u.links = [...(m.u.links ?? []), ...e.links]; if (e.refs && !m.u.refs) m.u.refs = e.refs; } });
const tierOf = (u: Unit) => u.tier ?? (u.id.startsWith("biz") ? 3 : u.cards ? 1 : 2);
const FLASH: Record<string, [string, string, string]> = {};
SUBJECTS.forEach((s) => s.units.forEach((u) => (u.cards ?? []).forEach((c) => { if (c.v.t === "flash") c.v.cards.forEach(([f, b], i) => { FLASH[`${u.id}#${i}`] = [u.id, f, b]; }); })));
const FOCUS: [string, string][] = [["calc-limits", "Limits (0/0)"], ["calc-chain", "Chain rule"], ["calc-parts", "Integration by parts"]];

type Prog = { done: Record<string, boolean>; score: Record<string, [number, number]>; missed: Record<string, number>; box: Record<string, number>; due: Record<string, number>; days: string[]; rev?: string; les?: string; lesId?: string; fb?: Record<string, number>; fd?: Record<string, number> };
type Item = { u: string; q: number };
type Res = Item & { ok: boolean };
type Screen =
  | { k: "home" }
  | { k: "subject"; s: string }
  | { k: "unit"; u: string; i: number; d: 1 | -1 }
  | { k: "quiz"; mode: "unit" | "review"; u?: string; items: Item[] }
  | { k: "result"; mode: "unit" | "review"; u?: string; res: Res[] }
  | { k: "review" }
  | { k: "flash" };

const KEY = "tutor-study-path-v2";
const WHO_KEY = "study-path-who-v1";
const DAY = 86400000;
const INT = [1, 3, 7, 14, 30];

// ---- Storage: every access is guarded; an in-memory copy is the fallback. Nothing runs at module load or render. ----
const mem: Record<string, string> = {};
function lsGet(k: string): string | null {
  try { const v = window.localStorage.getItem(k); if (v !== null) return v; } catch (e) { /* storage blocked */ }
  return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null;
}
function lsSet(k: string, v: string): boolean {
  mem[k] = v;
  try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; }
}
function lsProbe(): boolean {
  try { const k = "__sp_probe"; window.localStorage.setItem(k, "1"); const ok = window.localStorage.getItem(k) === "1"; window.localStorage.removeItem(k); return ok; } catch (e) { return false; }
}

const seed = (): Prog => ({ done: {}, score: {}, box: {}, due: {}, days: [], missed: { "calc-limits-0": 1, "calc-chain-0": 1, "calc-parts-0": 1 } });
function numMap(x: unknown, keep: (k: string) => boolean): Record<string, number> {
  const o: Record<string, number> = {};
  if (x && typeof x === "object") {
    Object.keys(x as Record<string, unknown>).forEach((k) => {
      const v = (x as Record<string, unknown>)[k];
      if (typeof v === "number" && isFinite(v) && keep(k)) o[k] = v;
    });
  }
  return o;
}
function cleanProg(raw: unknown): Prog {
  const base = seed();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  const done: Record<string, boolean> = {};
  if (r.done && typeof r.done === "object") Object.keys(r.done as Record<string, unknown>).forEach((k) => { if ((r.done as Record<string, unknown>)[k] === true && UM[k]) done[k] = true; });
  const score: Record<string, [number, number]> = {};
  if (r.score && typeof r.score === "object") Object.keys(r.score as Record<string, unknown>).forEach((k) => {
    const v = (r.score as Record<string, unknown>)[k];
    if (UM[k] && Array.isArray(v) && typeof v[0] === "number" && typeof v[1] === "number") score[k] = [v[0], v[1]];
  });
  const days = Array.isArray(r.days) ? (r.days as unknown[]).filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-120) : [];
  return {
    done, score, days,
    missed: r.missed === undefined ? base.missed : numMap(r.missed, (k) => !!getQ(parseQid(k))),
    box: numMap(r.box, (k) => !!UM[k]),
    due: numMap(r.due, (k) => !!UM[k]),
    rev: typeof r.rev === "string" ? r.rev : undefined,
    les: typeof r.les === "string" ? r.les : undefined,
    lesId: typeof r.lesId === "string" && UM[r.lesId] ? r.lesId : undefined,
    fb: numMap(r.fb, (k) => !!FLASH[k]),
    fd: numMap(r.fd, (k) => !!FLASH[k]),
  };
}
function readSaved(): Prog {
  try { const raw = lsGet(KEY); return cleanProg(raw ? JSON.parse(raw) : null); } catch (e) { return seed(); }
}

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const shiftDay = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
function streakOf(days: string[]): number {
  const set = new Set(days);
  let d = new Date();
  if (!set.has(dayKey(d))) d = shiftDay(d, -1);
  let n = 0;
  while (set.has(dayKey(d)) && n < 1000) { n++; d = shiftDay(d, -1); }
  return n;
}
const split2 = (s: string): [string, string] => { const i = s.indexOf(" | "); return i < 0 ? [s, ""] : [s.slice(0, i), s.slice(i + 3)]; };
const qidOf = (it: Item) => `${it.u}-${it.q}`;
function parseQid(id: string): Item { const i = id.lastIndexOf("-"); return { u: id.slice(0, i), q: Number(id.slice(i + 1)) }; }
function getQ(it: Item): Q | undefined { const m = UM[it.u]; return m && m.u.quiz ? m.u.quiz[it.q] : undefined; }
const fmtDate = (ms: number) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "").replace(/\.$/, "").replace(/−/g, "-");
const answerOf = (Qn: Q) => (Qn.t === "mc" ? Qn.o[Qn.a] : Qn.t === "fill" ? Qn.acc[0] : Qn.o.join(" → "));
function shuffled(n: number, seedStr: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = h % (i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; }
  if (n > 1 && a.every((v, i) => v === i)) a.push(a.shift() as number);
  return a;
}
function stepsOf(v: Vis): number {
  switch (v.t) {
    case "flow": case "domino": return v.steps.length;
    case "cycle": return v.nodes.length + 1;
    case "nest": return v.layers.length;
    case "timeline": case "tiles": return v.items.length;
    case "tri": return 4;
    case "trend": return 4;
    case "split": return 2;
    case "eq": return v.lines.length;
    case "steps": return 1;
    case "anim": return 6;
  }
  return 1;
}
const stepMs = (v: Vis) => Math.max(180, Math.min(460, Math.floor(3000 / Math.max(1, stepsOf(v)))));

// ---------- Global CSS: keyframes, math typesetting, motion-safe fallbacks ----------
const CSS = `
@keyframes spR{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}
@keyframes spL{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}
@keyframes spF{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes spIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes spFade{from{opacity:0}to{opacity:1}}
@keyframes spPop{0%{opacity:0;transform:scale(.4)}70%{opacity:1;transform:scale(1.12)}100%{opacity:1;transform:scale(1)}}
@keyframes spDraw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes spGrow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes spGrowX{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes spOut{from{opacity:1}to{opacity:0}}
@keyframes spMove{from{transform:translate(0,0)}to{transform:translate(var(--tx),var(--ty))}}
@keyframes spShk{from{transform:scaleY(1)}}
@keyframes spSpin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes spTip{from{transform:rotate(0)}to{transform:rotate(var(--rot))}}
@keyframes spDrop{0%{opacity:0;transform:translateY(-26px)}60%{opacity:1;transform:translateY(3px)}100%{opacity:1;transform:none}}
@keyframes spLit{0%{box-shadow:0 0 0 0 var(--lc)}40%{box-shadow:0 0 0 6px var(--lc)}100%{box-shadow:0 0 0 0 transparent}}
@keyframes spDash{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}
@keyframes spGlow{0%{box-shadow:0 0 0 0 var(--hnr)}50%{box-shadow:0 0 0 5px var(--hnr)}100%{box-shadow:0 0 0 0 transparent}}
@keyframes spShake{0%,100%{transform:none}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@keyframes spConf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r))}}
@keyframes spRing{0%{transform:scale(.6);opacity:.9}100%{transform:scale(1.8);opacity:0}}
@keyframes spBounce{0%,100%{transform:none}30%{transform:translateY(-6px) scale(1.08)}60%{transform:translateY(1px)}}
@keyframes spRibo{0%,18%{transform:translateX(0)}28%,43%{transform:translateX(70px)}53%,68%{transform:translateX(140px)}78%,100%{transform:translateX(210px)}}
@keyframes spSlL{from{opacity:0;transform:translateX(-36px)}to{opacity:1;transform:none}}
@keyframes spSlR{from{opacity:0;transform:translateX(36px)}to{opacity:1;transform:none}}
@keyframes spShine{from{background-position:200% 0}to{background-position:-200% 0}}
.sp-root,.sp-root *{box-sizing:border-box}
.sp-root{overflow-x:hidden;-webkit-tap-highlight-color:transparent;-webkit-font-smoothing:antialiased}
.sp-root button{-webkit-appearance:none;appearance:none}
.sp-r{animation:spR .38s cubic-bezier(.2,.7,.2,1) both}
.sp-l{animation:spL .38s cubic-bezier(.2,.7,.2,1) both}
.sp-f{animation:spF .38s ease both}
.sp-draw{stroke-dasharray:1}
.sp-tap{transition:transform .12s ease,background-color .2s ease,border-color .2s ease,opacity .2s ease,box-shadow .2s ease}
.sp-tap:active{transform:scale(.97)}
.sp-tap:focus-visible{outline:2.5px solid var(--focus);outline-offset:2px}
.sp-cf{position:absolute;width:8px;height:12px;border-radius:2px;animation:spConf 1.1s cubic-bezier(.15,.6,.3,1) both;pointer-events:none}
.mx{white-space:normal}
.mxd{display:block;text-align:center;font-size:1.16em;line-height:2.2;overflow-x:auto;overflow-y:hidden;padding:2px 0}
.mf{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;margin:0 .14em;font-size:.94em;line-height:1.3}
.mf>span{display:block;padding:0 .22em;white-space:nowrap}
.mf>span:first-child{border-bottom:.075em solid currentColor;padding-bottom:.08em}
.mf>span:last-child{padding-top:.08em}
.mf .mf{font-size:.9em}
.msp{font-size:.7em;vertical-align:.62em;line-height:0;margin-left:.03em}
.msb{font-size:.7em;vertical-align:-.28em;line-height:0}
.mf .msp{vertical-align:.5em}
.mint{display:inline-flex;align-items:center;vertical-align:middle;margin-right:.14em}
.mint .sg,.mbig,.msum .sg{font-family:"STIX Two Math","Cambria Math","Latin Modern Math","Times New Roman",serif;font-weight:400}
.mint .sg{font-size:1.75em;line-height:1;font-style:italic}
.mint .lm{display:inline-flex;flex-direction:column;justify-content:space-between;align-self:stretch;font-size:.64em;line-height:1;margin-left:-.1em;padding:.05em 0}
.mint .lm>span:first-child{margin-left:.35em}
.mbig{font-size:1.5em;line-height:1;vertical-align:-.22em;margin:0 .06em;font-style:italic}
.msum{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.05;margin:0 .14em}
.msum .sg{font-size:1.3em}
.msum .lm{font-size:.62em;white-space:nowrap}
.mev{display:inline-flex;flex-direction:column;justify-content:space-between;vertical-align:middle;font-size:.64em;line-height:1;height:2.5em;margin-left:.06em}
.mlim{display:inline-flex;flex-direction:column;align-items:center;vertical-align:baseline;line-height:1.15;margin-right:.28em}
.mlim>span:last-child{font-size:.66em;white-space:nowrap}
.msq{position:relative;display:inline-block;padding-left:.66em;margin-left:.06em;vertical-align:baseline}
.msq svg{position:absolute;left:0;top:0;width:.68em;height:100%;overflow:visible}
.msq .rad{display:inline-block;border-top:.075em solid currentColor;padding:.1em .12em 0 .06em;line-height:1.2}
.mnw{background:var(--hn);border-radius:.3em;padding:0 .16em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.cur .mnw{animation:spGlow 1.3s ease .25s 1 both}
.mxx{text-decoration:line-through;text-decoration-thickness:.1em;text-decoration-color:var(--h1);opacity:.55}
.msm{font-size:.72em;opacity:.85}
.mh{font-weight:650;border-radius:.25em;padding:0 .06em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.mc1{color:var(--h1);background:var(--h1b)}.mc2{color:var(--h2);background:var(--h2b)}.mc3{color:var(--h3);background:var(--h3b)}
.mc4{color:var(--h4);background:var(--h4b)}.mc5{color:var(--h5);background:var(--h5b)}.mc6{color:var(--h6);background:var(--h6b)}
.mbl{display:inline-block;width:2.6em;border-bottom:.11em solid currentColor;margin:0 .16em;vertical-align:-.12em;opacity:.65}
@media (max-width:420px){.mxd{font-size:1.06em}}
@media (prefers-reduced-motion: reduce){.sp-root *{animation:none!important;transition:none!important}.sp-cf,.sp-tr{display:none!important}}
`;

function Icon({ d, size = 20, color, w = 1.8 }: { d: string; size?: number; color: string; w?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "0 0 auto", display: "block" }}>
      <path d={d} />
    </svg>
  );
}

// ---------- Animation helpers. Everything is CSS or SVG SMIL, plays once, and freezes on its last frame. ----------
type Ctx = { c: string; g: [string, string]; th: GrokTheme; dk: boolean; rm: boolean; step: number; st: number; setSt: (n: number) => void; H: string[]; id: string };
const EASE = "cubic-bezier(.2,.7,.2,1)";
const A = (name: string, delay: number, dur = 0.6, ease = EASE): CSSProperties => ({ animation: `${name} ${dur}s ${ease} ${Math.round(delay)}ms both` });
const AP = (delay: number, dur = 0.5): CSSProperties => ({ ...A("spPop", delay, dur), transformBox: "fill-box", transformOrigin: "center" } as CSSProperties);
const AD = (delay: number, dur = 0.9): CSSProperties => ({ animation: `spDraw ${dur}s ease-in-out ${Math.round(delay)}ms both` });
/** SMIL timing: plays once and freezes; under reduced motion it jumps straight to the end. */
const sm = (x: Ctx, begin: number, dur: number) => ({ begin: x.rm ? "0s" : `${Math.round(begin)}ms`, dur: x.rm ? "0.001s" : `${Math.round(dur)}ms`, fill: "freeze" as const });
/** Slide an SVG/HTML element by (tx, ty); reduced motion shows the end position. */
const mv = (x: Ctx, tx: number, ty: number, delay: number, dur = 900): CSSProperties =>
  x.rm ? { transform: `translate(${tx}px,${ty}px)` } : ({ ["--tx" as string]: `${tx}px`, ["--ty" as string]: `${ty}px`, animation: `spMove ${dur}ms cubic-bezier(.45,.05,.3,1) ${Math.round(delay)}ms both` } as CSSProperties);
const outAt = (delay: number, dur = 400): CSSProperties => ({ animation: `spOut ${dur}ms ease ${Math.round(delay)}ms both` });
const n1 = (v: number) => (Math.round(v * 100) / 100).toString().replace("-", "−");
function pathOf(fn: (x: number) => number, a: number, b: number, sx: (x: number) => number, sy: (y: number) => number, n = 60): string {
  let d = "";
  for (let i = 0; i <= n; i++) {
    const xv = a + ((b - a) * i) / n;
    const yv = fn(xv);
    if (!isFinite(yv)) continue;
    d += `${d ? "L" : "M"}${sx(xv).toFixed(1)} ${sy(yv).toFixed(1)}`;
  }
  return d;
}
function mixHex(a: string, b: string, t: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const m = (i: number) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, "0");
  return `#${m(0)}${m(1)}${m(2)}`;
}
const grad = (g: [string, string], deg = 135) => `linear-gradient(${deg}deg, ${g[0]}, ${g[1]})`;

function axes(x: Ctx, L: number, T: number, R: number, B: number, ox: number, oy: number): ReactNode {
  const s = x.th.text.tertiary;
  return (
    <g>
      <line x1={L} y1={oy} x2={R} y2={oy} stroke={s} strokeWidth="1.2" />
      <line x1={ox} y1={B} x2={ox} y2={T} stroke={s} strokeWidth="1.2" />
      <path d={`M${R - 6} ${oy - 4}L${R} ${oy}L${R - 6} ${oy + 4}`} fill="none" stroke={s} strokeWidth="1.2" />
      <path d={`M${ox - 4} ${T + 6}L${ox} ${T}L${ox + 4} ${T + 6}`} fill="none" stroke={s} strokeWidth="1.2" />
    </g>
  );
}
function tx(x: Ctx, X: number, Y: number, s: string, o: { size?: number; w?: number; fill?: string; anchor?: "start" | "middle" | "end"; style?: CSSProperties; it?: boolean } = {}): ReactNode {
  const lines = s.split("\n");
  const size = o.size ?? 12;
  return (
    <text x={X} y={Y - ((lines.length - 1) * size * 0.6)} textAnchor={o.anchor ?? "middle"} fontSize={size} fontWeight={o.w ?? 500} fill={o.fill ?? x.th.text.primary} fontFamily={x.th.font.family} fontStyle={o.it ? "italic" : undefined} style={o.style}>
      {lines.map((l, i) => <tspan key={i} x={X} dy={i ? size * 1.2 : 0}>{l}</tspan>)}
    </text>
  );
}
function pill(x: Ctx, X: number, Y: number, s: string, col: string, style?: CSSProperties, size = 12.5): ReactNode {
  const w = Math.max(40, s.length * size * 0.56 + 20);
  return (
    <g style={style}>
      <rect x={X - w / 2} y={Y - size} width={w} height={size * 2} rx={size} fill={col} />
      <text x={X} y={Y + size * 0.36} textAnchor="middle" fontSize={size} fontWeight={700} fill="#fff" fontFamily={x.th.font.family}>{s}</text>
    </g>
  );
}
function svgBox(vw: number, vh: number, kids: ReactNode, maxW = 520, label?: string): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: maxW, margin: "0 auto", aspectRatio: `${vw} / ${vh}` }}>
      <svg viewBox={`0 0 ${vw} ${vh}`} width="100%" height="100%" role="img" aria-label={label} style={{ display: "block", overflow: "visible" }}>{kids}</svg>
    </div>
  );
}
function defsFor(x: Ctx): ReactNode {
  return (
    <defs>
      <linearGradient id={`${x.id}-g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={x.g[0]} /><stop offset="1" stopColor={x.g[1]} /></linearGradient>
      <linearGradient id={`${x.id}-gh`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={x.g[0]} /><stop offset="1" stopColor={x.g[1]} /></linearGradient>
      <marker id={`${x.id}-ar`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={x.c} /></marker>
      <marker id={`${x.id}-ag`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={x.th.text.tertiary} /></marker>
    </defs>
  );
}
const tint = (x: Ctx, col: string, a = 0.16) => `${col}${Math.round(a * 255).toString(16).padStart(2, "0")}`;
const panel = (x: Ctx): CSSProperties => ({ border: `1px solid ${x.th.border.default}`, borderRadius: 16, background: x.th.bg.base, minWidth: 0 });

// ---------- Generic visuals ----------
function Flow(steps: string[], x: Ctx): ReactNode {
  const { th, step, g } = x;
  return (
    <div>
      {steps.map((s, i) => {
        const [t, d] = split2(s);
        const col = mixHex(g[0], g[1], steps.length > 1 ? i / (steps.length - 1) : 0);
        return (
          <div key={i}>
            {i > 0 ? <div style={{ display: "flex", justifyContent: "center", height: 16 }}><div style={{ ...A("spGrow", i * step - 120, 0.3), transformOrigin: "top", width: 3, height: 16, borderRadius: 2, background: `linear-gradient(${mixHex(g[0], g[1], (i - 1) / Math.max(1, steps.length - 1))}, ${col})` }} /></div> : null}
            <div style={{ ...panel(x), ["--lc" as string]: tint(x, col, 0.35), animation: `spIn .55s ${EASE} ${i * step}ms both, spLit 1.1s ease ${i * step + 350}ms 1 both`, display: "flex", gap: 12, alignItems: "flex-start", padding: "12px 14px", borderColor: tint(x, col, 0.45) } as CSSProperties}>
              <span style={{ flex: "0 0 auto", width: 26, height: 26, borderRadius: 13, background: `linear-gradient(135deg, ${col}, ${mixHex(col, "#000000", 0.18)})`, color: ink(col), fontSize: 12.5, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 1, boxShadow: `0 2px 6px ${tint(x, col, 0.4)}` }}>{i + 1}</span>
              <div style={{ minWidth: 0, overflowWrap: "break-word" }}>
                <div style={{ fontWeight: 650, fontSize: 16, lineHeight: "23px" }}>{mx(t)}</div>
                {d ? <div style={{ fontSize: 14.5, lineHeight: "21px", color: th.text.secondary, marginTop: 2 }}>{mx(d)}</div> : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Domino(steps: string[], x: Ctx): ReactNode {
  const n = steps.length;
  const W = 340, gap = W / (n + 0.5), w = 13, h = 58, base = 76;
  const tipAt = (i: number) => 400 + i * x.step;
  return (
    <div>
      {svgBox(W, 96, (
        <g>
          <line x1="6" y1={base} x2={W - 6} y2={base} stroke={x.th.border.strong} strokeWidth="2" strokeLinecap="round" />
          {steps.map((_, i) => {
            const X = gap * (i + 0.6);
            const col = mixHex(x.g[0], x.g[1], n > 1 ? i / (n - 1) : 0);
            return (
              <g key={i}>
                <rect x={X} y={base - h} width={w} height={h} rx="3" fill={col}
                  style={{ ["--rot" as string]: i === n - 1 ? "90deg" : "58deg", transformBox: "fill-box", transformOrigin: "right bottom", animation: `spTip .38s cubic-bezier(.55,0,.9,.5) ${tipAt(i)}ms both` } as CSSProperties} />
                {tx(x, X + w / 2, base + 16, `${i + 1}`, { size: 11, w: 700, fill: x.th.text.secondary })}
              </g>
            );
          })}
        </g>
      ), 520, "Dominoes falling in sequence")}
      <div style={{ marginTop: 10 }}>
        {steps.map((s, i) => {
          const [t, d] = split2(s);
          const col = mixHex(x.g[0], x.g[1], n > 1 ? i / (n - 1) : 0);
          return (
            <div key={i} style={{ ...A("spIn", tipAt(i) + 120, 0.45), display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 2px", borderTop: i ? `1px dashed ${x.th.border.default}` : "none" }}>
              <span style={{ flex: "0 0 auto", width: 8, height: 26, borderRadius: 3, background: col, marginTop: 1 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 650, fontSize: 15.5, lineHeight: "22px" }}>{mx(t)}</div>
                {d ? <div style={{ fontSize: 14, lineHeight: "20px", color: x.th.text.secondary }}>{mx(d)}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Cycle(nodes: string[], center: string | undefined, x: Ctx): ReactNode {
  const n = nodes.length;
  const S = 360, cx = 180, cy = 180, R = n > 6 ? 128 : 118;
  const pw = n > 6 ? 96 : 104, ph = 40;
  const per = Math.max(380, Math.min(700, 4200 / n));
  const ang = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / n;
  const ring = `M${cx} ${cy - R} A${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R}`;
  return svgBox(S, S, (
    <g>
      {defsFor(x)}
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={`url(#${x.id}-g)`} strokeWidth="5" opacity="0.35" />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={`url(#${x.id}-g)`} strokeWidth="5" pathLength={1} className="sp-draw" style={AD(100, (n * per) / 1000)} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`} />
      {center ? tx(x, cx, cy + 4, center, { size: 13.5, w: 750, fill: tc(x, x.c) }) : null}
      {nodes.map((s, i) => {
        const X = cx + R * Math.cos(ang(i)), Y = cy + R * Math.sin(ang(i));
        const col = mixHex(x.g[0], x.g[1], i / Math.max(1, n - 1));
        const lines = s.split("\n");
        const hh = lines.length > 1 ? ph + 10 : ph;
        return (
          <g key={i} style={AP(i * per + 60)}>
            <rect x={X - pw / 2} y={Y - hh / 2} width={pw} height={hh} rx="12" fill={x.th.bg.base} stroke={col} strokeWidth="2">
              <animate attributeName="fill" from={x.th.bg.base} to={tint(x, col, x.dk ? 0.32 : 0.2)} {...sm(x, i * per + 300, 350)} />
            </rect>
            {tx(x, X, Y + 4.2, s, { size: lines.length > 1 ? 11 : 11.5, w: 650 })}
          </g>
        );
      })}
      <circle r="7" fill={x.c} stroke="#fff" strokeWidth="2" className="sp-tr">
        <animateMotion path={ring} {...sm(x, 100, n * per)} />
      </circle>
    </g>
  ), 440, "Cycle diagram");
}

function Nest(layers: string[], hc: number[] | undefined, x: Ctx): ReactNode {
  const build = (i: number): ReactNode => {
    if (i >= layers.length) return null;
    const [t, d] = split2(layers[i]);
    const col = hc && hc[i] !== undefined ? x.H[hc[i]] : mixHex(x.g[0], x.g[1], i / Math.max(1, layers.length - 1));
    return (
      <div style={{ ...A("spPop", i * x.step, 0.5), border: `2px solid ${col}`, background: tint(x, col, x.dk ? 0.14 : 0.08), borderRadius: 16, padding: "10px 12px", marginTop: i ? 8 : 0 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
          <span style={{ fontWeight: 750, fontSize: 14.5, color: col }}>{mx(t)}</span>
          <span style={{ fontSize: 14, color: x.th.text.secondary, minWidth: 0, overflowWrap: "break-word" }}>{mx(d)}</span>
        </div>
        {build(i + 1)}
      </div>
    );
  };
  return <div>{build(0)}</div>;
}

function Timeline(items: [string, string][], x: Ctx): ReactNode {
  const n = items.length;
  return (
    <div style={{ position: "relative", paddingLeft: 26 }}>
      <div style={{ ...A("spGrow", 0, (n * x.step) / 1000 + 0.3, "linear"), transformOrigin: "top", position: "absolute", left: 8, top: 8, bottom: 8, width: 4, borderRadius: 2, background: `linear-gradient(${x.g[0]}, ${x.g[1]})` }} />
      {items.map(([d, t], i) => {
        const col = mixHex(x.g[0], x.g[1], n > 1 ? i / (n - 1) : 0);
        return (
          <div key={i} style={{ position: "relative", padding: "6px 0 10px" }}>
            <span style={{ ...AP(i * x.step + 80), position: "absolute", left: -24, top: 9, width: 16, height: 16, borderRadius: 8, background: col, border: `3px solid ${x.th.bg.base}`, boxShadow: `0 0 0 2px ${col}` }} />
            <div style={{ ...A("spSlR", i * x.step + 140, 0.45) }}>
              <span style={{ display: "inline-block", fontSize: 13, fontWeight: 800, color: ink(col), background: col, padding: "2px 9px", borderRadius: 999, letterSpacing: "0.01em", textShadow: ink(col) === "#FFFFFF" ? "0 1px 1px rgba(0,0,0,.18)" : undefined }}>{d}</span>
              <div style={{ fontSize: 15.5, lineHeight: "22px", marginTop: 4, overflowWrap: "break-word" }}>{mx(t)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Tri(nodes: [string, string, string], edges: [string, string, string], center: string | undefined, x: Ctx): ReactNode {
  const P: [number, number][] = [[180, 56], [78, 238], [282, 238]];
  const cols = [x.H[0], x.H[1], x.H[2]];
  const labelAt: [number, number, "start" | "middle" | "end"][] = [[116, 132, "end"], [180, 312, "middle"], [244, 132, "start"]];
  return svgBox(360, 340, (
    <g>
      {defsFor(x)}
      {[0, 1, 2].map((k) => {
        const a = P[k], b = P[(k + 1) % 3];
        return (
          <g key={k}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={x.th.border.strong} strokeWidth="2" />
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={x.c} strokeWidth="3.5" strokeDasharray="6 18" strokeLinecap="round" style={{ animation: `spDash .9s linear ${600 + k * 300}ms 3 both` }} className="sp-tr" />
            {tx(x, labelAt[k][0], labelAt[k][1], edges[k], { size: 11, w: 600, fill: x.th.text.secondary, anchor: labelAt[k][2], style: A("spFade", 900 + k * 250, 0.5) })}
          </g>
        );
      })}
      {center ? tx(x, 180, 182, center, { size: 13, w: 800, fill: tc(x, x.c), style: AP(1700) }) : null}
      {nodes.map((s, k) => {
        const [t, d] = split2(s);
        const sub = d.split(" · ");
        const w = 132, h = 30 + sub.length * 14;
        return (
          <g key={k} style={AP(k * 220)}>
            <rect x={P[k][0] - w / 2} y={P[k][1] - h / 2} width={w} height={h} rx="14" fill={x.th.bg.base} stroke={cols[k]} strokeWidth="2.5" />
            <rect x={P[k][0] - w / 2} y={P[k][1] - h / 2} width={w} height={h} rx="14" fill={tint(x, cols[k], x.dk ? 0.22 : 0.12)} />
            {tx(x, P[k][0], P[k][1] - h / 2 + 19, t, { size: 13.5, w: 800, fill: cols[k] })}
            {sub.map((l, j) => <g key={j}>{tx(x, P[k][0], P[k][1] - h / 2 + 35 + j * 14, l, { size: 10.5, fill: x.th.text.secondary })}</g>)}
          </g>
        );
      })}
    </g>
  ), 460, "Three branches with checks and balances");
}

function Trend(across: string, down: string, max: "bl" | "tr", x: Ctx): ReactNode {
  const rows = 6, cols = 8, L = 44, T = 52, cw = 34, ch = 34;
  const cells: ReactNode[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const v = max === "bl" ? (r + (cols - 1 - c)) / (rows - 1 + cols - 1) : ((rows - 1 - r) + c) / (rows - 1 + cols - 1);
    const col = mixHex(x.g[0], x.g[1], v);
    const cx = L + c * cw + cw / 2, cy = T + r * ch + ch / 2;
    const d = (max === "bl" ? (cols - 1 - c) + r : c + (rows - 1 - r)) * 70;
    cells.push(
      <g key={`${r}-${c}`}>
        <rect x={cx - cw / 2 + 1.5} y={cy - ch / 2 + 1.5} width={cw - 3} height={ch - 3} rx="6" fill={x.th.bg.subtle} stroke={x.th.border.subtle} />
        <circle cx={cx} cy={cy} r={max === "bl" ? 3 + v * 11 : 10} fill={col} opacity={max === "bl" ? 0.9 : 0.15 + v * 0.85} style={AP(200 + d, 0.45)} />
      </g>
    );
  }
  const corner = max === "bl" ? [L + cw / 2, T + (rows - 0.5) * ch, "Cs"] : [L + (cols - 1.5) * cw, T + ch / 2, "F"];
  return svgBox(340, 290, (
    <g>
      {defsFor(x)}
      {tx(x, L + (cols * cw) / 2, 20, across, { size: 12.5, w: 700, fill: x.c })}
      <line x1={L} y1={32} x2={L + cols * cw} y2={32} stroke={x.c} strokeWidth="2.5" markerEnd={`url(#${x.id}-ar)`} className="sp-draw" pathLength={1} style={AD(100, 0.8)} />
      <g transform={`translate(18 ${T + (rows * ch) / 2}) rotate(-90)`}>{tx(x, 0, 4, down, { size: 12.5, w: 700, fill: x.c })}</g>
      <line x1={32} y1={T} x2={32} y2={T + rows * ch} stroke={x.c} strokeWidth="2.5" markerEnd={`url(#${x.id}-ar)`} className="sp-draw" pathLength={1} style={AD(300, 0.8)} />
      {cells}
      <g style={AP(1500)}>
        <circle cx={Number(corner[0])} cy={Number(corner[1])} r="15" fill="none" stroke={x.th.text.primary} strokeWidth="2" strokeDasharray="3 3" />
      </g>
      {tx(x, L + (cols * cw) / 2, T + rows * ch + 22, max === "bl" ? "Biggest: cesium (bottom left)" : "Highest: fluorine (top right; noble gases aside)", { size: 11.5, w: 600, fill: x.th.text.secondary, style: A("spFade", 1600, 0.5) })}
    </g>
  ), 460, "Periodic trend map");
}

function Split(a: [string, string[]], b: [string, string[]], x: Ctx): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      {[a, b].map(([h, items], i) => {
        const col = x.g[i];
        return (
          <div key={i} style={{ ...panel(x), ...A(i ? "spSlR" : "spSlL", i * 260, 0.55), flex: "1 1 210px", overflow: "hidden" }}>
            <div style={{ background: `linear-gradient(135deg, ${col}, ${mixHex(col, x.g[1 - i], 0.35)})`, color: ink(col), fontWeight: 750, fontSize: 16, padding: "10px 14px" }}>{mx(h)}</div>
            <div style={{ padding: "8px 14px 12px" }}>
              {items.map((it, j) => (
                <div key={j} style={{ ...A("spFade", i * 260 + 300 + j * 110, 0.4), display: "flex", gap: 9, fontSize: 14.5, lineHeight: "21px", color: x.th.text.primary, padding: "4px 0" }}>
                  <span style={{ flex: "0 0 auto", width: 7, height: 7, borderRadius: 4, background: col, marginTop: 7 }} />
                  <span style={{ minWidth: 0, overflowWrap: "break-word" }}>{mx(it)}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Eq(lines: string[], x: Ctx): ReactNode {
  return (
    <div style={{ ...panel(x), padding: "6px 14px", borderLeft: `4px solid ${x.c}` }}>
      {lines.map((l, i) => (
        <div key={i} style={{ ...A("spIn", i * 420, 0.55), padding: "8px 0", borderTop: i ? `1px solid ${x.th.border.subtle}` : "none", fontSize: i === 0 ? 18 : 16.5, fontWeight: i === 0 ? 600 : 400 }}>{mx(l, true)}</div>
      ))}
    </div>
  );
}

function Tiles(items: [string, string][], x: Ctx): ReactNode {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(148px, 1fr))", gap: 10 }}>
      {items.map(([t, d], i) => {
        const col = mixHex(x.g[0], x.g[1], items.length > 1 ? i / (items.length - 1) : 0);
        return (
          <div key={i} style={{ ...panel(x), ...AP(i * x.step, 0.5), overflow: "hidden", overflowWrap: "break-word" }}>
            <div style={{ height: 5, background: `linear-gradient(90deg, ${col}, ${mixHex(col, "#FFFFFF", 0.35)})` }} />
            <div style={{ padding: "10px 12px 12px" }}>
              <div style={{ fontWeight: 750, fontSize: 15, color: tc(x, col), marginBottom: 3 }}>{mx(t)}</div>
              <div style={{ fontSize: 14.5, lineHeight: "21px", color: x.th.text.primary }}>{mx(d)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Steps(lines: string[], x: Ctx): ReactNode {
  const n = lines.length;
  const st = Math.max(0, Math.min(x.st, n - 1));
  const btn = (primary: boolean): CSSProperties => ({ font: "inherit", fontSize: 15, fontWeight: 700, minHeight: 46, padding: "0 16px", borderRadius: 14, border: primary ? "none" : `1.5px solid ${x.th.border.default}`, background: primary ? grad(x.g) : x.th.bg.base, color: primary ? ink(x.g[0]) : x.th.text.primary, cursor: "pointer" });
  return (
    <div>
      <div style={{ ...panel(x), padding: "4px 10px" }}>
        {lines.map((l, i) => {
          const [m, note] = split2(l);
          const shown = i <= st, cur = i === st;
          return (
            <div key={i} className={cur ? "cur" : undefined} style={{ display: shown ? "block" : "none", padding: "8px 8px", margin: "4px 0", borderRadius: 12, border: `1.5px solid ${cur ? x.c : "transparent"}`, background: cur ? tint(x, x.c, x.dk ? 0.14 : 0.06) : "transparent", ...(cur ? A("spIn", 0, 0.45) : {}) }}>
              <div style={{ fontSize: 17 }}>{mx(m, true)}</div>
              {note ? <div style={{ fontSize: 13.5, color: x.th.text.secondary, textAlign: "center", marginTop: -2, display: "flex", justifyContent: "center", gap: 6, alignItems: "center" }}><span style={{ fontWeight: 800, color: tc(x, x.c) }}>Step {i + 1}</span><span>{mx(note)}</span></div> : null}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
        {st < n - 1 ? <button className="sp-tap" onClick={() => x.setSt(st + 1)} style={{ ...btn(true), flex: "1 1 140px" }}>Next step ({st + 2}/{n})</button> : <span style={{ flex: "1 1 140px", fontWeight: 700, color: tc(x, x.c), fontSize: 15, padding: "0 4px" }}>✓ All {n} steps shown</span>}
        {st < n - 1 ? <button className="sp-tap" onClick={() => x.setSt(n - 1)} style={btn(false)}>Show all</button> : null}
        {st > 0 ? <button className="sp-tap" onClick={() => x.setSt(0)} style={btn(false)}>Restart</button> : null}
      </div>
    </div>
  );
}

// ---------- Calculus scenes ----------
const fr = (xa: number, xb: number, ya: number, yb: number, L: number, R: number, T: number, B: number) => ({
  sx: (v: number) => L + ((v - xa) / (xb - xa)) * (R - L),
  sy: (v: number) => B - ((v - ya) / (yb - ya)) * (B - T),
});
function clipRect(x: Ctx, L: number, T: number, R: number, B: number, k = "c"): ReactNode {
  return <clipPath id={`${x.id}-${k}`}><rect x={L} y={T} width={R - L} height={B - T} /></clipPath>;
}
function arcFrac(pts: [number, number][]): number[] {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = acc[acc.length - 1] || 1;
  return acc.map((v) => v / tot);
}
const below = (kids: ReactNode, x: Ctx, delay: number, mt = 10): ReactNode => <div style={{ ...A("spIn", delay, 0.5), marginTop: mt }}>{kids}</div>;
const chipRow = (items: string[], x: Ctx, start: number, every: number, last?: string): ReactNode => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center", marginTop: 8 }}>
    {items.map((s, i) => (
      <span key={i} style={{ ...AP(start + i * every, 0.4), fontSize: 13, fontWeight: 700, padding: "3px 9px", borderRadius: 999, background: i === items.length - 1 && last ? last : tint(x, x.c, x.dk ? 0.3 : 0.14), color: i === items.length - 1 && last ? "#fff" : x.th.text.primary, fontVariantNumeric: "tabular-nums" }}>{mx(s)}</span>
    ))}
  </div>
);

function SLimit(x: Ctx): ReactNode {
  const { sx, sy } = fr(-0.5, 4.5, 0, 7, 30, 326, 14, 206);
  const f = (v: number) => v + 2;
  const L = [0.2, 0.9, 1.4, 1.7, 1.88, 1.96], Rr = [3.8, 3.1, 2.6, 2.3, 2.12, 2.04];
  const sky = x.H[1], rose = x.H[0];
  return (
    <div>
      {svgBox(340, 228, (
        <g>
          {defsFor(x)}
          {axes(x, 22, 8, 332, 214, sx(0), sy(0))}
          {tx(x, 328, sy(0) + 16, "x", { size: 12, it: true, fill: x.th.text.secondary })}
          <path d={pathOf(f, -0.5, 4.5, sx, sy, 10)} stroke={`url(#${x.id}-gh)`} strokeWidth="3.5" fill="none" strokeLinecap="round" pathLength={1} className="sp-draw" style={AD(0, 0.9)} />
          <line x1={sx(2)} y1={sy(0)} x2={sx(2)} y2={sy(4)} stroke={x.th.text.tertiary} strokeDasharray="4 4" style={A("spFade", 800)} />
          <line x1={sx(0)} y1={sy(4)} x2={sx(2)} y2={sy(4)} stroke={x.th.text.tertiary} strokeDasharray="4 4" style={A("spFade", 800)} />
          {tx(x, sx(2), sy(0) + 16, "2", { size: 12, w: 700 })}
          {tx(x, sx(0) - 10, sy(4) + 4, "4", { size: 12, w: 700, anchor: "end" })}
          {L.map((v, i) => <circle key={`l${i}`} cx={sx(v)} cy={sy(f(v))} r="5" fill={sky} style={AP(1000 + i * 330)} />)}
          {Rr.map((v, i) => <circle key={`r${i}`} cx={sx(v)} cy={sy(f(v))} r="5" fill={rose} style={AP(1165 + i * 330)} />)}
          <path d={`M${sx(0.2)} ${sy(0) - 1}l-6 10h12z`} fill={sky} style={mv(x, sx(1.96) - sx(0.2), 0, 1000, 1900)} />
          <path d={`M${sx(3.8)} ${sy(0) - 1}l-6 10h12z`} fill={rose} style={mv(x, sx(2.04) - sx(3.8), 0, 1165, 1900)} />
          <circle cx={sx(2)} cy={sy(4)} r="7" fill={x.th.bg.base} stroke={x.th.text.primary} strokeWidth="2.5" />
          {tx(x, sx(2) + 14, sy(4) + 30, "hole: f(2) undefined", { size: 11.5, w: 600, anchor: "start", fill: x.th.text.secondary, style: A("spFade", 400) })}
          {pill(x, sx(2) - 6, sy(4) - 30, "f(x) → 4", x.c, AP(3300))}
        </g>
      ), 520, "Points approach the hole at x = 2 from both sides")}
      <div style={{ display: "flex", justifyContent: "center", gap: 14, flexWrap: "wrap", fontSize: 13.5, fontWeight: 650, marginTop: 6 }}>
        <span style={{ color: sky }}>● from the left: 1.9, 1.96 …</span><span style={{ color: rose }}>● from the right: 2.1, 2.04 …</span>
      </div>
    </div>
  );
}

function SAsym(x: Ctx): ReactNode {
  const { sx, sy } = fr(0, 20, 0, 9, 30, 326, 14, 196);
  const f = (v: number) => (3 * v * v + 1) / (v * v - 5);
  const d = pathOf(f, 2.9, 20, sx, sy, 80);
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          {axes(x, 22, 8, 332, 204, sx(0), sy(0))}
          <line x1={sx(0)} y1={sy(3)} x2={sx(20)} y2={sy(3)} stroke={x.H[0]} strokeWidth="2" strokeDasharray="6 5" style={A("spFade", 200)} />
          {tx(x, sx(20) - 2, sy(3) + 18, "y = 3", { size: 12.5, w: 800, anchor: "end", fill: x.H[0] })}
          <path d={d} stroke={`url(#${x.id}-gh)`} strokeWidth="3.5" fill="none" strokeLinecap="round" pathLength={1} className="sp-draw" style={AD(400, 2.2)} />
          <circle r="6" fill={x.c} stroke="#fff" strokeWidth="2"><animateMotion path={d} {...sm(x, 400, 2200)} /></circle>
          {[5, 10, 20].map((v, i) => <g key={v} style={AP(900 + i * 600)}>{tx(x, sx(v), sy(f(v)) - 12, `x = ${v}: ${n1(f(v))}`, { size: 11, w: 700 })}</g>)}
        </g>
      ), 520, "The curve flattens toward y = 3")}
      {below(<div style={{ textAlign: "center", fontSize: 16 }}>{mx("@f{3x² + 1}{x² − 5} → @f{@1{3}x²}{@1{1}x²} = @n{3}", true)}</div>, x, 2700)}
    </div>
  );
}

function SSecant(x: Ctx): ReactNode {
  const f = (v: number) => 0.25 * v * v + 1;
  const a = 1.5;
  const { sx, sy } = fr(0, 5, 0, 8, 30, 326, 10, 200);
  const qs = [4.6, 3.8, 3.0, 2.4, 2.0, 1.75, 1.6, 1.56];
  const line = (m: number, x0: number) => f(a) + m * (x0 - a);
  const ms = qs.map((q) => 0.25 * (q + a));
  const T0 = 500, DUR = 4200;
  const vals = (g: (q: number, m: number) => number) => qs.map((q, i) => g(q, ms[i]).toFixed(1)).join(";");
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}{clipRect(x, 30, 4, 330, 200)}
          {axes(x, 22, 4, 332, 208, sx(0), sy(0))}
          <path d={pathOf(f, 0, 5, sx, sy)} stroke={`url(#${x.id}-gh)`} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <g clipPath={`url(#${x.id}-c)`}>
            <line x1={sx(0)} x2={sx(5)} y1={sy(line(ms[0], 0))} y2={sy(line(ms[0], 5))} stroke={x.H[1]} strokeWidth="2.5" className="sp-tr" style={outAt(T0 + DUR + 100)}>
              <animate attributeName="y1" values={vals((q, m) => sy(line(m, 0)))} {...sm(x, T0, DUR)} />
              <animate attributeName="y2" values={vals((q, m) => sy(line(m, 5)))} {...sm(x, T0, DUR)} />
            </line>
            <line x1={sx(0)} x2={sx(5)} y1={sy(line(0.75, 0))} y2={sy(line(0.75, 5))} stroke={x.H[0]} strokeWidth="3" style={A("spFade", T0 + DUR, 0.6)} />
          </g>
          <circle r="6.5" fill={x.H[1]} stroke="#fff" strokeWidth="2" cx={sx(qs[0])} cy={sy(f(qs[0]))} className="sp-tr" style={outAt(T0 + DUR + 100)}>
            <animate attributeName="cx" values={vals((q) => sx(q))} {...sm(x, T0, DUR)} />
            <animate attributeName="cy" values={vals((q) => sy(f(q)))} {...sm(x, T0, DUR)} />
          </circle>
          <circle cx={sx(a)} cy={sy(f(a))} r="6.5" fill={x.H[0]} stroke="#fff" strokeWidth="2" />
          {tx(x, sx(a) - 4, sy(f(a)) + 22, "P", { size: 13, w: 800, fill: x.H[0] })}
          {tx(x, 300, 40, "Q slides toward P", { size: 11.5, w: 650, anchor: "end", fill: x.H[1], style: outAt(T0 + DUR) })}
          {pill(x, 110, 40, "tangent: slope 0.75", x.H[0], AP(T0 + DUR + 200))}
        </g>
      ), 520, "Secant lines turning into the tangent line")}
      <div style={{ textAlign: "center", fontSize: 12.5, fontWeight: 700, color: x.th.text.secondary, marginTop: 6 }}>secant slope as Q → P</div>
      {chipRow([...ms.map((m) => n1(m)), "f′(1.5) = 0.75"], x, T0, DUR / (qs.length - 0.5), x.H[0])}
    </div>
  );
}

function SShape(x: Ctx): ReactNode {
  const f = (v: number) => (v * v * v - 6 * v * v + 9 * v) / 2 + 1;
  const { sx, sy } = fr(-0.3, 4.3, -1, 5, 24, 330, 10, 176);
  const up = x.H[4], dn = x.H[0];
  const N = 120, pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) { const v = -0.3 + (4.6 * i) / N; pts.push([sx(v), sy(f(v))]); }
  const fracs = arcFrac(pts);
  const at = (v: number) => fracs[Math.round(((v + 0.3) / 4.6) * N)];
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
  const T0 = 700, DUR = 5200;
  const band = (y: number, segs: [number, number, string, string][], label: string, delay: number) => (
    <g style={A("spFade", delay, 0.5)}>
      {tx(x, 20, y + 4, label, { size: 12, w: 800, anchor: "end" })}
      {segs.map(([a, b, col, s], i) => (
        <g key={i}>
          <rect x={sx(a) + 1} y={y - 9} width={sx(b) - sx(a) - 2} height="18" rx="9" fill={tint(x, col, x.dk ? 0.35 : 0.2)} stroke={col} strokeWidth="1.5" />
          {tx(x, (sx(a) + sx(b)) / 2, y + 4.5, s, { size: 12, w: 800, fill: col })}
        </g>
      ))}
    </g>
  );
  return svgBox(340, 252, (
    <g>
      {defsFor(x)}
      <line x1="24" y1={sy(0)} x2="330" y2={sy(0)} stroke={x.th.text.tertiary} strokeWidth="1" />
      <path d={pathOf(f, -0.3, 1, sx, sy)} stroke={up} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d={pathOf(f, 1, 3, sx, sy)} stroke={dn} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d={pathOf(f, 3, 4.3, sx, sy)} stroke={up} strokeWidth="4" fill="none" strokeLinecap="round" />
      {[[1, "max"], [2, "inflection"], [3, "min"]].map(([v, s], i) => {
        const vv = Number(v);
        return (
          <g key={i} style={AP(T0 + DUR * at(vv))}>
            <circle cx={sx(vv)} cy={sy(f(vv))} r="5.5" fill={x.th.bg.base} stroke={x.th.text.primary} strokeWidth="2.5" />
            {tx(x, sx(vv) + (s === "inflection" ? 10 : 0), sy(f(vv)) + (s === "min" ? 24 : s === "inflection" ? -6 : -14), String(s), { size: 12, w: 800, anchor: s === "inflection" ? "start" : "middle" })}
          </g>
        );
      })}
      <g className="sp-tr">
        <g>
          <line x1="-34" y1="0" x2="34" y2="0" stroke={x.c} strokeWidth="3" strokeLinecap="round" />
          <circle r="5" fill={x.c} stroke="#fff" strokeWidth="1.5" />
          <animateMotion path={d} rotate="auto" {...sm(x, T0, DUR)} />
        </g>
      </g>
      {band(204, [[-0.3, 1, up, "f′ > 0 ↗"], [1, 3, dn, "f′ < 0 ↘"], [3, 4.3, up, "+ ↗"]], "f′", 200)}
      {band(232, [[-0.3, 2, dn, "f″ < 0  ∩"], [2, 4.3, up, "f″ > 0  ∪"]], "f″", 400)}
    </g>
  ), 520, "A tangent line slides along a curve; sign charts for f′ and f″");
}

function SChain(x: Ctx): ReactNode {
  const inn = x.H[1], out = x.H[0];
  const ff = x.th.font.family;
  const tok = (label: string, col: string) => (
    <g>
      <rect x={-30} y={-15} width={60} height={30} rx="15" fill={col} />
      <text x={0} y={5} textAnchor="middle" fontSize="14" fontWeight="800" fill="#fff" fontFamily={ff}>{label}</text>
    </g>
  );
  return (
    <div>
      {svgBox(340, 190, (
        <g>
          {defsFor(x)}
          <line x1="20" y1="70" x2="330" y2="70" stroke={x.th.border.strong} strokeWidth="2" strokeDasharray="2 6" />
          <g style={AP(0)}>
            <rect x="80" y="30" width="80" height="80" rx="18" fill={tint(x, inn, x.dk ? 0.25 : 0.14)} stroke={inn} strokeWidth="3" />
            {tx(x, 120, 22, "inner", { size: 12, w: 800, fill: inn })}
            {tx(x, 120, 100, "u = x²", { size: 12, w: 700, fill: inn })}
          </g>
          <g style={AP(150)}>
            <rect x="190" y="30" width="80" height="80" rx="18" fill={tint(x, out, x.dk ? 0.25 : 0.14)} stroke={out} strokeWidth="3" />
            {tx(x, 230, 22, "outer", { size: 12, w: 800, fill: out })}
            {tx(x, 230, 100, "sin(u)", { size: 12, w: 700, fill: out })}
          </g>
          <g transform="translate(40 66)" className="sp-tr">
            <g style={{ ["--tx" as string]: "80px", ["--ty" as string]: "0px", animation: `spMove .8s ${EASE} .5s both, spOut .25s ease 1.3s both` } as CSSProperties}>{tok("x", x.th.text.tertiary)}</g>
          </g>
          <g transform="translate(120 66)" className="sp-tr">
            <g style={{ ["--tx" as string]: "110px", ["--ty" as string]: "0px", animation: `spMove .8s ${EASE} 1.75s both, spOut .25s ease 2.55s both` } as CSSProperties}>
              <g style={AP(1350, 0.35)}>{tok("x²", inn)}</g>
            </g>
          </g>
          <g transform="translate(230 66)">
            <g style={mv(x, 72, 0, 3000, 700)}><g style={AP(2600, 0.35)}>
              <rect x={-42} y={-15} width={84} height={30} rx="15" fill={out} />
              <text x={0} y={5} textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#fff" fontFamily={ff}>sin(x²)</text>
            </g></g>
          </g>
          <g style={AP(3800)}>
            {pill(x, 120, 152, "× 2x", inn)}
            {tx(x, 120, 182, "inner derivative", { size: 11, w: 650, fill: x.th.text.secondary })}
          </g>
          <g style={AP(4200)}>
            {pill(x, 230, 152, "cos(x²)", out)}
            {tx(x, 230, 182, "outer derivative", { size: 11, w: 650, fill: x.th.text.secondary })}
          </g>
        </g>
      ), 520, "Function machine: x goes through the inner box, then the outer box")}
      {below(<div style={{ fontSize: 17 }}>{mx("@ddx @1{sin(@2{x²})} = @1{cos(@2{x²})} · @2{2x}", true)}</div>, x, 4700)}
    </div>
  );
}

function SParts(x: Ctx): ReactNode {
  const tile = (lab: string, val: string, ci: number, d: number) => (
    <div style={{ ...AP(d, 0.5), border: `2px solid ${x.H[ci]}`, background: tint(x, x.H[ci], x.dk ? 0.2 : 0.1), borderRadius: 14, padding: "10px 8px", textAlign: "center" }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: x.H[ci], letterSpacing: "0.04em" }}>{lab}</div>
      <div style={{ fontSize: 19, fontWeight: 700, marginTop: 2 }}>{mx(val)}</div>
    </div>
  );
  const arrow = (s: string, d: number) => <div style={{ ...A("spFade", d, 0.4), textAlign: "center", fontSize: 12.5, fontWeight: 700, color: x.th.text.secondary, padding: "4px 0" }}>↓ {s}</div>;
  const lines = [
    "@i @3{x} @4{eˣ dx} = @3{x}·@6{eˣ} − @i @6{eˣ} @5{dx}",
    "= x·eˣ − eˣ + C",
    "= @n{eˣ(x − 1) + C}",
  ];
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 12px", maxWidth: 380, margin: "0 auto" }}>
        <div>{tile("u", "@3{x}", 2, 0)}{arrow("differentiate", 500)}{tile("du", "@5{dx}", 4, 800)}</div>
        <div>{tile("dv", "@4{eˣ dx}", 3, 250)}{arrow("integrate", 650)}{tile("v", "@6{eˣ}", 5, 1050)}</div>
      </div>
      <div className="cur" style={{ ...panel(x), marginTop: 12, padding: "4px 12px" }}>
        {lines.map((l, i) => <div key={i} style={{ ...A("spIn", 1600 + i * 650, 0.5), fontSize: 17, padding: "2px 0" }}>{mx(l, true)}</div>)}
      </div>
    </div>
  );
}

function SOptim(x: Ctx): ReactNode {
  const xs = [30, 70, 110, 150, 175, 100];
  const kt = "0;0.2;0.4;0.6;0.8;1";
  const k = 0.72, ox = 16, oy = 196;
  const { sx, sy } = fr(0, 200, 0, 10000, 196, 330, 34, 196);
  const T0 = 400, DUR = 4200;
  const A_ = (v: number) => v * (200 - v);
  return (
    <div>
      {svgBox(340, 230, (
        <g>
          {defsFor(x)}
          <rect x={ox} y={oy - (200 - xs[0]) * k} width={xs[0] * k} height={(200 - xs[0]) * k} fill={tint(x, x.c, x.dk ? 0.3 : 0.18)} stroke={x.c} strokeWidth="3" rx="3">
            <animate attributeName="width" values={xs.map((v) => (v * k).toFixed(1)).join(";")} keyTimes={kt} {...sm(x, T0, DUR)} />
            <animate attributeName="height" values={xs.map((v) => ((200 - v) * k).toFixed(1)).join(";")} keyTimes={kt} {...sm(x, T0, DUR)} />
            <animate attributeName="y" values={xs.map((v) => (oy - (200 - v) * k).toFixed(1)).join(";")} keyTimes={kt} {...sm(x, T0, DUR)} />
          </rect>
          {tx(x, ox + 4, 214, "x + y = 200 (400 m of fence)", { size: 11, w: 650, anchor: "start", fill: x.th.text.secondary })}
          {axes(x, 190, 24, 336, 202, 196, 196)}
          <path d={pathOf(A_, 0, 200, sx, sy)} stroke={`url(#${x.id}-gh)`} strokeWidth="3" fill="none" pathLength={1} className="sp-draw" style={AD(0, 0.8)} />
          {tx(x, 263, 18, "area A(x) = x(200 − x)", { size: 11, w: 700 })}
          <circle r="6.5" fill={x.H[0]} stroke="#fff" strokeWidth="2" cx={sx(xs[0])} cy={sy(A_(xs[0]))}>
            <animate attributeName="cx" values={xs.map((v) => sx(v).toFixed(1)).join(";")} keyTimes={kt} {...sm(x, T0, DUR)} />
            <animate attributeName="cy" values={xs.map((v) => sy(A_(v)).toFixed(1)).join(";")} keyTimes={kt} {...sm(x, T0, DUR)} />
          </circle>
          <line x1={sx(100) - 30} y1={sy(10000)} x2={sx(100) + 30} y2={sy(10000)} stroke={x.H[0]} strokeWidth="2.5" style={A("spFade", T0 + DUR)} />
          {tx(x, sx(100), sy(0) + 14, "100", { size: 11, w: 700 })}
          {pill(x, 98, 26, "100 × 100: A = 10,000 m²", x.H[0], AP(T0 + DUR + 150), 11.5)}
        </g>
      ), 520, "Rectangle with fixed perimeter changing shape; area peaks at a square")}
      {below(<div style={{ fontSize: 16 }}>{mx("A′(x) = 200 − 2x = 0 ⇒ @n{x = 100}", true)}</div>, x, T0 + DUR + 300, 4)}
    </div>
  );
}

function SRipple(x: Ctx): ReactNode {
  const cx = 110, cy = 112, s = 17;
  const T0 = 300, DUR = 2600;
  return (
    <div>
      {svgBox(340, 224, (
        <g>
          {[0, 1, 2].map((i) => <circle key={i} cx={cx} cy={cy} r={5 * s} fill="none" stroke={x.c} strokeWidth="2" className="sp-tr" style={{ ...A("spRing", T0 + DUR + i * 380, 1.4, "ease-out"), transformBox: "fill-box", transformOrigin: "center" } as CSSProperties} />)}
          <circle cx={cx} cy={cy} r="0" fill={tint(x, x.c, x.dk ? 0.3 : 0.18)} stroke={x.c} strokeWidth="3">
            <animate attributeName="r" from="0" to={5 * s} {...sm(x, T0, DUR)} />
          </circle>
          <line x1={cx} y1={cy} x2={cx} y2={cy} stroke={x.H[0]} strokeWidth="3" strokeLinecap="round">
            <animate attributeName="x2" from={cx} to={cx + 5 * s} {...sm(x, T0, DUR)} />
          </line>
          <circle cx={cx} cy={cy} r="4" fill={x.H[0]} />
          {tx(x, cx + 2.5 * s, cy - 8, "r = 5 cm", { size: 12.5, w: 800, fill: x.H[0], style: A("spFade", T0 + DUR) })}
          {pill(x, 268, 60, "dr/dt = 2 cm/s", x.H[1], AP(100), 12)}
          {pill(x, 268, 112, "A = πr²", x.c, AP(500), 12)}
          {pill(x, 268, 164, "dA/dt = 20π cm²/s", x.H[0], AP(T0 + DUR + 300), 11.5)}
        </g>
      ), 520, "A circle's radius grows at 2 cm per second")}
      <div className="cur" style={{ ...panel(x), padding: "2px 12px", marginTop: 8 }}>
        {["@f{dA}{dt} = 2πr · @f{dr}{dt}", "= 2π(5)(2) = @n{20π cm²/s}"].map((l, i) => <div key={i} style={{ ...A("spIn", T0 + DUR + 200 + i * 500, 0.5), fontSize: 16.5 }}>{mx(l, true)}</div>)}
      </div>
    </div>
  );
}

function SMvt(x: Ctx): ReactNode {
  const f = (v: number) => 1 + 3 * Math.sqrt(Math.max(0, v));
  const { sx, sy } = fr(0, 4.4, 0, 8, 28, 328, 10, 200);
  const a = 0.25, b = 4, c = 1.5625;
  const sec = (v: number) => 1.2 * v + 2.2, tan = (v: number) => 1.2 * v + 2.875;
  const shift = sy(tan(0)) - sy(sec(0));
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}{clipRect(x, 28, 4, 330, 200)}
          {axes(x, 20, 4, 334, 208, sx(0), sy(0))}
          <path d={pathOf(f, 0, 4.4, sx, sy, 80)} stroke={`url(#${x.id}-gh)`} strokeWidth="3.5" fill="none" strokeLinecap="round" pathLength={1} className="sp-draw" style={AD(0, 0.9)} />
          <g clipPath={`url(#${x.id}-c)`}>
            <line x1={sx(0)} y1={sy(sec(0))} x2={sx(4.4)} y2={sy(sec(4.4))} stroke={x.H[1]} strokeWidth="2.5" style={A("spFade", 900)} />
            <g style={mv(x, 0, shift, 1900, 1500)}>
              <line x1={sx(0)} y1={sy(sec(0))} x2={sx(4.4)} y2={sy(sec(4.4))} stroke={x.H[0]} strokeWidth="3" strokeDasharray="7 5" style={A("spFade", 1500)} />
            </g>
          </g>
          {[a, b].map((v, i) => <circle key={i} cx={sx(v)} cy={sy(f(v))} r="5.5" fill={x.H[1]} stroke="#fff" strokeWidth="2" style={AP(700 + i * 150)} />)}
          {tx(x, sx(a) + 4, sy(f(a)) + 22, "a", { size: 13, w: 800, it: true, fill: x.H[1] })}
          {tx(x, sx(b) - 2, sy(f(b)) + 24, "b", { size: 13, w: 800, it: true, fill: x.H[1] })}
          <circle cx={sx(c)} cy={sy(f(c))} r="6.5" fill={x.H[0]} stroke="#fff" strokeWidth="2" style={AP(3450)} />
          <line x1={sx(c)} y1={sy(f(c))} x2={sx(c)} y2={sy(0)} stroke={x.H[0]} strokeDasharray="3 4" style={A("spFade", 3500)} />
          {tx(x, sx(c), sy(0) + 15, "c ≈ 1.56", { size: 12, w: 800, fill: x.H[0], style: A("spFade", 3500) })}
          {pill(x, 252, 186, "average slope 1.2", x.H[1], AP(1100), 11.5)}
        </g>
      ), 520, "A line parallel to the secant slides until it touches the curve")}
      {below(<div style={{ fontSize: 16 }}>{mx("f′(c) = @f{3}{2@sqrt{c}} = @f{f(4) − f(0.25)}{4 − 0.25} = @f{7 − 2.5}{3.75} = @n{1.2}", true)}</div>, x, 3700, 4)}
    </div>
  );
}

function SRiemann(x: Ctx): ReactNode {
  const f = (v: number) => (v * v) / 4 + 1;
  const { sx, sy } = fr(0, 4.5, 0, 5.6, 26, 330, 26, 200);
  const ns = [3, 6, 12, 24], per = 1300;
  const sums = ns.map((n) => { const d = 3 / n; let s = 0; for (let i = 0; i < n; i++) s += f(1 + i * d) * d; return s; });
  return (
    <div>
      {svgBox(340, 222, (
        <g>
          {defsFor(x)}
          {axes(x, 18, 18, 334, 208, sx(0), sy(0))}
          {ns.map((n, k) => {
            const d = 3 / n;
            const last = k === ns.length - 1;
            const st: CSSProperties = x.rm ? (last ? {} : { display: "none" }) : { animation: last ? `spFade .3s ease ${k * per}ms both` : `spFade .3s ease ${k * per}ms both, spOut .3s ease ${(k + 1) * per - 150}ms both` };
            return (
              <g key={n} style={st}>
                {Array.from({ length: n }, (_, i) => {
                  const xv = 1 + i * d;
                  const col = mixHex(x.g[0], x.g[1], i / Math.max(1, n - 1));
                  return <rect key={i} x={sx(xv)} y={sy(f(xv))} width={sx(xv + d) - sx(xv)} height={sy(0) - sy(f(xv))} fill={tint(x, col, 0.55)} stroke={col} strokeWidth={n > 12 ? 0.8 : 1.5} style={{ ...A("spGrow", k * per + i * Math.min(60, 500 / n), 0.35), transformBox: "fill-box", transformOrigin: "bottom" } as CSSProperties} />;
                })}
                {tx(x, 92, 22, `n = ${n}`, { size: 13, w: 800, fill: x.c })}
                {tx(x, 92, 40, `left sum ≈ ${sums[k].toFixed(2)}`, { size: 12, w: 650 })}
              </g>
            );
          })}
          <path d={pathOf(f, 0, 4.4, sx, sy)} stroke={x.th.text.primary} strokeWidth="2.5" fill="none" />
          {tx(x, sx(1), sy(0) + 15, "1", { size: 12, w: 700 })}
          {tx(x, sx(4), sy(0) + 15, "4", { size: 12, w: 700 })}
          {pill(x, 250, 32, "exact area = 8.25", x.H[0], AP(ns.length * per - 200), 12)}
        </g>
      ), 520, "Rectangles under the curve multiply and their total approaches the exact area")}
      {chipRow([...sums.map((s, i) => `n=${ns[i]}: ${s.toFixed(2)}`), "@int{1}{4} (@f{x²}{4} + 1) dx = 8.25"], x, 300, per, x.H[0])}
    </div>
  );
}

function SAccum(x: Ctx): ReactNode {
  const f = (v: number) => (v * v) / 4 + 1;
  const g = (v: number) => (v * v * v) / 12 + v;
  const top = fr(0, 4.4, 0, 5.5, 30, 326, 12, 128);
  const bot = fr(0, 4.4, 0, 10, 30, 326, 160, 286);
  const T0 = 300, DUR = 3600;
  const area = `M${top.sx(0)} ${top.sy(0)}` + pathOf(f, 0, 4, top.sx, top.sy).replace(/^M/, "L") + `L${top.sx(4)} ${top.sy(0)}Z`;
  return svgBox(340, 300, (
    <g>
      {defsFor(x)}
      <clipPath id={`${x.id}-sw`}><rect x={top.sx(0)} y="0" width="0" height="300"><animate attributeName="width" from="0" to={top.sx(4) - top.sx(0)} {...sm(x, T0, DUR)} /></rect></clipPath>
      {axes(x, 22, 6, 334, 136, top.sx(0), top.sy(0))}
      <path d={area} fill={tint(x, x.c, 0.45)} clipPath={`url(#${x.id}-sw)`} />
      <path d={pathOf(f, 0, 4.4, top.sx, top.sy)} stroke={x.H[0]} strokeWidth="3" fill="none" />
      {tx(x, 210, 30, "f(t): the rate", { size: 12, w: 800, fill: x.H[0], anchor: "end" })}
      {axes(x, 22, 152, 334, 292, bot.sx(0), bot.sy(0))}
      <path d={pathOf(g, 0, 4, bot.sx, bot.sy)} stroke={x.H[1]} strokeWidth="3.5" fill="none" pathLength={1} className="sp-draw" style={{ animation: `spDraw ${DUR}ms linear ${T0}ms both` }} />
      {tx(x, 40, 172, "g(x) = area so far = x³/12 + x", { size: 12, w: 800, fill: x.H[1], anchor: "start" })}
      <line x1={top.sx(0)} y1="12" x2={top.sx(0)} y2="290" stroke={x.th.text.secondary} strokeWidth="1.5" strokeDasharray="4 4" style={{ ["--tx" as string]: `${top.sx(4) - top.sx(0)}px`, ["--ty" as string]: "0px", animation: `spMove ${DUR}ms linear ${T0}ms both` } as CSSProperties} className="sp-tr" />
      {pill(x, 252, 214, "g′(x) = f(x)", x.c, AP(T0 + DUR + 100), 12)}
    </g>
  ), 520, "Area under f accumulates into g");
}

// ---------- Chemistry scenes ----------
const ELEC = "#2F80ED";
function SAtom(x: Ctx): ReactNode {
  const cx = 130, cy = 110;
  const shells: [number, number][] = [[46, 2], [86, 4]];
  let k = 0;
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          {shells.map(([r]) => <circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke={x.th.border.strong} strokeWidth="1.5" strokeDasharray="3 5" />)}
          <g style={AP(0)}>
            <circle cx={cx} cy={cy} r="24" fill={`url(#${x.id}-g)`} />
            {tx(x, cx, cy - 1, "6p⁺", { size: 12, w: 800, fill: "#fff" })}
            {tx(x, cx, cy + 13, "6n", { size: 11, w: 700, fill: "#fff" })}
          </g>
          <g style={{ transformBox: "view-box", transformOrigin: `${cx}px ${cy}px`, animation: `spSpin 5s cubic-bezier(.3,.1,.3,1) 2200ms 1 both` } as CSSProperties}>
            {shells.map(([r, n]) => Array.from({ length: n }, (_, i) => {
              const a = (2 * Math.PI * i) / n + (r > 50 ? Math.PI / 4 : 0);
              const d = 500 + k++ * 260;
              return <circle key={`${r}-${i}`} cx={cx + r * Math.cos(a)} cy={cy + r * Math.sin(a)} r="7" fill={ELEC} stroke="#fff" strokeWidth="2" style={AP(d)} />;
            }))}
          </g>
          {tx(x, 238, 50, "Carbon", { size: 16, w: 800, anchor: "start", fill: x.c, style: A("spFade", 300) })}
          {tx(x, 238, 76, "Z = 6 protons", { size: 12.5, w: 650, anchor: "start", style: A("spFade", 500) })}
          {tx(x, 238, 98, "A = 6 + 6 = 12", { size: 12.5, w: 650, anchor: "start", style: A("spFade", 700) })}
          {tx(x, 238, 120, "6 electrons: 2, 4", { size: 12.5, w: 650, anchor: "start", style: A("spFade", 2100) })}
          {pill(x, 278, 160, "4 valence e⁻", ELEC, AP(2300), 12)}
        </g>
      ), 520, "Bohr model of a carbon atom")}
    </div>
  );
}

function SOrbitals(x: Ctx): ReactNode {
  const subs: [string, number, number][] = [["1s", 1, 2], ["2s", 1, 2], ["2p", 3, 6], ["3s", 1, 2], ["3p", 3, 6], ["4s", 1, 2], ["3d", 5, 6]];
  const bw = 30, bh = 26, X0 = 64, rowH = 32;
  let e = 0;
  const per = 105, T0 = 200;
  const rows = subs.map(([lab, nb, ne], r) => {
    const y = 10 + r * rowH;
    const arrows: ReactNode[] = [];
    for (let j = 0; j < ne; j++) {
      const box = j % nb, up = j < nb;
      const bx = X0 + box * (bw + 4);
      const ax = bx + (up ? 10 : 20);
      const d = T0 + e++ * per;
      arrows.push(
        <g key={j} style={A("spDrop", d, 0.35)}>
          <path d={up ? `M${ax} ${y + 21}V${y + 6}M${ax - 4} ${y + 10}L${ax} ${y + 5}L${ax + 4} ${y + 10}` : `M${ax} ${y + 5}V${y + 20}M${ax - 4} ${y + 16}L${ax} ${y + 21}L${ax + 4} ${y + 16}`} stroke={up ? x.H[1] : x.H[0]} strokeWidth="2.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    }
    return (
      <g key={lab}>
        {tx(x, 46, y + 18, lab, { size: 13.5, w: 800, anchor: "end", fill: x.c })}
        {Array.from({ length: nb }, (_, b) => <rect key={b} x={X0 + b * (bw + 4)} y={y} width={bw} height={bh} rx="5" fill={x.th.bg.base} stroke={x.th.border.strong} strokeWidth="1.5" />)}
        {arrows}
        {tx(x, X0 + nb * (bw + 4) + 8, y + 18, `${lab}${"⁰¹²³⁴⁵⁶⁷⁸⁹"[ne]}`, { size: 12.5, w: 700, anchor: "start", fill: x.th.text.secondary, style: A("spFade", T0 + (e - 1) * per + 150, 0.3) })}
      </g>
    );
  });
  return (
    <div>
      {svgBox(340, 10 + subs.length * rowH, <g>{rows}<g style={A("spFade", 100)}>{tx(x, 330, 22, "fill order ↓", { size: 11.5, w: 650, anchor: "end", fill: x.th.text.tertiary })}{tx(x, 330, 56, "3d: one per box", { size: 11, w: 650, anchor: "end", fill: x.H[1] })}{tx(x, 330, 72, "before pairing (Hund)", { size: 11, w: 650, anchor: "end", fill: x.H[1] })}</g></g>, 460, "Iron's 26 electrons filling orbitals")}
      {below(<div style={{ fontSize: 15.5 }}>{mx("Fe = 1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁶ = @n{[Ar] 4s² 3d⁶}", true)}</div>, x, T0 + 26 * per + 200, 6)}
    </div>
  );
}

function SIonic(x: Ctx): ReactNode {
  const na = [92, 96], cl = [250, 96];
  const T = 1100;
  const slots = [0, 45, 90, 135, 225, 270, 315];
  return svgBox(340, 200, (
    <g>
      {defsFor(x)}
      <circle cx={na[0]} cy={na[1]} r="48" fill={tint(x, x.H[1], x.dk ? 0.25 : 0.14)} stroke={x.H[1]} strokeWidth="2.5">
        <animate attributeName="r" from="48" to="38" {...sm(x, T + 900, 500)} />
      </circle>
      <circle cx={cl[0]} cy={cl[1]} r="54" fill={tint(x, x.H[4], x.dk ? 0.25 : 0.14)} stroke={x.H[4]} strokeWidth="2.5">
        <animate attributeName="r" from="54" to="60" {...sm(x, T + 900, 500)} />
      </circle>
      {slots.map((a) => <circle key={a} cx={cl[0] + 54 * Math.cos((a * Math.PI) / 180)} cy={cl[1] + 54 * Math.sin((a * Math.PI) / 180)} r="6" fill={ELEC} stroke="#fff" strokeWidth="1.5" />)}
      <circle cx={na[0] + 48} cy={na[1]} r="7" fill={x.H[3]} stroke="#fff" strokeWidth="2" style={mv(x, cl[0] - 54 - (na[0] + 48), 0, T, 900)} />
      <g style={outAt(T + 900, 300)} className="sp-tr">
        {tx(x, na[0], na[1] + 6, "Na", { size: 20, w: 800 })}
        {tx(x, cl[0], cl[1] + 6, "Cl", { size: 20, w: 800 })}
      </g>
      <g style={A("spFade", T + 1000, 0.4)}>
        {tx(x, na[0], na[1] + 6, "Na⁺", { size: 20, w: 800, fill: x.H[1] })}
        {tx(x, cl[0], cl[1] + 6, "Cl⁻", { size: 20, w: 800, fill: x.H[4] })}
      </g>
      {tx(x, na[0], 172, "loses 1 e⁻ → smaller", { size: 11.5, w: 650, fill: x.th.text.secondary, style: A("spFade", T + 1300) })}
      {tx(x, cl[0], 180, "gains 1 e⁻ → larger, full octet", { size: 11.5, w: 650, fill: x.th.text.secondary, style: A("spFade", T + 1300) })}
      {tx(x, 170, 26, "low IE metal  →  high EN nonmetal", { size: 12, w: 700, fill: x.c, style: A("spFade", 200) })}
      {pill(x, 171, 136, "+  −", x.H[0], AP(T + 1700), 12)}
    </g>
  ), 520, "Sodium transfers an electron to chlorine");
}

function SPolarity(x: Ctx): ReactNode {
  const rows: [string, string, number, string, string][] = [["H", "H", 0, "ΔEN 0 · nonpolar covalent", x.H[1]], ["H", "O", 1.24, "ΔEN 1.24 · polar covalent", x.H[2]], ["Na", "Cl", 2.23, "ΔEN 2.23 · ionic", x.H[0]]];
  return svgBox(340, 246, (
    <g>
      {defsFor(x)}
      {rows.map(([a, b, d, lab, col], i) => {
        const y = 40 + i * 76, del = 300 + i * 900;
        const shift = d >= 1.7 ? 78 : (d / 1.7) * 52;
        return (
          <g key={i} style={A("spFade", del - 300, 0.4)}>
            <line x1="80" y1={y} x2="260" y2={y} stroke={x.th.border.strong} strokeWidth={d >= 1.7 ? 0 : 4} strokeLinecap="round" />
            <circle cx="70" cy={y} r="22" fill={x.th.bg.subtle} stroke={x.th.border.strong} strokeWidth="2" />
            <circle cx="270" cy={y} r={b === "O" || b === "Cl" ? 26 : 22} fill={x.th.bg.subtle} stroke={x.th.border.strong} strokeWidth="2" />
            {tx(x, 70, y + 5, a, { size: 15, w: 800 })}
            {tx(x, 270, y + 5, b, { size: 15, w: 800 })}
            <g style={mv(x, shift, 0, del, 1000)}>
              <ellipse cx="170" cy={y} rx="26" ry="13" fill={tint(x, col, 0.35)} stroke={col} strokeWidth="1.5" />
              <circle cx="163" cy={y} r="4" fill={col} /><circle cx="177" cy={y} r="4" fill={col} />
            </g>
            {d > 0 && d < 1.7 ? <g style={A("spFade", del + 900)}>{tx(x, 70, y - 28, "δ+", { size: 13, w: 800, fill: x.H[1] })}{tx(x, 270, y - 32, "δ−", { size: 13, w: 800, fill: x.H[0] })}</g> : null}
            {d >= 1.7 ? <g style={A("spFade", del + 900)}>{tx(x, 70, y - 28, "+", { size: 15, w: 800, fill: x.H[1] })}{tx(x, 270, y - 32, "−", { size: 15, w: 800, fill: x.H[0] })}</g> : null}
            {tx(x, 170, y + 32, lab, { size: 12, w: 750, fill: col, style: A("spFade", del + 700) })}
          </g>
        );
      })}
    </g>
  ), 480, "Shared electrons shift toward the more electronegative atom");
}

function SLewis(x: Ctx): ReactNode {
  const y = 96, P = [80, 170, 260];
  const pair = (cx: number, cy: number, vert: boolean, d: number, k: string) => (
    <g key={k} style={AP(d, 0.4)}>
      <circle cx={cx + (vert ? -6 : 0)} cy={cy + (vert ? 0 : -6)} r="4" fill={x.H[2]} />
      <circle cx={cx + (vert ? 6 : 0)} cy={cy + (vert ? 0 : 6)} r="4" fill={x.H[2]} />
    </g>
  );
  return (
    <div>
      {svgBox(340, 200, (
        <g>
          {defsFor(x)}
          {pill(x, 170, 22, "4 + 6 + 6 = 16 valence e⁻", x.c, AP(0), 12)}
          {[0, 1].map((k) => (
            <g key={k}>
              <line x1={P[k] + 18} y1={y - 6} x2={P[k + 1] - 18} y2={y - 6} stroke={x.H[1]} strokeWidth="3.5" strokeLinecap="round" pathLength={1} className="sp-draw" style={AD(800 + k * 400, 0.4)} />
              <line x1={P[k] + 18} y1={y + 6} x2={P[k + 1] - 18} y2={y + 6} stroke={x.H[1]} strokeWidth="3.5" strokeLinecap="round" pathLength={1} className="sp-draw" style={AD(1600 + k * 400, 0.4)} />
            </g>
          ))}
          {["O", "C", "O"].map((s, i) => <g key={i} style={AP(300 + i * 150)}>{tx(x, P[i], y + 9, s, { size: 26, w: 800, fill: i === 1 ? x.th.text.primary : x.H[0] })}</g>)}
          {pair(P[0], y - 34, true, 2600, "a")}{pair(P[0], y + 34, true, 2800, "b")}
          {pair(P[2], y - 34, true, 3000, "c")}{pair(P[2], y + 34, true, 3200, "d")}
          {pill(x, 90, 172, "bonds: 8 e⁻", x.H[1], AP(2300), 11.5)}
          {pill(x, 250, 172, "lone pairs: 8 e⁻", x.H[2], AP(3400), 11.5)}
        </g>
      ), 520, "Lewis structure of carbon dioxide")}
      {below(<div style={{ textAlign: "center", fontWeight: 800, color: x.c, fontSize: 15.5 }}>8 + 8 = 16 ✓ · every atom has an octet</div>, x, 3700, 2)}
    </div>
  );
}

type Dom = { a: number; lp: boolean; on: boolean };
const VSEPR: { name: string; ex: string; ang: string; c: string; o: string; d: Dom[] }[] = [
  { name: "Linear", ex: "CO₂", ang: "180°", c: "C", o: "O", d: [{ a: 180, lp: false, on: true }, { a: 0, lp: false, on: true }, { a: 90, lp: false, on: false }, { a: -90, lp: false, on: false }] },
  { name: "Trigonal planar", ex: "BF₃", ang: "120°", c: "B", o: "F", d: [{ a: 210, lp: false, on: true }, { a: -30, lp: false, on: true }, { a: 90, lp: false, on: true }, { a: -90, lp: false, on: false }] },
  { name: "Tetrahedral", ex: "CH₄", ang: "109.5°", c: "C", o: "H", d: [{ a: 145, lp: false, on: true }, { a: 35, lp: false, on: true }, { a: 95, lp: false, on: true }, { a: -90, lp: false, on: true }] },
  { name: "Trigonal pyramidal", ex: "NH₃", ang: "≈107°", c: "N", o: "H", d: [{ a: 145, lp: false, on: true }, { a: 35, lp: false, on: true }, { a: 95, lp: false, on: true }, { a: -90, lp: true, on: true }] },
  { name: "Bent", ex: "H₂O", ang: "≈104.5°", c: "O", o: "H", d: [{ a: 142, lp: false, on: true }, { a: 38, lp: false, on: true }, { a: 235, lp: true, on: true }, { a: -55, lp: true, on: true }] },
];
function SVsepr(x: Ctx): ReactNode {
  const k = Math.max(0, Math.min(VSEPR.length - 1, x.st));
  const S = VSEPR[k];
  const tr = x.rm ? undefined : "transform .7s cubic-bezier(.3,.7,.2,1), opacity .4s ease";
  const nb = S.d.filter((d) => d.on && !d.lp).length, nl = S.d.filter((d) => d.on && d.lp).length;
  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center", marginBottom: 8 }}>
        {VSEPR.map((v, i) => (
          <button key={i} className="sp-tap" onClick={() => x.setSt(i)} style={{ font: "inherit", fontSize: 13.5, fontWeight: 700, minHeight: 40, padding: "6px 12px", borderRadius: 999, border: `1.5px solid ${i === k ? "transparent" : x.th.border.default}`, background: i === k ? grad(x.g) : x.th.bg.base, color: i === k ? "#fff" : x.th.text.primary, cursor: "pointer" }}>{mx(v.ex)}</button>
        ))}
      </div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          <g transform="translate(170 112)">
            {S.d.map((d, i) => (
              <g key={i} style={{ transform: `rotate(${d.a}deg)`, transition: tr, opacity: d.on ? 1 : 0 }}>
                <g style={{ opacity: d.lp ? 0 : 1, transition: tr }}>
                  <line x1="18" y1="0" x2="66" y2="0" stroke={x.th.text.secondary} strokeWidth={i === 2 && (k === 2 || k === 3) ? 7 : 4} strokeLinecap="round" />
                  <circle cx="80" cy="0" r="15" fill={tint(x, x.H[1], x.dk ? 0.4 : 0.25)} stroke={x.H[1]} strokeWidth="2" />
                  <g transform="translate(80 0)"><g style={{ transform: `rotate(${-d.a}deg)`, transition: tr }}>{tx(x, 0, 5, S.o, { size: 13, w: 800 })}</g></g>
                </g>
                <g style={{ opacity: d.lp ? 1 : 0, transition: tr }}>
                  <ellipse cx="44" cy="0" rx="28" ry="15" fill={tint(x, x.H[2], 0.3)} stroke={x.H[2]} strokeWidth="1.5" strokeDasharray="3 3" />
                  <circle cx="44" cy="-5" r="3.5" fill={x.H[2]} /><circle cx="44" cy="5" r="3.5" fill={x.H[2]} />
                </g>
              </g>
            ))}
            <circle r="20" fill={`url(#${x.id}-g)`} />
            {tx(x, 0, 6, S.c, { size: 16, w: 800, fill: "#fff" })}
          </g>
        </g>
      ), 420, `${S.name} molecular shape`)}
      <div key={k} style={{ ...A("spIn", 0, 0.4), textAlign: "center" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: x.c }}>{S.name} · {S.ang}</div>
        <div style={{ fontSize: 14, color: x.th.text.secondary, marginTop: 2 }}>{nb} bonding domain{nb === 1 ? "" : "s"}{nl ? ` + ${nl} lone pair${nl === 1 ? "" : "s"} (they squeeze the angle)` : ", no lone pairs"}</div>
      </div>
    </div>
  );
}

function SImf(x: Ctx): ReactNode {
  const bars: [string, number, string][] = [["London dispersion", 0.25, "all molecules"], ["Dipole–dipole", 0.45, "polar molecules"], ["Hydrogen bonding", 0.7, "H on N, O, F"], ["Ion–dipole", 0.95, "ions in water"]];
  const bp = fr(-200, 120, 0, 1, 70, 330, 0, 1);
  return svgBox(340, 270, (
    <g>
      {defsFor(x)}
      {tx(x, 6, 14, "strength", { size: 11.5, w: 700, anchor: "start", fill: x.th.text.tertiary })}
      {bars.map(([n, v, s], i) => {
        const y = 26 + i * 38;
        const col = mixHex(x.g[0], x.g[1], i / 3);
        return (
          <g key={i}>
            <rect x="6" y={y} width={328 * v} height="22" rx="11" fill={col} style={{ ...A("spGrowX", 200 + i * 300, 0.6), transformBox: "fill-box", transformOrigin: "left" } as CSSProperties} />
            {tx(x, 14, y + 15.5, n, { size: 12, w: 800, anchor: "start", fill: "#fff", style: A("spFade", 500 + i * 300) })}
            {tx(x, 328 * v + 12, y + 15.5, s, { size: 11, w: 600, anchor: "start", fill: x.th.text.secondary, style: A("spFade", 600 + i * 300) })}
          </g>
        );
      })}
      {tx(x, 6, 196, "boiling point", { size: 11.5, w: 700, anchor: "start", fill: x.th.text.tertiary })}
      {[["CH₄", -162, x.H[1], "dispersion only"], ["H₂O", 100, x.H[0], "hydrogen bonds"]].map(([n, t, col, why], i) => {
        const y = 206 + i * 32, T = Number(t);
        return (
          <g key={i}>
            {tx(x, 34, y + 15, String(n), { size: 13, w: 800, fill: String(col) })}
            <rect x="70" y={y} width={bp.sx(T) - 70} height="20" rx="10" fill={String(col)} style={{ ...A("spGrowX", 1600 + i * 400, 0.9), transformBox: "fill-box", transformOrigin: "left" } as CSSProperties} />
            {tx(x, Math.min(bp.sx(T), 250) + 8, y + 14.5, `${T > 0 ? "" : "−"}${Math.abs(T)} °C${i ? "" : ` · ${why}`}`, { size: 11.5, w: 750, anchor: "start", style: A("spFade", 2300 + i * 400) })}
          </g>
        );
      })}
    </g>
  ), 520, "Intermolecular forces from weakest to strongest, and boiling points of methane and water");
}

function SMoleMap(x: Ctx): ReactNode {
  const nodes: [string, string][] = [["36 g H₂O", "mass"], ["2 mol H₂O", "moles"], ["1 mol O₂", "moles"], ["32 g O₂", "mass"]];
  const ops = ["÷ 18 g/mol (molar mass)", "× @f{1 mol O₂}{2 mol H₂O} (mole ratio)", "× 32 g/mol (molar mass)"];
  return (
    <div>
      <div style={{ ...A("spFade", 0), fontSize: 17, marginBottom: 6 }}>{mx("2H₂O → 2H₂ + O₂", true)}</div>
      <div style={{ maxWidth: 360, margin: "0 auto" }}>
        {nodes.map(([v, k], i) => {
          const col = mixHex(x.g[0], x.g[1], i / 3);
          return (
            <div key={i}>
              {i > 0 ? (
                <div style={{ ...A("spFade", i * 900 - 400, 0.4), display: "flex", alignItems: "center", gap: 10, padding: "4px 0 4px 34px" }}>
                  <span style={{ width: 3, height: 34, borderRadius: 2, background: `linear-gradient(${mixHex(x.g[0], x.g[1], (i - 1) / 3)}, ${col})` }} />
                  <span style={{ fontSize: 14, fontWeight: 650, color: x.th.text.secondary }}>{mx(ops[i - 1])}</span>
                </div>
              ) : null}
              <div style={{ ...AP(i * 900, 0.5), display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 16px", borderRadius: 16, background: `linear-gradient(135deg, ${col}, ${mixHex(col, "#000000", 0.12)})`, color: "#fff", boxShadow: `0 4px 14px ${tint(x, col, 0.35)}` }}>
                <span style={{ fontSize: 19, fontWeight: 800, textShadow: "0 1px 2px rgba(0,0,0,.2)" }}>{mx(v)}</span>
                <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", opacity: 0.9 }}>{k}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SLimiting(x: Ctx): ReactNode {
  const O = "#EF4444", Hc = x.dk ? "#E5E7EB" : "#FFFFFF", Hs = x.dk ? "#9CA3AF" : "#94A3B8";
  const h2 = (cx: number, cy: number, st: CSSProperties, k: string) => (
    <g key={k} style={st}><circle cx={cx - 7} cy={cy} r="8" fill={Hc} stroke={Hs} strokeWidth="1.5" /><circle cx={cx + 7} cy={cy} r="8" fill={Hc} stroke={Hs} strokeWidth="1.5" /></g>
  );
  const o2 = (cx: number, cy: number, st: CSSProperties, k: string) => (
    <g key={k} style={st}><circle cx={cx - 9} cy={cy} r="10" fill={O} /><circle cx={cx + 9} cy={cy} r="10" fill={O} /></g>
  );
  const h2o = (cx: number, cy: number, st: CSSProperties, k: string) => (
    <g key={k} style={st}><circle cx={cx - 12} cy={cy + 8} r="7.5" fill={Hc} stroke={Hs} strokeWidth="1.5" /><circle cx={cx + 12} cy={cy + 8} r="7.5" fill={Hc} stroke={Hs} strokeWidth="1.5" /><circle cx={cx} cy={cy} r="11" fill={O} /></g>
  );
  const T = 1700;
  return (
    <div>
      {svgBox(340, 210, (
        <g>
          {defsFor(x)}
          {tx(x, 80, 18, "4 H₂ + 3 O₂", { size: 13, w: 800 })}
          {tx(x, 262, 18, "4 H₂O", { size: 13, w: 800 })}
          <line x1="160" y1="90" x2="190" y2="90" stroke={x.th.text.secondary} strokeWidth="2.5" markerEnd={`url(#${x.id}-ag)`} />
          {[30, 65, 100, 135].map((cx, i) => <g key={`h${i}`} className="sp-tr" style={{ animation: `spOut .4s ease ${T + i * 80}ms both` }}>{h2(cx, 50, AP(i * 120), `hh${i}`)}</g>)}
          {[45, 95].map((cx, i) => <g key={`o${i}`} className="sp-tr" style={{ animation: `spOut .4s ease ${T + 300 + i * 80}ms both` }}>{o2(cx, 110, AP(500 + i * 120), `oo${i}`)}</g>)}
          <g style={mv(x, 260 - 145, 168 - 110, T + 900, 900)}>{o2(145, 110, AP(740), "left")}</g>
          {[[230, 60], [292, 60], [230, 118], [292, 118]].map(([cx, cy], i) => h2o(cx, cy, AP(T + 500 + i * 160), `w${i}`))}
          <rect x="196" y="146" width="132" height="44" rx="12" fill="none" stroke={x.H[3]} strokeWidth="2" strokeDasharray="5 4" style={A("spFade", T + 900)} />
          {tx(x, 262, 204, "1 O₂ left over (excess)", { size: 11.5, w: 750, fill: x.H[3], style: A("spFade", T + 1700) })}
          {pill(x, 82, 168, "H₂ runs out first", x.H[0], AP(T + 1900), 12)}
        </g>
      ), 520, "Hydrogen runs out first; one oxygen molecule is left over")}
      {below(<div style={{ fontSize: 15.5 }}>{mx("H₂: @f{4}{2} = @n{2} · O₂: @f{3}{1} = 3 → H₂ is limiting", true)}</div>, x, T + 2100, 4)}
    </div>
  );
}

function SBeaker(x: Ctx): ReactNode {
  const L = 100, R = 220, B = 200, k = 0.5;
  const T0 = 900, DUR = 2200;
  const dots = Array.from({ length: 24 }, (_, i) => ({ cx: L + 12 + ((i * 37) % 96), cy: B - 8 - ((i * 17) % 38) }));
  const c1 = "#7C3AED", c2 = mixHex("#7C3AED", "#FFFFFF", 0.62);
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          <rect x={L + 2} y={B - 100 * k} width={R - L - 4} height={100 * k} fill={c1} opacity="0.5">
            <animate attributeName="y" from={B - 100 * k} to={B - 300 * k} {...sm(x, T0, DUR)} />
            <animate attributeName="height" from={100 * k} to={300 * k} {...sm(x, T0, DUR)} />
            <animate attributeName="fill" from={c1} to={c2} {...sm(x, T0, DUR)} />
          </rect>
          <rect x={L + 54} y="0" width="10" height={B - 50} fill={x.dk ? "#60A5FA" : "#93C5FD"} className="sp-tr" style={{ animation: `spGrow .4s ease ${T0 - 300}ms both, spOut .4s ease ${T0 + DUR - 200}ms both`, transformBox: "fill-box", transformOrigin: "top" } as CSSProperties} />
          {dots.map((d, i) => <circle key={i} cx={d.cx} cy={d.cy} r="3.6" fill={x.dk ? "#F5F3FF" : "#4C1D95"} style={mv(x, 0, -(B - d.cy) * 2 - (i % 3) * 4, T0 + 300, DUR)} />)}
          <path d={`M${L} 40V${B}Q${L} ${B + 6} ${L + 8} ${B + 6}H${R - 8}Q${R} ${B + 6} ${R} ${B}V40`} fill="none" stroke={x.th.text.secondary} strokeWidth="3" />
          {[100, 200, 300].map((v) => <g key={v}><line x1={R - 18} y1={B - v * k} x2={R} y2={B - v * k} stroke={x.th.text.tertiary} strokeWidth="1.5" />{tx(x, R + 6, B - v * k + 4, `${v} mL`, { size: 11, w: 650, anchor: "start", fill: x.th.text.secondary })}</g>)}
          <g style={outAt(T0, 300)} className="sp-tr">{pill(x, 50, 150, "6.0 M", c1, AP(100), 12)}</g>
          {pill(x, 50, 70, "2.0 M", mixHex(c1, "#FFFFFF", 0.25), AP(T0 + DUR), 12)}
          {tx(x, 50, 186, "same moles", { size: 11, w: 700, fill: x.th.text.secondary })}
          {tx(x, 50, 200, "of solute", { size: 11, w: 700, fill: x.th.text.secondary })}
        </g>
      ), 520, "Adding water dilutes a solution from 6.0 M to 2.0 M")}
      {below(<div style={{ fontSize: 15.5 }}>{mx("M₁V₁ = M₂V₂ : (6.0)(100) = M₂(300) → @n{M₂ = 2.0 M}", true)}</div>, x, T0 + DUR + 200, 4)}
    </div>
  );
}

function SRedox(x: Ctx): ReactNode {
  const zn = [80, 100], cu = [262, 100];
  const T = 900;
  const arc = (dy: number) => `M${zn[0] + 34} ${zn[1] + dy} Q170 ${40 + dy} ${cu[0] - 32} ${cu[1] + dy}`;
  return svgBox(340, 210, (
    <g>
      {defsFor(x)}
      <circle cx={zn[0]} cy={zn[1]} r="34" fill={x.dk ? "#64748B" : "#CBD5E1"} stroke={x.dk ? "#94A3B8" : "#64748B"} strokeWidth="2.5" />
      <circle cx={cu[0]} cy={cu[1]} r="28" fill={tint(x, "#F97316", 0.3)} stroke="#F97316" strokeWidth="2.5">
        <animate attributeName="fill" from={tint(x, "#F97316", 0.3)} to="#C2410C" {...sm(x, T + 1300, 500)} />
        <animate attributeName="r" from="28" to="34" {...sm(x, T + 1300, 500)} />
      </circle>
      <g className="sp-tr" style={outAt(T + 1300, 300)}>{tx(x, zn[0], zn[1] + 6, "Zn", { size: 18, w: 800 })}{tx(x, cu[0], cu[1] + 6, "Cu²⁺", { size: 17, w: 800 })}</g>
      <g style={A("spFade", T + 1400)}>{tx(x, zn[0], zn[1] + 6, "Zn²⁺", { size: 17, w: 800 })}{tx(x, cu[0], cu[1] + 6, "Cu", { size: 18, w: 800, fill: "#fff" })}</g>
      {[-8, 8].map((dy, i) => (
        <circle key={i} r="7" fill={ELEC} stroke="#fff" strokeWidth="2" cx="0" cy="0" className="sp-tr" style={{ animation: `spOut .2s ease ${T + 1250 + i * 150}ms both` }}>
          <animateMotion path={arc(dy)} {...sm(x, T + i * 150, 1100)} />
        </circle>
      ))}
      {tx(x, 170, 36, "2 e⁻", { size: 13, w: 800, fill: ELEC, style: A("spFade", T) })}
      {tx(x, zn[0], 158, "oxidized", { size: 13, w: 800, fill: x.H[0], style: A("spFade", T + 1600) })}
      {tx(x, zn[0], 176, "loses 2 e⁻ (OIL)", { size: 11.5, w: 650, fill: x.th.text.secondary, style: A("spFade", T + 1700) })}
      {tx(x, cu[0], 158, "reduced", { size: 13, w: 800, fill: x.H[1], style: A("spFade", T + 1600) })}
      {tx(x, cu[0], 176, "gains 2 e⁻ (RIG)", { size: 11.5, w: 650, fill: x.th.text.secondary, style: A("spFade", T + 1700) })}
      {tx(x, 170, 204, "Zn + Cu²⁺ → Zn²⁺ + Cu", { size: 13, w: 800, fill: x.c, style: A("spFade", T + 2000) })}
    </g>
  ), 520, "Zinc gives two electrons to a copper ion");
}

// ---------- Business (MBA) scenes ----------
const k$ = (v: number) => `$${Math.round(v / 1000)}k`;
const money = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
/** Bar that animates down from full height to its natural scale (reduced motion shows the end). */
const shrink = (delay: number, s: number, dur = 900): CSSProperties => ({ transform: `scaleY(${s})`, transformBox: "fill-box", transformOrigin: "bottom", animation: `spShk ${dur}ms cubic-bezier(.45,.05,.3,1) ${Math.round(delay)}ms both` } as CSSProperties);
const growUp = (delay: number, dur = 0.6): CSSProperties => ({ ...A("spGrow", delay, dur), transformBox: "fill-box", transformOrigin: "bottom" } as CSSProperties);
const growRt = (delay: number, dur = 0.6): CSSProperties => ({ ...A("spGrowX", delay, dur), transformBox: "fill-box", transformOrigin: "left" } as CSSProperties);
function cap(x: Ctx, s: string): ReactNode {
  return <div style={{ textAlign: "center", fontSize: 12.5, color: x.th.text.tertiary, marginTop: 6 }}>{s}</div>;
}

function SStatements(x: Ctx): ReactNode {
  const [p, b, cf] = [x.H[1], x.H[2], x.H[4]];
  const box = (X: number, col: string, title: string, sub: string, d: number) => (
    <g style={A("spIn", d, 0.5)}>
      <rect x={X} y={14} width={100} height={176} rx={14} fill={tint(x, col, x.dk ? 0.18 : 0.1)} stroke={col} strokeWidth="2" />
      {tx(x, X + 50, 34, title, { size: 12.5, w: 800, fill: tc(x, col) })}
      {tx(x, X + 50, 48, sub, { size: 9.5, w: 600, fill: x.th.text.secondary })}
    </g>
  );
  const sc = 108 / 300;
  const pl: [string, number, string][] = [["Revenue", 300, p], ["Expenses", 267, x.H[0]], ["Net income", 33, GOOD]];
  const cfs: [string, number][] = [["Operating", 53], ["Investing", -12], ["Financing", -35], ["Net change", 6]];
  return (
    <div>
      {svgBox(340, 250, (
        <g>
          {defsFor(x)}
          {box(4, p, "P&L", "one year", 0)}
          {box(120, cf, "Cash flow", "where cash went", 250)}
          {box(236, b, "Balance sheet", "one date", 500)}
          {pl.map(([n, v, col], i) => (
            <g key={n}>
              <rect x={14 + i * 28} y={182 - v * sc} width={22} height={v * sc} rx={4} fill={col} style={growUp(500 + i * 250)} />
              {tx(x, 25 + i * 28, 176 - v * sc, k$(v * 1000), { size: 9, w: 750, fill: tc(x, col), style: A("spFade", 700 + i * 250, 0.4) })}
            </g>
          ))}
          {cfs.map(([n, v], i) => {
            const y = 66 + i * 30, w = Math.abs(v) * 1.05, col = v >= 0 ? GOOD : BAD;
            return (
              <g key={n} style={A("spIn", 1800 + i * 300, 0.45)}>
                {tx(x, 128, y, n, { size: 9.5, w: 700, anchor: "start", fill: x.th.text.secondary })}
                <rect x={128} y={y + 4} width={w} height={10} rx={3} fill={col} style={growRt(1900 + i * 300)} />
                {tx(x, 132 + w, y + 13, `${v > 0 ? "+" : "−"}${k$(Math.abs(v) * 1000)}`, { size: 9.5, w: 750, anchor: "start", fill: tc(x, col) })}
              </g>
            );
          })}
          <g style={A("spIn", 3300, 0.5)}>
            <rect x={246} y={70} width={38} height={110} rx={5} fill={b} />
            {tx(x, 265, 124, "Assets\n$166k", { size: 9, w: 750, fill: ink(b) })}
            <rect x={290} y={70} width={38} height={40} rx={5} fill={x.H[3]} />
            {tx(x, 309, 88, "Loan\n$60k", { size: 9, w: 750, fill: ink(x.H[3]) })}
            <rect x={290} y={112} width={38} height={68} rx={5} fill={x.H[5]} />
            {tx(x, 309, 144, "Equity\n$106k", { size: 9, w: 750, fill: ink(x.H[5]) })}
            {tx(x, 287, 62, "=", { size: 14, w: 800, fill: x.th.text.secondary })}
          </g>
          <path d="M54 196 C 54 232, 170 232, 170 196" fill="none" stroke={cf} strokeWidth="2.5" markerEnd={`url(#${x.id}-ar)`} pathLength={1} className="sp-draw" style={AD(1500, 0.7)} />
          {tx(x, 112, 244, "net income starts it", { size: 10, w: 700, fill: tc(x, cf), style: A("spFade", 1700, 0.4) })}
          <path d="M170 196 C 170 232, 286 232, 286 196" fill="none" stroke={b} strokeWidth="2.5" markerEnd={`url(#${x.id}-ar)`} pathLength={1} className="sp-draw" style={AD(3000, 0.7)} />
          {tx(x, 250, 244, "ending cash $20k lands here", { size: 10, w: 700, fill: tc(x, b), style: A("spFade", 3200, 0.4) })}
        </g>
      ), 520, "Profit and loss feeds the cash flow statement, whose ending cash lands on the balance sheet")}
    </div>
  );
}

function SWaterfall(x: Ctx): ReactNode {
  const steps: [string, number, boolean][] = [["Net\nincome", 33, true], ["+Interest", 8, false], ["+D&A", 20, false], ["EBITDA", 61, true], ["+One-\ntime", 5, false], ["+Per-\nsonal", 4, false], ["Adj.\nEBITDA", 70, true], ["+Owner\nsalary", 40, false], ["SDE", 110, true]];
  const B = 200, sc = 150 / 110, cw = 36;
  let run = 0;
  const tot = [x.H[1], x.H[2], x.H[2], x.H[2], x.c];
  let ti = 0;
  return (
    <div>
      {svgBox(340, 240, (
        <g>
          {defsFor(x)}
          <line x1={4} y1={B} x2={336} y2={B} stroke={x.th.text.tertiary} strokeWidth="1.2" />
          {steps.map(([n, v, total], i) => {
            const X = 6 + i * cw;
            const base = total ? 0 : run;
            if (total) run = v; else run += v;
            const col = total ? (i === steps.length - 1 ? x.c : [x.H[1], x.H[2], x.H[2], x.H[2]][ti++ % 4]) : GOOD;
            void tot;
            const y = B - (base + v) * sc, h = v * sc;
            const d = i * 380;
            return (
              <g key={i}>
                {!total && i > 0 ? <line x1={X - 6} y1={B - base * sc} x2={X} y2={B - base * sc} stroke={x.th.text.tertiary} strokeDasharray="3 3" style={A("spFade", d, 0.3)} /> : null}
                <rect x={X} y={y} width={cw - 8} height={h} rx={4} fill={total ? (i === steps.length - 1 ? `url(#${x.id}-g)` : col) : tint(x, GOOD, 0.85)} style={growUp(d, 0.55)} />
                {tx(x, X + (cw - 8) / 2, y - 5, total ? `$${v}k` : `+${v}`, { size: total ? 10.5 : 9.5, w: 800, fill: tc(x, total ? col : GOOD), style: A("spFade", d + 350, 0.3) })}
                {tx(x, X + (cw - 8) / 2, B + 14, n, { size: 9, w: 700, fill: x.th.text.secondary })}
              </g>
            );
          })}
          {pill(x, 120, 22, "SDE ≈ 3.3× net income", x.c, AP(3600), 11)}
        </g>
      ), 520, "Waterfall from net income $33k to EBITDA $61k, adjusted EBITDA $70k and SDE $110k")}
    </div>
  );
}

function SMultiple(x: Ctx): ReactNode {
  const L = 30, R = 310, lo = 250, hi = 460;
  const sx = (v: number) => L + ((v - lo) / (hi - lo)) * (R - L);
  const ticks = [2.5, 3, 3.5, 4];
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          {tx(x, 170, 18, "Price = SDE × multiple", { size: 13, w: 800, fill: tc(x, x.c) })}
          {tx(x, 170, 34, "SDE $110k · illustrative range for a small laundromat", { size: 9.5, w: 600, fill: x.th.text.secondary })}
          <rect x={sx(275)} y={56} width={sx(440) - sx(275)} height={18} rx={9} fill={`url(#${x.id}-gh)`} style={growRt(200, 0.9)} opacity={0.9} />
          {ticks.map((m, i) => (
            <g key={m} style={A("spFade", 500 + i * 250, 0.4)}>
              <line x1={sx(110 * m)} y1={52} x2={sx(110 * m)} y2={80} stroke={x.th.bg.base} strokeWidth="2" />
              {tx(x, sx(110 * m), 96, `${m}×`, { size: 11, w: 800, fill: x.th.text.primary })}
              {tx(x, sx(110 * m), 110, k$(110000 * m), { size: 9.5, w: 600, fill: x.th.text.secondary })}
            </g>
          ))}
          <g style={mv(x, sx(385) - sx(275), 0, 1600, 1100)}>
            <path d={`M${sx(275)} 44 l-7 -10 h14 z`} fill={x.H[0]} />
          </g>
          {pill(x, sx(385), 128, "offer $385k = 3.5×", x.H[0], AP(2700), 11)}
          {tx(x, 20, 164, "What you're paying for", { size: 11, w: 800, anchor: "start", fill: x.th.text.primary, style: A("spFade", 3000, 0.4) })}
          <rect x={20} y={172} width={300 * 120 / 385} height={26} rx={6} fill={x.H[1]} style={growRt(3200, 0.6)} />
          {tx(x, 20 + 150 * 120 / 385, 189, "assets $120k", { size: 10, w: 800, fill: ink(x.H[1]), style: A("spFade", 3600, 0.3) })}
          <rect x={22 + 300 * 120 / 385} y={172} width={300 * 265 / 385 - 2} height={26} rx={6} fill={x.H[2]} style={growRt(3700, 0.7)} />
          {tx(x, 22 + 300 * 120 / 385 + 150 * 265 / 385, 189, "goodwill ≈ $265k", { size: 10, w: 800, fill: ink(x.H[2]), style: A("spFade", 4200, 0.3) })}
          {tx(x, 170, 214, "Goodwill is the premium for earnings above the machines' value", { size: 9.5, w: 600, fill: x.th.text.secondary, style: A("spFade", 4400, 0.4) })}
        </g>
      ), 520, "Price ruler from 2.5 to 4 times SDE with the $385k offer at 3.5 times, split into $120k assets and $265k goodwill")}
      {cap(x, "Ranges vary by lease, equipment age, and market; use recent comps from a broker.")}
    </div>
  );
}

function pmtOf(loan: number, ratePct: number, years: number): number {
  const r = ratePct / 100 / 12, n = years * 12;
  return r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
}
function DscrSim({ x }: { x: Ctx }) {
  const [price, setPrice] = useState(385000);
  const [rate, setRate] = useState(10.5);
  const [term, setTerm] = useState(10);
  const [cf, setCf] = useState(70000);
  const loan = 0.9 * (price + 15000);
  const pm = pmtOf(loan, rate, term);
  const ads = pm * 12;
  const d = cf / ads;
  const floor = loan <= 350000 ? 1.1 : 1.15;
  const col = d >= 1.25 ? GOOD : d >= floor ? "#F59E0B" : BAD;
  const verdict = d >= 1.25 ? "Comfortable for most lenders" : d >= floor ? "Above SBA floor; tight for many lenders" : "Below the SBA minimum";
  const r = rate / 100 / 12, n = term * 12;
  const maxLoan = (cf / 1.25 / 12) * (r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r);
  const maxPrice = maxLoan / 0.9 - 15000;
  // gauge 0.8 → 2.0 over 180°
  const ang = (v: number) => Math.PI * (1 - (Math.min(2, Math.max(0.8, v)) - 0.8) / 1.2);
  const P = (v: number, rad: number): [number, number] => [170 + rad * Math.cos(ang(v)), 130 - rad * Math.sin(ang(v))];
  const arc = (a: number, b: number) => { const [x1, y1] = P(a, 100), [x2, y2] = P(b, 100); return `M${x1} ${y1} A100 100 0 0 1 ${x2} ${y2}`; };
  const deg = 90 - (ang(d) * 180) / Math.PI;
  const row = (label: string, val: string, min: number, max: number, step: number, v: number, set: (n: number) => void, unit: string) => (
    <label style={{ display: "block", marginTop: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 700, color: x.th.text.primary }}><span>{label}</span><span style={{ color: tc(x, x.c) }}>{val}</span></div>
      <input type="range" min={min} max={max} step={step} value={v} aria-label={`${label} ${unit}`} onChange={(e) => set(Number(e.currentTarget.value))} style={{ width: "100%", height: 32, accentColor: x.c, cursor: "pointer", margin: 0 }} />
    </label>
  );
  return (
    <div>
      {svgBox(340, 160, (
        <g>
          {defsFor(x)}
          <path d={arc(0.8, floor)} stroke={BAD} strokeWidth="16" fill="none" />
          <path d={arc(floor, 1.25)} stroke="#F59E0B" strokeWidth="16" fill="none" />
          <path d={arc(1.25, 2)} stroke={GOOD} strokeWidth="16" fill="none" />
          {[floor, 1.25].map((v) => { const [a1, b1] = P(v, 84), [a2, b2] = P(v, 118); const [lx, ly] = P(v, 132); return <g key={v}><line x1={a1} y1={b1} x2={a2} y2={b2} stroke={x.th.text.primary} strokeWidth="2" />{tx(x, lx, ly, `${v.toFixed(2)}×`, { size: 10, w: 800 })}</g>; })}
          {tx(x, 66, 148, "0.8×", { size: 9.5, w: 600, fill: x.th.text.tertiary })}
          {tx(x, 274, 148, "2.0×", { size: 9.5, w: 600, fill: x.th.text.tertiary })}
          <g style={{ transform: `rotate(${deg}deg)`, transformOrigin: "170px 130px", transition: "transform .5s cubic-bezier(.3,1.4,.5,1)" }}>
            <line x1={170} y1={130} x2={170} y2={52} stroke={x.th.text.primary} strokeWidth="4" strokeLinecap="round" />
          </g>
          <circle cx={170} cy={130} r={8} fill={x.th.text.primary} />
        </g>
      ), 420, `DSCR gauge reading ${d.toFixed(2)}`)}
      <div role="status" style={{ textAlign: "center", marginTop: 2 }}><div style={{ fontSize: 30, lineHeight: "34px", fontWeight: 850, color: tc(x, col), fontVariantNumeric: "tabular-nums" }}>DSCR {d.toFixed(2)}×</div><div style={{ fontWeight: 800, fontSize: 15, color: tc(x, col) }}>{verdict}</div></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 8, marginTop: 10 }}>
        {([["Loan (90%)", k$(loan)], ["Monthly payment", money(pm)], ["Debt service / yr", money(ads)]] as [string, string][]).map(([a, b]) => (
          <div key={a} style={{ ...panel(x), padding: "8px 8px", textAlign: "center" }}>
            <div style={{ fontSize: 11.5, color: x.th.text.secondary, fontWeight: 650 }}>{a}</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: x.th.text.primary, overflowWrap: "anywhere" }}>{b}</div>
          </div>
        ))}
      </div>
      {row("Purchase price", k$(price), 200000, 600000, 5000, price, setPrice, "dollars")}
      {row("Interest rate", `${rate.toFixed(2)}%`, 6, 14, 0.25, rate, setRate, "percent")}
      {row("Loan term", `${term} years`, 5, 10, 1, term, setTerm, "years")}
      {row("Cash flow for debt (EBITDA)", k$(cf), 40000, 150000, 1000, cf, setCf, "dollars")}
      <div style={{ fontSize: 13.5, lineHeight: "20px", color: x.th.text.secondary, marginTop: 10 }}>
        Max price for 1.25× at these terms: <b style={{ color: x.th.text.primary }}>{maxPrice > 0 ? k$(maxPrice) : "n/a"}</b>. Assumes 10% equity, $15k closing costs and working capital rolled in, fixed payments. SBA floor shown: {floor === 1.1 ? "1.10× (7(a) loans of $350k or less)" : "1.15× (standard 7(a) over $350k)"}. Your lender's rules decide.
      </div>
      <button className="sp-tap" onClick={() => { setPrice(385000); setRate(10.5); setTerm(10); setCf(70000); }} style={{ font: "inherit", fontSize: 13, fontWeight: 700, minHeight: 36, padding: "0 12px", marginTop: 10, borderRadius: 999, border: `1px solid ${x.c}55`, background: x.th.bg.base, color: x.th.text.primary, cursor: "pointer" }}>Reset to the example</button>
    </div>
  );
}
function SDscr(x: Ctx): ReactNode { return <DscrSim x={x} />; }

function SStack(x: Ctx): ReactNode {
  const parts: [string, string, string, number, number][] = [["Your cash", "5% · $20k", x.H[4], 20, 24], ["Seller note (full standby)", "5% · $20k", x.H[2], 46, 24]];
  const loanC = x.H[1];
  return (
    <div>
      {svgBox(340, 250, (
        <g>
          {defsFor(x)}
          {tx(x, 76, 12, "Project $400k", { size: 12, w: 800, fill: tc(x, x.c) })}
          {parts.map(([n, s, col, y, h], i) => (
            <g key={n}>
              <rect x={20} y={y} width={112} height={h} rx={6} fill={col} style={A("spDrop", 1000 + i * 600, 0.6)} />
              <g style={A("spIn", 1200 + i * 600, 0.5)}>
                {tx(x, 150, y + 10, n, { size: 11, w: 800, anchor: "start", fill: tc(x, col) })}
                {tx(x, 150, y + 23, s, { size: 9.5, w: 600, anchor: "start", fill: x.th.text.secondary })}
              </g>
            </g>
          ))}
          <g style={A("spDrop", 200, 0.7)}>
            <rect x={20} y={72} width={112} height={164} rx={8} fill={loanC} />
            {tx(x, 76, 146, "SBA 7(a)\nloan", { size: 13, w: 850, fill: ink(loanC) })}
            {tx(x, 76, 182, "90% · $360k", { size: 10.5, w: 700, fill: ink(loanC) })}
          </g>
          <g style={A("spFade", 2400, 0.5)}>
            <path d="M138 20 h6 v50 h-6" fill="none" stroke={x.c} strokeWidth="2" />
            <line x1={144} y1={45} x2={150} y2={45} stroke={x.c} strokeWidth="2" />
            <rect x={150} y={88} width={182} height={50} rx={10} fill={tint(x, x.c, 0.14)} stroke={x.c} />
            <path d="M144 45 C 160 60, 150 76, 166 88" fill="none" stroke={x.c} strokeWidth="1.5" />
            {tx(x, 241, 108, "Equity injection ≥ 10% ($40k)", { size: 10.5, w: 800, fill: tc(x, x.c) })}
            {tx(x, 241, 125, "standby note may cover up to half", { size: 9.5, w: 600, fill: x.th.text.secondary })}
          </g>
          <g style={A("spFade", 3000, 0.5)}>
            {tx(x, 241, 170, "Lender + SBA guaranty", { size: 10.5, w: 800, fill: tc(x, loanC) })}
            {tx(x, 241, 188, "collateral + personal guarantee", { size: 10, w: 600, fill: x.th.text.secondary })}
            {tx(x, 241, 204, "from every 20%+ owner", { size: 10, w: 600, fill: x.th.text.secondary })}
          </g>
        </g>
      ), 520, "Capital stack: $360k SBA loan, $20k standby seller note, $20k buyer cash")}
      {cap(x, "Small slices enlarged to read. Rules per SBA SOP 50 10 8.1 (Oct 2026); confirm with your lender.")}
    </div>
  );
}

function SLedger(x: Ctx): ReactNode {
  const [a, l] = [x.H[1], x.H[3]];
  const blk = (X: number, Y: number, w: number, col: string, s: string, d: number) => (
    <g style={A("spDrop", d, 0.6)}>
      <rect x={X} y={Y} width={w} height={24} rx={6} fill={col} />
      {tx(x, X + w / 2, Y + 16, s, { size: 10.5, w: 800, fill: ink(col) })}
    </g>
  );
  return (
    <div>
      {svgBox(340, 230, (
        <g>
          {defsFor(x)}
          <path d="M170 210 L150 226 H190 Z" fill={x.th.text.tertiary} />
          <line x1={170} y1={210} x2={170} y2={120} stroke={x.th.text.tertiary} strokeWidth="4" />
          <line x1={40} y1={120} x2={300} y2={120} stroke={x.th.text.primary} strokeWidth="4" strokeLinecap="round" />
          <circle cx={170} cy={120} r={6} fill={x.c} />
          {tx(x, 92, 140, "Assets", { size: 13, w: 800, fill: tc(x, a) })}
          {tx(x, 250, 140, "Liabilities + Equity", { size: 12, w: 800, fill: tc(x, l) })}
          {blk(42, 90, 100, a, "Cash 14k → 12k", 200)}
          {blk(198, 90, 104, x.H[5], "Equity 14k", 200)}
          {blk(42, 62, 100, a, "+ Dryer 12k", 1100)}
          <g style={A("spFade", 1700, 0.4)}>{tx(x, 92, 54, "−2k cash paid", { size: 10, w: 700, fill: tc(x, BAD) })}</g>
          {blk(198, 62, 104, l, "+ Loan 10k", 2200)}
          <g style={A("spIn", 3000, 0.5)}>
            <rect x={60} y={8} width={220} height={30} rx={15} fill={`url(#${x.id}-gh)`} />
            {tx(x, 170, 28, "24k = 10k + 14k ✓ balanced", { size: 12, w: 800, fill: "#fff" })}
          </g>
          {tx(x, 92, 170, "Dr Equipment 12k", { size: 10.5, w: 700, fill: x.th.text.secondary, style: A("spFade", 1300, 0.4) })}
          {tx(x, 250, 170, "Cr Cash 2k · Cr Loan 10k", { size: 10.5, w: 700, fill: x.th.text.secondary, style: A("spFade", 2400, 0.4) })}
        </g>
      ), 520, "Balance scale stays level: assets rise $10k net, liabilities rise $10k")}
      {cap(x, "Starting point: $14k cash owned outright. Illustrative.")}
    </div>
  );
}

function SBreakeven(x: Ctx): ReactNode {
  const L = 46, R = 324, T = 16, B = 196;
  const qx = (q: number) => L + (q / 8000) * (R - L), py = (v: number) => B - (v / 36000) * (B - T);
  const rev = `M${qx(0)} ${py(0)} L${qx(8000)} ${py(36000)}`;
  const cost = `M${qx(0)} ${py(12000)} L${qx(8000)} ${py(24000)}`;
  const fixed = `M${qx(0)} ${py(12000)} L${qx(8000)} ${py(12000)}`;
  const bx = qx(4000), by = py(18000);
  return (
    <div>
      {svgBox(340, 230, (
        <g>
          {defsFor(x)}
          <path d={`M${qx(0)} ${py(0)} L${bx} ${by} L${qx(0)} ${py(12000)} Z`} fill={tint(x, BAD, 0.22)} style={A("spFade", 2600, 0.6)} />
          <path d={`M${bx} ${by} L${qx(8000)} ${py(36000)} L${qx(8000)} ${py(24000)} Z`} fill={tint(x, GOOD, 0.25)} style={A("spFade", 2900, 0.6)} />
          {axes(x, L, T, R, B, L, B)}
          {[0, 2000, 4000, 6000, 8000].map((q) => <g key={q}>{tx(x, qx(q), B + 14, q ? `${q / 1000}k` : "0", { size: 9.5, w: 600, fill: x.th.text.secondary })}</g>)}
          {[12000, 24000, 36000].map((v) => <g key={v}>{tx(x, L - 6, py(v) + 3, k$(v), { size: 9.5, w: 600, anchor: "end", fill: x.th.text.secondary })}</g>)}
          {tx(x, (L + R) / 2, B + 30, "loads per month", { size: 10, w: 700, fill: x.th.text.secondary })}
          <path d={fixed} stroke={x.th.text.tertiary} strokeWidth="2" strokeDasharray="5 4" fill="none" style={A("spFade", 200, 0.5)} />
          {tx(x, qx(7600), py(12000) + 14, "fixed $12k", { size: 9.5, w: 700, anchor: "end", fill: x.th.text.secondary })}
          <path d={cost} stroke={x.H[3]} strokeWidth="3" fill="none" pathLength={1} className="sp-draw" style={AD(700, 1)} />
          {tx(x, qx(8000), py(24000) + 16, "total cost", { size: 10.5, w: 800, anchor: "end", fill: tc(x, x.H[3]) })}
          <path d={rev} stroke={x.H[1]} strokeWidth="3" fill="none" pathLength={1} className="sp-draw" style={AD(1500, 1)} />
          {tx(x, qx(6900), py(31000) - 8, "revenue", { size: 10.5, w: 800, anchor: "end", fill: tc(x, x.H[1]) })}
          <line x1={bx} y1={by} x2={bx} y2={B} stroke={x.c} strokeDasharray="3 3" style={A("spFade", 2500, 0.4)} />
          <circle cx={bx} cy={by} r={7} fill={x.c} stroke="#fff" strokeWidth="2" style={AP(2500)} />
          {pill(x, bx - 34, by - 22, "break-even 4,000", x.c, AP(2700), 10.5)}
          {tx(x, qx(1400), py(9000), "loss", { size: 11, w: 800, fill: tc(x, BAD), style: A("spFade", 3000, 0.4) })}
          {tx(x, qx(7350), py(27500), "profit", { size: 11, w: 800, fill: tc(x, GOOD), style: A("spFade", 3200, 0.4) })}
        </g>
      ), 520, "Break-even chart: revenue $4.50 per load crosses total cost of $12k plus $1.50 per load at 4,000 loads")}
    </div>
  );
}

function SNpv(x: Ctx): ReactNode {
  const pv = [10909, 9917, 9016, 8196, 7451];
  const L = 22, B = 132, bw = 40, sc = 100 / 12000;
  return (
    <div>
      {svgBox(340, 252, (
        <g>
          {defsFor(x)}
          <line x1={10} y1={B} x2={332} y2={B} stroke={x.th.text.tertiary} strokeWidth="1.2" />
          <rect x={L} y={B} width={bw} height={110} rx={5} fill={BAD} style={{ ...A("spGrow", 100, 0.6), transformBox: "fill-box", transformOrigin: "top" } as CSSProperties} />
          {tx(x, L + bw / 2, B + 60, "−$40k", { size: 10.5, w: 850, fill: "#fff" })}
          {tx(x, L + bw / 2, B + 76, "cost", { size: 9, w: 700, fill: "#fff" })}
          {tx(x, L + bw / 2, B - 6, "Yr 0", { size: 9.5, w: 700, fill: x.th.text.secondary })}
          {pv.map((p, i) => {
            const X = L + (i + 1) * 56, d = 700 + i * 450;
            return (
              <g key={i}>
                <rect x={X} y={B - 12000 * sc} width={bw} height={12000 * sc} rx={5} fill="none" stroke={x.H[1]} strokeDasharray="4 3" style={A("spFade", d - 300, 0.3)} />
                <rect x={X} y={B - 12000 * sc} width={bw} height={12000 * sc} rx={5} fill={`url(#${x.id}-g)`} style={{ ...shrink(d + 400, p / 12000, 900), animation: `spFade .3s ease ${d - 300}ms both, spShk 900ms cubic-bezier(.45,.05,.3,1) ${d + 400}ms both` } as CSSProperties} />
                {tx(x, X + bw / 2, B - 12000 * sc - 6, "$12k", { size: 9, w: 650, fill: x.th.text.tertiary, style: A("spFade", d - 300, 0.3) })}
                {tx(x, X + bw / 2, B - p * sc + 16, `$${(p / 1000).toFixed(1)}k`, { size: 9.5, w: 800, fill: "#fff", style: A("spFade", d + 1200, 0.3) })}
                {tx(x, X + bw / 2, B + 14, `Yr ${i + 1}`, { size: 9.5, w: 700, fill: x.th.text.secondary })}
                {tx(x, X + bw / 2, B + 28, `÷1.1${["", "²", "³", "⁴", "⁵"][i]}`, { size: 9.5, w: 700, fill: tc(x, x.H[2]), style: A("spFade", d + 200, 0.3) })}
              </g>
            );
          })}
          <g style={A("spIn", 3500, 0.5)}>
            <rect x={80} y={180} width={252} height={56} rx={12} fill={tint(x, GOOD, 0.16)} stroke={GOOD} />
            {tx(x, 206, 202, "PV of inflows = $45,489", { size: 11.5, w: 800, fill: x.th.text.primary })}
            {tx(x, 206, 222, "NPV = 45,489 − 40,000 = +$5,489", { size: 11.5, w: 800, fill: tc(x, GOOD) })}
          </g>
        </g>
      ), 520, "Five $12k cash flows shrink to present values of $10.9k, $9.9k, $9.0k, $8.2k and $7.5k; NPV is about $5,489")}
      {cap(x, "Dashed outline = cash received; filled bar = what it's worth today at 10%. Year 0 bar not to scale.")}
    </div>
  );
}

function lineX(a: [number, number, number, number], b: [number, number, number, number]): [number, number] {
  const [x1, y1, x2, y2] = a, [x3, y3, x4, y4] = b;
  const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
  return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
}
function SSd(x: Ctx): ReactNode {
  const L = 40, B = 196, sh = 56;
  const S: [number, number, number, number] = [60, 180, 290, 40];
  const D1: [number, number, number, number] = [60, 40, 250, 186];
  const D2: [number, number, number, number] = [D1[0] + sh, D1[1], D1[2] + sh, D1[3]];
  const e1 = lineX(S, D1), e2 = lineX(S, D2);
  const [s, d] = [x.H[1], x.H[0]];
  const guide = (e: [number, number], lab: string, q: string, del: number, col: string) => (
    <g style={A("spFade", del, 0.4)}>
      <path d={`M${L} ${e[1]} H${e[0]} V${B}`} fill="none" stroke={col} strokeDasharray="3 3" strokeWidth="1.4" />
      {tx(x, L - 4, e[1] + 4, lab, { size: 10, w: 800, anchor: "end", fill: tc(x, col) })}
      {tx(x, e[0], B + 14, q, { size: 10, w: 800, fill: tc(x, col) })}
    </g>
  );
  return (
    <div>
      {svgBox(340, 222, (
        <g>
          {defsFor(x)}
          {axes(x, L, 14, 330, B, L, B)}
          {tx(x, 22, 20, "Price", { size: 10, w: 700, anchor: "start", fill: x.th.text.secondary })}
          {tx(x, 316, B + 26, "Quantity (loads)", { size: 10, w: 700, anchor: "end", fill: x.th.text.secondary })}
          <line x1={S[0]} y1={S[1]} x2={S[2]} y2={S[3]} stroke={s} strokeWidth="3.5" strokeLinecap="round" pathLength={1} className="sp-draw" style={AD(100, 0.8)} />
          {tx(x, S[2] + 4, S[3] - 4, "S", { size: 13, w: 800, anchor: "start", fill: tc(x, s) })}
          <line x1={D1[0]} y1={D1[1]} x2={D1[2]} y2={D1[3]} stroke={d} strokeWidth="2" strokeDasharray="6 4" opacity="0.6" />
          {tx(x, D1[2] - 8, D1[3] - 6, "D₁", { size: 12, w: 800, anchor: "end", fill: tc(x, d) })}
          {guide(e1, "P₁", "Q₁", 900, x.th.text.tertiary)}
          <circle cx={e1[0]} cy={e1[1]} r={6} fill={x.th.text.tertiary} style={AP(900)} />
          <g style={mv(x, sh, 0, 1700, 1300)}>
            <line x1={D1[0]} y1={D1[1]} x2={D1[2]} y2={D1[3]} stroke={d} strokeWidth="3.5" strokeLinecap="round" />
          </g>
          {tx(x, D2[2] + 2, D2[3] - 6, "D₂", { size: 13, w: 800, anchor: "start", fill: tc(x, d), style: A("spFade", 3000, 0.4) })}
          {guide(e2, "P₂", "Q₂", 3100, x.c)}
          <circle cx={e2[0]} cy={e2[1]} r={7} fill={x.c} stroke="#fff" strokeWidth="2" style={AP(3100)} />
          <path d={`M${e1[0] + 6} ${e1[1] - 2} L${e2[0] - 8} ${e2[1] + 3}`} stroke={x.c} strokeWidth="2" markerEnd={`url(#${x.id}-ar)`} style={A("spFade", 3300, 0.4)} />
          {pill(x, 214, 14, "new apartments → demand ↑", d, AP(1500), 10.5)}
        </g>
      ), 520, "Demand shifts right from D1 to D2; equilibrium price and quantity both rise")}
    </div>
  );
}

function SStats(x: Ctx): ReactNode {
  const v = [820, 910, 760, 1040, 1180, 1320, 990, 870, 940, 1170];
  const L = 40, B = 190, sc = 160 / 1400, bw = 22;
  const py = (n: number) => B - n * sc;
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          <rect x={L} y={py(1178)} width={290} height={py(822) - py(1178)} fill={tint(x, x.H[2], 0.18)} style={A("spFade", 2600, 0.6)} />
          {tx(x, 296, py(1178) - 14, "+1 SD\n$1,178", { size: 9, w: 700, anchor: "start", fill: tc(x, x.H[2]), style: A("spFade", 2800, 0.4) })}
          {tx(x, 296, py(822) + 12, "−1 SD\n$822", { size: 9, w: 700, anchor: "start", fill: tc(x, x.H[2]), style: A("spFade", 2800, 0.4) })}
          <line x1={L} y1={B} x2={332} y2={B} stroke={x.th.text.tertiary} strokeWidth="1.2" />
          {v.map((n, i) => {
            const X = L + 4 + i * 25, out = Math.abs(n - 1000) > 178;
            const col = out ? x.H[3] : x.H[1];
            return (
              <g key={i}>
                <rect x={X} y={py(n)} width={bw} height={n * sc} rx={4} fill={col} style={growUp(150 + i * 130, 0.5)} />
                {tx(x, X + bw / 2, B + 13, `D${i + 1}`, { size: 9, w: 650, fill: x.th.text.secondary })}
              </g>
            );
          })}
          {[0, 500, 1000].map((n) => <g key={n}>{tx(x, L - 5, py(n) + 3, `$${n}`, { size: 9, w: 600, anchor: "end", fill: x.th.text.secondary })}</g>)}
          <line x1={L} y1={py(1000)} x2={292} y2={py(1000)} stroke={x.c} strokeWidth="2.5" pathLength={1} className="sp-draw" style={AD(1700, 0.8)} />
          {pill(x, 110, 22, "mean $1,000 · SD ≈ $178", x.c, AP(2000), 11)}
        </g>
      ), 520, "Ten days of revenue with the $1,000 mean line and a band one standard deviation wide")}
      {cap(x, "Orange bars fall outside ±1 SD: worth asking why.")}
    </div>
  );
}

function SFourP(x: Ctx): ReactNode {
  const stp: [string, string][] = [["Segment", "split the market"], ["Target", "pick who to serve"], ["Position", "own one idea"]];
  const ps: [string, string, number, number][] = [["Product", "clean machines,\nwash-and-fold", 82, 150], ["Price", "$4.50 avg load,\n$1.75/lb fold", 258, 150], ["Place", "busy corner,\npickup & delivery", 82, 252], ["Promotion", "Google reviews,\nloyalty card", 258, 252]];
  return (
    <div>
      {svgBox(340, 310, (
        <g>
          {defsFor(x)}
          {stp.map(([a, b], i) => {
            const X = 8 + i * 110, col = x.H[[0, 5, 2][i]];
            return (
              <g key={a} style={A("spSlL", i * 350, 0.5)}>
                <path d={`M${X} 10 H${X + 98} L${X + 110} 36 L${X + 98} 62 H${X} L${X + 12} 36 Z`} fill={col} />
                {tx(x, X + 56, 34, a, { size: 12.5, w: 800, fill: ink(col) })}
                {tx(x, X + 56, 50, b, { size: 9, w: 650, fill: ink(col) })}
              </g>
            );
          })}
          <path d="M170 66 V96" stroke={x.c} strokeWidth="2.5" markerEnd={`url(#${x.id}-ar)`} style={A("spFade", 1100, 0.4)} />
          {ps.map(([a, b, X, Y], i) => {
            const col = x.H[[1, 3, 4, 5][i]];
            return (
              <g key={a} style={AP(1500 + i * 300, 0.5)}>
                <rect x={X - 74} y={Y - 44} width={148} height={88} rx={16} fill={tint(x, col, x.dk ? 0.22 : 0.14)} stroke={col} strokeWidth="2" />
                {tx(x, X, Y - 18, a, { size: 13.5, w: 800, fill: tc(x, col) })}
                {tx(x, X, Y + 6, b, { size: 10, w: 600, fill: x.th.text.primary })}
              </g>
            );
          })}
          <g style={AP(1250, 0.6)}>
            <circle cx={170} cy={201} r={34} fill={`url(#${x.id}-g)`} stroke={x.th.bg.base} strokeWidth="4" />
            {tx(x, 170, 198, "4Ps", { size: 14, w: 850, fill: "#fff" })}
            {tx(x, 170, 213, "marketing mix", { size: 7.5, w: 700, fill: "#fff" })}
          </g>
        </g>
      ), 480, "STP chevrons lead into the four Ps: product, price, place, promotion, with laundromat examples")}
    </div>
  );
}

function SBottleneck(x: Ctx): ReactNode {
  const [w, dcol] = [x.H[1], x.H[3]];
  const it = x.rm ? 1 : 6;
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          <rect x={10} y={70} width={70} height={56} rx={12} fill={tint(x, x.th.text.tertiary, 0.18)} stroke={x.th.text.tertiary} />
          {tx(x, 45, 94, "Customers", { size: 10.5, w: 800 })}
          {tx(x, 45, 110, "arrive", { size: 9.5, w: 600, fill: x.th.text.secondary })}
          <rect x={112} y={56} width={84} height={84} rx={14} fill={w} style={AP(200)} />
          {tx(x, 154, 86, "Washers", { size: 12, w: 800, fill: ink(w) })}
          {tx(x, 154, 102, "20 × 30 min", { size: 9.5, w: 650, fill: ink(w) })}
          {tx(x, 154, 122, "40 / hr", { size: 13, w: 850, fill: ink(w) })}
          <rect x={232} y={70} width={84} height={56} rx={14} fill={dcol} stroke={BAD} strokeWidth="3" style={AP(500)} />
          {tx(x, 274, 88, "Dryers", { size: 12, w: 800, fill: ink(dcol) })}
          {tx(x, 274, 102, "24 × 45 min", { size: 9.5, w: 650, fill: ink(dcol) })}
          {tx(x, 274, 119, "32 / hr", { size: 13, w: 850, fill: ink(dcol) })}
          <line x1={82} y1={98} x2={110} y2={98} stroke={w} strokeWidth="12" strokeDasharray="6 6" style={{ animation: `spDash .5s linear 300ms ${it} both` }} />
          <line x1={198} y1={98} x2={230} y2={98} stroke={dcol} strokeWidth="6" strokeDasharray="6 6" style={{ animation: `spDash .7s linear 300ms ${it} both` }} />
          {[0, 1, 2, 3].map((i) => <circle key={i} cx={214 - (i % 2) * 10} cy={128 + Math.floor(i / 2) * 11} r={4.5} fill={x.H[0]} style={AP(1200 + i * 350)} />)}
          {tx(x, 210, 160, "queue builds", { size: 9.5, w: 800, fill: tc(x, x.H[0]), style: A("spFade", 2200, 0.4) })}
          {pill(x, 274, 40, "bottleneck", BAD, AP(1600), 11)}
          <g style={A("spIn", 2600, 0.5)}>
            <rect x={20} y={176} width={300} height={36} rx={12} fill={tint(x, x.c, 0.14)} stroke={x.c} />
            {tx(x, 170, 199, "Store capacity = slowest step = 32 loads/hr", { size: 11.5, w: 800, fill: tc(x, x.c) })}
          </g>
        </g>
      ), 520, "Washers handle 40 loads per hour, dryers only 32, so dryers are the bottleneck and a queue forms")}
      {cap(x, "Illustrative cycle times; real ones vary by machine.")}
    </div>
  );
}

function SPorter(x: Ctx): ReactNode {
  const f: [string, string, number, number, number, number][] = [
    ["New entrants", "lease + build-out cost", 2, 170, 40, 0],
    ["Substitutes", "in-unit washers, apps", 3, 170, 262, 1],
    ["Suppliers", "few makers, utilities", 2, 58, 151, 3],
    ["Buyers", "low switching cost", 2, 282, 151, 4],
  ];
  const lvl = (n: number) => (n >= 3 ? BAD : n === 2 ? "#F59E0B" : GOOD);
  const meter = (X: number, Y: number, n: number, d: number) => (
    <g>{[0, 1, 2].map((i) => <rect key={i} x={X - 21 + i * 15} y={Y} width={12} height={6} rx={3} fill={i < n ? lvl(n) : x.th.fill.secondary} style={AP(d + i * 120, 0.3)} />)}</g>
  );
  return (
    <div>
      {svgBox(340, 300, (
        <g>
          {defsFor(x)}
          {f.map(([a, b, n, X, Y, ci], i) => {
            const col = x.H[ci], d = 600 + i * 450;
            const ax = X === 170 ? 170 : X < 170 ? X + 56 : X - 56;
            const ay = X === 170 ? (Y < 150 ? Y + 30 : Y - 32) : Y;
            const ex = X === 170 ? 170 : X < 170 ? 122 : 218;
            const ey = X === 170 ? (Y < 150 ? 112 : 192) : Y;
            return (
              <g key={a}>
                <line x1={ax} y1={ay} x2={ex} y2={ey} stroke={col} strokeWidth="3" markerEnd={`url(#${x.id}-ar)`} pathLength={1} className="sp-draw" style={AD(d + 300, 0.5)} />
                <g style={AP(d, 0.5)}>
                  <rect x={X - 56} y={Y - 28} width={112} height={58} rx={13} fill={tint(x, col, x.dk ? 0.24 : 0.14)} stroke={col} strokeWidth="2" />
                  {tx(x, X, Y - 9, a, { size: 11.5, w: 800, fill: tc(x, col) })}
                  {tx(x, X, Y + 6, b, { size: 8.6, w: 600, fill: x.th.text.secondary })}
                </g>
                {meter(X, Y + 15, n, d + 200)}
              </g>
            );
          })}
          <g style={AP(200, 0.6)}>
            <circle cx={170} cy={151} r={46} fill={`url(#${x.id}-g)`} />
            {tx(x, 170, 146, "Rivalry", { size: 13, w: 850, fill: "#fff" })}
            {tx(x, 170, 162, "nearby stores", { size: 9, w: 700, fill: "#fff" })}
          </g>
          {meter(170, 172, 2, 400)}
        </g>
      ), 480, "Porter's five forces for a laundromat: rivalry in the center; entrants, substitutes, suppliers and buyers press inward")}
      <div style={{ display: "flex", justifyContent: "center", gap: 14, fontSize: 12.5, color: x.th.text.secondary, marginTop: 6, flexWrap: "wrap" }}>
        {([["low", GOOD], ["medium", "#F59E0B"], ["high", BAD]] as [string, string][]).map(([a, c]) => <span key={a} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 12, height: 6, borderRadius: 3, background: c }} />{a} pressure</span>)}
      </div>
    </div>
  );
}

function SZopa(x: Ctx): ReactNode {
  const L = 24, R = 316, lo = 300, hi = 460;
  const sx = (v: number) => L + ((v - lo) / (hi - lo)) * (R - L);
  const [sc, bc] = [x.H[0], x.H[1]];
  const Y = 120;
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          <line x1={L} y1={Y} x2={R} y2={Y} stroke={x.th.text.tertiary} strokeWidth="2" />
          {[300, 340, 380, 420, 460].map((v) => <g key={v}><line x1={sx(v)} y1={Y - 4} x2={sx(v)} y2={Y + 4} stroke={x.th.text.tertiary} />{v === 340 || v === 380 ? null : tx(x, sx(v), Y + 28, `$${v}k`, { size: 9.5, w: 600, fill: x.th.text.secondary })}</g>)}
          <rect x={sx(340)} y={Y - 14} width={sx(380) - sx(340)} height={28} rx={6} fill={tint(x, GOOD, 0.35)} stroke={GOOD} strokeWidth="2" style={growRt(1600, 0.7)} />
          {tx(x, (sx(340) + sx(380)) / 2, Y + 46, "ZOPA", { size: 13, w: 850, fill: tc(x, GOOD), style: A("spFade", 2000, 0.4) })}
          <g style={AP(200)}>
            <path d={`M${sx(450)} ${Y - 20} l-6 -10 h12 z`} fill={sc} />
            {tx(x, sx(450), Y - 36, "Seller asks 450", { size: 10, w: 800, anchor: "end", fill: tc(x, sc) })}
            {tx(x, sx(450), Y - 50, "anchor", { size: 9, w: 700, anchor: "end", fill: x.th.text.tertiary })}
          </g>
          <g style={AP(700)}>
            <path d={`M${sx(330)} ${Y + 50} l-6 10 h12 z`} fill={bc} />
            {tx(x, sx(330), Y + 74, "Your counter 330", { size: 10, w: 800, anchor: "start", fill: tc(x, bc) })}
          </g>
          <g style={A("spIn", 1100, 0.5)}>
            <line x1={sx(340)} y1={Y - 60} x2={sx(340)} y2={Y + 14} stroke={sc} strokeWidth="2" strokeDasharray="4 3" />
            {tx(x, sx(340), Y - 66, "seller's floor 340", { size: 9.5, w: 750, fill: tc(x, sc) })}
            <line x1={sx(380)} y1={Y - 14} x2={sx(380)} y2={Y + 60} stroke={bc} strokeWidth="2" strokeDasharray="4 3" />
            {tx(x, sx(380) + 4, Y + 62, "your max 380", { size: 9.5, w: 750, anchor: "start", fill: tc(x, bc) })}
          </g>
          <g style={mv(x, sx(365) - sx(450), 0, 2400, 1200)}>
            <circle cx={sx(450)} cy={Y} r={7} fill={sc} stroke="#fff" strokeWidth="2" />
          </g>
          <g style={mv(x, sx(365) - sx(330), 0, 2400, 1200)}>
            <circle cx={sx(330)} cy={Y} r={7} fill={bc} stroke="#fff" strokeWidth="2" opacity="0.85" />
          </g>
          {pill(x, sx(365), 26, "deal ≈ $365k", x.c, AP(3700), 11.5)}
        </g>
      ), 520, "Seller floor $340k and buyer max $380k overlap in a ZOPA; offers converge near $365k")}
      {cap(x, "Reservation prices are private: you estimate theirs, never reveal yours.")}
    </div>
  );
}

// ---------- Biology scenes ----------
const ORG: { n: string; d: string; cx: number; cy: number; r: number }[] = [
  { n: "Nucleus", d: "Holds the DNA and directs the cell. A double membrane, the nuclear envelope, surrounds it.", cx: 150, cy: 112, r: 40 },
  { n: "Ribosomes", d: "Build proteins. Some float free in the cytoplasm; others stud the rough ER.", cx: 214, cy: 192, r: 14 },
  { n: "Rough ER", d: "Membranes covered in ribosomes that make proteins for export or for membranes.", cx: 205, cy: 112, r: 26 },
  { n: "Smooth ER", d: "No ribosomes. Makes lipids, detoxifies, and stores calcium.", cx: 95, cy: 170, r: 24 },
  { n: "Golgi apparatus", d: "Modifies, sorts, and packages proteins, then ships them out in vesicles.", cx: 254, cy: 68, r: 26 },
  { n: "Mitochondrion", d: "Aerobic respiration: makes most of the cell's ATP. Has its own DNA.", cx: 258, cy: 158, r: 30 },
  { n: "Chloroplast (plants and algae only)", d: "Photosynthesis: captures light to build sugar. Has its own DNA.", cx: 82, cy: 70, r: 30 },
  { n: "Lysosome", d: "A sac of digestive enzymes that breaks down waste and worn-out parts (mainly animal cells).", cx: 300, cy: 112, r: 14 },
];
function SCell(x: Ctx): ReactNode {
  const k = Math.max(0, Math.min(ORG.length - 1, x.st));
  const o = ORG[k];
  const tr = x.rm ? undefined : "opacity .35s ease";
  const op = (i: number) => ({ opacity: i === k ? 1 : 0.32, transition: tr });
  const G = "#16A34A";
  const nav = (d: number) => x.setSt((k + d + ORG.length) % ORG.length);
  const nb: CSSProperties = { font: "inherit", width: 44, height: 44, borderRadius: 22, border: `1.5px solid ${x.th.border.default}`, background: x.th.bg.base, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flex: "0 0 auto" };
  return (
    <div>
      {svgBox(340, 226, (
        <g>
          {defsFor(x)}
          <ellipse cx="170" cy="113" rx="160" ry="104" fill={tint(x, x.c, x.dk ? 0.12 : 0.07)} stroke={x.c} strokeWidth="3" />
          <g style={op(6)}><ellipse cx="82" cy="70" rx="30" ry="16" fill={tint(x, G, 0.35)} stroke={G} strokeWidth="2" />{[66, 78, 90].map((v) => <rect key={v} x={v - 3} y="63" width="7" height="14" rx="2" fill={G} />)}</g>
          <g style={op(3)}>{[0, 1, 2].map((i) => <path key={i} d={`M${72 + i * 4} ${158 + i * 9}q12 -8 24 0t24 0`} fill="none" stroke={x.H[3]} strokeWidth="4" strokeLinecap="round" />)}</g>
          <g style={op(2)}>{[0, 1, 2].map((i) => <path key={i} d={`M${196 + i * 9} ${80 - i * 2}q10 32 0 64`} fill="none" stroke={x.H[2]} strokeWidth="4" strokeLinecap="round" />)}{[0, 1, 2].map((i) => [0, 1, 2, 3, 4].map((j) => <circle key={`${i}${j}`} cx={201 + i * 9 + (j === 2 ? 3 : j === 1 || j === 3 ? 2 : 0)} cy={86 + j * 13} r="1.8" fill={x.th.text.primary} />))}</g>
          <g style={op(4)}>{[0, 1, 2, 3].map((i) => <path key={i} d={`M${234 + i * 2} ${52 + i * 9}q20 ${-8 + i} 40 0`} fill="none" stroke={x.H[5]} strokeWidth="5" strokeLinecap="round" />)}<circle cx="282" cy="86" r="4" fill={x.H[5]} /><circle cx="290" cy="76" r="3" fill={x.H[5]} /></g>
          <g style={op(5)}><ellipse cx="258" cy="158" rx="30" ry="15" fill={tint(x, x.H[3], 0.3)} stroke={x.H[3]} strokeWidth="2" /><path d="M236 158l6 -7l6 14l6 -14l6 14l6 -14l6 14l6 -7" fill="none" stroke={x.H[3]} strokeWidth="1.8" /></g>
          <g style={op(7)}><circle cx="300" cy="112" r="11" fill={tint(x, x.H[0], 0.35)} stroke={x.H[0]} strokeWidth="2" /><circle cx="297" cy="109" r="2" fill={x.H[0]} /><circle cx="303" cy="115" r="2" fill={x.H[0]} /></g>
          <g style={op(1)}>{[[214, 192], [226, 186], [60, 120], [122, 196], [290, 140], [180, 40], [134, 40], [306, 92]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="3" fill={x.th.text.primary} />)}</g>
          <g style={op(0)}><circle cx="150" cy="112" r="38" fill={tint(x, x.H[1], 0.3)} stroke={x.H[1]} strokeWidth="3" strokeDasharray="10 3" /><circle cx="156" cy="106" r="11" fill={x.H[1]} opacity="0.75" /></g>
          <circle key={k} cx={o.cx} cy={o.cy} r={o.r} fill="none" stroke={x.th.text.primary} strokeWidth="2" style={{ ...A("spRing", 0, 1.2, "ease-out"), transformBox: "fill-box", transformOrigin: "center" } as CSSProperties} className="sp-tr" />
          <circle cx={o.cx} cy={o.cy} r={o.r + 4} fill="none" stroke={x.th.text.primary} strokeWidth="1.8" strokeDasharray="4 4" style={{ transition: tr }} />
        </g>
      ), 520, `Cell diagram highlighting the ${o.n}`)}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
        <button className="sp-tap" aria-label="Previous organelle" onClick={() => nav(-1)} style={nb}><Icon d={IC.left} color={x.th.text.primary} /></button>
        <div key={k} style={{ ...A("spIn", 0, 0.35), flex: 1, minWidth: 0, minHeight: 92 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: x.c, letterSpacing: "0.06em", textTransform: "uppercase" }}>Stop {k + 1} of {ORG.length}</div>
          <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>{o.n}</div>
          <div style={{ fontSize: 14.5, lineHeight: "21px", color: x.th.text.secondary, marginTop: 2 }}>{o.d}</div>
        </div>
        <button className="sp-tap" aria-label="Next organelle" onClick={() => nav(1)} style={{ ...nb, background: grad(x.g), border: "none" }}><Icon d={IC.right} color="#fff" w={2.2} /></button>
      </div>
    </div>
  );
}

function SSecretory(x: Ctx): ReactNode {
  const path = "M86 150 C110 120 150 120 168 100 C186 80 210 74 236 82 C262 90 280 70 300 52";
  const stops = [["Rough ER", 86, 150, x.H[2]], ["vesicle", 168, 100, x.H[1]], ["Golgi", 236, 82, x.H[5]], ["exocytosis", 300, 52, x.H[0]]] as const;
  const DUR = 4200;
  return svgBox(340, 210, (
    <g>
      {defsFor(x)}
      <path d="M300 10 Q330 120 300 205" fill="none" stroke={x.c} strokeWidth="4" />
      {tx(x, 322, 200, "membrane", { size: 10.5, w: 700, anchor: "end", fill: x.c })}
      {[0, 1, 2].map((i) => <path key={i} d={`M${40 + i * 10} ${120 + i * 10}q24 -16 48 0t48 0`} fill="none" stroke={x.H[2]} strokeWidth="4.5" strokeLinecap="round" />)}
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${216 + i * 2} ${92 + i * 9}q20 -8 40 0`} fill="none" stroke={x.H[5]} strokeWidth="5" strokeLinecap="round" />)}
      <path d={path} fill="none" stroke={x.th.text.tertiary} strokeWidth="1.5" strokeDasharray="4 5" />
      {stops.map(([n, X, Y, col], i) => <g key={n} style={AP(150 + i * (DUR / 3.2))}>{pill(x, X, Y - 26 + (i === 0 ? 70 : 0), n, col, undefined, 11)}</g>)}
      <g>
        <circle r="9" fill={tint(x, x.H[1], 0.4)} stroke={x.H[1]} strokeWidth="2" />
        <circle r="3.5" fill={x.H[0]} />
        <animateMotion path={path} calcMode="linear" keyPoints="0;0;0.36;0.36;0.62;0.62;1" keyTimes="0;0.1;0.35;0.45;0.65;0.75;1" {...sm(x, 300, DUR)} />
      </g>
      <g style={AP(300 + DUR)}>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={316 + (i % 2) * 8} cy={40 + i * 6} r="2.5" fill={x.H[0]} />)}</g>
      {tx(x, 110, 24, "a protein for export travels…", { size: 12, w: 700, fill: x.th.text.secondary, style: A("spFade", 100) })}
    </g>
  ), 520, "A protein travels from the rough ER through the Golgi to the membrane");
}

function SMembrane(x: Ctx): ReactNode {
  const Y0 = 86, Y1 = 134;
  const heads = Array.from({ length: 15 }, (_, i) => 18 + i * 22).filter((v) => v < 150 || v > 230);
  const NA = x.H[3], K = x.H[2];
  const T = 1500;
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          {tx(x, 8, 18, "outside", { size: 11.5, w: 700, anchor: "start", fill: x.th.text.tertiary })}
          {tx(x, 8, 212, "inside the cell", { size: 11.5, w: 700, anchor: "start", fill: x.th.text.tertiary })}
          {heads.map((v) => (
            <g key={v}>
              <circle cx={v} cy={Y0} r="7" fill={x.H[1]} /><circle cx={v} cy={Y1} r="7" fill={x.H[1]} />
              <path d={`M${v - 2} ${Y0 + 7}V${Y0 + 22}M${v + 2} ${Y0 + 7}V${Y0 + 22}M${v - 2} ${Y1 - 7}V${Y1 - 22}M${v + 2} ${Y1 - 7}V${Y1 - 22}`} stroke={x.th.text.tertiary} strokeWidth="1.5" />
            </g>
          ))}
          <rect x="160" y={Y0 - 14} width="60" height={Y1 - Y0 + 28} rx="16" fill={tint(x, x.c, 0.3)} stroke={x.c} strokeWidth="2.5" />
          {tx(x, 190, Y0 + 30, "Na⁺/K⁺", { size: 11, w: 800 })}
          {tx(x, 190, Y0 + 44, "pump", { size: 11, w: 800 })}
          {[50, 80, 110].map((v, i) => (
            <g key={i}>
              <circle cx={v} cy={34} r="5" fill={x.H[4]} />
              <circle cx={v} cy={34} r="5" fill={x.H[4]} style={mv(x, 6 * (i - 1), 150, 300 + i * 350, 1500)} />
            </g>
          ))}
          {tx(x, 80, 22, "O₂ diffuses in", { size: 11, w: 750, fill: x.H[4] })}
          {tx(x, 80, 180, "no ATP needed", { size: 11, w: 650, fill: x.th.text.secondary, style: A("spFade", 1800) })}
          {[0, 1, 2].map((i) => <g key={`n${i}`}><circle cx={178 + i * 12} cy={176} r="6" fill={NA} style={mv(x, 0, -150, T + i * 140, 1300)} /></g>)}
          {[0, 1].map((i) => <g key={`k${i}`}><circle cx={184 + i * 12} cy={28} r="6" fill={K} style={mv(x, 0, 152, T + 1600 + i * 140, 1300)} /></g>)}
          {tx(x, 255, 22, "3 Na⁺ out", { size: 11.5, w: 800, fill: NA, anchor: "start", style: A("spFade", T + 1300) })}
          {tx(x, 255, 200, "2 K⁺ in", { size: 11.5, w: 800, fill: K, anchor: "start", style: A("spFade", T + 2900) })}
          {pill(x, 268, 110, "ATP → ADP", x.H[0], AP(T - 200), 11)}
        </g>
      ), 520, "Oxygen diffuses across the membrane while the sodium-potassium pump uses ATP")}
    </div>
  );
}

function SEtc(x: Ctx): ReactNode {
  const top = 60, bot = 130;
  const cx = [60, 130, 200];
  const names = ["I", "III", "IV"];
  const ePath = "M20 150 L60 112 L130 112 L200 112 L236 150";
  const T = 300, DUR = 3200;
  return (
    <div>
      {svgBox(340, 220, (
        <g>
          {defsFor(x)}
          {tx(x, 8, 20, "intermembrane space (high H⁺)", { size: 11, w: 700, anchor: "start", fill: x.th.text.tertiary })}
          {tx(x, 8, 210, "matrix", { size: 11, w: 700, anchor: "start", fill: x.th.text.tertiary })}
          <rect x="0" y={top + 18} width="340" height={bot - top - 36} fill={tint(x, x.c, x.dk ? 0.18 : 0.1)} />
          {cx.map((v, i) => <g key={i}><rect x={v - 22} y={top} width="44" height={bot - top} rx="12" fill={mixHex(x.g[0], x.g[1], i / 2)} />{tx(x, v, (top + bot) / 2 + 5, names[i], { size: 15, w: 800, fill: "#fff" })}</g>)}
          <g>
            <rect x="268" y={top - 6} width="40" height={bot - top + 12} rx="10" fill={x.H[3]} />
            <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: `spSpin 1.1s linear ${T + DUR}ms 3 both` } as CSSProperties}>
              <circle cx="288" cy={bot + 28} r="18" fill={tint(x, x.H[3], 0.35)} stroke={x.H[3]} strokeWidth="3" />
              <path d={`M288 ${bot + 12}V${bot + 44}M272 ${bot + 28}H304`} stroke={x.H[3]} strokeWidth="3" />
            </g>
            {tx(x, 288, top - 14, "ATP synthase", { size: 11, w: 800, fill: x.H[3] })}
          </g>
          {tx(x, 20, 168, "NADH", { size: 12, w: 800, fill: x.H[1] })}
          <circle r="7" fill={ELEC} stroke="#fff" strokeWidth="2"><animateMotion path={ePath} {...sm(x, T, DUR)} /></circle>
          {tx(x, 244, 168, "O₂ → H₂O", { size: 12, w: 800, fill: x.H[0], style: A("spFade", T + DUR) })}
          {cx.map((v, i) => <g key={i}><circle cx={v} cy={bot - 10} r="6" fill={x.H[0]} style={mv(x, 0, -(bot - top) - 6, T + 600 + i * 900, 700)} />{tx(x, v, bot - 6, "H⁺", { size: 9, w: 800, fill: "#fff", style: mv(x, 0, -(bot - top) - 6, T + 600 + i * 900, 700) })}</g>)}
          {[0, 1].map((i) => <circle key={i} cx={288} cy={20} r="6" fill={x.H[0]} style={mv(x, 0, bot - 6, T + DUR + i * 400, 900)} className="sp-tr" />)}
          {pill(x, 288, 204, "ADP + Pᵢ → ATP", x.H[3], AP(T + DUR + 900), 10.5)}
        </g>
      ), 520, "Electrons pass through the transport chain, pumping protons that drive ATP synthase")}
    </div>
  );
}

type CP = [number, number, number];
const MIT: { n: string; d: string; pos: CP[][] }[] = (() => {
  const pro: CP[] = [[140, 88, 25], [196, 96, -30], [150, 140, 60], [202, 136, -10]];
  const ph = (f: (k: number, s: number) => CP): CP[][] => [0, 1, 2, 3].map((k) => [0, 1].map((s) => f(k, s)));
  return [
    { n: "Prophase", d: "Chromosomes condense into X shapes (two sister chromatids). The nuclear envelope breaks down; the spindle starts to form.", pos: ph((k, s) => [pro[k][0] + (s ? 4 : -4), pro[k][1], pro[k][2]]) },
    { n: "Metaphase", d: "Spindle fibers line the chromosomes up single file along the middle of the cell.", pos: ph((k, s) => [170 + (s ? 4 : -4), 62 + k * 32, 0]) },
    { n: "Anaphase", d: "Sister chromatids split apart and are pulled to opposite poles.", pos: ph((k, s) => [s ? 236 : 104, 76 + k * 24, 90]) },
    { n: "Telophase", d: "Chromosomes arrive at the poles and nuclear envelopes re-form around each set.", pos: ph((k, s) => [s ? 262 : 78, 88 + k * 16, 90]) },
    { n: "Cytokinesis", d: "The cytoplasm divides, giving two identical diploid daughter cells.", pos: ph((k, s) => [s ? 268 : 72, 88 + k * 16, 90]) },
  ];
})();
function SMitosis(x: Ctx): ReactNode {
  const k = Math.max(0, Math.min(MIT.length - 1, x.st));
  const P = MIT[k];
  const tr = x.rm ? undefined : "transform .9s cubic-bezier(.4,.1,.2,1), opacity .5s ease";
  const cols = [x.H[1], x.H[1], x.H[0], x.H[0]];
  const poles: [number, number][] = [[30, 112], [310, 112]];
  return (
    <div>
      {svgBox(340, 224, (
        <g>
          {defsFor(x)}
          <ellipse cx="170" cy="112" rx="158" ry="100" fill={tint(x, x.c, x.dk ? 0.12 : 0.07)} stroke={x.c} strokeWidth="3" style={{ opacity: k === 4 ? 0 : 1, transition: tr }} />
          <ellipse cx="72" cy="112" rx="76" ry="92" fill={tint(x, x.c, x.dk ? 0.12 : 0.07)} stroke={x.c} strokeWidth="3" style={{ opacity: k === 4 ? 1 : 0, transition: tr }} />
          <ellipse cx="268" cy="112" rx="76" ry="92" fill={tint(x, x.c, x.dk ? 0.12 : 0.07)} stroke={x.c} strokeWidth="3" style={{ opacity: k === 4 ? 1 : 0, transition: tr }} />
          <circle cx="170" cy="112" r="70" fill="none" stroke={x.th.text.tertiary} strokeWidth="2" strokeDasharray="6 6" style={{ opacity: k === 0 ? 0.6 : 0, transition: tr }} />
          {[0, 1].map((s) => <circle key={s} cx={s ? 262 : 78} cy="112" r="42" fill="none" stroke={x.th.text.tertiary} strokeWidth="2" strokeDasharray="6 5" style={{ opacity: k >= 3 ? 0.8 : 0, transition: tr }} />)}
          <line x1="170" y1="30" x2="170" y2="194" stroke={x.H[3]} strokeWidth="2" strokeDasharray="4 5" style={{ opacity: k === 1 ? 1 : 0, transition: tr }} />
          {(k === 1 || k === 2) ? (
            <g key={`f${k}`} style={A("spFade", 200, 0.6)}>
              {P.pos.map((pair, c) => pair.map((p, s) => <line key={`${c}${s}`} x1={poles[s][0]} y1={poles[s][1]} x2={p[0]} y2={p[1]} stroke={x.th.text.tertiary} strokeWidth="1" />))}
            </g>
          ) : null}
          {k <= 2 ? poles.map((p, s) => <g key={s} style={{ opacity: k === 0 ? 0.5 : 1, transition: tr }}><circle cx={p[0]} cy={p[1]} r="6" fill={x.H[3]} /><circle cx={p[0]} cy={p[1]} r="10" fill="none" stroke={x.H[3]} strokeWidth="1.5" /></g>) : null}
          {P.pos.map((pair, c) => pair.map((p, s) => (
            <g key={`${c}-${s}`} style={{ transform: `translate(${p[0]}px, ${p[1]}px) rotate(${p[2] + (k === 0 ? (s ? 14 : -14) : 0)}deg)`, transition: tr }}>
              <rect x="-4" y="-15" width="8" height="30" rx="4" fill={cols[c]} stroke={x.th.bg.base} strokeWidth="1" />
            </g>
          )))}
        </g>
      ), 520, `Mitosis: ${P.n}`)}
      <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: 8, flexWrap: "wrap" }}>
        {MIT.map((m, i) => (
          <button key={i} className="sp-tap" onClick={() => x.setSt(i)} style={{ font: "inherit", fontSize: 13, fontWeight: 700, minHeight: 40, padding: "6px 11px", borderRadius: 999, border: `1.5px solid ${i === k ? "transparent" : x.th.border.default}`, background: i === k ? grad(x.g) : x.th.bg.base, color: i === k ? "#fff" : x.th.text.primary, cursor: "pointer" }}>{i + 1}. {m.n}</button>
        ))}
      </div>
      <div key={k} style={{ ...A("spIn", 0, 0.35), marginTop: 10, minHeight: 66, textAlign: "center" }}>
        <div style={{ fontSize: 17, fontWeight: 800, color: x.c }}>{P.n}</div>
        <div style={{ fontSize: 14.5, lineHeight: "21px", color: x.th.text.secondary, marginTop: 2 }}>{P.d}</div>
      </div>
      {k < MIT.length - 1 ? <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}><button className="sp-tap" onClick={() => x.setSt(k + 1)} style={{ font: "inherit", fontSize: 15, fontWeight: 700, minHeight: 44, padding: "0 18px", borderRadius: 14, border: "none", background: grad(x.g), color: "#fff", cursor: "pointer" }}>Next phase →</button></div> : null}
    </div>
  );
}

function hexPath(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i + Math.PI / 6; return `${i ? "L" : "M"}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; }).join("") + "Z";
}
function SPolymer(x: Ctx): ReactNode {
  const T = 400;
  const O = "#EF4444", Hc = x.dk ? "#E5E7EB" : "#FFFFFF", Hs = "#94A3B8";
  return (
    <div>
      {svgBox(340, 190, (
        <g>
          {defsFor(x)}
          <g style={mv(x, 42, 0, T, 900)}>
            <path d={hexPath(70, 110, 30)} fill={tint(x, x.H[1], 0.3)} stroke={x.H[1]} strokeWidth="3" />
            {tx(x, 70, 115, "1", { size: 14, w: 800 })}
            <g className="sp-tr" style={outAt(T + 1000, 250)}>{tx(x, 118, 115, "–OH", { size: 13, w: 800, fill: O })}</g>
          </g>
          <g style={mv(x, -42, 0, T, 900)}>
            <path d={hexPath(270, 110, 30)} fill={tint(x, x.H[4], 0.3)} stroke={x.H[4]} strokeWidth="3" />
            {tx(x, 270, 115, "2", { size: 14, w: 800 })}
            <g className="sp-tr" style={outAt(T + 1000, 250)}>{tx(x, 228, 115, "H–", { size: 13, w: 800, fill: x.th.text.secondary })}</g>
          </g>
          <g style={A("spFade", T + 1100, 0.3)}>{tx(x, 170, 115, "–O–", { size: 14, w: 800, fill: O })}</g>
          <g style={mv(x, 0, -70, T + 1200, 1000)}>
            <g style={AP(T + 1000)}>
              <circle cx="170" cy="96" r="11" fill={O} />
              <circle cx="157" cy="104" r="7" fill={Hc} stroke={Hs} strokeWidth="1.5" /><circle cx="183" cy="104" r="7" fill={Hc} stroke={Hs} strokeWidth="1.5" />
            </g>
          </g>
          {tx(x, 214, 30, "H₂O released", { size: 12, w: 800, anchor: "start", fill: O, style: A("spFade", T + 2000) })}
          {pill(x, 170, 168, "dehydration synthesis: bond formed", x.c, AP(T + 2200), 11.5)}
        </g>
      ), 520, "Two monomers join and release a water molecule")}
      {below(<div style={{ textAlign: "center", fontSize: 14.5, color: x.th.text.secondary }}><b style={{ color: x.H[0] }}>Hydrolysis</b> runs it backward: add H₂O to break the bond.</div>, x, T + 2600, 4)}
    </div>
  );
}

function SEnzyme(x: Ctx): ReactNode {
  const T = 300;
  const en = "M30 96 H72 V118 H108 V96 H150 Q170 96 170 124 V164 Q170 188 146 188 H34 Q10 188 10 164 V124 Q10 96 30 96 Z";
  const ep = fr(0, 10, 0, 10, 202, 334, 34, 176);
  const hump = (h: number) => (v: number) => 3 + (v > 7 ? -1.5 * ((v - 7) / 3) : 0) + h * Math.exp(-((v - 4.5) ** 2) / 2.2);
  return (
    <div>
      {svgBox(340, 200, (
        <g>
          {defsFor(x)}
          <path d={en} fill={`url(#${x.id}-g)`} />
          {tx(x, 90, 160, "enzyme", { size: 13, w: 800, fill: "#fff" })}
          {tx(x, 90, 86, "active site", { size: 10.5, w: 700, fill: x.th.text.secondary, style: A("spFade", 100) })}
          <g style={mv(x, 0, 78, T, 900)}>
            <g style={mv(x, -46, -40, T + 1500, 800)}><rect x="73" y="18" width="17" height="21" rx="4" fill={x.H[1]} /></g>
            <g style={mv(x, 46, -40, T + 1500, 800)}><rect x="90" y="18" width="17" height="21" rx="4" fill={x.H[0]} /></g>
            <line x1="90" y1="20" x2="90" y2="37" stroke="#fff" strokeWidth="2" className="sp-tr" style={outAt(T + 1300, 200)} />
          </g>
          {tx(x, 90, 26, "substrate", { size: 11, w: 750, style: outAt(T + 800, 300) })}
          <g style={A("spFade", T + 2300)}>{tx(x, 34, 50, "products", { size: 11, w: 750, fill: x.th.text.secondary })}{tx(x, 150, 50, "enzyme reused", { size: 11, w: 750, fill: x.th.text.secondary })}</g>
          {axes(x, 198, 24, 338, 182, 202, 176)}
          {tx(x, 268, 196, "reaction progress", { size: 10, w: 650, fill: x.th.text.tertiary })}
          <path d={pathOf(hump(5.5), 0, 10, ep.sx, ep.sy)} fill="none" stroke={x.th.text.tertiary} strokeWidth="2.5" strokeDasharray="5 4" pathLength={1} className="sp-draw" style={AD(T + 400, 1)} />
          <path d={pathOf(hump(2.2), 0, 10, ep.sx, ep.sy)} fill="none" stroke={x.H[4]} strokeWidth="3.5" pathLength={1} className="sp-draw" style={AD(T + 1500, 1)} />
          {tx(x, ep.sx(4.5), ep.sy(9) - 4, "no enzyme", { size: 10.5, w: 750, fill: x.th.text.secondary, style: A("spFade", T + 1300) })}
          {tx(x, ep.sx(4.5), ep.sy(5.6) - 6, "with enzyme", { size: 10.5, w: 800, fill: x.H[4], style: A("spFade", T + 2400) })}
          {pill(x, 268, 18, "lower activation energy", x.H[4], AP(T + 2700), 10.5)}
        </g>
      ), 520, "Substrate binds the active site and splits; the enzyme lowers activation energy")}
    </div>
  );
}

const PAIRS: [string, string][] = [["A", "T"], ["G", "C"], ["T", "A"], ["C", "G"], ["A", "T"], ["G", "C"], ["C", "G"], ["T", "A"], ["G", "C"], ["A", "T"], ["T", "A"], ["C", "G"], ["G", "C"]];
const BASEC = (x: Ctx, b: string) => (b === "A" ? x.H[0] : b === "T" ? x.H[1] : b === "G" ? x.H[4] : x.H[2]);
function SDna(x: Ctx): ReactNode {
  const mid = 96, amp = 56, L = 14, R = 326, per = 150;
  const y = (v: number, ph: number) => mid + amp * Math.sin(((v - L) / per) * 2 * Math.PI + ph);
  const n = 13, step = (R - L) / (n - 1);
  return (
    <div>
      {svgBox(340, 196, (
        <g>
          {defsFor(x)}
          {PAIRS.slice(0, n).map(([a, b], i) => {
            const X = L + i * step, y1 = y(X, 0), y2 = y(X, Math.PI), m = (y1 + y2) / 2;
            const long = Math.abs(y1 - y2) > 34;
            return (
              <g key={i} style={{ ...A("spGrow", 600 + i * 110, 0.4), transformBox: "fill-box", transformOrigin: "center" } as CSSProperties}>
                <line x1={X} y1={y1} x2={X} y2={m} stroke={BASEC(x, a)} strokeWidth="5" strokeLinecap="round" />
                <line x1={X} y1={m} x2={X} y2={y2} stroke={BASEC(x, b)} strokeWidth="5" strokeLinecap="round" />
                {long ? <g>{tx(x, X + 9, (y1 + m) / 2 + 4, a, { size: 10, w: 800, fill: BASEC(x, a) })}{tx(x, X + 9, (y2 + m) / 2 + 4, b, { size: 10, w: 800, fill: BASEC(x, b) })}</g> : null}
              </g>
            );
          })}
          <path d={pathOf((v) => y(v, 0), L, R, (v) => v, (v) => v, 90)} fill="none" stroke={x.th.text.primary} strokeWidth="4.5" strokeLinecap="round" pathLength={1} className="sp-draw" style={AD(0, 1)} />
          <path d={pathOf((v) => y(v, Math.PI), L, R, (v) => v, (v) => v, 90)} fill="none" stroke={x.c} strokeWidth="4.5" strokeLinecap="round" pathLength={1} className="sp-draw" style={AD(200, 1)} />
          {tx(x, L + 2, 186, "5′", { size: 11, w: 800, anchor: "start", fill: x.th.text.secondary })}
          {tx(x, R, 186, "3′  sugar–phosphate backbones, antiparallel", { size: 10.5, w: 650, anchor: "end", fill: x.th.text.secondary, style: A("spFade", 1200) })}
        </g>
      ), 520, "DNA double helix with base pairs")}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 8 }}>
        {[["A", "T", "2 H-bonds"], ["G", "C", "3 H-bonds"]].map(([a, b, s], i) => (
          <span key={i} style={{ ...AP(2200 + i * 200), display: "inline-flex", gap: 6, alignItems: "center", padding: "5px 12px", borderRadius: 999, background: x.th.bg.base, border: `1px solid ${x.th.border.default}`, fontSize: 14, fontWeight: 700 }}>
            <b style={{ color: BASEC(x, a) }}>{a}</b>–<b style={{ color: BASEC(x, b) }}>{b}</b><span style={{ color: x.th.text.secondary, fontWeight: 600 }}>{s}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function SUnzip(x: Ctx): ReactNode {
  const seq = PAIRS.slice(0, 10);
  const X0 = 44, dx = 28, T0 = 600, per = 260, sep = 40;
  const oldC = x.th.text.primary, newC = x.H[4];
  const nt = (X: number, cy: number, lyy: number, b: string, col: string, dash: boolean) => (
    <g>
      <line x1={X - dx / 2} y1={cy} x2={X + dx / 2} y2={cy} stroke={col} strokeWidth="4" strokeDasharray={dash ? "5 3" : undefined} />
      <circle cx={X} cy={cy} r="4.5" fill={col} />
      <line x1={X} y1={cy} x2={X} y2={lyy + (lyy > cy ? -8 : 8)} stroke={col} strokeWidth="2" />
      {tx(x, X, lyy + 4, b, { size: 11.5, w: 800, fill: BASEC(x, b) })}
    </g>
  );
  return (
    <div>
      {svgBox(340, 200, (
        <g>
          {defsFor(x)}
          {seq.map(([a, b], i) => {
            const X = X0 + i * dx, t = T0 + i * per;
            return (
              <g key={i}>
                <line x1={X} y1="86" x2={X} y2="102" stroke={x.th.text.tertiary} strokeWidth="1.5" strokeDasharray="2 2" className="sp-tr" style={outAt(t, 200)} />
                <g style={mv(x, 0, -sep, t, 500)}>{nt(X, 54, 76, a, oldC, false)}</g>
                <g style={mv(x, 0, sep, t, 500)}>{nt(X, 136, 114, b, oldC, false)}</g>
                <g style={AP(t + 550, 0.4)}>{nt(X, 76, 58, b, newC, true)}</g>
                <g style={AP(t + 700, 0.4)}>{nt(X, 114, 132, a, newC, true)}</g>
              </g>
            );
          })}
          <g className="sp-tr" style={mv(x, dx * 10 + 20, 0, T0 - 200, per * 10)}>
            <ellipse cx={X0 - 22} cy="95" rx="18" ry="26" fill={`url(#${x.id}-g)`} opacity="0.92" />
            {tx(x, X0 - 22, 99, "H", { size: 12, w: 800, fill: "#fff" })}
          </g>
          {tx(x, 8, 196, "helicase unzips → polymerase builds new strands (dashed)", { size: 10.5, w: 650, anchor: "start", fill: x.th.text.secondary, style: A("spFade", 300) })}
        </g>
      ), 520, "DNA replication: strands separate and each templates a new strand")}
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 6, fontSize: 13.5, fontWeight: 700 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 22, height: 4, background: oldC, borderRadius: 2 }} />old strand</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 22, height: 0, borderTop: `4px dashed ${newC}` }} />new strand</span>
      </div>
      {below(<div style={{ textAlign: "center", fontSize: 14.5, fontWeight: 700, color: x.c }}>Each new helix = 1 old + 1 new strand (semiconservative)</div>, x, T0 + per * 10 + 700, 6)}
    </div>
  );
}

function STranslate(x: Ctx): ReactNode {
  const cod = ["AUG", "CCU", "GAA", "UAA"];
  const aa: [string, string][] = [["Met", x.H[2]], ["Pro", x.H[1]], ["Glu", x.H[4]]];
  const X0 = 34, w = 70, T = 300, DUR = 4000;
  const times = [0.06, 0.32, 0.57, 0.83].map((f) => T + f * DUR);
  return (
    <div>
      {svgBox(340, 200, (
        <g>
          {defsFor(x)}
          {tx(x, 12, 160, "5′", { size: 11, w: 800, fill: x.th.text.secondary })}
          {tx(x, 328, 160, "3′", { size: 11, w: 800, fill: x.th.text.secondary })}
          <line x1="20" y1="150" x2="320" y2="150" stroke={x.th.text.secondary} strokeWidth="3" />
          {cod.map((c, i) => (
            <g key={i}>
              {c.split("").map((b, j) => <g key={j}><line x1={X0 + i * w + 14 + j * 20} y1="150" x2={X0 + i * w + 14 + j * 20} y2="138" stroke={x.th.text.tertiary} strokeWidth="2" />{tx(x, X0 + i * w + 14 + j * 20, 170, b, { size: 13, w: 800, fill: i === 3 ? x.H[0] : x.th.text.primary })}</g>)}
            </g>
          ))}
          <g style={x.rm ? { transform: "translateX(210px)" } : { animation: `spRibo ${DUR}ms cubic-bezier(.4,.1,.3,1) ${T}ms both` }}>
            <ellipse cx={X0 + 35} cy="160" rx="42" ry="18" fill={tint(x, x.c, 0.3)} stroke={x.c} strokeWidth="2" />
            <ellipse cx={X0 + 35} cy="118" rx="52" ry="30" fill={tint(x, x.c, 0.4)} stroke={x.c} strokeWidth="2.5" />
            {tx(x, X0 + 35, 122, "ribosome", { size: 11, w: 800 })}
          </g>
          {aa.map(([n, col], i) => (
            <g key={i} style={AP(times[i] + 300)}>
              {i ? <line x1={X0 + 35 + (i - 1) * w} y1="40" x2={X0 + 35 + i * w} y2="40" stroke={x.th.text.secondary} strokeWidth="3" /> : null}
              <circle cx={X0 + 35 + i * w} cy="40" r="22" fill={col} />
              {tx(x, X0 + 35 + i * w, 45, n, { size: 13, w: 800, fill: "#fff" })}
            </g>
          ))}
          {pill(x, X0 + 35 + 3 * w, 40, "stop", x.H[0], AP(times[3] + 300), 12.5)}
        </g>
      ), 520, "A ribosome reads codons and links amino acids")}
      {below(<div style={{ textAlign: "center", fontSize: 14.5, fontWeight: 700 }}>AUG → <span style={{ color: x.H[2] }}>Met</span> · CCU → <span style={{ color: x.H[1] }}>Pro</span> · GAA → <span style={{ color: x.H[4] }}>Glu</span> · UAA → <span style={{ color: x.H[0] }}>stop</span></div>, x, times[3] + 500, 6)}
    </div>
  );
}

// ---------- Government scenes ----------
function SSeats(x: Ctx): ReactNode {
  const st: [string, number, string][] = [["Big state", 6, x.H[1]], ["Mid state", 3, x.H[2]], ["Small state", 1, x.H[4]]];
  return (
    <div>
      {svgBox(340, 200, (
        <g>
          {defsFor(x)}
          {tx(x, 88, 20, "House", { size: 15, w: 800, fill: x.c })}
          {tx(x, 88, 36, "seats by population", { size: 11, w: 650, fill: x.th.text.secondary })}
          {tx(x, 262, 20, "Senate", { size: 15, w: 800, fill: x.c })}
          {tx(x, 262, 36, "2 per state", { size: 11, w: 650, fill: x.th.text.secondary })}
          <line x1="176" y1="10" x2="176" y2="190" stroke={x.th.border.default} strokeWidth="1.5" />
          {st.map(([n, p, col], r) => {
            const y = 70 + r * 50;
            return (
              <g key={r}>
                {tx(x, 176, y + 26, n, { size: 10.5, w: 750, fill: col })}
                {Array.from({ length: p }, (_, i) => <circle key={i} cx={30 + i * 22} cy={y} r="8.5" fill={col} style={AP(200 + r * 500 + i * 110)} />)}
                {[0, 1].map((i) => <circle key={i} cx={240 + i * 22} cy={y} r="8.5" fill={col} style={AP(2000 + r * 250 + i * 110)} />)}
              </g>
            );
          })}
        </g>
      ), 520, "House seats by population compared with two Senate seats per state")}
      <div style={{ textAlign: "center", fontSize: 12.5, color: x.th.text.tertiary, marginTop: 4 }}>Illustrative numbers. Today: 435 House seats, 100 senators.</div>
    </div>
  );
}

function SVenn(x: Ctx): ReactNode {
  const n = x.H[1], s = x.H[0];
  const rows: [string, string, string][] = [["National (enumerated)", "coin money, declare war, make treaties, regulate interstate commerce", n], ["Concurrent (both)", "tax, borrow, set up courts, make and enforce laws", x.H[2]], ["State (reserved, 10th Amendment)", "run elections, schools, police; issue licenses", s]];
  return (
    <div>
      {svgBox(340, 180, (
        <g>
          {defsFor(x)}
          <g style={A("spSlL", 0, 0.7)}><circle cx="128" cy="90" r="82" fill={tint(x, n, 0.25)} stroke={n} strokeWidth="3" />{tx(x, 92, 94, "National", { size: 14, w: 800, fill: n })}</g>
          <g style={A("spSlR", 0, 0.7)}><circle cx="212" cy="90" r="82" fill={tint(x, s, 0.25)} stroke={s} strokeWidth="3" />{tx(x, 250, 94, "State", { size: 14, w: 800, fill: s })}</g>
          <g style={AP(800)}>{tx(x, 170, 88, "Both", { size: 13, w: 800, fill: x.H[2] })}{tx(x, 170, 104, "concurrent", { size: 10, w: 700, fill: x.th.text.secondary })}</g>
          {pill(x, 170, 164, "federal law wins conflicts (Art. VI)", x.c, AP(1300), 10.5)}
        </g>
      ), 460, "Venn diagram of national, state, and shared powers")}
      <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
        {rows.map(([h, d, col], i) => (
          <div key={i} style={{ ...A("spIn", 1000 + i * 250, 0.45), display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 10px", borderRadius: 12, background: tint(x, col, x.dk ? 0.16 : 0.08) }}>
            <span style={{ flex: "0 0 auto", width: 10, height: 10, borderRadius: 5, background: col, marginTop: 6 }} />
            <div style={{ minWidth: 0 }}><div style={{ fontSize: 14, fontWeight: 800, color: col }}>{h}</div><div style={{ fontSize: 14, lineHeight: "20px", color: x.th.text.primary }}>{d}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SBill(x: Ctx): ReactNode {
  const stops: [string, number, number][] = [["Introduced", 60, 46], ["Committee", 170, 46], ["Floor vote", 280, 46], ["Other chamber", 280, 146], ["Conference", 170, 146], ["President", 60, 146]];
  const path = "M60 46 H280 A50 50 0 0 1 280 146 H60";
  const tot = 220 + Math.PI * 50 + 220;
  const fr_ = [0, 110, 220, 220 + Math.PI * 50, 330 + Math.PI * 50, tot].map((v) => v / tot);
  const hold = 0.07, mvT = (1 - hold * 6) / 5;
  const kp: number[] = [], kt: number[] = [];
  let t = 0;
  fr_.forEach((f, i) => { kp.push(f, f); kt.push(t, t + hold); t += hold + (i < 5 ? mvT : 0); });
  const T = 300, DUR = 6400;
  const arrive = (i: number) => T + kt[i * 2] * DUR;
  return (
    <div>
      {svgBox(340, 206, (
        <g>
          {defsFor(x)}
          <path d={path} fill="none" stroke={tint(x, x.c, 0.35)} strokeWidth="10" strokeLinecap="round" />
          <path d={path} fill="none" stroke={`url(#${x.id}-gh)`} strokeWidth="4" strokeLinecap="round" pathLength={1} className="sp-draw" style={{ animation: `spDraw ${DUR}ms linear ${T}ms both` }} />
          {stops.map(([n, X, Y], i) => (
            <g key={i}>
              <rect x={X - 49} y={Y - 16} width="98" height="32" rx="16" fill={x.th.bg.base} stroke={x.c} strokeWidth="2">
                <animate attributeName="fill" from={x.th.bg.base} to={tint(x, x.c, x.dk ? 0.4 : 0.22)} {...sm(x, arrive(i), 300)} />
              </rect>
              {tx(x, X, Y + 4.5, n, { size: 12, w: 750 })}
            </g>
          ))}
          {tx(x, 170, 80, "most bills die here", { size: 11, w: 750, fill: x.H[0], style: A("spFade", arrive(1) + 200) })}
          <g>
            <circle r="10" fill={x.c} stroke="#fff" strokeWidth="2.5" />
            <path d="M-4 -3h8M-4 0h8M-4 3h5" stroke="#fff" strokeWidth="1.4" />
            <animateMotion path={path} calcMode="linear" keyPoints={kp.map((v) => v.toFixed(4)).join(";")} keyTimes={kt.map((v) => Math.min(1, v).toFixed(4)).join(";")} {...sm(x, T, DUR)} />
          </g>
          {pill(x, 170, 190, "Signed into law ✓", GOOD, AP(T + DUR + 100), 12)}
        </g>
      ), 520, "A bill moves from introduction through Congress to the president")}
      <div style={{ textAlign: "center", fontSize: 13, color: x.th.text.secondary, marginTop: 6 }}>Or: veto → Congress can override with 2/3 of both houses</div>
    </div>
  );
}

// ---------- Visual dispatcher and stage ----------
const SCENES: Record<AnimKind, (x: Ctx) => ReactNode> = {
  limit: SLimit, asym: SAsym, secant: SSecant, shape: SShape, chain: SChain, parts: SParts, optim: SOptim, ripple: SRipple, mvt: SMvt, riemann: SRiemann, accum: SAccum,
  atom: SAtom, orbitals: SOrbitals, ionic: SIonic, polarity: SPolarity, lewis: SLewis, vsepr: SVsepr, imf: SImf, molemap: SMoleMap, limiting: SLimiting, beaker: SBeaker, redox: SRedox,
  cell: SCell, secretory: SSecretory, membrane: SMembrane, etc: SEtc, mitosis: SMitosis, polymer: SPolymer, enzyme: SEnzyme, dna: SDna, unzip: SUnzip, translate: STranslate,
  seats: SSeats, venn: SVenn, bill: SBill,
  statements: SStatements, waterfall: SWaterfall, multiple: SMultiple, dscr: SDscr, stack: SStack, ledger: SLedger, breakeven: SBreakeven, npv: SNpv, sd: SSd, stats: SStats, fourp: SFourP, bottleneck: SBottleneck, porter: SPorter, zopa: SZopa,
};
// ---------- Detailed-lesson blocks: practice, flashcards, sources, debates, essays ----------
const PB = 16;
const pDigit = (st: number, i: number) => Math.floor(st / Math.pow(PB, i)) % PB;
const LVL: Record<string, [string, string]> = { Easy: ["#10B981", "#059669"], Medium: ["#F59E0B", "#D97706"], Hard: ["#EF4444", "#DC2626"] };
function Practice(probs: Prob[], x: Ctx): ReactNode {
  const st = Math.max(0, x.st || 0);
  const btn = (primary: boolean): CSSProperties => ({ font: "inherit", fontSize: 14.5, fontWeight: 700, minHeight: 44, padding: "0 14px", borderRadius: 13, border: primary ? "none" : `1.5px solid ${x.th.border.default}`, background: primary ? grad(x.g) : x.th.bg.base, color: primary ? ink(x.g[0]) : x.th.text.primary, cursor: "pointer" });
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {probs.slice(0, 6).map(([lvl, qq, steps, ans], i) => {
        const n = Math.min(steps.length, PB - 2);
        const r = Math.min(pDigit(st, i), n + 1);
        const set = (v: number) => x.setSt(st + (v - r) * Math.pow(PB, i));
        const lc = LVL[lvl] ?? [x.c, x.c];
        return (
          <div key={i} data-practice={i} style={{ ...panel(x), padding: "12px 12px 10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.04em", textTransform: "uppercase", padding: "3px 9px", borderRadius: 999, background: x.dk ? `${lc[0]}33` : `${lc[0]}22`, color: x.dk ? lc[0] : lc[1] }}>{lvl}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: x.th.text.tertiary }}>Problem {i + 1}</span>
            </div>
            <div style={{ fontSize: 16.5, lineHeight: "25px", overflowWrap: "break-word" }}>{mx(qq)}</div>
            {r > 0 ? (
              <div style={{ marginTop: 8, borderTop: `1px solid ${x.th.border.subtle}`, paddingTop: 4 }}>
                {steps.slice(0, Math.min(r, n)).map((l, j) => {
                  const [m, note] = split2(l);
                  return (
                    <div key={j} style={{ ...A("spIn", 0, 0.35), padding: "6px 0", borderBottom: `1px dashed ${x.th.border.subtle}` }}>
                      <div style={{ fontSize: 15.5, overflowWrap: "break-word" }}><span style={{ fontWeight: 800, color: tc(x, x.c), marginRight: 6 }}>{j + 1}.</span>{mx(m)}</div>
                      {note ? <div style={{ fontSize: 13.5, color: x.th.text.secondary, marginTop: 2, paddingLeft: 18 }}>{mx(note)}</div> : null}
                    </div>
                  );
                })}
                {r > n ? <div style={{ ...A("spIn", 0, 0.35), marginTop: 8, padding: "8px 10px", borderRadius: 12, background: tint(x, x.c, x.dk ? 0.18 : 0.08), fontWeight: 700, fontSize: 15.5, overflowWrap: "break-word" }}>Answer: {mx(ans)}</div> : null}
              </div>
            ) : null}
            <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              {r <= n ? <button className="sp-tap" data-reveal="step" onClick={() => set(r + 1)} style={{ ...btn(true), flex: "1 1 130px" }}>{r === 0 ? "Show step 1" : r < n ? `Next step (${r + 1}/${n})` : "Show answer"}</button> : null}
              {r <= n ? <button className="sp-tap" data-reveal="all" onClick={() => set(n + 1)} style={btn(false)}>Full solution</button> : <button className="sp-tap" onClick={() => set(0)} style={btn(false)}>Hide solution</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
function Flash(cards: [string, string][], x: Ctx): ReactNode {
  const n = cards.length;
  if (!n) return null;
  const st = Math.max(0, x.st || 0);
  const idx = Math.min(Math.floor(st / 2), n - 1), flip = st % 2 === 1;
  const [f, b] = cards[idx];
  const btn: CSSProperties = { font: "inherit", fontSize: 15, fontWeight: 700, minHeight: 46, padding: "0 16px", borderRadius: 14, border: `1.5px solid ${x.th.border.default}`, background: x.th.bg.base, color: x.th.text.primary, cursor: "pointer" };
  return (
    <div>
      <button className="sp-tap" data-flash-card="1" onClick={() => x.setSt(idx * 2 + (flip ? 0 : 1))} aria-label={flip ? "Show the front" : "Flip to see the answer"} style={{ font: "inherit", color: "inherit", width: "100%", minHeight: 150, borderRadius: 20, padding: "18px 16px", cursor: "pointer", textAlign: "center", border: `2px solid ${flip ? x.c : x.th.border.default}`, background: flip ? tint(x, x.c, x.dk ? 0.16 : 0.07) : x.th.bg.base, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: x.th.text.tertiary }}>{flip ? "Answer" : "Prompt"} · {idx + 1}/{n}</span>
        <span key={`${idx}-${flip}`} style={{ ...A("spIn", 0, 0.35), fontSize: flip ? 16.5 : 18.5, fontWeight: flip ? 500 : 750, lineHeight: flip ? "25px" : "27px", overflowWrap: "break-word", maxWidth: "100%" }}>{mx(flip ? b : f)}</span>
        {!flip ? <span style={{ fontSize: 13, color: x.th.text.tertiary }}>Tap to flip</span> : null}
      </button>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button className="sp-tap" onClick={() => x.setSt(Math.max(0, idx - 1) * 2)} disabled={idx === 0} style={{ ...btn, flex: 1, opacity: idx === 0 ? 0.45 : 1 }}>Previous</button>
        <button className="sp-tap" data-flash-next="1" onClick={() => x.setSt(((idx + 1) % n) * 2)} style={{ ...btn, flex: 1, border: "none", background: grad(x.g), color: ink(x.g[0]) }}>{idx === n - 1 ? "Start over" : "Next card"}</button>
      </div>
      <div style={{ fontSize: 13, color: x.th.text.tertiary, marginTop: 8, textAlign: "center" }}>Finish the unit to add these to your spaced Flashcards review.</div>
    </div>
  );
}
function Source(text: string, cite: string, x: Ctx): ReactNode {
  return (
    <figure style={{ margin: 0, ...panel(x), padding: "14px 14px 12px 16px", borderLeft: `5px solid ${x.c}`, ...A("spIn", 0, 0.5) }}>
      <div aria-hidden="true" style={{ fontSize: 40, lineHeight: "26px", height: 22, color: tc(x, x.c), fontFamily: "Georgia, serif" }}>“</div>
      <blockquote style={{ margin: 0, fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 17, lineHeight: "27px", fontStyle: "italic", overflowWrap: "break-word" }}>{text}</blockquote>
      <figcaption style={{ marginTop: 10, fontSize: 13.5, fontWeight: 700, color: x.th.text.secondary }}>— {cite}</figcaption>
    </figure>
  );
}
function Debate(views: [string, string][], x: Ctx): ReactNode {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {views.map(([who, view], i) => {
        const col = x.H[i % x.H.length];
        return (
          <div key={i} style={{ ...panel(x), ...A("spIn", i * 160, 0.45), padding: "10px 12px", borderLeft: `4px solid ${col}` }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: col, marginBottom: 3 }}>{who}</div>
            <div style={{ fontSize: 15, lineHeight: "22px", overflowWrap: "break-word" }}>{mx(view)}</div>
          </div>
        );
      })}
    </div>
  );
}
function Essay(prompt: string, outline: string[], x: Ctx): ReactNode {
  const open = (x.st || 0) > 0;
  return (
    <div>
      <div style={{ ...panel(x), padding: "12px 14px", background: tint(x, x.c, x.dk ? 0.14 : 0.06), border: `1.5px solid ${x.c}66` }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: tc(x, x.c) }}>Essay prompt</div>
        <div style={{ fontSize: 16.5, lineHeight: "25px", fontWeight: 650, marginTop: 4, overflowWrap: "break-word" }}>{prompt}</div>
      </div>
      {open ? (
        <ol style={{ margin: "10px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 6 }}>
          {outline.map((l, i) => {
            const [h, d] = split2(l);
            return (
              <li key={i} style={{ ...panel(x), ...A("spIn", i * 90, 0.35), padding: "8px 12px", display: "flex", gap: 10 }}>
                <span style={{ flex: "0 0 auto", width: 26, height: 26, borderRadius: 9, background: grad(x.g), color: ink(x.g[0]), fontWeight: 800, fontSize: 13.5, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
                <span style={{ minWidth: 0, fontSize: 15, lineHeight: "22px", overflowWrap: "break-word" }}><b>{h}</b>{d ? <span style={{ color: x.th.text.secondary }}> {d}</span> : null}</span>
              </li>
            );
          })}
        </ol>
      ) : null}
      <button className="sp-tap" data-essay="1" onClick={() => x.setSt(open ? 0 : 1)} style={{ font: "inherit", marginTop: 10, width: "100%", fontSize: 15, fontWeight: 700, minHeight: 46, borderRadius: 14, border: open ? `1.5px solid ${x.th.border.default}` : "none", background: open ? x.th.bg.base : grad(x.g), color: open ? x.th.text.primary : ink(x.g[0]), cursor: "pointer" }}>{open ? "Hide model outline" : "Plan yours first, then show the model outline"}</button>
    </div>
  );
}

function drawVis(v: Vis, x: Ctx): ReactNode {
  switch (v.t) {
    case "flow": return Flow(v.steps, x);
    case "domino": return Domino(v.steps, x);
    case "cycle": return Cycle(v.nodes, v.center, x);
    case "nest": return Nest(v.layers, v.hc, x);
    case "timeline": return Timeline(v.items, x);
    case "tri": return Tri(v.nodes, v.edges, v.center, x);
    case "trend": return Trend(v.across, v.down, v.max, x);
    case "split": return Split(v.a, v.b, x);
    case "eq": return Eq(v.lines, x);
    case "tiles": return Tiles(v.items, x);
    case "steps": return Steps(v.lines, x);
    case "practice": return Practice(v.probs, x);
    case "flash": return Flash(v.cards, x);
    case "source": return Source(v.text, v.cite, x);
    case "debate": return Debate(v.views, x);
    case "essay": return Essay(v.prompt, v.outline, x);
    case "anim": { const f = SCENES[v.k]; return f ? f(x) : null; }
  }
  return null;
}
const isInteractive = (v: Vis) => v.t === "steps" || v.t === "practice" || v.t === "flash" || v.t === "essay" || v.t === "source" || v.t === "debate" || (v.t === "anim" && (v.k === "cell" || v.k === "mitosis" || v.k === "vsepr" || v.k === "dscr"));

function Stage({ v, s, th, rm, uid }: { v: Vis; s: Subject; th: GrokTheme; rm: boolean; uid: string }) {
  const [play, setPlay] = useState(0);
  const [st, setSt] = useState(0);
  const dk = th.kind === "dark";
  const x: Ctx = { c: s.c, g: s.g, th, dk, rm, step: stepMs(v), st, setSt, H: dk ? HL_DARK : HL_LIGHT, id: `${uid}-${play}` };
  let node: ReactNode = null;
  try { node = drawVis(v, x); } catch (e) {
    node = <div style={{ padding: 14, fontSize: 15, color: th.text.secondary }}>This diagram couldn't be drawn. The text below still covers the idea.</div>;
  }
  const inter = isInteractive(v);
  const animated = v.t === "anim" && !inter;
  return (
    <div style={{ borderRadius: 22, padding: "14px 12px 10px", background: `linear-gradient(160deg, ${s.g[0]}${dk ? "26" : "17"}, ${s.g[1]}${dk ? "1A" : "0F"})`, border: `1px solid ${s.c}${dk ? "55" : "38"}` }}>
      <div key={x.id}>{node}</div>
      {!inter ? (
        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, marginTop: 8 }}>
          {animated && rm ? <span style={{ fontSize: 12, color: th.text.tertiary, marginRight: "auto" }}>Motion reduced: showing the final frame</span> : null}
          <button className="sp-tap" onClick={() => { setPlay((p) => p + 1); setSt(0); }} aria-label="Replay animation" style={{ font: "inherit", fontSize: 13, fontWeight: 700, minHeight: 36, padding: "0 12px", borderRadius: 999, border: `1px solid ${s.c}55`, background: th.bg.base, color: th.text.primary, display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <Icon d={IC.replay} color={s.c} size={15} w={2.2} />Replay
          </button>
        </div>
      ) : null}
    </div>
  );
}

// ---------- Contrast helpers ----------
function lum(col: string): number {
  if (!/^#[0-9a-fA-F]{6}$/.test(col)) return 0.3;
  const c = [1, 3, 5].map((i) => { const v = parseInt(col.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
/** Text color that reads on a solid fill of `col`. */
const ink = (col: string) => (lum(col) > 0.42 ? "#1F1300" : "#FFFFFF");
/** A version of `col` dark or light enough to use as text on the page background. */
const tc = (x: Ctx, col: string) => (x.dk ? mixHex(col, "#FFFFFF", 0.22) : lum(col) > 0.25 ? mixHex(col, "#000000", 0.38) : col);
const BRAND: [string, string] = ["#5B5BF7", "#D946EF"];

// ---------- Celebration ----------
function Burst({ n = 22, seed = 1 }: { n?: number; seed?: number }) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: "40%", width: 0, height: 0, pointerEvents: "none", zIndex: 3 }}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + seed;
        const d = 70 + ((i * 37 + seed * 13) % 60);
        return <span key={i} className="sp-cf" style={{ left: 0, top: 0, background: CONF[i % CONF.length], ["--dx" as string]: `${Math.round(Math.cos(a) * d)}px`, ["--dy" as string]: `${Math.round(Math.sin(a) * d + 40)}px`, ["--r" as string]: `${(i % 2 ? 1 : -1) * (180 + i * 20)}deg`, animationDelay: `${(i % 5) * 25}ms`, borderRadius: i % 3 === 0 ? 6 : 2 } as CSSProperties} />;
      })}
    </div>
  );
}

function QuizView({ Qn, qid, s, last, onNext }: { Qn: Q; qid: string; s: Subject; last: boolean; onNext: (ok: boolean) => void }) {
  const th = useGrokTheme();
  const [pick, setPick] = useState<number | null>(null);
  const [txt, setTxt] = useState("");
  const [sub, setSub] = useState(false);
  const [seq, setSeq] = useState<number[]>([]);
  const sent = useRef(false);
  const c = s.c;
  const order = useMemo(() => (Qn.t === "order" ? shuffled(Qn.o.length, qid) : []), [Qn, qid]);
  const answered = Qn.t === "mc" ? pick !== null : sub;
  const ok = Qn.t === "mc" ? pick === Qn.a : Qn.t === "fill" ? Qn.acc.map(norm).includes(norm(txt)) : seq.length === Qn.o.length && seq.every((v, i) => v === i);
  const dk = th.kind === "dark";
  const goodBg = dk ? "rgba(18,183,106,.18)" : "#E7F8EF", badBg = dk ? "rgba(240,68,56,.18)" : "#FDECEB";
  const opt = (state: "idle" | "right" | "wrong" | "dim"): CSSProperties => ({
    font: "inherit", color: th.text.primary, width: "100%", textAlign: "left", minHeight: 58, padding: "12px 14px", borderRadius: 18, display: "flex", gap: 12, alignItems: "center", cursor: answered ? "default" : "pointer",
    border: `2px solid ${state === "right" ? GOOD : state === "wrong" ? BAD : th.border.default}`,
    background: state === "right" ? goodBg : state === "wrong" ? badBg : th.bg.base, opacity: state === "dim" ? 0.5 : 1,
    boxShadow: state === "idle" ? `0 1px 0 ${th.border.subtle}` : "none",
    animation: state === "wrong" ? "spShake .45s ease both" : state === "right" ? "spPop .4s ease both" : undefined,
  });
  const big = (disabled = false): CSSProperties => ({ font: "inherit", fontSize: 17, fontWeight: 700, minHeight: 54, width: "100%", borderRadius: 16, border: "none", cursor: disabled ? "default" : "pointer", background: disabled ? th.fill.secondary : grad(s.g), color: disabled ? th.text.tertiary : s.on, textShadow: disabled || s.on !== "#FFFFFF" ? undefined : "0 1px 2px rgba(0,0,0,.2)", boxShadow: disabled ? "none" : `0 6px 16px ${s.c}40` });
  const kind = Qn.t === "mc" ? "Choose one" : Qn.t === "fill" ? "Fill in the blank" : "Tap the steps in order";
  const advance = () => { if (sent.current) return; sent.current = true; onNext(ok); };
  return (
    <div className="sp-f" style={{ position: "relative" }}>
      {answered && ok ? <Burst seed={qid.length} /> : null}
      <div style={{ display: "inline-block", fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: s.on, background: grad(s.g), padding: "5px 11px", borderRadius: 999 }}>{kind}</div>
      <div style={{ fontSize: 23, lineHeight: "32px", fontWeight: 750, letterSpacing: "-0.01em", margin: "14px 0 20px", overflowWrap: "break-word" }}>{mx(Qn.q)}</div>
      {Qn.t === "mc" ? (
        <div style={{ display: "grid", gap: 10 }}>
          {Qn.o.map((o, oi) => {
            const st = !answered ? "idle" : oi === Qn.a ? "right" : oi === pick ? "wrong" : "dim";
            return (
              <button key={oi} className="sp-tap" disabled={answered} onClick={() => setPick(oi)} style={opt(st)}>
                <span style={{ flex: "0 0 auto", width: 30, height: 30, borderRadius: 15, background: st === "right" ? GOOD : st === "wrong" ? BAD : tint({} as Ctx, c, dk ? 0.3 : 0.14), color: st === "right" || st === "wrong" ? "#fff" : th.text.primary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13.5, fontWeight: 800 }}>{st === "right" ? "✓" : st === "wrong" ? "✕" : "ABCD"[oi]}</span>
                <span style={{ fontSize: 17, lineHeight: "25px", minWidth: 0, overflowWrap: "break-word" }}>{mx(o)}</span>
              </button>
            );
          })}
        </div>
      ) : Qn.t === "fill" ? (
        <div>
          <input value={txt} disabled={sub} placeholder="Type your answer" aria-label="Your answer" onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && txt.trim()) setSub(true); }}
            style={{ font: "inherit", fontSize: 20, width: "100%", minHeight: 58, padding: "12px 16px", borderRadius: 16, border: `2px solid ${sub ? (ok ? GOOD : BAD) : c}`, background: sub ? (ok ? goodBg : badBg) : th.bg.base, color: th.text.primary, outline: "none", animation: sub && !ok ? "spShake .45s ease both" : undefined }} />
          {!sub ? <button className="sp-tap" disabled={!txt.trim()} onClick={() => setSub(true)} style={{ ...big(!txt.trim()), marginTop: 12 }}>Check</button> : null}
        </div>
      ) : (
        <div>
          <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
            {Qn.o.map((_, slot) => {
              const v = seq[slot];
              const filled = v !== undefined;
              const right = sub && filled && v === slot;
              const wrong = sub && filled && v !== slot;
              return (
                <button key={slot} className="sp-tap" disabled={sub || !filled} onClick={() => setSeq(seq.filter((_, k) => k !== slot))} style={{ ...opt(right ? "right" : wrong ? "wrong" : "idle"), border: `2px ${filled ? "solid" : "dashed"} ${right ? GOOD : wrong ? BAD : th.border.default}`, minHeight: 52, cursor: filled && !sub ? "pointer" : "default", animation: undefined }}>
                  <span style={{ flex: "0 0 auto", width: 28, height: 28, borderRadius: 14, background: filled ? grad(s.g) : th.fill.secondary, color: filled ? s.on : th.text.tertiary, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800 }}>{slot + 1}</span>
                  <span style={{ fontSize: 16, minWidth: 0, overflowWrap: "break-word", color: filled ? th.text.primary : th.text.tertiary }}>{filled ? mx(Qn.o[v]) : "Tap an option below"}</span>
                </button>
              );
            })}
          </div>
          {!sub ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {order.filter((i) => !seq.includes(i)).map((i) => (
                <button key={i} className="sp-tap" onClick={() => setSeq([...seq, i])} style={{ font: "inherit", fontSize: 15.5, minHeight: 48, padding: "10px 16px", borderRadius: 999, border: `2px solid ${c}`, background: `${c}${dk ? "2E" : "14"}`, color: th.text.primary, cursor: "pointer", maxWidth: "100%", textAlign: "left", overflowWrap: "break-word" }}>{mx(Qn.o[i])}</button>
              ))}
            </div>
          ) : null}
          {!sub ? <button className="sp-tap" disabled={seq.length !== Qn.o.length} onClick={() => setSub(true)} style={{ ...big(seq.length !== Qn.o.length), marginTop: 14 }}>Check order</button> : null}
        </div>
      )}
      {answered ? (
        <div className="sp-f" style={{ marginTop: 18, padding: 16, borderRadius: 18, background: ok ? goodBg : badBg, border: `1.5px solid ${ok ? GOOD : BAD}55` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ ...A("spPop", 0, 0.45), width: 34, height: 34, borderRadius: 17, background: ok ? GOOD : BAD, display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto" }}><Icon d={ok ? IC.check : IC.close} color="#fff" size={18} w={2.8} /></span>
            <span style={{ fontWeight: 800, fontSize: 18, color: ok ? (dk ? "#4ADE80" : "#067647") : (dk ? "#FB7185" : "#B42318") }}>{ok ? ["Correct!", "Nailed it!", "Exactly right!"][qid.length % 3] : "Not quite"}</span>
          </div>
          {!ok && Qn.t !== "mc" ? <div style={{ fontSize: 15.5, marginTop: 8, color: th.text.primary }}>Answer: <b>{mx(answerOf(Qn))}</b></div> : null}
          <div style={{ fontSize: 15.5, lineHeight: "23px", marginTop: 6, color: th.text.secondary }}>{mx(Qn.w)}</div>
          <button className="sp-tap" onClick={advance} style={{ ...big(), marginTop: 14 }}>{last ? "See results" : "Continue"}</button>
        </div>
      ) : null}
    </div>
  );
}

const NOOP = { next: () => {}, prev: () => {} };

function Ring({ pct, size, stroke, g, track, id, children }: { pct: number; size: number; stroke: number; g: [string, string]; track: string; id: string; children?: ReactNode }) {
  const R = (size - stroke) / 2, L = 2 * Math.PI * R;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block", flex: "0 0 auto" }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={g[0]} /><stop offset="1" stopColor={g[1]} /></linearGradient></defs>
      <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke={track} strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - Math.max(0, Math.min(1, pct)))} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: "stroke-dashoffset .8s ease" }} />
      {children}
    </svg>
  );
}

export default function App() {
  const th = useGrokTheme();
  const [prog, setProg] = useState<Prog>(seed);
  const [loaded, setLoaded] = useState(false);
  const [persist, setPersist] = useState<boolean | null>(null);
  const [rm, setRm] = useState(false);
  const [scr, setScr] = useState<Screen>({ k: "home" });
  const [who, setWho] = useState<"antua" | "lyla">("antua");
  const [lyla, setLyla] = useState<LylaProg>(lylaSeed);
  useEffect(() => {
    setLyla(readLyla());
    try { if (lsGet(WHO_KEY) === "lyla") setWho("lyla"); } catch (e) { /* ignore */ }
  }, []);
  const pickWho = (w: "antua" | "lyla") => { setWho(w); lsSet(WHO_KEY, w); try { window.scrollTo(0, 0); } catch (e) { /* ignore */ } };
  const [qi, setQi] = useState(0);
  const [fq, setFq] = useState<string[]>([]);
  const [ff, setFf] = useState(false);
  const [fn, setFn] = useState(0);
  const [res, setRes] = useState<Res[]>([]);
  const [runId, setRunId] = useState(0);
  const sw = useRef<{ x: number; y: number; t: number } | null>(null);
  const lastNav = useRef(0);
  const navRef = useRef(NOOP);

  useEffect(() => {
    setProg(readSaved());
    setPersist(lsProbe());
    setLoaded(true);
    try { setRm(!!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)); } catch (e) { /* ignore */ }
  }, []);
  useEffect(() => {
    if (!loaded) return;
    lsSet(KEY, JSON.stringify(prog));
  }, [prog, loaded]);
  useEffect(() => {
    const onKey = (e: { key: string; target: EventTarget | null }) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowRight") navRef.current.next();
      else if (e.key === "ArrowLeft") navRef.current.prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const sk = scr.k === "unit" ? `u-${scr.u}-${scr.i}` : scr.k === "quiz" ? `q-${runId}-${qi}` : scr.k === "subject" ? `s-${scr.s}` : scr.k;
  useEffect(() => { try { window.scrollTo(0, 0); } catch (e) { /* ignore */ } }, [sk]);

  const nowMs = Date.now();
  const today = dayKey(new Date());
  navRef.current = NOOP;
  const dk = th.kind === "dark";
  const H = dk ? HL_DARK : HL_LIGHT;

  const go = (s: Screen) => setScr(s);
  const startQuiz = (mode: "unit" | "review", items: Item[], u?: string) => {
    if (!items.length) { go({ k: "home" }); return; }
    setQi(0); setRes([]); setRunId((n) => n + 1);
    go({ k: "quiz", mode, items, u });
  };

  const dueUnits = Object.keys(prog.done).filter((id) => UM[id] && UM[id].u.quiz && UM[id].u.quiz!.length > 0 && (prog.due[id] ?? 0) <= nowMs);
  const flashDue = Object.keys(FLASH).filter((id) => prog.done[FLASH[id][0]] && ((prog.fd ?? {})[id] ?? 0) <= nowMs);
  const flashAll = Object.keys(FLASH).filter((id) => prog.done[FLASH[id][0]]);
  const rateFlash = (id: string, ok: boolean) => {
    const t = Date.now();
    setProg((p) => {
      const fb = { ...(p.fb ?? {}) }, fd = { ...(p.fd ?? {}) };
      const b = ok ? Math.min(((p.fb ?? {})[id] ?? -1) + 1, INT.length - 1) : 0;
      fb[id] = b; fd[id] = ok ? t + INT[b] * DAY : t;
      return { ...p, fb, fd };
    });
    setFf(false); setFn((n) => n + 1);
    setFq((q) => { const r = q.filter((z) => z !== id); return ok ? r : [...r, id]; });
  };
  const missedIds = Object.keys(prog.missed).filter((id) => !!getQ(parseQid(id)));
  const buildReview = (cap: number): Item[] => {
    const items: Item[] = [...missedIds].sort((a, b) => prog.missed[a] - prog.missed[b]).map(parseQid);
    const have = new Set(items.map(qidOf));
    dueUnits.forEach((id) => {
      const qs = UM[id].u.quiz ?? [];
      const b = prog.box[id] ?? 0;
      let added = 0;
      for (let k = 0; k < qs.length && added < 2; k++) {
        const it = { u: id, q: (b * 2 + k) % qs.length };
        if (!have.has(qidOf(it))) { items.push(it); have.add(qidOf(it)); added++; }
      }
    });
    if (!items.length) {
      Object.keys(prog.done).filter((id) => UM[id] && UM[id].u.quiz && UM[id].u.quiz!.length > 0).forEach((id, j) => { const qs = UM[id].u.quiz ?? []; items.push({ u: id, q: (j + new Date().getDate()) % qs.length }); });
    }
    return items.slice(0, cap);
  };
  const nextLesson = (): string | undefined => {
    if (prog.les === today && prog.lesId && UM[prog.lesId]) return prog.lesId;
    const f = FOCUS.find(([id]) => !prog.done[id]);
    if (f) return f[0];
    const ranked = [...SUBJECTS].sort((a, b) => a.units.filter((u) => prog.done[u.id]).length - b.units.filter((u) => prog.done[u.id]).length);
    for (const s of ranked) { const u = s.units.find((x) => x.cards && !prog.done[x.id]); if (u) return u.id; }
    return undefined;
  };

  const finish = (mode: "unit" | "review", all: Res[], u?: string) => {
    const t = Date.now();
    const day = dayKey(new Date());
    setProg((p) => {
      const n: Prog = { ...p, done: { ...p.done }, score: { ...p.score }, missed: { ...p.missed }, box: { ...p.box }, due: { ...p.due }, days: p.days.includes(day) ? p.days : [...p.days, day].slice(-120) };
      all.forEach((r) => { const id = qidOf(r); if (r.ok) delete n.missed[id]; else n.missed[id] = t; });
      if (mode === "unit" && u && UM[u]) {
        const ok = all.filter((r) => r.ok).length;
        n.done[u] = true;
        n.score[u] = [ok, all.length];
        n.box[u] = ok === all.length ? 1 : 0;
        n.due[u] = t + INT[n.box[u]] * DAY;
        if (n.les !== day) { n.les = day; n.lesId = u; }
      } else {
        n.rev = day;
        Array.from(new Set(all.map((r) => r.u))).filter((id) => n.done[id]).forEach((id) => {
          const allOk = all.filter((r) => r.u === id).every((r) => r.ok);
          const b = allOk ? Math.min((n.box[id] ?? 0) + 1, INT.length - 1) : 0;
          n.box[id] = b;
          n.due[id] = t + INT[b] * DAY;
        });
      }
      return n;
    });
    go({ k: "result", mode, u, res: all });
  };

  const font = th.font.family;
  const ink1 = th.text.primary, ink2 = th.text.secondary, ink3 = th.text.tertiary;
  const rootVars: CSSProperties = {
    ["--h1" as string]: H[0], ["--h2" as string]: H[1], ["--h3" as string]: H[2], ["--h4" as string]: H[3], ["--h5" as string]: H[4], ["--h6" as string]: H[5],
    ["--h1b" as string]: `${H[0]}${dk ? "2E" : "1C"}`, ["--h2b" as string]: `${H[1]}${dk ? "2E" : "1C"}`, ["--h3b" as string]: `${H[2]}${dk ? "2E" : "1C"}`,
    ["--h4b" as string]: `${H[3]}${dk ? "2E" : "1C"}`, ["--h5b" as string]: `${H[4]}${dk ? "2E" : "1C"}`, ["--h6b" as string]: `${H[5]}${dk ? "2E" : "1C"}`,
    ["--hn" as string]: dk ? "rgba(250,204,21,.30)" : "#FEF08A", ["--hnr" as string]: dk ? "rgba(250,204,21,.45)" : "rgba(234,179,8,.45)", ["--focus" as string]: th.border.focus,
  } as CSSProperties;
  const wrap: CSSProperties = { ...rootVars, fontFamily: font, color: ink1, background: th.bg.base, minHeight: "100dvh", boxSizing: "border-box", padding: "calc(14px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right)) calc(56px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left))" };
  const inner: CSSProperties = { maxWidth: 660, margin: "0 auto" };
  const eyebrow: CSSProperties = { fontSize: 12, lineHeight: "16px", color: ink3, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 800 };
  const card: CSSProperties = { border: `1px solid ${th.border.default}`, borderRadius: 22, padding: 18, background: th.bg.base, boxShadow: dk ? "none" : "0 1px 2px rgba(16,24,40,.04), 0 4px 14px rgba(16,24,40,.05)" };
  const press: CSSProperties = { ...card, font: "inherit", color: "inherit", textAlign: "left", cursor: "pointer", width: "100%", display: "block" };
  const big = (g: [string, string] | null, disabled = false, on = "#FFFFFF"): CSSProperties => ({ font: "inherit", fontSize: 17, fontWeight: 750, minHeight: 54, flex: 1, borderRadius: 16, border: g && !disabled ? "none" : `1.5px solid ${th.border.default}`, cursor: disabled ? "default" : "pointer", background: g && !disabled ? grad(g) : disabled ? th.fill.secondary : th.bg.base, color: g && !disabled ? on : disabled ? ink3 : ink1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "0 16px", textShadow: g && !disabled && on === "#FFFFFF" ? "0 1px 2px rgba(0,0,0,.18)" : undefined, boxShadow: g && !disabled ? `0 6px 18px ${g[0]}44` : "none" });
  const bar = (pct: number, g: [string, string], h = 8) => (
    <div style={{ height: h, borderRadius: 999, background: th.fill.secondary, overflow: "hidden" }}>
      <div style={{ width: `${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%`, height: "100%", background: grad(g, 90), borderRadius: 999, transition: "width .6s ease", minWidth: pct > 0 ? h : 0 }} />
    </div>
  );
  const chip = (text: string, col?: string) => (
    <span style={{ display: "inline-flex", alignItems: "center", fontSize: 12.5, fontWeight: 700, padding: "4px 10px", borderRadius: 999, background: col ? `${col}${dk ? "33" : "1F"}` : th.fill.secondary, color: col ? (dk ? mixHex(col, "#FFFFFF", 0.3) : lum(col) > 0.25 ? mixHex(col, "#000000", 0.4) : col) : ink1, whiteSpace: "nowrap" }}>{text}</span>
  );
  const iconBtn = (d: string, onClick: () => void, label: string) => (
    <button aria-label={label} className="sp-tap" onClick={onClick} style={{ width: 44, height: 44, borderRadius: 22, border: `1px solid ${th.border.default}`, background: th.bg.base, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flex: "0 0 auto" }}><Icon d={d} color={ink1} /></button>
  );
  const badge = (s: Subject, size = 44) => (
    <span style={{ width: size, height: size, borderRadius: size / 2.8, background: grad(s.g), display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto", boxShadow: `0 4px 12px ${s.c}44` }}><Icon d={s.icon} color={s.on} size={size * 0.52} w={2.1} /></span>
  );
  const fullUnits = (s: Subject) => s.units.filter((u) => u.cards);
  const footer = persist === null ? null : <div style={{ fontSize: 12.5, color: ink3, marginTop: 32, textAlign: "center" }}>{persist ? "Progress saves on this device." : "This viewer doesn't allow saving, so progress resets when the page reloads."}</div>;
  const homeBtn = (
    <div style={inner}>
      <div style={{ fontSize: 17, color: ink2, margin: "40px 0 16px" }}>That page isn't available.</div>
      <div style={{ display: "flex" }}><button className="sp-tap" onClick={() => go({ k: "home" })} style={big(BRAND)}>Back to home</button></div>
    </div>
  );
  const streakPill = (streak: number) => (
    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 999, background: streak ? grad(FLAME) : th.fill.secondary, color: streak ? "#fff" : ink1, boxShadow: streak ? "0 4px 14px rgba(255,90,30,.35)" : "none" }}>
      <span style={{ display: "flex", animation: streak ? "spBounce 1.2s ease 2" : undefined }}><Icon d={IC.flame} color={streak ? "#fff" : ink3} size={18} w={2.2} /></span>
      <span style={{ fontWeight: 800, fontSize: 15 }}>{streak}</span>
      <span style={{ fontSize: 13, fontWeight: 600, opacity: 0.9 }}>day streak</span>
    </div>
  );

  let body: ReactNode = null;

  if (!loaded) {
    body = null;
  } else if (scr.k === "home") {
    const streak = streakOf(prog.days);
    const revItems = buildReview(5);
    const revDone = prog.rev === today;
    const lesId = nextLesson();
    const lesMeta = lesId ? UM[lesId] : undefined;
    const lesDone = prog.les === today;
    const doneCount = (revDone ? 1 : 0) + (lesDone ? 1 : 0);
    const hr = new Date().getHours();
    const greet = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
    const week = Array.from({ length: 7 }, (_, k) => shiftDay(new Date(), k - 6));
    const row = (icon: string, title: string, detail: string, done: boolean, g: [string, string], onClick: (() => void) | null) => (
      <button className="sp-tap" disabled={!onClick} onClick={() => { if (onClick) onClick(); }} style={{ font: "inherit", color: "inherit", width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 14, minHeight: 70, padding: "12px 14px", borderRadius: 18, border: `1px solid ${done ? `${g[0]}55` : th.border.default}`, background: done ? `${g[0]}${dk ? "22" : "12"}` : th.bg.base, cursor: onClick ? "pointer" : "default" }}>
        <span style={{ width: 44, height: 44, borderRadius: 15, background: grad(g), display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto", opacity: onClick || done ? 1 : 0.5 }}><Icon d={done ? IC.check : icon} color="#fff" w={2.3} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontWeight: 750, fontSize: 16.5 }}>{title}</span>
          <span style={{ display: "block", fontSize: 14, color: ink2, marginTop: 2 }}>{detail}</span>
        </span>
        {onClick ? <Icon d={IC.right} color={ink3} size={18} /> : null}
      </button>
    );
    const ls = lesMeta ? lesMeta.s : SUBJECTS[0];
    body = (
      <div style={inner} className="sp-f">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={eyebrow}>{new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</div>
            <div style={{ fontSize: 30, lineHeight: "36px", fontWeight: 800, letterSpacing: "-0.02em", marginTop: 6 }}>{greet}, <span style={{ background: grad(BRAND, 90), WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Antua</span></div>
          </div>
          {streakPill(streak)}
        </div>
        <WhoToggle who="antua" onPick={pickWho} />
        <div style={{ display: "flex", gap: 6, marginTop: 16 }}>
          {week.map((d, j) => {
            const k = dayKey(d); const on = prog.days.includes(k); const isT = k === today;
            return (
              <div key={k} style={{ flex: 1, textAlign: "center", minWidth: 0 }}>
                <div style={{ fontSize: 11, color: isT ? ink1 : ink3, fontWeight: 800 }}>{d.toLocaleDateString(undefined, { weekday: "narrow" })}</div>
                <div style={{ ...AP(j * 50, 0.4), height: 32, marginTop: 4, borderRadius: 11, background: on ? grad(FLAME) : th.fill.secondary, border: isT ? `2px solid ${on ? "#FF9F0A" : ink3}` : "2px solid transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>{on ? <Icon d={IC.flame} color="#fff" size={15} w={2.2} /> : null}</div>
              </div>
            );
          })}
        </div>

        {lesMeta ? (
          <div style={{ ...A("spIn", 80, 0.5), position: "relative", overflow: "hidden", marginTop: 20, borderRadius: 26, padding: 20, background: grad(ls.g), color: ls.on, boxShadow: `0 12px 30px ${ls.c}55` }}>
            <svg viewBox="0 0 200 200" width="190" height="190" style={{ position: "absolute", right: -50, top: -50, opacity: 0.18 }} aria-hidden="true"><circle cx="100" cy="100" r="90" fill="none" stroke={ls.on} strokeWidth="14" /><circle cx="100" cy="100" r="52" fill="none" stroke={ls.on} strokeWidth="10" /></svg>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0.92 }}><Icon d={ls.icon} color={ls.on} size={16} w={2.2} />{lesDone ? "Today's lesson · done" : "Up next"} · {ls.name}</div>
            <div style={{ fontSize: 26, lineHeight: "32px", fontWeight: 800, letterSpacing: "-0.02em", marginTop: 8, position: "relative" }}>{lesMeta.u.title}</div>
            <div style={{ fontSize: 15, marginTop: 4, opacity: 0.92, position: "relative" }}>{lesMeta.u.sub}{lesMeta.u.cards ? ` · ${lesMeta.u.cards.length} cards · ${lesMeta.u.quiz?.length ?? 0} questions` : ""}</div>
            <button className="sp-tap" onClick={() => go(lesDone ? { k: "subject", s: ls.id } : { k: "unit", u: lesMeta.u.id, i: 0, d: 1 })} style={{ position: "relative", font: "inherit", marginTop: 16, minHeight: 50, padding: "0 20px", borderRadius: 16, border: "none", background: dk ? "rgba(0,0,0,.28)" : "#fff", color: dk ? "#fff" : mixHex(ls.c, "#000000", 0.25), fontWeight: 800, fontSize: 16.5, display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,.15)" }}>{lesDone ? "Explore the course" : "Start lesson"}<Icon d={IC.right} color={dk ? "#fff" : mixHex(ls.c, "#000000", 0.25)} size={18} w={2.4} /></button>
          </div>
        ) : null}

        <div style={{ ...card, ...A("spIn", 160, 0.5), marginTop: 16, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12, padding: "0 2px" }}>
            <Ring pct={doneCount / 2} size={54} stroke={7} g={doneCount === 2 ? [GOOD, "#0BA360"] : BRAND} track={th.fill.secondary} id="today-ring">
              <text x="27" y="32" textAnchor="middle" fontSize="14" fontWeight="800" fill={ink1} fontFamily={font}>{doneCount}/2</text>
            </Ring>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 20, fontWeight: 800 }}>Today</div>
              <div style={{ fontSize: 13.5, color: ink2 }}>{doneCount === 2 ? "All done. Your streak is safe 🔥" : "One review set + one new lesson keeps your streak going"}</div>
            </div>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {row(IC.review, "Review set", revDone ? "Done for today" : revItems.length ? `${revItems.length} question${revItems.length === 1 ? "" : "s"} · ${missedIds.length ? "includes ones you missed" : "keep older units fresh"}` : "Unlocks after your first lesson", revDone, ["#06B6D4", "#3B82F6"], revItems.length && !revDone ? () => startQuiz("review", revItems) : null)}
            {lesMeta ? row(IC.book, lesDone ? `Learned: ${lesMeta.u.title}` : "New lesson", lesDone ? `${lesMeta.s.name} · done` : `${lesMeta.s.name} · ${lesMeta.u.title}`, lesDone, lesMeta.s.g, lesDone ? null : () => go({ k: "unit", u: lesMeta.u.id, i: 0, d: 1 })) : null}
          </div>
        </div>

        {FOCUS_GROUPS.map(([label, items, sid]) => {
          const S = SUBJECTS.find((x) => x.id === sid) ?? SUBJECTS[0];
          return (
            <div key={label}>
              <div style={{ ...eyebrow, margin: "26px 4px 10px" }}>{label}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {items.map(([id, lab]) => {
                  const sc = prog.score[id];
                  const dn = !!prog.done[id];
                  return (
                    <button key={id} className="sp-tap" onClick={() => go({ k: "unit", u: id, i: 0, d: 1 })} style={{ font: "inherit", color: dn ? S.on : ink1, minHeight: 44, padding: "8px 14px", borderRadius: 999, border: dn ? "none" : `1.5px solid ${S.c}77`, background: dn ? grad(S.g) : `${S.c}${dk ? "1F" : "0F"}`, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 15, fontWeight: 650 }}>
                      {dn ? <Icon d={IC.check} color={S.on} size={16} w={2.6} /> : null}{lab}{sc ? <span style={{ opacity: 0.8, fontSize: 13 }}>{` ${sc[0]}/${sc[1]}`}</span> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div style={{ ...eyebrow, margin: "28px 4px 10px" }}>Subjects</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 290px), 1fr))", gap: 10 }}>
          {SUBJECTS.map((s, j) => {
            const fu = fullUnits(s);
            const dn = fu.filter((u) => prog.done[u.id]).length;
            return (
              <button key={s.id} className="sp-tap" onClick={() => go({ k: "subject", s: s.id })} style={{ ...press, ...A("spIn", 200 + j * 60, 0.45), display: "flex", alignItems: "center", gap: 14, padding: 14, minHeight: 80, borderColor: `${s.c}40` }}>
                {badge(s, 48)}
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                    <span style={{ fontWeight: 750, fontSize: 17 }}>{s.name}</span>
                    <span style={{ fontSize: 13, color: ink2, whiteSpace: "nowrap" }}>{dn}/{fu.length} lessons</span>
                  </span>
                  <span style={{ display: "block", marginTop: 9 }}>{bar(fu.length ? dn / fu.length : 0, s.g)}</span>
                </span>
              </button>
            );
          })}
        </div>
        <button className="sp-tap" onClick={() => go({ k: "review" })} style={{ ...press, marginTop: 10, display: "flex", alignItems: "center", gap: 14, padding: 14, minHeight: 66 }}>
          <span style={{ width: 48, height: 48, borderRadius: 17, background: grad(["#06B6D4", "#3B82F6"]), display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto" }}><Icon d={IC.review} color="#fff" w={2.2} /></span>
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontWeight: 750, fontSize: 17 }}>Review queue</span><span style={{ fontSize: 14, color: ink2 }}>{missedIds.length} missed · {dueUnits.length} unit{dueUnits.length === 1 ? "" : "s"} due</span></span>
          <Icon d={IC.right} color={ink3} size={18} />
        </button>
        <button className="sp-tap" data-flash-home="1" onClick={() => { setFq([]); setFn(0); setFf(false); go({ k: "flash" }); }} style={{ ...press, marginTop: 10, display: "flex", alignItems: "center", gap: 14, padding: 14, minHeight: 66 }}>
          <span style={{ width: 48, height: 48, borderRadius: 17, background: grad(["#8B5CF6", "#EC4899"]), display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto", fontSize: 24 }} aria-hidden="true">🃏</span>
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontWeight: 750, fontSize: 17 }}>Flashcards</span><span style={{ fontSize: 14, color: ink2 }}>{flashAll.length ? `${flashDue.length} due · ${flashAll.length} unlocked` : "Unlock by finishing a Calculus or History lesson"}</span></span>
          <Icon d={IC.right} color={ink3} size={18} />
        </button>
        <Backup th={th} prog={prog} onImport={(p) => setProg(p)} lyla={lyla} onImportLyla={(p) => setLyla(p)} />
        {footer}
      </div>
    );
  } else if (scr.k === "subject") {
    const s = SUBJECTS.find((x) => x.id === scr.s);
    if (!s) {
      body = homeBtn;
    } else {
      const fu = fullUnits(s);
      const nFull = fu.length;
      const dn = fu.filter((u) => prog.done[u.id]).length;
      const tracks: string[] = [];
      s.units.forEach((u) => { const t = u.track ?? ""; if (!tracks.includes(t)) tracks.push(t); });
      let idx = 0;
      body = (
        <div style={inner} className="sp-f">
          {iconBtn(IC.left, () => go({ k: "home" }), "Back")}
          <div style={{ position: "relative", overflow: "hidden", marginTop: 14, borderRadius: 26, padding: 20, background: grad(s.g), color: s.on, boxShadow: `0 12px 30px ${s.c}4D` }}>
            <svg viewBox="0 0 200 200" width="200" height="200" style={{ position: "absolute", right: -60, bottom: -70, opacity: 0.16 }} aria-hidden="true"><path d={s.icon} transform="scale(8.3)" fill="none" stroke={s.on} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <div style={{ display: "flex", alignItems: "center", gap: 14, position: "relative" }}>
              <span style={{ width: 56, height: 56, borderRadius: 20, background: "rgba(255,255,255,.22)", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon d={s.icon} color={s.on} size={30} w={2.1} /></span>
              <div>
                <div style={{ fontSize: 28, lineHeight: "34px", fontWeight: 800, letterSpacing: "-0.02em" }}>{s.name}</div>
                <div style={{ fontSize: 14, opacity: 0.9 }}>{s.units.length} units · {nFull} full lessons · {dn} done</div>
              </div>
            </div>
            <p style={{ fontSize: 15.5, lineHeight: "23px", margin: "14px 0 0", opacity: 0.95, position: "relative" }}>{s.blurb}</p>
            <div style={{ marginTop: 14, height: 8, borderRadius: 999, background: "rgba(255,255,255,.3)", overflow: "hidden", position: "relative" }}><div style={{ width: `${nFull ? Math.round((dn / nFull) * 100) : 0}%`, height: "100%", background: s.on, borderRadius: 999 }} /></div>
          </div>
          {s.id === "calc" ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
              {chip("Solid: power rule", GOOD)}{chip("Solid: definite integrals", GOOD)}{chip("Hint: limits", "#F59E0B")}{chip("Hint: chain rule", "#F59E0B")}{chip("New: parts", s.c)}
            </div>
          ) : null}
          {s.id === "biz" ? BizExtras(s, th, dk, rm, prog, go) : null}
          {tracks.map((t) => (
            <div key={t || "main"}>
              {t ? <div style={{ ...eyebrow, color: tc({ dk, th } as Ctx, s.c), margin: "24px 2px 10px" }}>{t}</div> : <div style={{ height: 22 }} />}
              {s.units.filter((u) => (u.track ?? "") === t).map((u) => {
                const i = idx++;
                const done = !!prog.done[u.id];
                const full = !!u.cards;
                const sc = prog.score[u.id];
                const lastInTrack = s.units.filter((z) => (z.track ?? "") === t).slice(-1)[0] === u;
                return (
                  <div key={u.id} style={{ display: "flex", gap: 14, ...A("spIn", Math.min(i, 12) * 45, 0.4) }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: "0 0 auto", width: 38 }}>
                      <div style={{ width: 38, height: 38, borderRadius: 19, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, background: done ? grad(s.g) : full ? `${s.c}${dk ? "2E" : "1A"}` : th.fill.secondary, color: done ? s.on : full ? ink1 : ink3, border: full && !done ? `2px solid ${s.c}` : "2px solid transparent", boxShadow: done ? `0 3px 10px ${s.c}55` : "none" }}>{done ? <Icon d={IC.check} color={s.on} size={18} w={2.8} /> : i + 1}</div>
                      {!lastInTrack ? <div style={{ width: 3, flex: 1, minHeight: 14, borderRadius: 2, background: full ? `linear-gradient(${s.g[0]}, ${s.g[1]})` : th.border.default, opacity: full ? 0.6 : 1 }} /> : null}
                    </div>
                    <button className="sp-tap" onClick={() => go({ k: "unit", u: u.id, i: 0, d: 1 })} style={{ ...press, padding: "14px 16px", marginBottom: 12, flex: 1, minWidth: 0, opacity: full ? 1 : 0.85, borderColor: full ? `${s.c}40` : th.border.default }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        <span style={{ fontWeight: 750, fontSize: 16.5 }}>{u.title}</span>
                        {sc ? chip(`${sc[0]}/${sc[1]}`, s.c) : u.tag ? chip(u.tag, s.c) : !full ? chip("Outline") : null}
                        {chip(TIER_SHORT[tierOf(u)], TIER_COL[tierOf(u)])}
                      </div>
                      <div style={{ fontSize: 14, color: ink2, marginTop: 3 }}>{full ? `${u.sub} · ${u.cards?.length} cards · ${u.quiz?.length} questions` : u.sub}</div>
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
          {footer}
        </div>
      );
    }
  } else if (scr.k === "unit") {
    const meta = UM[scr.u];
    if (!meta) {
      body = homeBtn;
    } else {
      const { s, u, idx } = meta;
      const cards = u.cards;
      if (!cards || !cards.length) {
        const nxt = s.units[idx + 1];
        const x: Ctx = { c: s.c, g: s.g, th, dk, rm, step: 260, st: 0, setSt: () => {}, H, id: `ol-${u.id}` };
        body = (
          <div style={inner} className="sp-f">
            {iconBtn(IC.left, () => go({ k: "subject", s: s.id }), "Back")}
            <div style={{ ...eyebrow, marginTop: 20 }}>{s.name} · Unit {idx + 1}{u.track ? ` · ${u.track}` : ""} · Outline</div>
            <div style={{ fontSize: 28, lineHeight: "34px", fontWeight: 800, letterSpacing: "-0.02em", margin: "6px 0 6px" }}>{u.title}</div>
            <p style={{ fontSize: 16.5, color: ink2, margin: 0 }}>{u.sub}</p>
            <div style={{ marginTop: 22 }}>{Flow(u.outline ?? [], x)}</div>
            <div style={{ fontSize: 14.5, color: ink2, marginTop: 18 }}>{TIER_NAMES[tierOf(u)]} topic. Ask Tutor to turn this outline into full lesson cards when you get here.</div>
                  {(u.links ?? []).filter(([id]) => UM[id]).length ? (
                    <div style={{ marginTop: 22 }} data-connections="1">
                      <div style={{ ...eyebrow, marginBottom: 8 }}>Connections</div>
                      <div style={{ display: "grid", gap: 8 }}>
                        {(u.links ?? []).filter(([id]) => UM[id]).map(([id, why]) => { const m = UM[id]; return (
                          <button key={id} className="sp-tap" data-link={id} onClick={() => go({ k: "unit", u: id, i: 0, d: 1 })} style={{ ...press, padding: "12px 14px", display: "flex", gap: 12, alignItems: "center", borderColor: `${m.s.c}55` }}>
                            {badge(m.s, 34)}
                            <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontWeight: 750, fontSize: 15.5 }}>{m.s.name}: {m.u.title}</span><span style={{ display: "block", fontSize: 14, color: ink2, marginTop: 2, overflowWrap: "break-word" }}>{why}</span></span>
                            <Icon d={IC.right} color={ink3} size={16} />
                          </button>
                        ); })}
                      </div>
                    </div>
                  ) : null}
                  {(u.refs ?? []).length ? (
                    <div style={{ marginTop: 22 }} data-refs="1">
                      <div style={{ ...eyebrow, marginBottom: 8 }}>References</div>
                      <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 6 }}>
                        {(u.refs ?? []).map((r, j) => <li key={j} style={{ display: "flex", gap: 8, fontSize: 14, lineHeight: "21px", color: ink2, overflowWrap: "anywhere" }}><b style={{ color: ink1, flex: "0 0 auto" }}>[{j + 1}]</b><span>{r}</span></li>)}
                      </ol>
                    </div>
                  ) : null}
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button className="sp-tap" onClick={() => go({ k: "subject", s: s.id })} style={big(null)}>Lesson plan</button>
              {nxt ? <button className="sp-tap" onClick={() => go({ k: "unit", u: nxt.id, i: 0, d: 1 })} style={big(s.g, false, s.on)}>Next unit</button> : null}
            </div>
          </div>
        );
      } else {
        const n = cards.length + 1;
        const i = Math.max(0, Math.min(scr.i, n - 1));
        const isSum = i === cards.length;
        const cd = isSum ? undefined : cards[i];
        const guard = () => { const t = Date.now(); if (t - lastNav.current < 250) return false; lastNav.current = t; return true; };
        const next = () => {
          if (!guard()) return;
          if (isSum) startQuiz("unit", (u.quiz ?? []).map((_, k) => ({ u: u.id, q: k })), u.id);
          else go({ k: "unit", u: u.id, i: i + 1, d: 1 });
        };
        const prev = () => { if (i > 0 && guard()) go({ k: "unit", u: u.id, i: i - 1, d: -1 }); };
        navRef.current = { next, prev };
        const onDown = (e: PointerEvent<HTMLDivElement>) => {
          const pt = (e.nativeEvent as unknown as { pointerType?: string }).pointerType;
          const el = e.target as HTMLElement;
          if (pt === "mouse" || (el && el.closest && el.closest("button,input,textarea,a,svg"))) { sw.current = null; return; }
          sw.current = { x: e.clientX, y: e.clientY, t: Date.now() };
        };
        const onUp = (e: PointerEvent<HTMLDivElement>) => {
          const st = sw.current; sw.current = null;
          if (!st) return;
          const dx = e.clientX - st.x, dy = e.clientY - st.y;
          if (Date.now() - st.t < 900 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) { if (dx < 0) next(); else prev(); }
        };
        const onCancel = () => { sw.current = null; };
        body = (
          <div style={{ ...inner, minHeight: 600, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {iconBtn(IC.close, () => go({ k: "subject", s: s.id }), "Close lesson")}
              <div style={{ display: "flex", gap: 4, flex: 1, minWidth: 0 }}>
                {Array.from({ length: n }, (_, j) => <span key={j} style={{ flex: 1, height: 7, borderRadius: 4, background: j <= i ? grad(s.g, 90) : th.fill.secondary, opacity: j < i ? 0.6 : 1, transition: "opacity .3s ease" }} />)}
              </div>
              <span style={{ width: 40, textAlign: "right", fontSize: 13, color: ink3, fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>{i + 1}/{n}</span>
            </div>
            <div key={`${u.id}-${i}`} className={scr.d === 1 ? "sp-r" : "sp-l"} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onCancel} style={{ flex: 1, paddingTop: 18, touchAction: "pan-y" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px 4px 6px", borderRadius: 999, background: grad(s.g), color: s.on, fontSize: 12, fontWeight: 800 }}><Icon d={isSum ? IC.spark : s.icon} color={s.on} size={14} w={2.2} />{s.name}</span>
                <span style={eyebrow}>{isSum ? "Key takeaways" : u.title}</span>
                <span style={{ ...eyebrow, color: TIER_COL[tierOf(u)] }}>{TIER_NAMES[tierOf(u)]}</span>
              </div>
              {cd ? (
                <>
                  <div style={{ fontSize: 29, lineHeight: "35px", fontWeight: 800, letterSpacing: "-0.02em", margin: "10px 0 16px", overflowWrap: "break-word" }}>{cd.h}</div>
                  <Stage key={`${u.id}-${i}`} v={cd.v} s={s} th={th} rm={rm} uid={`${u.id}-${i}`} />
                  <div style={{ fontSize: 18, lineHeight: "29px", margin: "18px 0 0", color: ink1, overflowWrap: "break-word" }}>{mx(cd.b)}</div>
                  <div style={{ ...A("spIn", 500, 0.5), position: "relative", overflow: "hidden", marginTop: 16, padding: "14px 16px 14px 20px", borderRadius: 18, background: `${s.c}${dk ? "24" : "12"}` }}>
                    <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 5, background: `linear-gradient(${s.g[0]}, ${s.g[1]})` }} />
                    <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: tc({ dk, th } as Ctx, s.c) }}><Icon d={IC.spark} color={s.c} size={14} w={2.2} />Key idea</div>
                    <div style={{ fontSize: 17.5, lineHeight: "27px", fontWeight: 650, marginTop: 4, overflowWrap: "break-word" }}>{mx(cd.k)}</div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 29, lineHeight: "35px", fontWeight: 800, letterSpacing: "-0.02em", margin: "10px 0 6px" }}>{u.title}</div>
                  <div style={{ fontSize: 16.5, color: ink2, marginBottom: 18 }}>What to remember from this lesson</div>
                  <div style={{ display: "grid", gap: 10 }}>
                    {cards.map((c, j) => (
                      <div key={j} style={{ ...A("spIn", j * 140, 0.45), display: "flex", gap: 12, alignItems: "flex-start", padding: "14px 16px", borderRadius: 18, background: `${s.c}${dk ? "22" : "10"}`, border: `1px solid ${s.c}30` }}>
                        <span style={{ ...AP(j * 140 + 200), flex: "0 0 auto", width: 28, height: 28, borderRadius: 14, background: grad(s.g), display: "flex", alignItems: "center", justifyContent: "center", marginTop: 1 }}><Icon d={IC.check} color={s.on} size={15} w={2.8} /></span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, color: ink2, fontWeight: 700 }}>{c.h}</div>
                          <div style={{ fontSize: 17, lineHeight: "26px", fontWeight: 650, marginTop: 2, overflowWrap: "break-word" }}>{mx(c.k)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {(u.links ?? []).filter(([id]) => UM[id]).length ? (
                    <div style={{ marginTop: 22 }} data-connections="1">
                      <div style={{ ...eyebrow, marginBottom: 8 }}>Connections</div>
                      <div style={{ display: "grid", gap: 8 }}>
                        {(u.links ?? []).filter(([id]) => UM[id]).map(([id, why]) => { const m = UM[id]; return (
                          <button key={id} className="sp-tap" data-link={id} onClick={() => go({ k: "unit", u: id, i: 0, d: 1 })} style={{ ...press, padding: "12px 14px", display: "flex", gap: 12, alignItems: "center", borderColor: `${m.s.c}55` }}>
                            {badge(m.s, 34)}
                            <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontWeight: 750, fontSize: 15.5 }}>{m.s.name}: {m.u.title}</span><span style={{ display: "block", fontSize: 14, color: ink2, marginTop: 2, overflowWrap: "break-word" }}>{why}</span></span>
                            <Icon d={IC.right} color={ink3} size={16} />
                          </button>
                        ); })}
                      </div>
                    </div>
                  ) : null}
                  {(u.refs ?? []).length ? (
                    <div style={{ marginTop: 22 }} data-refs="1">
                      <div style={{ ...eyebrow, marginBottom: 8 }}>References</div>
                      <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 6 }}>
                        {(u.refs ?? []).map((r, j) => <li key={j} style={{ display: "flex", gap: 8, fontSize: 14, lineHeight: "21px", color: ink2, overflowWrap: "anywhere" }}><b style={{ color: ink1, flex: "0 0 auto" }}>[{j + 1}]</b><span>{r}</span></li>)}
                      </ol>
                    </div>
                  ) : null}
                </>
              )}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
              <button className="sp-tap" disabled={i === 0} onClick={prev} aria-label="Previous card" style={{ ...big(null, i === 0), flex: "0 0 64px" }}><Icon d={IC.left} color={i === 0 ? ink3 : ink1} /></button>
              <button className="sp-tap" onClick={next} style={big(s.g, false, s.on)}>{isSum ? "Start quick check" : "Continue"}<Icon d={IC.right} color={s.on} size={18} w={2.4} /></button>
            </div>
            <div style={{ textAlign: "center", fontSize: 12.5, color: ink3, marginTop: 10 }}>Swipe the card sideways, or use the buttons</div>
          </div>
        );
      }
    }
  } else if (scr.k === "quiz") {
    const items = scr.items;
    const it = items.length ? items[Math.max(0, Math.min(qi, items.length - 1))] : undefined;
    const Qn = it ? getQ(it) : undefined;
    const meta = it ? UM[it.u] : undefined;
    if (!it || !Qn || !meta) {
      body = homeBtn;
    } else {
      const s = meta.s;
      body = (
        <div style={inner}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {iconBtn(IC.close, () => go(scr.mode === "unit" ? { k: "subject", s: s.id } : { k: "home" }), "Quit")}
            <div style={{ flex: 1 }}>{bar(qi / items.length, s.g, 10)}</div>
            <span style={{ width: 44, textAlign: "right", fontSize: 13, color: ink3, fontWeight: 700 }}>{qi + 1}/{items.length}</span>
          </div>
          <div style={{ ...eyebrow, margin: "22px 0 10px" }}>{scr.mode === "unit" ? `${meta.u.title} · Quick check` : `Review · ${s.name}`}</div>
          <QuizView key={`${runId}-${qi}-${qidOf(it)}`} Qn={Qn} qid={qidOf(it)} s={s} last={qi >= items.length - 1} onNext={(ok: boolean) => {
            const all = [...res, { ...it, ok }];
            if (qi >= items.length - 1) finish(scr.mode, all, scr.u);
            else { setRes(all); setQi(qi + 1); }
          }} />
        </div>
      );
    }
  } else if (scr.k === "result") {
    const r = scr.res;
    const ok = r.filter((z) => z.ok).length;
    const miss = r.filter((z) => !z.ok);
    const meta = scr.u ? UM[scr.u] : undefined;
    const g: [string, string] = meta ? meta.s.g : BRAND;
    const nxt = meta ? meta.s.units[meta.idx + 1] : undefined;
    const pct = r.length ? ok / r.length : 0;
    body = (
      <div style={{ ...inner, textAlign: "center", position: "relative" }} className="sp-f">
        {pct >= 0.6 ? <Burst n={30} seed={r.length + ok} /> : null}
        <div style={{ ...eyebrow, marginTop: 12 }}>{scr.mode === "unit" && meta ? `${meta.u.title} · complete` : "Review set · complete"}</div>
        <div style={{ display: "flex", justifyContent: "center", margin: "22px 0 10px", ...AP(100, 0.6) }}>
          <Ring pct={pct} size={150} stroke={14} g={g} track={th.fill.secondary} id="res-ring">
            <text x="75" y="83" textAnchor="middle" fontSize="30" fontWeight="800" fill={ink1} fontFamily={font}>{ok}/{r.length}</text>
          </Ring>
        </div>
        <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em" }}>{pct === 1 ? "Clean sweep! 🎉" : pct >= 0.6 ? "Nice work!" : "Good start"}</div>
        <p style={{ fontSize: 16.5, lineHeight: "24px", color: ink2, margin: "8px auto 0", maxWidth: 460 }}>{miss.length ? `${miss.length} question${miss.length === 1 ? "" : "s"} added to your review queue. They'll come back until you get them right.` : "This unit comes back for review on a widening schedule so it stays fresh."}</p>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 14 }}>{streakPill(streakOf(prog.days))}</div>
        {miss.length ? (
          <div style={{ marginTop: 22, display: "grid", gap: 10, textAlign: "left" }}>
            {miss.map((m, i) => {
              const Qm = getQ(m);
              return Qm ? (
                <div key={i} style={{ ...card, padding: 16, borderLeft: `4px solid ${BAD}` }}>
                  <div style={{ fontWeight: 650, fontSize: 16, overflowWrap: "break-word" }}>{mx(Qm.q)}</div>
                  <div style={{ fontSize: 15, color: ink2, marginTop: 6, overflowWrap: "break-word" }}>Answer: <b style={{ color: ink1 }}>{mx(answerOf(Qm))}</b></div>
                </div>
              ) : null;
            })}
          </div>
        ) : null}
        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          <button className="sp-tap" onClick={() => go({ k: "home" })} style={big(!nxt || scr.mode !== "unit" ? g : null, false, meta ? meta.s.on : "#FFFFFF")}>Home</button>
          {nxt && scr.mode === "unit" && meta ? <button className="sp-tap" onClick={() => go({ k: "unit", u: nxt.id, i: 0, d: 1 })} style={big(g, false, meta.s.on)}>Next unit</button> : null}
        </div>
      </div>
    );
  } else if (scr.k === "flash") {
    const cur = fq.length ? FLASH[fq[0]] : undefined;
    const um = cur ? UM[cur[0]] : undefined;
    const fg: [string, string] = ["#8B5CF6", "#EC4899"];
    const nextF = Object.keys(prog.fd ?? {}).filter((id) => prog.done[FLASH[id]?.[0] ?? ""]).map((id) => (prog.fd ?? {})[id]).filter((t) => t > nowMs).sort((a, b) => a - b)[0];
    body = (
      <div style={inner} className="sp-f">
        {iconBtn(IC.left, () => { setFq([]); setFf(false); go({ k: "home" }); }, "Back")}
        <div style={{ fontSize: 28, lineHeight: "34px", fontWeight: 800, letterSpacing: "-0.02em", marginTop: 18 }}>Flashcards</div>
        <p style={{ fontSize: 16, lineHeight: "24px", color: ink2, margin: "8px 0 0" }}>Cards from every unit you finish. "Got it" pushes a card out 1, 3, 7, 14, then 30 days; "Again" brings it back this session.{nextF && !flashDue.length ? ` Next card due ${fmtDate(nextF)}.` : ""}</p>
        {cur && um ? (
          <div style={{ marginTop: 18 }}>
            <div style={{ fontSize: 13, color: ink3, fontWeight: 700, marginBottom: 8 }}>{um.s.name} · {um.u.title} · {fq.length} left</div>
            <button className="sp-tap" data-fc="1" onClick={() => setFf((v) => !v)} style={{ ...card, font: "inherit", color: "inherit", width: "100%", minHeight: 190, cursor: "pointer", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: 20, border: `2px solid ${ff ? um.s.c : th.border.default}` }}>
              <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: ink3 }}>{ff ? "Answer" : "Prompt"}</span>
              <span style={{ fontSize: ff ? 17 : 20, fontWeight: ff ? 500 : 750, lineHeight: ff ? "26px" : "28px", overflowWrap: "break-word", maxWidth: "100%" }}>{mx(ff ? cur[2] : cur[1])}</span>
              {!ff ? <span style={{ fontSize: 13, color: ink3 }}>Tap to flip</span> : null}
            </button>
            {ff ? (
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <button className="sp-tap" data-fc-again="1" onClick={() => rateFlash(fq[0], false)} style={big(null)}>Again</button>
                <button className="sp-tap" data-fc-ok="1" onClick={() => rateFlash(fq[0], true)} style={big(fg)}>Got it</button>
              </div>
            ) : null}
          </div>
        ) : (
          <div style={{ ...card, marginTop: 18, textAlign: "center", padding: 24 }}>
            <div style={{ fontSize: 40 }}>{flashAll.length ? (fn ? "🎉" : "🃏") : "🌱"}</div>
            <div style={{ fontWeight: 750, fontSize: 17, marginTop: 6 }}>{!flashAll.length ? "No cards unlocked yet" : fn ? `Session done: ${fn} card${fn === 1 ? "" : "s"} reviewed` : `${flashDue.length} card${flashDue.length === 1 ? "" : "s"} due`}</div>
            <div style={{ fontSize: 15, color: ink2, marginTop: 4 }}>{!flashAll.length ? "Finish a Calculus or History lesson and its quick check to unlock its flashcards." : `${flashAll.length} cards unlocked in total.`}</div>
            {flashDue.length ? <div style={{ display: "flex", marginTop: 14 }}><button className="sp-tap" data-fc-start="1" onClick={() => { setFn(0); setFf(false); setFq(flashDue.slice(0, 20)); }} style={big(fg)}>Study {Math.min(20, flashDue.length)} card{flashDue.length === 1 ? "" : "s"}</button></div> : null}
          </div>
        )}
      </div>
    );
  } else if (scr.k === "review") {
    const items = buildReview(10);
    const nextDue = Object.keys(prog.due).filter((id) => prog.done[id]).map((id) => prog.due[id]).filter((t) => t > nowMs).sort((a, b) => a - b)[0];
    const doneIds = Object.keys(prog.done).filter((id) => UM[id]);
    body = (
      <div style={inner} className="sp-f">
        {iconBtn(IC.left, () => go({ k: "home" }), "Back")}
        <div style={{ fontSize: 28, lineHeight: "34px", fontWeight: 800, letterSpacing: "-0.02em", marginTop: 18 }}>Review queue</div>
        <p style={{ fontSize: 16, lineHeight: "24px", color: ink2, margin: "8px 0 0" }}>Missed questions return until you get them right. Finished units come back after 1, 3, 7, 14, then 30 days; a miss resets to 1 day.{nextDue ? ` Next unit review: ${fmtDate(nextDue)}.` : ""}</p>
        {items.length ? <div style={{ display: "flex", marginTop: 18 }}><button className="sp-tap" onClick={() => startQuiz("review", items)} style={big(["#06B6D4", "#3B82F6"])}>Review {items.length} question{items.length === 1 ? "" : "s"}</button></div> : null}
        {!missedIds.length && !doneIds.length ? (
          <div style={{ ...card, marginTop: 22, textAlign: "center", padding: 26 }}>
            <div style={{ fontSize: 40 }}>🌱</div>
            <div style={{ fontWeight: 750, fontSize: 17, marginTop: 6 }}>Nothing to review yet</div>
            <div style={{ fontSize: 15, color: ink2, marginTop: 4 }}>Finish a lesson and its quick check; it'll show up here on a spaced schedule.</div>
          </div>
        ) : null}
        {missedIds.length ? (
          <>
            <div style={{ ...eyebrow, margin: "26px 4px 10px" }}>Missed questions</div>
            <div style={{ display: "grid", gap: 8 }}>
              {missedIds.map((id) => {
                const it = parseQid(id);
                const m = UM[it.u];
                const Qm = getQ(it);
                return Qm && m ? (
                  <div key={id} style={{ ...card, padding: 14, display: "flex", gap: 12, alignItems: "center" }}>
                    {badge(m.s, 36)}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 650, fontSize: 15.5, overflowWrap: "break-word" }}>{mx(Qm.q)}</div>
                      <div style={{ fontSize: 13, color: ink3, marginTop: 2 }}>{m.u.title}{prog.missed[id] === 1 ? " · from your diagnostic" : ""}</div>
                    </div>
                  </div>
                ) : null;
              })}
            </div>
          </>
        ) : null}
        {doneIds.length ? (
          <>
            <div style={{ ...eyebrow, margin: "26px 4px 10px" }}>Unit schedule</div>
            <div style={{ display: "grid", gap: 8 }}>
              {doneIds.map((id) => {
                const m = UM[id];
                const d = prog.due[id] ?? 0;
                return (
                  <div key={id} style={{ ...card, padding: 14, display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{ display: "flex", gap: 10, alignItems: "center", minWidth: 0 }}>{badge(m.s, 32)}<span style={{ fontWeight: 650, fontSize: 15.5 }}>{m.u.title}</span></span>
                    {chip(d <= nowMs ? "Due now" : `Next ${fmtDate(d)}`, d <= nowMs ? m.s.c : undefined)}
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
        {footer}
      </div>
    );
  }

  const showLyla = loaded && who === "lyla";
  return (
    <div className="sp-root" style={showLyla ? { ...wrap, background: dk ? "#1B1024" : "#FFF5FB" } : wrap}>
      <style>{CSS}</style>
      {showLyla ? <LylaSection dark={dk} onExit={() => pickWho("antua")} /> : body}
    </div>
  );

}

// ---------- Home focus groups and subject extras ----------
const FOCUS_GROUPS: [string, [string, string][], string][] = [
  ["Calculus focus · from your diagnostic", FOCUS, "calc"],
  ["Deal prep · Business (MBA)", [["biz-sde", "SDE & add-backs"], ["biz-val", "Valuation"], ["biz-dscr", "DSCR calculator"]], "biz"],
];
const SHORT: Record<string, string> = {
  "biz-fin": "Financials", "biz-sde": "SDE & add-backs", "biz-val": "Valuation", "biz-dscr": "DSCR", "biz-sba": "SBA 7(a)", "biz-dd": "Diligence", "biz-lease": "Lease", "biz-unit": "Unit economics", "biz-ops": "Ops & growth",
  "Financial Accounting": "Financial acct.", "Managerial Accounting": "Managerial acct.", "Corporate Finance": "Corporate finance", "Economics for Managers": "Economics", "Statistics & Data Analysis": "Statistics", "Marketing Management": "Marketing", "Operations & Supply Chain": "Operations", "Organizational Behavior & Leadership": "Leadership", "Strategy": "Strategy", "Negotiation": "Negotiation", "Business Ethics & Law": "Ethics & law", "Entrepreneurship": "Entrepre\u00ADneurship",
  "mba-el-re": "Real estate", "mba-el-pe": "PE & search", "mba-el-dm": "Digital mktg.", "mba-el-ma": "M&A",
};
const GLOSSARY: [string, string][] = [
  ["SDE", "Seller's Discretionary Earnings: pre-tax profit plus one owner's salary and perks, interest, depreciation, and one-time or personal items. The total benefit to one owner-operator."],
  ["EBITDA", "Earnings before interest, taxes, depreciation, and amortization. Assumes a paid manager, so it's lower than SDE."],
  ["Adjusted EBITDA", "EBITDA plus documented one-time or personal expenses."],
  ["Add-back", "An expense added back to earnings because a new owner won't have it (owner perks, a one-time repair). Needs proof."],
  ["DSCR", "Debt service coverage ratio = cash flow available for debt ÷ annual loan payments. SBA's floor is 1.15× on standard 7(a) loans over $350k (1.10× at $350k or less); many lenders want 1.20–1.25×+."],
  ["LOI", "Letter of intent: a mostly non-binding offer (price, structure, contingencies) that opens due diligence. Confidentiality and exclusivity terms are usually binding."],
  ["Seller note", "Part of the price the seller lends you, paid back over time."],
  ["Standby", "A seller note on full standby gets no principal or interest payments for the life of the SBA loan (interest may accrue). Only then can it count toward your equity injection."],
  ["Equity injection", "Your required stake in the deal. Under SBA SOP 50 10 8.1, at least 10% of total project costs for a business acquisition."],
  ["PG", "Personal guarantee: you're personally liable if the business can't repay. SBA requires one from every 20%+ owner."],
  ["FF&E", "Furniture, fixtures & equipment: washers, dryers, carts, change machines, signage."],
  ["Working capital peg", "The agreed level of cash, supplies, and other working capital left in the business at closing; the price adjusts if it's above or below."],
  ["Amortization", "Paying a loan down with equal payments of principal plus interest. Payment = L·r ÷ (1 − (1+r)⁻ⁿ)."],
  ["Multiple", "Price ÷ earnings (SDE or EBITDA). Driven by lease, equipment age, verifiable revenue, and owner dependence."],
  ["QoE", "Quality of earnings report: an accountant's check that the stated earnings are real and repeatable."],
  ["Asset vs stock purchase", "Buying the assets (most small deals; leaves old liabilities behind) vs buying the company itself (inherits its history)."],
  ["Turns per day", "Average uses per washer per day: a key laundromat health metric."],
  ["Capex", "Capital expenditures: spending on long-lived equipment, like replacing dryers."],
];
function BizExtras(s: Subject, th: GrokTheme, dk: boolean, rm: boolean, prog: Prog, go: (s: Screen) => void): ReactNode {
  return <BizPanel s={s} th={th} dk={dk} rm={rm} prog={prog} go={go} />;
}
type MapNode = { id: string; label: string; full: boolean; done: boolean };
function BizPanel({ s, th, dk, rm, prog, go }: { s: Subject; th: GrokTheme; dk: boolean; rm: boolean; prog: Prog; go: (s: Screen) => void }) {
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState<string>("");
  const x: Ctx = { c: s.c, g: s.g, th, dk, rm, step: 260, st: 0, setSt: () => {}, H: dk ? HL_DARK : HL_LIGHT, id: "bizmap" };
  const lanes: [string, string, [string, string], MapNode[]][] = [];
  const add = (key: string, title: string, g: [string, string], n: MapNode) => {
    let ln = lanes.find((l) => l[0] === key);
    if (!ln) { ln = [key, title, g, []]; lanes.push(ln); }
    ln[3].push(n);
  };
  const LG: Record<string, [string, string]> = { A: ["#14B8A6", "#0369A1"], B: ["#0EA5E9", "#7C3AED"], C: ["#F59E0B", "#E11D48"] };
  s.units.forEach((u) => {
    const t = u.track ?? "";
    const k = t.startsWith("Track A") ? "A" : t.startsWith("Track B") ? "B" : "C";
    const title = k === "A" ? "Track A · Buy the business" : k === "B" ? "Track B · MBA core" : "Track C · Electives";
    if (k === "B") {
      const c = u.course ?? u.title;
      if (u.cards) add(k, title, LG[k], { id: u.id, label: SHORT[c] ?? c, full: true, done: !!prog.done[u.id] });
    } else add(k, title, LG[k], { id: u.id, label: SHORT[u.id] ?? u.title, full: !!u.cards, done: !!prog.done[u.id] });
  });
  const full = s.units.filter((u) => u.cards);
  const dn = full.filter((u) => prog.done[u.id]).length;
  const W = 300, RH = 92, cols = 3;
  const cx = (i: number) => { const r = Math.floor(i / cols), c = i % cols; return 50 + (r % 2 ? cols - 1 - c : c) * 100; };
  const cy = (i: number) => Math.floor(i / cols) * RH + 30;
  const pathFor = (n: number) => {
    let d = `M${cx(0)} ${cy(0)}`;
    for (let i = 1; i < n; i++) {
      if (cy(i) === cy(i - 1)) d += ` L${cx(i)} ${cy(i)}`;
      else { const side = cx(i - 1) > 150 ? 1 : -1; d += ` C${cx(i - 1) + side * 52} ${cy(i - 1)}, ${cx(i) + side * 52} ${cy(i)}, ${cx(i)} ${cy(i)}`; }
    }
    return d;
  };
  const q = term.trim().toLowerCase();
  const gl = GLOSSARY.filter(([a, b]) => !q || a.toLowerCase().includes(q) || b.toLowerCase().includes(q));
  const ink1 = th.text.primary, ink2 = th.text.secondary;
  let delay = 0;
  return (
    <div>
      <div style={{ marginTop: 18, borderRadius: 24, padding: "16px 14px 8px", background: dk ? "linear-gradient(160deg,#0B2530,#161433)" : "linear-gradient(160deg,#E6FFFA,#EEF2FF)", border: `1px solid ${s.c}44`, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 40, height: 40, borderRadius: 14, background: grad(s.g), display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto" }}><Icon d={IC.map} color="#fff" size={22} w={2.2} /></span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 19, fontWeight: 800, color: ink1 }}>Your degree map</div>
            <div style={{ fontSize: 13.5, color: ink2 }}>{dn} of {full.length} lessons done · tap any stop</div>
          </div>
        </div>
        {lanes.map(([k, title, g, nodes]) => {
          const rows = Math.ceil(nodes.length / cols), H = rows * RH;
          const id = `bizmap-${k}`;
          const base = delay; delay += 500;
          return (
            <div key={k} style={{ marginTop: 14 }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "5px 12px", borderRadius: 999, background: grad(g), color: "#fff", fontSize: 13, fontWeight: 800, boxShadow: `0 3px 10px ${g[0]}55` }}>{title}</div>
              <div style={{ position: "relative", width: "100%", maxWidth: 460, margin: "6px auto 0", aspectRatio: `${W} / ${H}` }}>
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block" }} aria-hidden="true">
                  <defs><linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={g[0]} /><stop offset="1" stopColor={g[1]} /></linearGradient></defs>
                  <path d={pathFor(nodes.length)} fill="none" stroke={th.border.default} strokeWidth="10" strokeLinecap="round" />
                  <path d={pathFor(nodes.length)} fill="none" stroke={`url(#${id}-g)`} strokeWidth="6" strokeLinecap="round" pathLength={1} className="sp-draw" style={AD(base + 150, 1.6)} />
                </svg>
                {nodes.map((n, i) => {
                  const col = mixHex(g[0], g[1], nodes.length > 1 ? i / (nodes.length - 1) : 0);
                  return (
                    <button key={n.id} className="sp-tap" onClick={() => go({ k: "unit", u: n.id, i: 0, d: 1 })} aria-label={`${n.label}${n.done ? ", done" : n.full ? "" : ", outline"}`}
                      style={{ position: "absolute", left: `${(cx(i) / W) * 100}%`, top: `${(cy(i) / H) * 100}%`, transform: "translate(-50%, -24px)", width: "31%", background: "none", border: "none", padding: 0, font: "inherit", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                      <span style={{ ...AP(base + 200 + i * 90, 0.45), width: 48, height: 48, borderRadius: 24, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 850, background: n.done ? `linear-gradient(135deg, ${GOOD}, #0BA360)` : n.full ? `linear-gradient(135deg, ${col}, ${mixHex(col, "#000000", 0.2)})` : th.bg.base, color: n.full || n.done ? "#fff" : ink2, border: n.full || n.done ? `3px solid ${th.bg.base}` : `2.5px dashed ${col}`, boxShadow: n.full ? `0 4px 12px ${col}66` : "none" }}>
                        {n.done ? <Icon d={IC.check} color="#fff" size={20} w={2.8} /> : i + 1}
                      </span>
                      <span style={{ fontSize: 12, lineHeight: "15px", fontWeight: 700, color: ink1, textAlign: "center", maxWidth: "100%", overflowWrap: "break-word" }}>{n.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", fontSize: 12, color: ink2, margin: "4px 0 8px" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 12, height: 12, borderRadius: 6, background: grad(s.g) }} />full lesson</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 12, height: 12, borderRadius: 6, border: `2px dashed ${s.c}` }} />outline</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 12, height: 12, borderRadius: 6, background: GOOD }} />done</span>
        </div>
        <div style={{ fontSize: 12.5, color: ink2, textAlign: "center", marginBottom: 6 }}>Each core course stop opens its first full unit; the course outline follows it in the list below.</div>
      </div>

      <div style={{ marginTop: 16, borderRadius: 22, padding: 16, border: `1px solid ${th.border.default}`, background: th.bg.base }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <span style={{ width: 36, height: 36, borderRadius: 12, background: grad(["#F59E0B", "#E11D48"]), color: "#fff", fontWeight: 850, fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>Aa</span>
          <div><div style={{ fontSize: 18, fontWeight: 800, color: ink1 }}>Deal glossary</div><div style={{ fontSize: 13, color: ink2 }}>{GLOSSARY.length} terms you'll hear from brokers and lenders</div></div>
        </div>
        <input value={term} onChange={(e) => setTerm(e.currentTarget.value)} placeholder="Search terms (e.g. DSCR)" aria-label="Search glossary" style={{ width: "100%", boxSizing: "border-box", font: "inherit", fontSize: 16, minHeight: 44, padding: "0 14px", borderRadius: 14, border: `1px solid ${th.border.default}`, background: th.fill.secondary, color: ink1, outline: "none" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
          {gl.length === 0 ? <div style={{ fontSize: 14, color: ink2, padding: 8 }}>No match. Try “note” or “EBITDA”.</div> : null}
          {gl.map(([a, b], i) => {
            const o = open === a || !!q;
            const col = mixHex(s.g[0], s.g[1], GLOSSARY.length > 1 ? GLOSSARY.findIndex((z) => z[0] === a) / (GLOSSARY.length - 1) : 0);
            return (
              <button key={a} className="sp-tap" onClick={() => setOpen(open === a ? "" : a)} aria-expanded={o} style={{ textAlign: "left", font: "inherit", cursor: "pointer", borderRadius: 14, padding: "10px 12px", minHeight: 44, border: `1px solid ${o ? col : th.border.default}`, background: o ? tint(x, col, dk ? 0.16 : 0.08) : "transparent", color: ink1, ...A("spIn", Math.min(i, 10) * 30, 0.35) }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontWeight: 800, fontSize: 15.5, color: tc(x, col) }}>{a}</span>
                  <span aria-hidden="true" style={{ color: ink2, fontSize: 18, lineHeight: "18px", transform: o ? "rotate(45deg)" : "none", transition: "transform .2s" }}>+</span>
                </div>
                {o ? <div style={{ fontSize: 14.5, lineHeight: "21px", marginTop: 4, color: ink1 }}>{mx(b)}</div> : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- Backup: export / import progress as JSON ----------
function Backup({ th, prog, onImport, lyla, onImportLyla }: { th: GrokTheme; prog: Prog; onImport: (p: Prog) => void; lyla: LylaProg; onImportLyla: (p: LylaProg) => void }) {
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const btn: CSSProperties = { font: "inherit", fontSize: 15, fontWeight: 700, minHeight: 46, padding: "0 16px", borderRadius: 14, border: `1px solid ${th.border.default}`, background: th.bg.base, color: th.text.primary, cursor: "pointer", flex: "1 1 140px", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 };
  const doExport = async () => {
    try {
      const data = JSON.stringify({ app: "study-path", version: 2, key: KEY, exportedAt: new Date().toISOString(), progress: prog, lyla: { key: LKEY, progress: lyla } }, null, 2);
      const name = `study-path-progress-${dayKey(new Date())}.json`;
      const file = typeof File !== "undefined" ? new File([data], name, { type: "application/json" }) : null;
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      if (file && nav.canShare && nav.canShare({ files: [file] }) && nav.share) {
        try { await nav.share({ files: [file], title: "Study Path progress" }); setMsg("Backup ready. Save it to Files."); return; }
        catch (e) { if ((e as { name?: string }).name === "AbortError") return; }
      }
      const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setMsg("Backup downloaded.");
    } catch (e) { setMsg("Couldn't export on this device."); }
  };
  const doImport = (f: File | undefined) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const raw = JSON.parse(String(r.result)) as { app?: string; progress?: unknown; lyla?: { progress?: unknown } | unknown };
        const obj = raw && typeof raw === "object" ? raw : null;
        const hasAntua = !!obj && "progress" in obj;
        const ly = obj && obj.lyla && typeof obj.lyla === "object" && "progress" in (obj.lyla as object) ? (obj.lyla as { progress?: unknown }).progress : undefined;
        const p = cleanProg(hasAntua ? obj?.progress : raw);
        const n = Object.keys(p.done).length;
        const lp = ly !== undefined ? cleanLyla(ly) : null;
        const ln = lp ? Object.keys(lp.done).length : 0;
        const parts = [hasAntua || !lp ? `Antua: ${n} lesson${n === 1 ? "" : "s"} done` : "", lp ? `Lyla: ${ln} lesson${ln === 1 ? "" : "s"} done` : ""].filter(Boolean).join(" · ");
        if (!window.confirm(`Replace your current progress with this backup (${parts})?`)) return;
        if (hasAntua || !lp) onImport(p);
        if (lp) { onImportLyla(lp); saveLyla(lp); }
        setMsg(`Progress restored (${parts}).`);
      } catch (e) { setMsg("That file isn't a Study Path backup."); }
    };
    r.onerror = () => setMsg("Couldn't read that file.");
    r.readAsText(f);
  };
  return (
    <div style={{ marginTop: 24, borderRadius: 20, padding: 16, border: `1px solid ${th.border.default}`, background: th.bg.subtle }}>
      <div style={{ fontWeight: 800, fontSize: 16, color: th.text.primary }}>Backup</div>
      <div style={{ fontSize: 13.5, color: th.text.secondary, marginTop: 2 }}>Save progress for Antua and Lyla as one file, or restore it on a new phone.</div>
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button className="sp-tap" onClick={doExport} style={btn}>⬆︎ Export progress</button>
        <button className="sp-tap" onClick={() => fileRef.current?.click()} style={btn}>⬇︎ Import progress</button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" aria-label="Choose a backup file" style={{ display: "none" }} onChange={(e) => { doImport(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
      {msg ? <div role="status" style={{ fontSize: 13.5, color: th.text.secondary, marginTop: 10 }}>{msg}</div> : null}
    </div>
  );
}

function WhoToggle({ who, onPick }: { who: "antua" | "lyla"; onPick: (w: "antua" | "lyla") => void }) {
  const seg = (w: "antua" | "lyla", label: string, g: string): CSSProperties => ({
    flex: 1, font: "inherit", fontSize: 16, fontWeight: 800, minHeight: 48, borderRadius: 999, border: "none", cursor: "pointer",
    color: who === w ? "#fff" : "inherit", background: who === w ? g : "transparent", boxShadow: who === w ? "0 4px 14px rgba(0,0,0,.12)" : "none",
    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
  });
  return (
    <div role="tablist" aria-label="Choose learner" style={{ display: "flex", gap: 4, marginTop: 16, padding: 4, borderRadius: 999, border: "1px solid rgba(128,128,128,.25)", background: "rgba(128,128,128,.08)" }}>
      <button role="tab" aria-selected={who === "antua"} className="sp-tap" onClick={() => onPick("antua")} style={seg("antua", "Antua", "linear-gradient(135deg,#5B5BF7,#D946EF)")}>🎓 Antua</button>
      <button role="tab" aria-selected={who === "lyla"} className="sp-tap" onClick={() => onPick("lyla")} style={seg("lyla", "Lyla", "linear-gradient(135deg,#F472B6,#A855F7)")}>👑 Lyla</button>
    </div>
  );
}
