/**
 * Local replacement for the canvas kit: React hooks, light/dark theme tokens
 * driven by prefers-color-scheme, and a few layout primitives.
 */
import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
export { useState, useEffect, useMemo, useRef, useCallback, useReducer, Fragment } from "react";
export type { ReactNode, CSSProperties, PointerEvent, KeyboardEvent } from "react";

export type GrokTheme = {
  kind: "light" | "dark";
  bg: { base: string; subtle: string; elevated: string };
  text: { primary: string; secondary: string; tertiary: string; onPrimary: string; success: string; danger: string; accent: string };
  fill: { primary: string; secondary: string; successSubtle: string; dangerSubtle: string };
  border: { subtle: string; weak: string; default: string; strong: string; focus: string };
  font: { family: string; mono: string };
};
const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
export const LIGHT: GrokTheme = {
  kind: "light",
  bg: { base: "#FFFFFF", subtle: "#F2F2F7", elevated: "#FFFFFF" },
  text: { primary: "#111114", secondary: "#55555C", tertiary: "#8A8A92", onPrimary: "#FFFFFF", success: "#0A7A3E", danger: "#C4271B", accent: "#3A5BD9" },
  fill: { primary: "#111114", secondary: "#EFEFF3", successSubtle: "#E6F6EC", dangerSubtle: "#FDE9E7" },
  border: { subtle: "#F0F0F3", weak: "#E8E8EC", default: "#E0E0E6", strong: "#C4C4CC", focus: "#3A5BD9" },
  font: { family: FONT, mono: MONO },
};
export const DARK: GrokTheme = {
  kind: "dark",
  bg: { base: "#0E0E11", subtle: "#1A1A1F", elevated: "#1F1F25" },
  text: { primary: "#F3F3F6", secondary: "#ABABB4", tertiary: "#7A7A84", onPrimary: "#111114", success: "#4ADE80", danger: "#F87171", accent: "#7C9CFF" },
  fill: { primary: "#F3F3F6", secondary: "#26262C", successSubtle: "#12301E", dangerSubtle: "#3A1715" },
  border: { subtle: "#202026", weak: "#28282E", default: "#303037", strong: "#4A4A53", focus: "#7C9CFF" },
  font: { family: FONT, mono: MONO },
};
const query = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null);
/** Current theme; follows the system appearance live. */
export function useGrokTheme(): GrokTheme {
  const [dark, setDark] = useState(() => !!query()?.matches);
  useEffect(() => {
    const q = query();
    if (!q) return;
    const on = () => setDark(q.matches);
    on();
    if (q.addEventListener) q.addEventListener("change", on); else q.addListener(on);
    return () => { if (q.removeEventListener) q.removeEventListener("change", on); else q.removeListener(on); };
  }, []);
  const th = dark ? DARK : LIGHT;
  useEffect(() => {
    document.documentElement.style.background = th.bg.base;
    document.documentElement.style.colorScheme = th.kind;
    document.body.style.background = th.bg.base;
  }, [th]);
  return th;
}

/** Full-screen page shell that respects the iPhone safe areas. */
export function Page({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <main style={{ minHeight: "100dvh", boxSizing: "border-box", paddingLeft: "env(safe-area-inset-left)", paddingRight: "env(safe-area-inset-right)", ...style }}>{children}</main>;
}
/** A titled block of content. */
export function Section({ title, children, style }: { title?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <section style={{ marginTop: 20, ...style }}>
      {title ? <h2 style={{ fontSize: 13, fontWeight: 800, letterSpacing: ".08em", textTransform: "uppercase", opacity: 0.6, margin: "0 2px 10px" }}>{title}</h2> : null}
      {children}
    </section>
  );
}
/** Centered display math line (Unicode math, no LaTeX). */
export function Equation({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div role="math" style={{ textAlign: "center", fontSize: 18, lineHeight: 1.5, fontVariantNumeric: "tabular-nums", margin: "8px 0", ...style }}>{children}</div>;
}
