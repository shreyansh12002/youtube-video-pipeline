/**
 * Subtitles.tsx - Dynamic subtitle system synced to voiceover.
 *
 * Features:
 * - Pop-in / scale animation on appear
 * - Slide/bounce effect
 * - Word-by-word sync (optional)
 * - Emphasis highlighting: red for danger, yellow for emphasis, white default
 * - War-style font with heavy stroke + shadow
 */

import React from "react";
import { AbsoluteFill } from "remotion";
import { interpolate, Easing, useCurrentFrame } from "remotion";
import { SubtitleLine, getActiveSubtitle } from "../utils/timing";
import { getSubtitleStyle } from "../utils/effects";

export interface SubtitlesProps {
  subtitles: SubtitleLine[];
  localFrame?: number; // Pass when used inside a Sequence (0-indexed)
}

export const Subtitles: React.FC<SubtitlesProps> = ({ subtitles, localFrame }) => {
  const frame = useCurrentFrame();
  const activeFrame = localFrame !== undefined ? localFrame : frame;

  const active = getActiveSubtitle(activeFrame, subtitles);

  if (!active) return null;

  // Calculate animation progress within this subtitle window
  const windowDuration = active.endFrame - active.startFrame;
  const animProgress = (activeFrame - active.startFrame) / windowDuration;

  // Pop-in scale animation: 0 -> 1.1 -> 1.0 with overshoot
  const enterDuration = Math.min(10, windowDuration * 0.15);
  const scale = interpolate(animProgress, [0, enterDuration], [0.3, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.34, 1.56, 0.64, 1), // Overshoot spring
  }) * interpolate(animProgress, [enterDuration, enterDuration + 5], [1.05, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Slide-up entrance from bottom
  const slideY = interpolate(animProgress, [0, enterDuration], [30, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Slight opacity ramp at end (pre-fade)
  const exitStart = windowDuration * 0.85;
  const opacity = interpolate(animProgress, [exitStart, windowDuration], [1, 0.85], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Get style based on emphasis
  const textStyle = getSubtitleStyle(active.emphasis);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: "8%",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          ...textStyle,
          transform: `scale(${scale}) translateY(${slideY}px)`,
          opacity,
          maxWidth: "85%",
        }}
      >
        {active.text}
      </div>
    </AbsoluteFill>
  );
};

export default Subtitles;