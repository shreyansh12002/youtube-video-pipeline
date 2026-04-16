/**
 * Smart timing utilities for war video generation.
 *
 * Load images as: Image_1.jpg, Image_2.jpg, ... Image_N.jpg
 * Load voiceover as: voiceover.mp3
 * Load script as: script.txt (paragraphs per scene)
 *
 * Auto-detects all assets and distributes timing evenly.
 */

export interface SceneConfig {
  imageIndex: number;
  imagePath: string;
  startFrame: number;
  durationFrames: number;
}

export interface SubtitleLine {
  text: string;
  startFrame: number;
  endFrame: number;
  emphasis?: "danger" | "emphasis" | "default";
}

/**
 * Generate scene configs by evenly distributing frames across images.
 * Each image gets an equal slice of the total duration.
 */
export function distributeScenesEvenly(
  imageCount: number,
  totalFrames: number,
  transitionFrames: number = 15
): SceneConfig[] {
  const availableFrames = totalFrames - transitionFrames * (imageCount - 1);
  const perScene = Math.floor(availableFrames / imageCount);

  return Array.from({ length: imageCount }, (_, i) => ({
    imageIndex: i + 1,
    imagePath: `images/Image_${i + 1}.jpg`,
    startFrame: i * (perScene + transitionFrames),
    durationFrames: perScene,
  }));
}

/**
 * Parse script.txt into subtitle lines.
 * Treats each paragraph as a scene segment and splits into words.
 */
export function parseScriptToSubtitles(
  scriptText: string,
  totalFrames: number
): SubtitleLine[] {
  const paragraphs = scriptText
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) return [];

  const framesPerParagraph = Math.floor(totalFrames / paragraphs.length);
  const subtitles: SubtitleLine[] = [];

  paragraphs.forEach((para, idx) => {
    const sentences = para.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (sentences.length === 0) {
      subtitles.push({
        text: para,
        startFrame: idx * framesPerParagraph,
        endFrame: (idx + 1) * framesPerParagraph,
      });
      return;
    }

    const framesPerSentence = framesPerParagraph / sentences.length;
    sentences.forEach((sentence, sIdx) => {
      const startFrame = idx * framesPerParagraph + sIdx * framesPerSentence;
      const endFrame =
        sIdx === sentences.length - 1
          ? (idx + 1) * framesPerParagraph
          : startFrame + framesPerSentence;

      // Detect emphasis keywords
      const dangerWords = [
        "death",
        "dead",
        "killed",
        "war",
        "enemy",
        "attack",
        "blood",
        "destroy",
        "kill",
        "fury",
        "danger",
      ];
      const emphasisWords = [
        "greatest",
        "masterpiece",
        "brilliant",
        "victory",
        "critical",
        "secret",
        "genius",
        "powerful",
      ];

      const lower = sentence.toLowerCase();
      let emphasis: SubtitleLine["emphasis"] = "default";
      if (dangerWords.some((w) => lower.includes(w))) emphasis = "danger";
      else if (emphasisWords.some((w) => lower.includes(w))) emphasis = "emphasis";

      subtitles.push({
        text: sentence.trim(),
        startFrame: Math.floor(startFrame),
        endFrame: Math.floor(endFrame),
        emphasis,
      });
    });
  });

  return subtitles;
}

/**
 * Get the visible subtitle for a given frame.
 */
export function getActiveSubtitle(
  frame: number,
  subtitles: SubtitleLine[]
): SubtitleLine | null {
  return (
    subtitles.find(
      (s) => frame >= s.startFrame && frame < s.endFrame
    ) || null
  );
}

/**
 * Calculate Ken Burns zoom transform for a scene.
 * @param sceneProgress 0-1 progress within the scene
 * @param zoomIntensity 1.0 = subtle zoom, 1.3 = dramatic zoom
 */
export function getKenBurnsTransform(
  sceneProgress: number,
  zoomIntensity: number = 1.15,
  rotationRange: number = 0.5
): {
  scale: number;
  translateX: number;
  translateY: number;
  rotate: number;
} {
  // Slow continuous zoom in
  const scale = 1 + sceneProgress * (zoomIntensity - 1);

  // Subtle drift/parallax
  const translateX = Math.sin(sceneProgress * Math.PI * 2) * 15;
  const translateY = Math.cos(sceneProgress * Math.PI * 1.5) * 10;

  // Tiny rotation for realism
  const rotate = Math.sin(sceneProgress * 0.5) * rotationRange;

  return { scale, translateX, translateY, rotate };
}

/**
 * Generate camera shake offset for intense moments.
 * @param intensity 0-1 how intense the shake should be
 */
export function getCameraShake(
  frame: number,
  intensity: number = 0.3
): { x: number; y: number } {
  const t = frame * 0.5;
  return {
    x: (Math.sin(t * 13.7) + Math.sin(t * 7.3)) * 8 * intensity,
    y: (Math.cos(t * 11.3) + Math.cos(t * 5.9)) * 6 * intensity,
  };
}

/**
 * Easing curve for dramatic war feel
 */
export const warEasing = {
  enter: [0.16, 1, 0.3, 1] as [number, number, number, number],
  exit: [0.7, 0, 0.84, 0] as [number, number, number, number],
  shake: [0.36, 0, 0.66, -0.56] as [number, number, number, number],
};