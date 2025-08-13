"use client";

import React, { useEffect, useMemo, useRef } from "react";

export type ReplicatorPopulationsProps = {
  width?: number;
  height?: number;
  population?: number;
  seed?: number;
  className?: string;
};

export default function ReplicatorPopulations({ width = 720, height = 260, population = 800, seed, className }: ReplicatorPopulationsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const capacity = 600; // history length in frames
  const history = useMemo(() => ({
    a: new Float32Array(capacity),
    b: new Float32Array(capacity),
    c: new Float32Array(capacity),
    len: 0,
  }), []);

  useEffect(() => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url));
    workerRef.current = worker;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffffff"; // white bg to sit flat
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // axes
      ctx.strokeStyle = "#e5e7eb"; // light grey border
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(32, 8);
      ctx.lineTo(32, height - 24);
      ctx.lineTo(width - 8, height - 24);
      ctx.stroke();

      const plotW = width - 40;
      const plotH = height - 32;

      function plot(series: Float32Array, color: string) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const n = history.len;
        for (let i = 0; i < n; i++) {
          const x = 32 + (i / Math.max(1, capacity - 1)) * plotW;
          const y = 8 + (1 - series[i]) * (plotH - 16);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      plot(history.a, "#ef4444"); // red
      plot(history.b, "#22c55e"); // green
      plot(history.c, "#0ea5e9"); // sky-500

      // legend
      ctx.fillStyle = "#667085"; // muted
      ctx.font = "12px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText("Replicator Populations (proportions)", 40, 16);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(40, height - 16, 8, 8); ctx.fillStyle = "#667085"; ctx.fillText("A", 52, height - 9);
      ctx.fillStyle = "#22c55e"; ctx.fillRect(72, height - 16, 8, 8); ctx.fillStyle = "#667085"; ctx.fillText("B", 84, height - 9);
      ctx.fillStyle = "#0ea5e9"; ctx.fillRect(104, height - 16, 8, 8); ctx.fillStyle = "#667085"; ctx.fillText("C", 116, height - 9);
    }

    worker.onmessage = (ev: MessageEvent) => {
      const data = ev.data as { type: string; proportions: [number, number, number] };
      if (data.type !== "snapshot") return;
      const [a, b, c] = data.proportions;
      if (history.len < capacity) {
        history.a[history.len] = a; history.b[history.len] = b; history.c[history.len] = c; history.len++;
      } else {
        history.a.copyWithin(0, 1); history.b.copyWithin(0, 1); history.c.copyWithin(0, 1);
        history.a[capacity - 1] = a; history.b[capacity - 1] = b; history.c[capacity - 1] = c;
      }
      draw();
    };

    worker.postMessage({ type: "init", payload: { population, seed, rate: 30, dt: 0.02 } });
    worker.postMessage({ type: "start" });

    return () => {
      worker.postMessage({ type: "stop" });
      worker.terminate();
    };
  }, [width, height, population, seed, capacity, history]);

  return (
    <div className={className}>
      <canvas ref={canvasRef} width={width} height={height} className="canvas" />
    </div>
  );
}
