/**
 * Scene.tsx - Individual scene with cinematic war effects.
 *
 * Each scene:
 * - Ken Burns zoom (slow zoom in)
 * - Parallax drift
 * - Subtle rotation
 * - Camera shake for intense moments
 * - Cinematic color grading
 * - Vignette overlay
 * - Film grain
 */

import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { interpolate, useCurrentFrame, Easing, useVideoConfig } from "remotion";
import { getKenBurnsTransform, getCameraShake, warEasing } from "../utils/timing";
import { getVignetteStyle, getFilmGrainStyle, warColorGrade } from "../utils/effects";

export interface SceneProps {
  imagePath: string;
  startFrame: number;
  durationFrames: number;
  isIntense?: boolean;
  colorMode?: "base" | "dark" | "tension" | "mystery";
  zoomIntensity?: number;
}

export const Scene: React.FC<SceneProps> = ({
  imagePath,
  startFrame,
  durationFrames,
  isIntense = false,
  colorMode = "base",
  zoomIntensity = 1.15,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Local frame within this scene (0 to durationFrames)
  const localFrame = frame - startFrame;

  // Out of bounds check
  if (localFrame < 0 || localFrame >= durationFrames) {
    return null;
  }

  // Scene progress 0-1
  const sceneProgress = localFrame / durationFrames;

  // Ken Burns transform
  const { scale, translateX, translateY, rotate } = getKenBurnsTransform(
    sceneProgress,
    zoomIntensity
  );

  // Camera shake for intense scenes
  const shake = getCameraShake(localFrame, isIntense ? 0.4 : 0.1);
  const totalX = translateX + shake.x;
  const totalY = translateY + shake.y;

  // Fade in/out for scene transitions
  const enterDuration = fps * 0.3; // 0.3 seconds
  const exitDuration = fps * 0.2; // 0.2 seconds

  const opacity = interpolate(localFrame, [0, enterDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(...warEasing.enter),
  }) * interpolate(localFrame, [durationFrames - exitDuration, durationFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(...warEasing.exit),
  });

  // Color grading filter
  const colorFilter = warColorGrade[colorMode] || warColorGrade.base;

  return (
    <AbsoluteFill
      style={{
        opacity,
        overflow: "hidden",
      }}
    >
      {/* Image with Ken Burns effect */}
      <div
        style={{
          position: "absolute",
          inset: "-10%", // Extra space for zoom effect
          transform: `
            scale(${scale})
            translate(${totalX}px, ${totalY}px)
            rotate(${rotate}deg)
          `,
          transformOrigin: "center center",
          filter: colorFilter,
        }}
      >
        <Img
          src={staticFile(imagePath)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      </div>

      {/* Vignette overlay */}
      <div style={getVignetteStyle(0.7 + (isIntense ? 0.15 : 0))} />

      {/* Film grain overlay */}
      <div style={getFilmGrainStyle(0.06)} />

      {/* Dark edge burn for letterbox feel */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, transparent 15%, transparent 85%, rgba(0,0,0,0.4) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

export default Scene;