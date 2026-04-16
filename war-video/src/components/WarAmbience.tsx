/**
 * WarAmbience.tsx - Ambient war audio layer.
 *
 * Subtle low-volume war ambience:
 * - Distant artillery rumble
 * - Wind/howling
 * - Crowded radio static
 *
 * Add as a background layer behind voiceover.
 */

import React from "react";
import { Audio } from "@remotion/media";
import { staticFile, Sequence } from "remotion";

export interface WarAmbienceProps {
  src?: string; // Path to ambience file in public/
  volume?: number; // 0-1, default 0.15 (very subtle)
  fadeInFrames?: number;
  fadeOutFrames?: number;
  totalFrames?: number; // For fade-out calculation
}

/**
 * War ambience layer. Place after voiceover Audio in composition.
 * If no src provided, ambience is skipped (you can add your own audio file).
 */
export const WarAmbience: React.FC<WarAmbienceProps> = ({
  src,
  volume = 0.15,
  fadeInFrames = 30,
  fadeOutFrames = 60,
  totalFrames = 999999,
}) => {
  if (!src) return null;

  return (
    <Sequence from={0}>
      <Audio
        src={staticFile(src)}
        volume={(frame) => {
          // Fade in
          if (frame < fadeInFrames) {
            return (frame / fadeInFrames) * volume;
          }
          // Fade out near end
          if (frame > totalFrames - fadeOutFrames) {
            return ((totalFrames - frame) / fadeOutFrames) * volume;
          }
          return volume;
        }}
        loop
      />
    </Sequence>
  );
};

export default WarAmbience;