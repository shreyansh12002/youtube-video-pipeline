/**
 * Root.tsx - Main Remotion composition for war documentary video.
 *
 * AUTO-DETECTED ASSETS (do not change):
 * - All images: assets/images/Image_1.jpg → Image_N.jpg
 * - Voiceover: assets/voiceover.mp3
 * - Script: via PIPELINE CONFIG below
 *
 * GENERATES:
 * - Images evenly distributed across voiceover duration
 * - Dynamic subtitles synced to script chunks
 * - Cinematic war visual effects
 * - Flash/glitch transitions between scenes
 * - Subtitle system with emphasis highlighting
 *
 * ============================================================
 * PIPELINE USERS: Edit the PIPELINE CONFIG section below.
 * Do NOT edit CONFIG directly — use the PIPELINE_* constants.
 * ============================================================
 */

import React, { useMemo } from "react";
import {
  Composition,
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
} from "remotion";
import { Audio } from "@remotion/media";
import { Scene } from "./components/Scene";
import { Subtitles } from "./components/Subtitles";
import { Transitions } from "./components/Transitions";
import { WarAmbience } from "./components/WarAmbience";
import { LoadingOverlay } from "./components/LoadingOverlay";
import { distributeScenesEvenly, parseScriptToSubtitles } from "./utils/timing";

// ============================================================
// PIPELINE CONFIG — Replace these values before rendering
// Stage 6 agent fills these in from the manifest
// ============================================================
const PIPELINE_VIDEO_TITLE = "OPERATION MINCEMEAT";  // ← Set from stage_2 title
const PIPELINE_SUBTITLE = "Britain's Greatest WWII Deception";  // ← Set from stage_2
// SCRIPT_TEXT is set below after CONFIG (see SCRIPT_TEXT constant)

// ============================================================
// CONFIGURATION - Adjust these for your project
// ============================================================
const CONFIG = {
  // PIPELINE: Set imageCount from .pipeline/stage_5_prompts.json image count
  imageCount: 150,

  // PIPELINE: Set voiceoverDurationSeconds from stage_3 audio duration
  voiceoverDurationSeconds: 1320,

  // Transition settings
  transitionFrames: 18,
  flashCutEnabled: true,
  glitchEnabled: true,
  smokeEnabled: true,
  flickerEnabled: true,

  // War ambience (optional - set path or null to disable)
  ambienceSrc: null as string | null, // e.g. "ambience.mp3" or null

  // Color grading mode per scene index (for variety)
  // "base" | "dark" | "tension" | "mystery"
  colorModes: [
    "base", "dark", "mystery", "tension",
    "base", "tension", "dark", "base",
    "mystery", "tension", "dark", "base",
  ] as const,

  // Intense scenes (camera shake) - scene indices that are action-packed
  intenseSceneIndices: new Set([
    2, 5, 10, 15, 20, 25, 30, 35, 40,
    45, 50, 55, 60, 65, 70, 75, 80, 85,
    90, 95, 100, 105, 110, 115, 120, 125, 130,
    135, 140, 145, 149,
  ]),
};

