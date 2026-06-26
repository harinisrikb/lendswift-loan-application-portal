/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from "react";

interface SignatureCanvasProps {
  id: string;
  value?: string; // base64 representation
  onChange: (base64Sign: string | null) => void;
  error?: string;
  label?: string;
}

export const SignatureCanvas: React.FC<SignatureCanvasProps> = ({
  id,
  value,
  onChange,
  error,
  label = "Draw Your Electronic Signature"
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [isBlurred, setIsFocused] = useState(false); // Used to toggle screen-capture-friendly blur overlay on blur

  const getCanvasContext = (): CanvasRenderingContext2D | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return canvas.getContext("2d");
  };

  // Resize canvas appropriately and restore saved state if exists
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Handle high density displays (retina screens)
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    // Style line parameters
    ctx.strokeStyle = "#1F4E79"; // Royal LendSwift Blue
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Restore signature image if provided
    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
        setIsEmpty(false);
      };
      img.src = value;
    }
  }, [value]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    // Enable focus state
    setIsFocused(false);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = getCanvasContext();
    if (!ctx) return;

    setIsDrawing(true);
    setIsEmpty(false);

    const coords = getEventCoords(e, canvas);
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = getCanvasContext();
    if (!ctx) return;

    const coords = getEventCoords(e, canvas);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  };

  const endDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    // Save drawn stroke data representable as base64 to reactive form
    const canvas = canvasRef.current;
    if (canvas) {
      const base64 = canvas.toDataURL("image/png");
      onChange(base64);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = getCanvasContext();
    if (!ctx) return;

    // Clear all pixels
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
    onChange(null); // Clear form state value
  };

  // Helper to map mouse or touch position inside canvas coordinates
  const getEventCoords = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement
  ) => {
    const rect = canvas.getBoundingClientRect();
    
    // Check if touch event
    if ("touches" in e) {
      if (e.touches.length === 0) return { x: 0, y: 0 };
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-semibold text-slate-700 md:text-sm select-none">
          {label} <span className="text-red-500">*</span>
        </label>
        <button
          type="button"
          onClick={clearCanvas}
          className="text-xs text-[#E74C3C] hover:text-red-700 font-bold border border-red-200 hover:border-red-300 px-2.5 py-1.5 rounded-lg bg-white shadow-3xs cursor-pointer select-none transition-colors"
        >
          Clear Pad
        </button>
      </div>

      <div
        className="relative rounded-2xl overflow-hidden hover:border-slate-400 group border border-slate-300 bg-white"
        onBlur={() => setIsFocused(true)}
        onFocus={() => setIsFocused(false)}
        tabIndex={0}
      >
        <canvas
          ref={canvasRef}
          id={id}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={endDrawing}
          onMouseLeave={endDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={endDrawing}
          className={`w-full h-40 md:h-48 cursor-crosshair touch-none transition-all duration-300 ${isBlurred ? "blur-md select-none pointer-events-none opacity-40" : ""}`}
        />

        {/* Security Overlay Warning when Canvas loses active cursor focus */}
        {isBlurred && !isEmpty && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/10 backdrop-blur-xs select-none pointer-events-none">
            <span className="bg-slate-800 text-white font-semibold text-xs px-3 py-1.5 rounded-full shadow-md flex items-center gap-1.5 border border-slate-700">
              <svg className="w-3.5 h-3.5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 15v2m0-8v6m0 5h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Protected: Click / Tap to unblur
            </span>
          </div>
        )}

        {isEmpty && (
          <div className="absolute inset-0 flex items-center justify-center text-slate-400 pointer-events-none select-none text-xs text-center p-4">
            Sign inside this grid with your mouse or stylus touch
          </div>
        )}
      </div>

      {error && (
        <span role="alert" className="text-xs text-[#E74C3C] font-semibold flex items-center gap-1 select-none animate-fade-in mt-0.5">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </span>
      )}
    </div>
  );
};
