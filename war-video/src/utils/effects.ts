/**
 * Cinematic effects utilities for war video.
 * Flash cuts, glitch transitions, smoke overlays, vignette, color grading.
 */

import { interpolate } from "remotion";

export type GlitchType = "slice" | "rgb-shift" | "noise" | "tear";

export interface GlitchParams {
  frame: number;
  transitionStart: number;
  transitionDuration: number;
}

/**
 * Calculate flash cut intensity during a transition.
 * Returns 0-1 for a white flash overlay.
 */
export function getFlashCutIntensity(params: GlitchParams): number {
  const { frame, transitionStart, transitionDuration } = params;
  const progress = (frame - transitionStart) / transitionDuration;

  if (progress < 0 || progress > 1) return 0;

  // Sharp double flash: bright then dim then bright
  if (progress < 0.3) return interpolate(progress, [0, 0.15, 0.3], [0, 0.7, 0.1]);
  if (progress < 0.5) return interpolate(progress, [0.3, 0.4, 0.5], [0.1, 0.9, 0.15]);
  return interpolate(progress, [0.5, 0.75, 1], [0.15, 0.3, 0]);
}

/**
 * Calculate glitch intensity for a transition.
 * Returns 0-1 for glitch overlay opacity.
 */
export function getGlitchIntensity(params: GlitchParams): number {
  const { frame, transitionStart, transitionDuration } = params;
  const progress = (frame - transitionStart) / transitionDuration;

  if (progress < 0 || progress > 1) return 0;

  // Spike at start, secondary spike at middle, fade at end
  if (progress < 0.2) return interpolate(progress, [0, 0.1, 0.2], [0.4, 1, 0.6]);
  if (progress < 0.5) return interpolate(progress, [0.2, 0.35, 0.5], [0.6, 0.3, 0.8]);
  return interpolate(progress, [0.5, 0.75, 1], [0.8, 0.4, 0]);
}

/**
 * Get RGB shift offset for glitch effect.
 * Returns x/y offset in pixels.
 */
export function getRgbShift(frame: number, intensity: number = 1): { rx: number; ry: number; bx: number; by: number } {
  const t = frame * 0.3;
  return {
    rx: Math.sin(t * 7.3) * 12 * intensity + Math.sin(t * 19.1) * 6 * intensity,
    ry: Math.cos(t * 11.7) * 8 * intensity,
    bx: -Math.sin(t * 5.9) * 10 * intensity - Math.cos(t * 23.3) * 5 * intensity,
    by: Math.sin(t * 13.1) * 7 * intensity,
  };
}

/**
 * Cinematic color grading CSS filter.
 * Dark, high contrast, slight desaturation, warm shadows.
 */
export const warColorGrade = {
  // Base filter for gritty war look
  base: "contrast(1.25) brightness(0.85) saturate(0.7) sepia(0.15)",
  // Deep contrast for night scenes
  dark: "contrast(1.4) brightness(0.7) saturate(0.6) sepia(0.25)",
  // Warm highlight for tension
  tension: "contrast(1.3) brightness(0.9) saturate(0.8) hue-rotate(-5deg) sepia(0.1)",
  // Cold blue for mystery
  mystery: "contrast(1.2) brightness(0.8) saturate(0.65) hue-rotate(15deg)",
};

/**
 * Generate vignette overlay style.
 * @param intensity 0-1 vignette strength
 * @param frame animation frame
 */
export function getVignetteStyle(intensity: number = 0.7): React.CSSProperties {
  return {
    position: "absolute",
    inset: 0,
    background: `radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,${intensity * 0.9}) 100%)`,
    pointerEvents: "none",
  };
}

/**
 * Generate smoke/dust overlay particles.
 * Returns array of particle positions for CSS animation.
 */
export interface SmokeParticle {
  x: number;
  y: number;
  size: number;
  opacity: number;
  delay: number;
}

export function generateSmokeParticles(count: number): SmokeParticle[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * 100,
    y: 100 + Math.random() * 20,
    size: 100 + Math.random() * 200,
    opacity: 0.03 + Math.random() * 0.07,
    delay: Math.random() * 5,
  }));
}

/**
 * Film grain overlay style.
 */
export function getFilmGrainStyle(opacity: number = 0.08): React.CSSProperties {
  return {
    position: "absolute",
    inset: 0,
    opacity,
    backgroundImage:
      "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
    backgroundRepeat: "repeat",
    backgroundSize: "200px 200px",
    pointerEvents: "none",
    mixBlendMode: "overlay",
  };
}

/**
 * Light flicker effect for tension moments.
 */
export function getLightFlicker(frame: number, baseOpacity: number = 0.3): number {
  const t = frame * 0.4;
  const flicker = Math.sin(t * 3.7) * Math.sin(t * 7.1) * Math.sin(t * 2.3);
  return baseOpacity + flicker * 0.15;
}

/**
 * War-style subtitle stroke and shadow.
 */
export function getSubtitleStyle(
  emphasis?: "danger" | "emphasis" | "default"
): React.CSSProperties {
  const base: React.CSSProperties = {
    fontFamily: "'Oswald', 'Bebas Neue', 'Impact', sans-serif",
    fontSize: "2.8rem",
    fontWeight: 700,
    textAlign: "center",
    color: "#ffffff",
    textShadow: `
      2px 2px 0 #000,
      -2px 2px 0 #000,
      2px -2px 0 #000,
      -2px -2px 0 #000,
      0 4px 8px rgba(0,0,0,0.9)
    `,
    WebkitTextStroke: "1px #000000",
    letterSpacing: "0.05em",
    lineHeight: 1.4,
    padding: "0.5rem 2rem",
    background: "rgba(0,0,0,0.5)",
    borderRadius: "4px",
  };

  if (emphasis === "danger") {
    return {
      ...base,
      color: "#ff3333",
      textShadow: `
        0 0 10px rgba(255,50,50,0.8),
        0 0 20px rgba(255,0,0,0.6),
        2px 2px 0 #000,
        -2px 2px 0 #000,
        2px -2px 0 #000,
        -2px -2px 0 #000
      `,
      WebkitTextStroke: "2px #8b0000",
    };
  }

  if (emphasis === "emphasis") {
    return {
      ...base,
      color: "#ffd700",
      textShadow: `
        0 0 8px rgba(255,215,0,0.6),
        0 0 16px rgba(255,200,0,0.4),
        2px 2px 0 #000,
        -2px 2px 0 #000,
        2px -2px 0 #000,
        -2px -2px 0 #000
      `,
      WebkitTextStroke: "1px #8b7500",
    };
  }

  return base;
}