// ============================================================
// SCRIPT TEXT - Paste your full script here
// ============================================================
const SCRIPT_TEXT = `Night settles over wartime Europe like a heavy curtain, and in its shadows moves a man who shouldn't exist.
A corpse carrying forged secrets.
A deception so precise, so audacious, that it would send Hitler's armies rushing toward the wrong invasion — and change the fate of the war.
Summer 1940. Britain is standing alone.
Cities shake beneath Luftwaffe bombs, children sleep in underground stations, and the Channel glows with burning fuel.
Yet deep inside smoky London offices, a different battlefield is quietly being drawn — one fought not with armies, but with rumors, forged papers, and invisible networks of spies.
Throughout history, intelligence had shaped wars, but now the stakes were higher than ever.
If the Axis could read Britain's intentions, defeat was all but certain.
If Germany could be misled, the Allies might survive.
And among Britain's most powerful weapons was a system of deception known simply as the Double Cross — the XX Committee.
They found enemy spies hiding across the country.
They flipped them.
They fed them lies.
And Germany, confident in its own brilliance, swallowed every word.
This is the story of the greatest deception of them all.
Operation Mincemeat — the plan that fooled Hitler into defending the wrong coast on the eve of the Allied invasion of Sicily.
And at its heart, a man who had already died.
By 1942, Britain had learned a hard truth: winning battles required more than courage. It required imagination.
German intelligence — the Abwehr — was hungry for information about the next Allied move.
British spymasters knew that any scrap of intel, even a whisper, would be sent up to Hitler's headquarters, the Wolfschanze, where the Führer's paranoia magnified every rumor into strategic doctrine.
Across London, small rooms filled with cigarette smoke and the clatter of typewriters became laboratories of deceit.
MI5 officers studied every captured German agent.
They mapped their fears, weaknesses, desires.
They crafted personas, identities, entire fictional networks.
And then they fed Berlin a diet of carefully measured half-truths — believable enough to trust, poisonous enough to mislead.
Out of this network emerged bold characters:
Garbo, the most successful double agent of the war, whose fictional empire of sub-spies spanned Britain from Aberdeen to Southampton.
Zigzag, a master manipulator, unreliable yet so convincing that both sides believed he was theirs alone.
And dozens of others — real, flawed, brilliant.
But none of their efforts matched the scale or elegance of what MI5 and Naval Intelligence were about to attempt.
The spark came during a late-night meeting inside Room 13 of the Admiralty, where two intelligence officers — Charles Cholmondeley and Ewen Montagu — studied a memo proposing an outrageous strategy:
A corpse carrying false plans could be dropped where the enemy would find it.
It sounded like a madman's proposal.
But both men knew the Germans dissected every captured document, every intercepted message. If the body appeared to be a drowned courier with authentic military papers— Berlin might believe it.
Yet the deception had to be flawless — credible enough to shape the war.
First, they needed a body.
Someone unclaimed, someone who wouldn't be missed.
Someone who could convincingly be passed off as Major William Martin of the Royal Marines, a courier carrying critical Allied invasion plans.
After weeks of searching, they found him:
A homeless Welsh man named Glyndwr Michael, a drifter whose life had ended unnoticed.
In death, he would perform an act of heroism greater than he ever knew.
His identity would be erased.
His past buried.
His body transformed into that of an officer who never lived.
The deception required detail bordering on obsession.
Every scrap in his pockets would help determine whether Hitler believed the lie.
They built Major Martin's life piece by piece:
A photograph of a fictitious fiancée named Pam.
Love letters written with subtle warmth.
A stern letter from his father, gently scolding him about money.
An overdraft notice from Lloyds Bank — proof that even officers had mundane problems.
Ticket stubs.
Keys.
Cigarettes.
British intelligence knew one truth: the smallest details create the biggest credibility.
But the heart of the deception was a briefcase handcuffed to the corpse — containing "top secret" documents.
These papers revealed a grand Allied plan:
That the invasion of Axis-controlled Greece and Sardinia would begin soon.
That Sicily — the obvious target — was merely a feint.
In reality, Sicily was the target.
But by persuading Hitler otherwise, the Allies hoped to reduce German defenses and save thousands of lives.
On the misty dawn of April 17, 1943, a submarine glided through calm waters off the coast of Spain.
The crew carried the corpse to the deck, dressed in uniform.
The chain was clasped around his wrist.
The briefcase filled with false war plans hung securely at his side.
As the waves sloshed against the hull, the sailors paused — a moment of reverence for the man who would never be honored in uniform, yet might alter the outcome of a global war.
With a silent heave, the body slipped into the sea.
He drifted toward a neutral country riddled with German sympathizers, where the Abwehr watched the coastline carefully.
Spanish fishermen eventually found him near Huelva.
And exactly as Britain hoped, local officials quietly informed the Germans.
The deception was in motion.
The Germans obtained the documents.
They photographed every page.
They analyzed the forged letters, the signatures, the tone.
They saw the brilliant subtlety of the Allies' planted arguments — disagreements between generals, concerns about weather, logistical notes.
Nothing felt staged.
Nothing felt too perfect.
A report was rushed to Berlin.
It landed on the desk of Hitler's intelligence chief.
It was forwarded to the High Command.
Hitler read it.
And believed it instantly.
He ordered German divisions shifted away from Sicily and toward Greece and Sardinia.
He reinforced the Balkans.
He moved aircraft, artillery, and reserves — assets desperately needed in the Mediterranean theatre.
The lie had become Hitler's truth.
On July 9th, 1943, Allied troops sailed toward Sicily.
The skies were stormy, the seas rough, yet the beaches were far less defended than expected.
Rommel himself had pleaded with Hitler to reinforce Sicily, calling it "the obvious target."
But the Führer, convinced by the Mincemeat documents, refused.
He believed the Allies were baiting him.
He believed the real invasion was still coming.
When the Allies landed, German resistance was fierce — but light enough to break through.
Within weeks, the island fell.
The victory opened the door to the Italian mainland, toppled Mussolini, and forced Germany into a defensive spiral that would last until the war's end.
And all of it — the invasion, the shift in German strategy, the turning tide — hinged on a dead man carrying lies.
Operation Mincemeat is remembered not as an accident of war, but as a masterpiece of controlled illusion.
It succeeded because it exploited something often overlooked in military history: the enemy's psychology.
Hitler's worldview was rigid, shaped by paranoia and distorted assumptions.
He believed the Allies favored deception, so when he saw the documents, he assumed they were genuine precisely because they appeared too sensitive to fake.
He trusted the Abwehr, unaware that British intelligence had compromised it so deeply that most German agents in the UK were double agents or fictional creations.
Historians still marvel at how completely the deception worked.
The forged documents were not just accepted — they became the foundation of German strategic planning for months.
The Germans reinforced the wrong fronts, weakening the very place Britain intended to strike.
Mincemeat also demonstrates an essential lesson:
Wars are won not only by strength, but by perception.
The side that controls information controls outcomes.
And it raises deeper questions about human vulnerability.
Even powerful regimes, even vicious dictators, can be manipulated if you understand their fears and biases.
If you feed those fears, shape their assumptions, and guide their choices — you can change history without firing a shot.
Operation Mincemeat remains a rare moment where deception saved lives.
By diverting German forces, the Allies reduced casualties during the Sicilian invasion and accelerated Italy's collapse.
It was a victory built not from violence, but from imagination.
A dead man carried lies that saved thousands.
A body washed ashore reshaped a continent.
And a deception, crafted with obsessive care in the quiet corners of an embattled island, fooled one of the most dangerous leaders in history.
Today, as we look back on the war's vast brutality, Operation Mincemeat stands as a reminder:
Sometimes the sharpest weapons are the ones no one sees.
Sometimes a story, carefully told, can defeat an empire.
And sometimes—just sometimes—history is rewritten by the man who never lived.`;

