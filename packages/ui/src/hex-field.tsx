"use client";
import { useEffect, useRef } from "react";

/** Drifting hexagon nodes that link to each other and react to the cursor. */
export function HexField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, frame = 0;
    const mouse = { x: -999, y: -999 };
    let nodes: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      nodes = Array.from({ length: Math.min(60, Math.floor(w / 24)) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: 2 + Math.random() * 5 }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const n of nodes) {
        if (!still) { n.x = (n.x + n.vx + w) % w; n.y = (n.y + n.vy + h) % h; }
        const near = Math.hypot(n.x - mouse.x, n.y - mouse.y) < 140;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i - Math.PI / 2; ctx.lineTo(n.x + n.r * Math.cos(a), n.y + n.r * Math.sin(a)); }
        ctx.closePath();
        ctx.strokeStyle = near ? "#03fadb" : "rgba(3,250,219,.35)";
        ctx.stroke();
        if (near) { ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(mouse.x, mouse.y); ctx.strokeStyle = "rgba(3,250,219,.3)"; ctx.stroke(); }
      }
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < 120) { ctx.beginPath(); ctx.moveTo(nodes[i].x, nodes[i].y); ctx.lineTo(nodes[j].x, nodes[j].y); ctx.strokeStyle = `rgba(3,250,219,${0.14 * (1 - d / 120)})`; ctx.stroke(); }
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    resize(); draw();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); window.removeEventListener("pointermove", move); };
  }, []);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />;
}
