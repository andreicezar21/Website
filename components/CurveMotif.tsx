"use client";

import { useEffect, useRef } from "react";
import type { Project } from "@/lib/content";

// Static badges for project cards. The plane-curve kinds are honest curves
// with the violet dot at the singular point; the others are emblems matched
// to each write-up (Cayley graph, unit circle at e^iπ, mine grid).

type Pt = [number, number];

function tracePolylines(kind: Project["motif"]): Pt[][] {
  const lines: Pt[][] = [];
  if (kind === "node") {
    // y² = x²(x + 1): x = t² − 1, y = t³ − t — the node is at the origin
    const pts: Pt[] = [];
    for (let t = -1.55; t <= 1.55; t += 0.02) pts.push([t * t - 1, t * t * t - t]);
    lines.push(pts);
  } else if (kind === "cusp") {
    // y² = x³: x = t², y = t³
    const pts: Pt[] = [];
    for (let t = -1.3; t <= 1.3; t += 0.02) pts.push([t * t, t * t * t]);
    lines.push(pts);
  } else if (kind === "lemniscate") {
    // (x² + y²)² = x² − y²
    for (const off of [0, Math.PI]) {
      const pts: Pt[] = [];
      for (let th = -Math.PI / 4; th <= Math.PI / 4; th += 0.015) {
        const c = Math.cos(2 * th);
        if (c < 0) continue;
        const r = Math.sqrt(c);
        pts.push([r * Math.cos(th + off), r * Math.sin(th + off)]);
      }
      lines.push(pts);
    }
  } else {
    // trifolium r = cos(3θ) — a triple point at the origin
    const pts: Pt[] = [];
    for (let th = 0; th <= Math.PI + 1e-6; th += 0.012) {
      const r = Math.cos(3 * th);
      pts.push([r * Math.cos(th), r * Math.sin(th)]);
    }
    lines.push(pts);
  }
  return lines;
}

const ACCENT = "rgba(93, 255, 176, 0.95)";
const ACCENT_GLOW = "rgba(93, 255, 176, 0.55)";
const BLUE = "rgba(78, 168, 255, 0.92)";
const BLUE_GLOW = "rgba(78, 168, 255, 0.5)";
const ACCENT_FAINT = "rgba(120, 200, 255, 0.12)";
const VIOLET = "rgba(155, 140, 255, 0.98)";

