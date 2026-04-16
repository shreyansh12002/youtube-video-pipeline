# Stage 6 — Remotion Assembly Agent Workflow Prompt

> Claude Code executes this workflow to assemble the final video using Remotion.

## Inputs

From manifest:
```python
from tools.manifest import load_manifest
state = load_manifest()
chunks = state["stages"]["4_chunking"]["data"]["chunks"]
script = state["stages"]["2_script"]["data"]
audio_duration = state["stages"]["3_audio"]["data"]["duration_seconds"]
```

## Pre-flight Checks

Before modifying any code:

1. **Count images in `war-video/assets/images/`** — must equal `len(chunks)`
2. **Verify `war-video/assets/voiceover.mp3`** exists
3. **If image count ≠ chunk count:** Stop. Tell the user to reconcile before proceeding.

## The Task

Generate the Remotion composition files for this specific video.

### Step 1: Update `war-video/src/utils/timing.ts`

The key changes from the existing war-video timing.ts:

1. **Replace `distributeScenesEvenly`** — keep as-is, it still works

2. **Update `parseScriptToSubtitles`** to use chunk data from manifest:

```typescript
// CHUNKS from manifest — exported so Root.tsx can use them
export const SUBTITLE_CHUNKS: SubtitleLine[] = chunks.map(chunk => ({
  text: chunk.sentence_text,
  startFrame: Math.floor((chunk.start_ms / 1000) * 30),  // fps=30
  endFrame: Math.floor((chunk.end_ms / 1000) * 30),
  emphasis: detectEmphasis(chunk.sentence_text),
}));
```

3. **Keep all existing functions** (getKenBurnsTransform, getCameraShake, warEasing, etc.)

### Step 2: Update `war-video/src/Root.tsx`

Modify the PIPELINE configuration section:

```typescript
// === PIPELINE CONFIGURATION ===
// Replace these values before rendering:
const VIDEO_TITLE = "Operation Mincemeat";  // from stage_2 title
const SCRIPT_TEXT = "...";  // from stage_2 script
const CONFIG = {
  imageCount: N,  // from .pipeline/stage_5_prompts.json image count
  voiceoverDurationSeconds: AUDIO_DURATION,  // from stage_3
  // Keep all existing effects: transitionFrames, colorModes, intenseSceneIndices, etc.
};
```

### Step 3: Update Title Card

```typescript
const TitleCard = ({ totalFrames }) => {
  // ...
  <div style={{ fontFamily: "'Oswald', sans-serif", fontSize: "4rem", color: "#d4af37" }}>
    {VIDEO_TITLE}
  </div>
  // ...
};
```

### Step 4: Verify Build

```bash
cd war-video && npx tsc --noEmit 2>&1 | head -20
```

Fix any TypeScript errors before proceeding.

### Step 5: Render

```bash
python tools/render_remotion.py --project war-video --out war-video/out/video.mp4
```

## Output

On success:

```python
from tools.manifest import complete_stage

video_output = {
    "video_file": "war-video/out/video.mp4",
    "duration_seconds": audio_duration,
    "resolution": "1920x1080",
    "fps": 30,
    "image_count": N,
    "chunk_count": len(chunks),
    "composition_files_modified": [
        "war-video/src/Root.tsx",
        "war-video/src/utils/timing.ts",
    ]
}

complete_stage("6_remotion", video_output)
print(f"\n{'='*50}")
print(f"Pipeline complete!")
print(f"  Video: war-video/out/video.mp4")
print(f"  Duration: {audio_duration:.0f}s")
print(f"{'='*50}")
```

## Common Issues

| Issue | Fix |
|-------|-----|
| TypeScript errors in timing.ts | Ensure SubtitleLine interface matches manifest chunk shape |
| Images not loading | Check file names: Image_1.jpg, Image_2.jpg (1-indexed, not 0-indexed) |
| Voiceover not playing | Verify voiceover.mp3 in assets/ (not subdirectory) |
| Subtitles not synced | Ensure startFrame = (start_ms / 1000) * fps |
| Render OOM | Reduce --fps to 24 or reduce resolution to 1280x720 |
