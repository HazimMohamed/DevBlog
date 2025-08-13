"use client";

import React, { useEffect, useRef } from "react";

export type ReplicatorsProps = {
  width?: number;
  height?: number;
  seed?: number;
  count?: number;
  className?: string;
};

export default function Replicators({ width = 720, height = 420, seed, count = 200, className }: ReplicatorsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url));
    workerRef.current = worker;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    function draw(particles: { x: number; y: number }[]) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffffff"; // white bg to sit flat
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0ea5e9"; // sky-500
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.fillRect(p.x, p.y, 2, 2);
      }
    }

    worker.onmessage = (ev: MessageEvent) => {
      const data = ev.data as { type: string; particles: { x: number; y: number }[] };
      if (data.type === "snapshot") draw(data.particles);
    };

    worker.postMessage({ type: "init", payload: { width, height, count, seed } });
    worker.postMessage({ type: "start" });

    return () => {
      worker.postMessage({ type: "stop" });
      worker.terminate();
    };
  }, [width, height, seed, count]);

  return (
    <div className={className}>
      <canvas ref={canvasRef} width={width} height={height} className="canvas" />
    </div>
  );
}
