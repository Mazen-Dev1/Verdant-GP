import React, { useEffect, useRef } from 'react';
import { Zap } from 'lucide-react';

interface SlideFlightPadProps {
  onMove: (x: number, y: number) => void;
  onBoost: (active: boolean) => void;
  boostCharge: number;
  isBoosting: boolean;
  boostCooldownSec: number;
  boostCooldownMaxSec: number;
  compact?: boolean;
  showHint?: boolean;
  boostLabel?: string;
  onLabel?: string;
  waitLabel?: string;
  hintLabel?: string;
}

/**
 * Clean, zero-clutter screen-wide Slide flight surface:
 * - No visible analog ring or reticle when touching the screen
 * - Responsive tight adaptive anchor (46px) so moving your finger in any direction steers the jet & camera immediately
 * - Dedicated shared-cooldown Afterburner button in bottom-left
 */
export const SlideFlightPad: React.FC<SlideFlightPadProps> = ({
  onMove,
  onBoost,
  boostCharge,
  isBoosting,
  boostCooldownSec,
  boostCooldownMaxSec,
  compact = false,
  showHint = true,
  boostLabel = 'Boost',
  onLabel = 'ON',
  waitLabel = 'Wait',
  hintLabel = 'Slide anywhere to steer',
}) => {
  const pointerIdRef = useRef<number | null>(null);
  const boostPointerIdRef = useRef<number | null>(null);
  const anchorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastMoveRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const maxRadius = compact ? 40 : 46;
  const deadzone = 0.025;

  useEffect(() => {
    return () => {
      onMove(0, 0);
      onBoost(false);
    };
  }, [onMove, onBoost]);

  const updateSlide = (clientX: number, clientY: number) => {
    const ox = anchorRef.current.x;
    const oy = anchorRef.current.y;
    let dx = clientX - ox;
    let dy = clientY - oy;
    let dist = Math.hypot(dx, dy);

    // Tight adaptive anchor trails immediately past maxRadius so reversals feel effortless
    if (dist > maxRadius) {
      const ratio = maxRadius / dist;
      const newOx = clientX - dx * ratio;
      const newOy = clientY - dy * ratio;
      anchorRef.current = { x: newOx, y: newOy };
      dx = clientX - newOx;
      dy = clientY - newOy;
      dist = maxRadius;
    }

    const instDx = clientX - lastMoveRef.current.x;
    const instDy = clientY - lastMoveRef.current.y;
    lastMoveRef.current = { x: clientX, y: clientY };

    const norm = Math.min(1, dist / maxRadius);
    if (norm <= deadzone && Math.hypot(instDx, instDy) < 1.5) {
      onMove(0, 0);
      return;
    }

    const inv = 1 / Math.max(0.0001, dist);
    const anchorX = dist > 0.5 ? dx * inv * norm : 0;
    const anchorY = dist > 0.5 ? -dy * inv * norm : 0;

    // Subtle instant-direction lead so the jet follows finger direction right away
    const swipeLeadX = Math.max(-0.4, Math.min(0.4, instDx * 0.032));
    const swipeLeadY = Math.max(-0.4, Math.min(0.4, -instDy * 0.032));

    const outX = Math.max(-1, Math.min(1, anchorX * 0.88 + swipeLeadX));
    const outY = Math.max(-1, Math.min(1, anchorY * 0.88 + swipeLeadY));
    onMove(outX, outY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    pointerIdRef.current = e.pointerId;
    anchorRef.current = { x: e.clientX, y: e.clientY };
    lastMoveRef.current = { x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture errors
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    updateSlide(e.clientX, e.clientY);
  };

  const releaseSlide = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (e && pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    onMove(0, 0);
  };

  const isCoolingDown = !isBoosting && boostCooldownSec > 0.05;
  const boostReady = !isCoolingDown && boostCharge >= 12;

  useEffect(() => {
    if (isCoolingDown) {
      boostPointerIdRef.current = null;
      onBoost(false);
    }
  }, [isCoolingDown, onBoost]);

  const btnSize = compact ? 52 : 66;
  const ringRadius = btnSize / 2 - 3;
  const circumference = 2 * Math.PI * ringRadius;
  const cooldownFrac =
    boostCooldownMaxSec > 0
      ? Math.max(0, Math.min(1, boostCooldownSec / boostCooldownMaxSec))
      : 0;

  return (
    <>
      {/* Clean invisible full-screen slide steering zone (zero on-screen analog graphics) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={releaseSlide}
        onPointerCancel={releaseSlide}
        onLostPointerCapture={() => releaseSlide()}
        role="application"
        aria-label="Slide anywhere to fly"
        className="pointer-events-auto absolute inset-0 z-0 touch-none select-none"
      />

      {/* Bottom-left Dedicated Boost Ring */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-end gap-2.5 sm:bottom-5 sm:left-5">
        <button
          type="button"
          disabled={isCoolingDown}
          onPointerDown={(e) => {
            if (isCoolingDown) return;
            e.preventDefault();
            e.stopPropagation();
            boostPointerIdRef.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore synthetic pointer capture errors
            }
            onBoost(true);
          }}
          onPointerUp={(e) => {
            if (boostPointerIdRef.current !== null && e.pointerId !== boostPointerIdRef.current) return;
            boostPointerIdRef.current = null;
            onBoost(false);
          }}
          onPointerCancel={(e) => {
            if (boostPointerIdRef.current !== null && e.pointerId !== boostPointerIdRef.current) return;
            boostPointerIdRef.current = null;
            onBoost(false);
          }}
          onLostPointerCapture={() => {
            boostPointerIdRef.current = null;
            onBoost(false);
          }}
          aria-label={boostLabel}
          style={{ width: btnSize, height: btnSize }}
          className={`pointer-events-auto relative flex flex-col items-center justify-center gap-0.5 rounded-full border shadow-2xl shadow-black/55 transition-transform active:scale-95 touch-none ${
            isBoosting
              ? 'border-yellow-200 bg-emerald-400 text-[#06140d] cursor-pointer'
              : isCoolingDown
              ? 'border-amber-400/35 bg-[#091214]/90 text-amber-200 cursor-not-allowed'
              : boostReady
              ? 'border-emerald-300/65 bg-[#0a1d17]/92 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer'
              : 'border-white/12 bg-[#060f0d]/75 text-[#c8ded0]/45 cursor-not-allowed'
          }`}
        >
          {isCoolingDown && (
            <svg
              width={btnSize}
              height={btnSize}
              viewBox={`0 0 ${btnSize} ${btnSize}`}
              className="pointer-events-none absolute inset-0 -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx={btnSize / 2}
                cy={btnSize / 2}
                r={ringRadius}
                fill="none"
                stroke="rgba(251, 191, 36, 0.85)"
                strokeWidth="3"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - cooldownFrac)}
                strokeLinecap="round"
              />
            </svg>
          )}

          {isCoolingDown ? (
            <>
              <span className="font-racing text-xs sm:text-sm font-bold leading-none text-amber-200">
                {boostCooldownSec.toFixed(1)}s
              </span>
              <span className="font-racing text-[8px] uppercase tracking-wider text-amber-200/70">
                {waitLabel}
              </span>
            </>
          ) : (
            <>
              <Zap className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
              <span className="font-racing text-[9px] font-semibold">
                {isBoosting ? onLabel : boostLabel}
              </span>
            </>
          )}
        </button>

        {showHint && (
          <div className="mb-1.5 hidden sm:block text-[11px] font-medium text-[#d8ece2]/65 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
            {hintLabel}
          </div>
        )}
      </div>
    </>
  );
};
