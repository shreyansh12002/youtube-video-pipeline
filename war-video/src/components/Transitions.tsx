/**
 * Transitions.tsx - Flash cuts, glitch effects, and overlays.
 *
 * Effects:
 * - Flash cut: white flash during impactful transitions
 * - Glitch: RGB shift, slice, noise during scene changes
 * - Smoke/dust overlay: atmospheric particles
 * - Light flicker: tension-building ambient effect
 */

import React from "react";
import { AbsoluteFill } from "remotion";
import { interpolate, Easing, useCurrentFrame } from "remotion";
import { getFlashCutIntensity, getGlitchIntensity, getRgbShift, getLightFlicker } from "../utils/effects";

export interface TransitionsProps {
  frame: number;
  sceneIndex: number;
  transitionFrames?: number;
  enableFlashCut?: boolean;
  enableGlitch?: boolean;
  enableSmoke?: boolean;
  enableFlicker?: boolean;
}

// Flash cut overlay
export const FlashCutOverlay: React.FC<{ frame: number; transitionStart: number; duration: number }> = ({
  frame,
  transitionStart,
  duration,
}) => {
  const intensity = getFlashCutIntensity({ frame, transitionStart, transitionDuration: duration });
  if (intensity <= 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `rgba(255,255,255,${intensity * 0.8})`,
        mixBlendMode: "screen",
        pointerEvents: "none",
      }}
    />
  );
};

// Glitch overlay with RGB shift
export const GlitchOverlay: React.FC<{ frame: number; transitionStart: number; duration: number }> = ({
  frame,
  transitionStart,
  duration,
}) => {
  const intensity = getGlitchIntensity({ frame, transitionStart, transitionDuration: duration });
  const { rx, ry, bx, by } = getRgbShift(frame, intensity);

  if (intensity <= 0) return null;

  return (
    <>
      {/* Red channel offset */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `rgba(255,0,0,${intensity * 0.15})`,
          transform: `translate(${rx}px, ${ry}px)`,
          mixBlendMode: "screen",
          pointerEvents: "none",
        }}
      />
      {/* Blue channel offset */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `rgba(0,0,255,${intensity * 0.15})`,
          transform: `translate(${bx}px, ${by}px)`,
          mixBlendMode: "screen",
          pointerEvents: "none",
        }}
      />
      {/* Noise slice lines */}
      {Array.from({ length: Math.floor(intensity * 12) }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            width: "100%",
            height: `${2 + Math.random() * 8}px`,
            background: `rgba(0,0,0,${0.3 + Math.random() * 0.4})`,
            transform: `translateX(${Math.sin(frame * 0.5 + i) * 20 * intensity}px)`,
            pointerEvents: "none",
          }}
        />
      ))}
    </>
  );
};

// Smoke/dust atmospheric overlay
export const SmokeOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  // Generate deterministic smoke positions
  const particles = Array.from({ length: 8 }, (_, i) => ({
    x: ((i * 13.7) % 100),
    y: 100 + ((i * 7.3) % 20),
    size: 150 + (i * 17) % 150,
    speed: 0.3 + (i * 0.07) % 0.4,
    opacity: 0.04 + (i * 0.003) % 0.05,
  }));

  return (
    <>
      {particles.map((p, i) => {
        const yOffset = (frame * p.speed) % 30;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${p.x}%`,
              top: `calc(${p.y}% - ${yOffset}px)`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              background: "radial-gradient(ellipse at center, rgba(80,70,60,0.4) 0%, transparent 70%)",
              opacity: p.opacity,
              pointerEvents: "none",
              mixBlendMode: "overlay",
            }}
          />
        );
      })}
    </>
  );
};

// Light flicker overlay for tension
export const LightFlickerOverlay: React.FC<{ frame: number; intensity?: number }> = ({
  frame,
  intensity = 0.3,
}) => {
  const flicker = getLightFlicker(frame, intensity);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `rgba(255,200,100,${flicker * 0.15})`,
        mixBlendMode: "soft-light",
        pointerEvents: "none",
      }}
    />
  );
};

// Master transitions component
export const Transitions: React.FC<TransitionsProps> = ({
  frame,
  sceneIndex,
  transitionFrames = 15,
  enableFlashCut = true,
  enableGlitch = true,
  enableSmoke = true,
  enableFlicker = true,
}) => {
  // Calculate transition boundaries
  const transitionStart = frame;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {enableFlashCut && (
        <FlashCutOverlay
          frame={frame}
          transitionStart={transitionStart}
          duration={transitionFrames}
        />
      )}
      {enableGlitch && (
        <GlitchOverlay
          frame={frame}
          transitionStart={transitionStart}
          duration={transitionFrames}
        />
      )}
      {enableSmoke && <SmokeOverlay frame={frame} />}
      {enableFlicker && <LightFlickerOverlay frame={frame} intensity={0.2} />}
    </AbsoluteFill>
  );
};

export default Transitions;