// ============================================================
// Title card at start
// ============================================================
const TitleCard: React.FC<{ totalFrames: number }> = ({ totalFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const showDuration = fps * 3; // 3 second title card
  const fadeStart = showDuration - fps; // fade out in last second

  const opacity = interpolate(frame, [0, fps, showDuration - fps, showDuration], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const scale = interpolate(frame, [0, fps], [0.85, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  if (frame >= showDuration) return null;

  return (
    <AbsoluteFill
      style={{
        background: "#000000",
        justifyContent: "center",
        alignItems: "center",
        opacity,
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: "'Oswald', 'Bebas Neue', 'Impact', sans-serif",
            fontSize: "4rem",
            fontWeight: 700,
            color: "#d4af37", // Gold
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            textShadow: "0 0 30px rgba(212,175,55,0.5), 2px 2px 0 #000",
            marginBottom: "1rem",
          }}
        >
          {PIPELINE_VIDEO_TITLE}
        </div>
        <div
          style={{
            fontFamily: "'Oswald', 'Bebas Neue', sans-serif",
            fontSize: "1.8rem",
            color: "#888888",
            letterSpacing: "0.3em",
            textTransform: "uppercase",
          }}
        >
          {PIPELINE_SUBTITLE}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================
// Main Composition
// ============================================================
export const WarVideo: React.FC = () => {
  const { fps } = useVideoConfig();

  const totalFrames = Math.floor(CONFIG.voiceoverDurationSeconds * fps);

  // Generate scene configs
  const scenes = useMemo(
    () =>
      distributeScenesEvenly(CONFIG.imageCount, totalFrames, CONFIG.transitionFrames),
    [totalFrames]
  );

  // Parse script into subtitles
  const subtitles = useMemo(
    () => parseScriptToSubtitles(SCRIPT_TEXT, totalFrames),
    [totalFrames]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* Loading overlay (first 1.5 seconds) */}
      <LoadingOverlay showFrames={fps * 1.5} />

      {/* Title card */}
      <TitleCard totalFrames={totalFrames} />

      {/* Scenes - each image gets its own sequence */}
      {scenes.map((scene, idx) => {
        const colorMode = CONFIG.colorModes[idx % CONFIG.colorModes.length];
        const isIntense = CONFIG.intenseSceneIndices.has(idx);

        return (
          <Sequence
            key={scene.imageIndex}
            from={scene.startFrame}
            durationInFrames={scene.durationFrames}
          >
            <Scene
              imagePath={`assets/${scene.imagePath}`}
              startFrame={0}
              durationFrames={scene.durationFrames}
              isIntense={isIntense}
              colorMode={colorMode}
              zoomIntensity={1.12 + (idx % 5) * 0.02} // Slight variation
            />
          </Sequence>
        );
      })}

      {/* Transitions overlay - renders on top */}
      <Transitions
        frame={useCurrentFrame()}
        sceneIndex={Math.floor(useCurrentFrame() / 30)}
        transitionFrames={CONFIG.transitionFrames}
        enableFlashCut={CONFIG.flashCutEnabled}
        enableGlitch={CONFIG.glitchEnabled}
        enableSmoke={CONFIG.smokeEnabled}
        enableFlicker={CONFIG.flickerEnabled}
      />

      {/* Subtitles - synced to script */}
      <Subtitles subtitles={subtitles} />

      {/* Voiceover audio */}
      <Sequence from={0}>
        <Audio src={staticFile("assets/voiceover.mp3")} />
      </Sequence>

      {/* War ambience (optional) */}
      {CONFIG.ambienceSrc && (
        <WarAmbience
          src={CONFIG.ambienceSrc}
          volume={0.15}
          fadeInFrames={fps * 2}
          fadeOutFrames={fps * 5}
          totalFrames={totalFrames}
        />
      )}
    </AbsoluteFill>
  );
};

// ============================================================
// Remotion Composition Registration
// ============================================================
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="WarVideo"
        component={WarVideo}
        durationInFrames={Math.floor(CONFIG.voiceoverDurationSeconds * 30)}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          // Default props can be overridden at render time
        }}
      />
    </>
  );
};

export default RemotionRoot;