// Cayley graph of Z/8 with generator 3 — the star polygon {8/3}.
function drawGroup(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const r = (Math.min(w, h) - 26) / 2;
  const v = (i: number): Pt => [
    w / 2 + r * Math.sin((i * 2 * Math.PI) / 8),
    h / 2 - r * Math.cos((i * 2 * Math.PI) / 8),
  ];
  ctx.strokeStyle = ACCENT_FAINT;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.4;
  ctx.shadowColor = ACCENT_GLOW;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  let i = 0;
  ctx.moveTo(...v(0));
  do {
    i = (i + 3) % 8;
    ctx.lineTo(...v(i));
  } while (i !== 0);
  ctx.stroke();
  ctx.shadowBlur = 0;

  for (let k = 1; k < 8; k++) {
    ctx.fillStyle = k % 2 === 0 ? BLUE : ACCENT;
    ctx.beginPath();
    ctx.arc(...v(k), 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = VIOLET; // the identity
  ctx.beginPath();
  ctx.arc(...v(0), 2.4, 0, Math.PI * 2);
  ctx.fill();
}

// Unit circle with e⁰ = 1 marked in accent and e^iπ = −1 in violet.
function drawPi(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const r = (Math.min(w, h) - 26) / 2;
  ctx.strokeStyle = ACCENT_FAINT;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.4;
  ctx.shadowColor = ACCENT_GLOW;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = BLUE;
  ctx.beginPath();
  ctx.arc(w / 2 + r, h / 2, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = VIOLET;
  ctx.beginPath();
  ctx.arc(w / 2 - r, h / 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

// The 4×4 tile grid of the casino game, two mines in violet.
function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const span = Math.min(w, h) - 26;
  const cell = span / 3;
  const x0 = (w - span) / 2;
  const y0 = (h - span) / 2;
  const mines = new Set([6, 13]);
  for (let i = 0; i < 16; i++) {
    const cx = x0 + (i % 4) * cell;
    const cy = y0 + Math.floor(i / 4) * cell;
    if (mines.has(i)) {
      ctx.fillStyle = VIOLET;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = (i + Math.floor(i / 4)) % 2 === 0 ? ACCENT : BLUE;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, 1.9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// Scatter of points with a line of best fit and a lone violet outlier —
// the regression at the heart of the spousal-homicide study.
function drawScatter(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const pad = 16;
  const xL = pad, xR = w - pad, yB = h - pad, yT = pad;
  const px = (nx: number) => xL + nx * (xR - xL);
  const py = (ny: number) => yB - ny * (yB - yT);

  // axes
  ctx.strokeStyle = ACCENT_FAINT;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(xL, yT); ctx.lineTo(xL, yB); ctx.lineTo(xR, yB);
  ctx.stroke();

  // line of best fit
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.4;
  ctx.shadowColor = ACCENT_GLOW;
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(px(0.04), py(0.16));
  ctx.lineTo(px(0.95), py(0.82));
  ctx.stroke();
  ctx.shadowBlur = 0;

  // data points, loosely tracking the line
  const pts: Pt[] = [
    [0.09, 0.2], [0.19, 0.31], [0.28, 0.24], [0.37, 0.46], [0.46, 0.39],
    [0.55, 0.56], [0.64, 0.5], [0.73, 0.69], [0.82, 0.61], [0.9, 0.81],
  ];
  ctx.fillStyle = BLUE;
  for (const [nx, ny] of pts) {
    ctx.beginPath();
    ctx.arc(px(nx), py(ny), 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // the lone outlier, sitting well above the fit
  ctx.fillStyle = VIOLET;
  ctx.shadowColor = VIOLET;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.arc(px(0.58), py(0.96), 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

// Faint 73rd roots of unity; one Frobenius orbit ζ, ζ², ζ⁴, … (ord₇₃ 2 = 9)
// traced in accent — the 9 roots of one irreducible factor of Φ₇₃ over 𝔽₂.
function drawFrobenius(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const r = (Math.min(w, h) - 26) / 2;
  const at = (k: number): Pt => [
    w / 2 + r * Math.cos((2 * Math.PI * k) / 73),
    h / 2 - r * Math.sin((2 * Math.PI * k) / 73),
  ];
  ctx.fillStyle = ACCENT_FAINT;
  for (let k = 0; k < 73; k++) {
    ctx.beginPath();
    ctx.arc(...at(k), 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  const orbit: number[] = [];
  for (let i = 0, k = 1; i < 9; i++, k = (2 * k) % 73) orbit.push(k);

  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.3;
  ctx.shadowColor = ACCENT_GLOW;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  orbit.forEach((k, i) => (i === 0 ? ctx.moveTo(...at(k)) : ctx.lineTo(...at(k))));
  ctx.closePath(); // 2⁹ ≡ 1 (mod 73)
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = BLUE;
  for (const k of orbit.slice(1)) {
    ctx.beginPath();
    ctx.arc(...at(k), 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = VIOLET; // ζ itself
  ctx.beginPath();
  ctx.arc(...at(orbit[0]), 2.4, 0, Math.PI * 2);
  ctx.fill();
}

// The permutation z ↦ z^(−(q+2)) of μ₁₇ (q = 4): chord from ωᵏ to ω^(−6k mod 17).
// Fixed point z = 1 in violet.
function drawPerm(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const n = 17;
  const r = (Math.min(w, h) - 26) / 2;
  const at = (k: number): Pt => [
    w / 2 + r * Math.cos((2 * Math.PI * k) / n),
    h / 2 - r * Math.sin((2 * Math.PI * k) / n),
  ];
  ctx.strokeStyle = ACCENT_FAINT;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.1;
  ctx.shadowColor = ACCENT_GLOW;
  ctx.shadowBlur = 6;
  for (let k = 1; k < n; k++) {
    const img = (((-6 * k) % n) + n) % n;
    ctx.beginPath();
    ctx.moveTo(...at(k));
    ctx.lineTo(...at(img));
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  ctx.fillStyle = BLUE;
  for (let k = 1; k < n; k++) {
    ctx.beginPath();
    ctx.arc(...at(k), 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = VIOLET;
  ctx.beginPath();
  ctx.arc(...at(0), 2.4, 0, Math.PI * 2);
  ctx.fill();
}

export default function CurveMotif({ kind }: { kind: Project["motif"] }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 104;
    const h = canvas.clientHeight || 104;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (
      kind === "group" ||
      kind === "pi" ||
      kind === "grid" ||
      kind === "scatter" ||
      kind === "frobenius" ||
      kind === "perm"
    ) {
      ctx.clearRect(0, 0, w, h);
      if (kind === "group") drawGroup(ctx, w, h);
      else if (kind === "pi") drawPi(ctx, w, h);
      else if (kind === "scatter") drawScatter(ctx, w, h);
      else if (kind === "frobenius") drawFrobenius(ctx, w, h);
      else if (kind === "perm") drawPerm(ctx, w, h);
      else drawGrid(ctx, w, h);
      return;
    }

    const lines = tracePolylines(kind);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const pts of lines)
      for (const [x, y] of pts) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    const span = Math.max(maxX - minX, maxY - minY) || 1;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const s = (Math.min(w, h) - 26) / span;
    const px = (x: number) => w / 2 + (x - cx) * s;
    const py = (y: number) => h / 2 - (y - cy) * s;

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = ACCENT_FAINT;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, py(0)); ctx.lineTo(w, py(0)); ctx.stroke();

    // faint blue under-stroke, offset, for a chromatic-edge glow
    ctx.strokeStyle = BLUE_GLOW;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = BLUE_GLOW;
    ctx.shadowBlur = 6;
    for (const pts of lines) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(px(x), py(y)) : ctx.lineTo(px(x), py(y))));
      ctx.stroke();
    }

    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1.3;
    ctx.shadowColor = ACCENT_GLOW;
    ctx.shadowBlur = 7;
    for (const pts of lines) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(px(x), py(y)) : ctx.lineTo(px(x), py(y))));
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    ctx.fillStyle = VIOLET;
    ctx.beginPath();
    ctx.arc(px(0), py(0), 2.6, 0, Math.PI * 2);
    ctx.fill();
  }, [kind]);

  return <canvas ref={ref} style={{ width: "100%", height: "100%" }} aria-hidden="true" />;
}
