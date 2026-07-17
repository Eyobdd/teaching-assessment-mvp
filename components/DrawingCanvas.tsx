"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const FRAME_INTERVAL_MS = 1500;
const INK = "#22271f";

interface Props {
  /** Called at most ~1fps with a base64 JPEG of the board when it changed. */
  onFrame: (base64Jpeg: string) => void;
  active: boolean;
}

/** Freehand ink layer the teacher can draw on; ships changed frames to the student. */
export function DrawingCanvas({ onFrame, active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const snapshot = canvas.toDataURL();
      canvas.width = width * devicePixelRatio;
      canvas.height = height * devicePixelRatio;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(devicePixelRatio, devicePixelRatio);
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, width, height);
      img.src = snapshot;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      const canvas = canvasRef.current;
      if (!canvas || !dirty.current) return;
      dirty.current = false;
      const composite = document.createElement("canvas");
      composite.width = canvas.width;
      composite.height = canvas.height;
      const ctx = composite.getContext("2d")!;
      ctx.fillStyle = "#faf7ee";
      ctx.fillRect(0, 0, composite.width, composite.height);
      ctx.drawImage(canvas, 0, 0);
      onFrame(composite.toDataURL("image/jpeg", 0.6).split(",")[1]);
    }, FRAME_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [active, onFrame]);

  const pointFrom = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    drawing.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const ctx = e.currentTarget.getContext("2d")!;
    const { x, y } = pointFrom(e);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
  }, []);

  const handleMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext("2d")!;
    const { x, y } = pointFrom(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    dirty.current = true;
    setHasInk(true);
  }, []);

  const handleUp = useCallback(() => {
    drawing.current = false;
  }, []);

  const clear = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
    dirty.current = true;
    setHasInk(false);
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerLeave={handleUp}
        className="absolute inset-0 size-full cursor-crosshair touch-none"
      />
      {hasInk && (
        <button
          type="button"
          onClick={clear}
          className="absolute bottom-3 right-3 text-xs px-3 py-1.5 rounded-full border border-paper-line bg-paper/90 text-ink/60 hover:text-ink transition-colors"
        >
          Clear ink
        </button>
      )}
    </>
  );
}
