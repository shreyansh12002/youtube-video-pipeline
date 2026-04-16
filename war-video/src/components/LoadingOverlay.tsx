/**
 * LoadingOverlay.tsx - Cinematic "loading" text with typewriter effect.
 * Shows at the very start before content begins.
 */

import React from "react";
import { AbsoluteFill } from "remotion";
import { interpolate, Easing, useCurrentFrame } from "remotion";

export interface LoadingOverlayProps {
  showFrames?: number; // How long to show
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ showFrames = 90 }) => {
  const frame = useCurrentFrame();

  if (frame > showFrames) return null;

  const progress = frame / showFrames;

  // Fade out in last 20 frames
  const opacity = interpolate(progress, [0, 0.7, 1], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Typewriter dots
  const dots = ".".repeat(Math.min(3, Math.floor(frame / 10) % 3 + 1));

  return (
    <AbsoluteFill
      style={{
        background: "#000000",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          fontFamily: "'Oswald', 'Bebas Neue', 'Impact', sans-serif",
          fontSize: "2rem",
          color: "#888888",
          letterSpacing: "0.3em",
          textTransform: "uppercase",
          opacity,
        }}
      >
        Loading{dots}
      </div>
    </AbsoluteFill>
  );
};

export default LoadingOverlay;