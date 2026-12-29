import React, { useEffect, useRef, useState } from 'react';
import { Zap } from 'lucide-react';

interface VirtualJoystickProps {
  onMove: (x: number, y: number) => void;
  onBoost: (active: boolean) => void;
  boostCharge: number;
  isBoosting: boolean;
  boostCooldownSec: number;
  boostCooldownMaxSec: number;
  compact?: boolean;
  boostLabel?: string;
  onLabel?: string;
  waitLabel?: string;
}

/**
 * Effortless adaptive flight joystick:
 * - Captures initial touch point within pad as relative origin (zero sudden jerk)
 * - Ultra-smooth linear-to-progressive curve with forgiving deadzone
 * - Shared Boost cooldown timer ring matching server/engine cooldown for every racer
 */
export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  onMove,
  onBoost,
  boostCharge,
  isBoosting,
  boostCooldownSec,
  boostCooldownMaxSec,
  compact = false,
  boostLabel = 'Boost',
  onLabel = 'ON',
  waitLabel = 'Wait',
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const boostPointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [tilt, setTilt] = useState<number>(0);
  const [dragging, setDragging] = useState(false);

  const diameter = compact ? 128 : 156;
  const maxTravel = compact ? 44 : 56;
  const knobSize = compact ? 46 : 56;
  const deadzone = 0.04;

  const updateFromClientPoint = (clientX: number, clientY: number) => {
    const ox = originRef.current.x;
    const oy = originRef.current.y;
    let dx = clientX - ox;
    let dy = clientY - oy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxTravel) {
      const scale = maxTravel / dist;
      dx *= scale;
      dy *= scale;
    }

    setKnob({ x: dx, y: dy });

    const normMag = Math.min(1, dist / maxTravel);
    setTilt(normMag);

    if (normMag <= deadzone) {
      onMove(0, 0);
      return;
    }

    // Gentle progressive curve for effortless smooth turns and altitude control
    const remapped = (normMag - deadzone) / (1 - deadzone);
    const curved = Math.pow(remapped, 1.08);
    const inv = 1 / Math.max(0.0001, dist);
    const outX = dx * inv * curved;
    const outY = -dy * inv * curved;
    onMove(outX, outY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = baseRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      // Blend touch point gently toward center so touching anywhere near center starts neutral
      const offX = e.clientX - cx;
      const offY = e.clientY - cy;
      const offDist = Math.hypot(offX, offY);
      const maxOriginShift = maxTravel * 0.45;
      if (offDist > maxOriginShift) {
        const s = maxOriginShift / offDist;
        originRef.current = { x: cx + offX * s, y: cy + offY * s };
      } else {
        originRef.current = { x: e.clientX, y: e.clientY };
      }
    } else {
      originRef.current = { x: e.clientX, y: e.clientY };
    }

    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const releasePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setDragging(false);
    setTilt(0);
    setKnob({ x: 0, y: 0 });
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

  const activeRingAlpha = dragging ? 0.3 + tilt * 0.65 : 0.16;

  const btnSize = compact ? 54 : 62;
  const ringRadius = btnSize / 2 - 3;
  const circumference = 2 * Math.PI * ringRadius;
  const cooldownFrac =
    boostCooldownMaxSec > 0
      ? Math.max(0, Math.min(1, boostCooldownSec / boostCooldownMaxSec))
      : 0;

  return (
    <div className="pointer-events-auto flex items-end gap-3.5">
      {/* Ergonomic Thumb Joystick Base */}
      <div
        ref={baseRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={releasePointer}
        onPointerCancel={releasePointer}
        onLostPointerCapture={() => {
          pointerIdRef.current = null;
          setDragging(false);
          setTilt(0);
          setKnob({ x: 0, y: 0 });
          onMove(0, 0);
        }}
        role="application"
        aria-label="Flight joystick"
        className="relative flex touch-none select-none items-center justify-center rounded-full border bg-[#060f0d]/84 shadow-2xl shadow-black/60 cursor-grab active:cursor-grabbing"
        style={{
          width: diameter,
          height: diameter,
          borderColor: dragging
            ? `rgba(52, 211, 153, ${activeRingAlpha})`
            : 'rgba(255, 255, 255, 0.18)',
        }}
      >
        <div className="pointer-events-none absolute inset-x-4 top-1/2 h-px -translate-y-1/2 bg-white/10" />
        <div className="pointer-events-none absolute inset-y-4 left-1/2 w-px -translate-x-1/2 bg-white/10" />

        <div
          className="pointer-events-none absolute rounded-full border border-white/12"
          style={{ width: diameter * 0.56, height: diameter * 0.56 }}
        />

        <span className="pointer-events-none absolute top-2 text-[9px] font-racing tracking-wider text-[#d8e8dd]/70">
          UP
        </span>
        <span className="pointer-events-none absolute bottom-2 text-[9px] font-racing tracking-wider text-[#d8e8dd]/70">
          DN
        </span>
        <span className="pointer-events-none absolute left-2.5 text-[9px] font-racing text-[#d8e8dd]/70">
          L
        </span>
        <span className="pointer-events-none absolute right-2.5 text-[9px] font-racing text-[#d8e8dd]/70">
          R
        </span>

        {dragging && tilt > 0.08 && (
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-1 origin-left rounded-full bg-emerald-400/55"
            style={{
              width: Math.hypot(knob.x, knob.y),
              transform: `translate(0, -50%) rotate(${Math.atan2(knob.y, knob.x)}rad)`,
            }}
          />
        )}

        <div
          className={`pointer-events-none flex items-center justify-center rounded-full border-2 shadow-xl ${
            dragging
              ? 'border-emerald-100 bg-emerald-400/95'
              : 'border-white/30 bg-[#132922]'
          }`}
          style={{
            width: knobSize,
            height: knobSize,
            transform: `translate(${knob.x}px, ${knob.y}px) scale(${dragging ? 1.04 : 1})`,
            transition: dragging
              ? 'none'
              : 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1), background-color 120ms ease',
          }}
        >
          <div
            className={`h-3 w-3 rounded-full ${
              dragging ? 'bg-[#06140d]' : 'bg-emerald-300'
            }`}
          />
        </div>
      </div>

      {/* Shared Cooldown Boost Button */}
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
            // Pointer capture may not be supported on synthetic events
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
        aria-label="Boost thruster"
        style={{ width: btnSize, height: btnSize }}
        className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full border shadow-2xl shadow-black/50 transition-transform active:scale-95 touch-none ${
          isBoosting
            ? 'border-yellow-200 bg-emerald-400 text-[#06140d] cursor-pointer'
            : isCoolingDown
            ? 'border-amber-400/35 bg-[#091214]/88 text-amber-200 cursor-not-allowed'
            : boostReady
            ? 'border-emerald-300/60 bg-[#0a1d17]/92 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer'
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
            <span className="font-racing text-sm font-bold leading-none text-amber-200">
              {boostCooldownSec.toFixed(1)}s
            </span>
            <span className="font-racing text-[8px] uppercase tracking-wider text-amber-200/70">
              {waitLabel}
            </span>
          </>
        ) : (
          <>
            <Zap className="h-5 w-5" />
            <span className="font-racing text-[9px] font-semibold">
              {isBoosting ? onLabel : boostLabel}
            </span>
          </>
        )}
      </button>
    </div>
  );
};
