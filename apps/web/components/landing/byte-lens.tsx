"use client";
import { useEffect, useRef } from "react";
import { toFunctionSelector } from "viem";
import { fixedSupplyToken } from "@ghostbyte/shared/artifacts";

const SIGNATURES = ["transfer(address,uint256)", "approve(address,uint256)", "balanceOf(address)", "totalSupply()", "transferFrom(address,address,uint256)"];
// Where each selector is written into the field, as fractions of width and height.
const SPOTS = [[0.68, 0.3], [0.82, 0.55], [0.6, 0.68], [0.76, 0.16], [0.56, 0.42]];
const CELL_W = 28, CELL_H = 24;

/**
 * The bytecode of the GHOSTBYTE token, hidden in the dark. A hex-shaped lens reveals it and decodes function selectors.
 * The lens follows the pointer and wanders from selector to selector when idle.
 */
export function ByteLens() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dim = document.createElement("canvas");
    const bytes = fixedSupplyToken.deployedBytecode.slice(2).match(/../g)!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, cols = 0, rows = 0, frame = 0, visible = true, lastMove = -1e9, target = 0, switched = 0;
    let cells: string[] = [];
    let found: { i: number; name: string }[] = [];
    const lens = { x: 0, y: 0 }, pointer = { x: 0, y: 0 };
    const font = '13px "JetBrains Mono Variable", monospace';

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      for (const c of [canvas, dim]) { c.width = w * ratio; c.height = h * ratio; }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      cols = Math.ceil(w / CELL_W); rows = Math.ceil(h / CELL_H);
      cells = Array.from({ length: cols * rows }, (_, i) => bytes[i % bytes.length]);
      const narrow = w < 1024;
      found = SIGNATURES.map((name, n) => {
        const [fx, fy] = narrow ? [0.12 + (n % 3) * 0.28, 0.06 + n * 0.065] : SPOTS[n];
        const i = Math.min(rows - 2, Math.round(fy * rows)) * cols + Math.min(cols - 6, Math.max(0, Math.round(fx * cols)));
        ["63", ...toFunctionSelector(name).slice(2).match(/../g)!].forEach((b, k) => { cells[i + k] = b; });
        return { i, name };
      });
      const d = dim.getContext("2d")!;
      d.setTransform(ratio, 0, 0, ratio, 0, 0);
      d.font = font; d.textBaseline = "middle"; d.fillStyle = "rgba(3,250,219,.13)";
      cells.forEach((b, i) => d.fillText(b, (i % cols) * CELL_W + 6, Math.floor(i / cols) * CELL_H + 12));
      lens.x = pointer.x = w * 0.7; lens.y = pointer.y = h * (narrow ? 0.2 : 0.35);
    };

    const spot = (i: number) => ({ x: (i % cols) * CELL_W + CELL_W * 2.5, y: Math.floor(i / cols) * CELL_H + 12 });
    const hex = (x: number, y: number, r: number, spin: number) => {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const a = spin + (k * Math.PI) / 3 - Math.PI / 2; ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); }
      ctx.closePath();
    };

    const draw = (now: number) => {
      if (!still && visible) frame = requestAnimationFrame(draw);
      if (now - lastMove > 2600) {
        if (now - switched > 2800) { target = (target + 1) % found.length; switched = now; }
        Object.assign(pointer, spot(found[target].i));
      }
      lens.x += (pointer.x - lens.x) * 0.09; lens.y += (pointer.y - lens.y) * 0.09;
      const r = w < 640 ? 92 : 150;

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(dim, 0, 0, w, h);
      ctx.save();
      hex(lens.x, lens.y, r, 0); ctx.clip();
      ctx.fillStyle = "#02171a"; ctx.fillRect(lens.x - r, lens.y - r, r * 2, r * 2);
      ctx.font = font; ctx.textBaseline = "middle";
      for (let row = Math.max(0, Math.floor((lens.y - r) / CELL_H)); row < Math.min(rows, (lens.y + r) / CELL_H); row++) {
        for (let col = Math.max(0, Math.floor((lens.x - r) / CELL_W)); col < Math.min(cols, (lens.x + r) / CELL_W); col++) {
          const x = col * CELL_W + 6, y = row * CELL_H + 12;
          const near = 1 - Math.min(1, Math.hypot(x - lens.x, y - lens.y) / r);
          ctx.fillStyle = `rgba(3,250,219,${0.25 + near * 0.75})`;
          ctx.fillText(cells[row * cols + col], x, y);
        }
      }
      ctx.restore();

      ctx.lineWidth = 1.5; ctx.strokeStyle = "#03fadb";
      hex(lens.x, lens.y, r, 0); ctx.stroke();
      ctx.strokeStyle = "rgba(3,250,219,.28)";
      hex(lens.x, lens.y, r + 14, still ? 0 : now / 2600); ctx.stroke();

      for (const f of found) {
        const p = spot(f.i);
        if (Math.hypot(p.x - lens.x, p.y - lens.y) > r * 0.75) continue;
        ctx.fillStyle = "#03fadb"; ctx.fillRect(p.x - CELL_W * 2.5 + 1, p.y - 11, CELL_W * 5, 22);
        ctx.fillStyle = "#000b0f"; ctx.font = font;
        cells.slice(f.i, f.i + 5).forEach((b, k) => ctx.fillText(b, p.x - CELL_W * 2.5 + k * CELL_W + 6, p.y));
        ctx.font = '600 13px "JetBrains Mono Variable", monospace';
        const width = ctx.measureText(f.name).width + 20;
        const x = Math.max(8, Math.min(w - width - 8, p.x - width / 2));
        ctx.fillStyle = "#fff"; ctx.fillRect(x, p.y + 17, width, 26);
        ctx.fillStyle = "#000b0f"; ctx.fillText(f.name, x + 10, p.y + 30);
        break;
      }
    };

    const move = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = e.clientX - box.left; pointer.y = e.clientY - box.top; lastMove = performance.now();
    };
    const observer = new IntersectionObserver(([entry]) => {
      const was = visible; visible = entry.isIntersecting;
      if (visible && !was && !still) frame = requestAnimationFrame(draw);
    });
    const resized = new ResizeObserver(() => { resize(); if (still) draw(performance.now()); });
    resized.observe(canvas); observer.observe(canvas);
    resize(); frame = requestAnimationFrame(draw);
    window.addEventListener("pointermove", move);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); resized.disconnect(); window.removeEventListener("pointermove", move); };
  }, []);

  return (
    <>
      <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />
      <p className="pointer-events-none absolute right-5 bottom-4 z-10 hidden font-mono text-[11px] text-mute/70 lg:block">Bytecode of the GHOSTBYTE fixed-supply token. Move to inspect.</p>
    </>
  );
}
