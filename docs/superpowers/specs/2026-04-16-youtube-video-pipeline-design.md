# YouTube Video Pipeline — Design Specification

**Date:** 2026-04-16
**Status:** Draft
**Author:** Claude (brainstorming with Shreyansh Jain)

---

## 1. Overview

A hybrid multi-agent pipeline that takes a niche topic as input and produces a polished, YouTube-ready cinematic video. The pipeline runs across two execution layers:

- **Python tools** (WAT framework) — deterministic API calls, scraping, ElevenLabs generation, file I/O
- **Claude Code** — creative decisions: topic ranking, script writing, chunk splitting, prompt generation, Remotion assembly

A shared **JSON manifest** (`.pipeline/state.json`) tracks pipeline progress at every stage, making the pipeline fully resumable if interrupted.

---

## 2. Pipeline Stages

```
User Input: niche + ElevenLabs voice ID
         │
         ▼
Stage 1: RESEARCH  ──► 15 ranked topics
         │
Stage 2: SCRIPT    ──► 1000-1300 word story
         │
Stage 3: AUDIO     ──► voiceover.mp3
         │
Stage 4: CHUNKING  ──► timestamped JSON (4-6s sentences)
         │
Stage 5: T2I       ──► Nano Banana prompts + user-generated images
         │
Stage 6: REMOTION  ──► video.mp4
```

---

## 3. Stage-by-Stage Specification

### Stage 1 — Research Agent

**Responsibility:** Discover 15 viral-worthy topics within the given niche.

**Inputs:**
- `niche` — free text from user (e.g., "WWII intelligence operations")
- `stage` field in manifest

**Execution:**

1. **Claude Code** writes a search query strategy based on the niche:
   - Google Trends / autocomplete queries
   - Reddit subreddits and search terms
   - YouTube search terms
2. **Claude Code** writes three Python tool prompts (one per source):
   - `tools/scrape_google_trends.py` — receives search terms, returns keyword data + trending angles
   - `tools/scrape_reddit.py` — receives subreddits + search terms, returns post titles, upvotes, comment themes
   - `tools/scrape_youtube.py` — receives search terms, returns video titles, view counts, comment desire signals
3. Claude Code executes each Python tool in parallel (3 concurrent searches)
4. **Claude Code** receives raw data from all three tools and ranks the top 15 topics:
   - Ranking criteria: search volume signal, Reddit engagement, YouTube view potential, uniqueness, narrative hook strength
   - Output format: JSON array of 15 topic objects

**Outputs:**
```json
{
  "topics": [
    {
      "rank": 1,
      "title": "string",
      "hook_angle": "string — 1-2 sentence hook for the viewer",
      "research_signals": {
        "google_trends": "string — why Google shows demand",
        "reddit": "string — what Reddit is discussing",
        "youtube": "string — what YouTube audiences want"
      }
    }
  ]
}
```

**Python tools created:**
- `tools/scrape_google_trends.py` — SERP scraping via browser automation or SerpAPI
- `tools/scrape_reddit.py` — Reddit JSON API (no auth for public posts)
- `tools/scrape_youtube.py` — YouTube Data API v3 (requires API key)

**Pipeline manifest field:** `stage_1_topics`

---

### Stage 2 — Script Agent

**Responsibility:** Write a compelling 1000-1300 word story with hooks, mystery, and narrative completeness.

**Inputs:**
- User selects one topic from the 15 returned by Stage 1
- `stage_1_topics` from manifest

**Execution:**

1. **Claude Code** receives the selected topic + all research signals
2. Claude Code writes the script following a strict structure:
   - **Hook** (first 2-3 sentences) — open with a provocative claim, mystery, or striking image. The viewer must feel compelled to keep watching.
   - **Body** (middle ~900 words) — build tension, introduce characters, deliver revelations. Use cliffhanger pacing.
   - **Resolution** (final 3-4 sentences) — satisfying payoff that ties the narrative together.
3. Word count is validated: 1000-1300 words ±5% (i.e., 950-1365 words acceptable)

**Script quality rules:**
- Every paragraph should advance the story — no exposition dumps
- Use present tense for immediacy
- End on a powerful final image or thought
- No generic phrases ("in today's video", "welcome back")
- Active voice throughout

**Output:**
```json
{
  "topic": "string",
  "title": "string — suggested YouTube title",
  "script": "string — full script text",
  "word_count": number,
  "hook_preview": "string — first 50 words for thumbnail context"
}
```

**Pipeline manifest field:** `stage_2_script`

---

### Stage 3 — Audio Agent

**Responsibility:** Generate voiceover audio from the script using ElevenLabs.

**Inputs:**
- `stage_2_script.script` from manifest
- ElevenLabs voice ID (provided by user at pipeline start)
- ElevenLabs API key (stored in `.env` as `ELEVENLABS_API_KEY`)

**Execution:**

1. **Python tool** `tools/generate_elevenlabs_audio.py`:
   - Receives script text + voice ID
   - Calls ElevenLabs Text-to-Speech API
   - Returns audio duration in seconds
   - Saves output as `assets/voiceover.mp3`
2. API parameters:
   - `voice_id` — user-specified
   - `model` — `eleven_monolingual_v1` (or `eleven_flash_v2_5` for speed)
   - `text` — full script
   - `output_format` — `mp3_44100_128`
3. If the script is long (>5000 chars), chunk into paragraphs and generate sequentially, then concatenate using `pydub`

**Outputs:**
```json
{
  "audio_file": "assets/voiceover.mp3",
  "duration_seconds": number,
  "voice_id": "string",
  "word_count": number
}
```

**Pipeline manifest field:** `stage_3_audio`

**Python tool created:**
- `tools/generate_elevenlabs_audio.py`

---

### Stage 4 — Chunking Agent (CRITICAL)

**Responsibility:** Split the script into timestamped 4-6 second sentence chunks with zero meaning loss.

**Inputs:**
- `stage_2_script.script` from manifest
- `stage_3_audio.duration_seconds` from manifest

**Execution:**

1. **Claude Code** receives the full script + audio duration
2. Claude Code parses the script into sentences:
   - Split on `.`, `?`, `!` followed by whitespace
   - Each sentence is a candidate chunk
3. Claude Code estimates duration per sentence:
   - Word count ÷ average speaking rate (150 wpm = 2.5 wps)
   - Adjust for punctuation (commas = 0.3s pause, ellipsis = 0.5s pause)
4. Chunk formation rules (strictly enforced):
   - **Rule 1 — Complete thoughts only:** Never split a sentence mid-thought. Each chunk must be a standalone sentence.
   - **Rule 2 — 4-6 second target:** If a sentence exceeds 6s, split at a natural conjunction boundary (`and`, `but`, `however`, `until`, `when`, `because`) that preserves grammatical completeness. Do not split if doing so would break the meaning.
   - **Rule 3 — No orphan clauses:** Split results must still read as complete sentences after splitting.
   - **Rule 4 — Flow preservation:** Adjacent chunks should read as natural conversation — add transitional context to the beginning of a split chunk if needed ("But then...", "And so...", "Meanwhile...")
   - **Rule 5 — Minimum 4s:** Merge very short sentences (e.g., single-word emphasis sentences like "The silence was deafening.") with the following sentence.
5. Claude Code calculates `start_ms` and `end_ms` per chunk by iterating through the sorted chunks and accumulating durations.

**Output:**
```json
{
  "chunks": [
    {
      "chunk_id": 1,
      "sentence_text": "string — full chunk text",
      "word_count": number,
      "estimated_duration_s": number,
      "start_ms": number,
      "end_ms": number
    }
  ],
  "total_chunks": number,
  "total_estimated_duration_s": number,
  "split_notes": ["string — notes on any non-obvious splits, for human review"]
}
```

**Pipeline manifest field:** `stage_4_chunks`

**Human review gate:** Before Stage 5, user reviews the chunk list. They can flag any chunks where the split breaks the narrative flow. Claude Code re-processes flagged chunks.

---

### Stage 5 — T2I Prompt Agent

**Responsibility:** Generate Nano Banana image prompts for each chunk and handle character consistency.

**Inputs:**
- `stage_4_chunks` from manifest
- Script theme and setting context from `stage_2_script`

**Execution:**

Two-phase process:

#### Phase A — Character & Style Card (before prompt generation)

1. **Claude Code** analyzes the script and extracts:
   - All recurring characters (names, roles)
   - Setting/time period
   - Visual tone (dark, cinematic, warm, cold)
   - Recurring motifs
2. For each character, Claude Code writes a **master character card**:
```json
{
  "character_cards": [
    {
      "character_id": "officer_michael",
      "name": "Glyndwr Michael",
      "role": "Naval courier / the dead man",
      "nano_banana_argument": "{argument name=\"officer_michael\" default=\"40-year-old gaunt British man in 1943 rumpled Royal Marines uniform, no hat, weary hollow eyes, tall and thin, pale complexion, single soft key light from the left, photorealistic, cinematic\"}",
      "appearances": [1, 3, 7, 12]
    }
  ]
}
```
3. For the overall scene style, Claude Code writes a **style card**:
```json
{
  "style_card": {
    "nano_banana_argument": "{argument name=\"scene_style\" default=\"dark cinematic, desaturated color grade, 1940s wartime Europe, documentary realism, film grain, dramatic chiaroscuro lighting, 16:9 aspect ratio, ultra photorealistic, 8K\"}",
    "consistent_elements": ["war-era setting", "dim indoor lighting", "sepia-tinted outdoor scenes", "documentary film aesthetic"]
  }
}
```

#### Phase B — Prompt Generation (one prompt per chunk)

1. **Claude Code** searches Nano Banana's `comic-storyboard.json` (363 prompts) using the chunk's content + script theme as search keywords
   - Search via the Nano Banana skill's keyword-matching approach
   - If a close match is found, use the matched prompt as base
2. If no Nano Banana match, Claude Code generates a new prompt using the Nano Banana template structure:
   - Include relevant `{argument}` placeholders from character cards and style card
   - Specify: subject, setting, lighting, camera angle, style tags, aspect ratio
   - Reference Nano Banana's prompt conventions: `ultra photorealistic`, `8K`, `cinematic`, `ar 16:9`

**Output:**
```json
{
  "character_cards": [...],
  "style_card": {...},
  "image_prompts": [
    {
      "chunk_id": 1,
      "prompt": "string — full Nano Banana prompt with {argument} placeholders",
      "nano_banana_match_id": "number or null — matched Nano Banana prompt ID if applicable",
      "characters_in_scene": ["character_id — references character_cards"],
      "scene_notes": "string — special instructions for the user"
    }
  ]
}
```

**Pipeline manifest field:** `stage_5_prompts`

**Human action:** User runs each prompt through Nano Banana (Gemini 3 Pro), downloads the resulting images, and places them in `assets/images/` as `Image_1.jpg`, `Image_2.jpg`, ..., `Image_N.jpg`.

**Tools created:**
- `tools/search_nano_banana.py` — searches the `comic-storyboard.json` by keyword, returns top N matches

---

### Stage 6 — Remotion Assembly Agent

**Responsibility:** Assemble the images + audio + subtitles into a polished YouTube video.

**Inputs:**
- `assets/voiceover.mp3` (from Stage 3)
- `assets/images/Image_1.jpg` → `Image_N.jpg` (from Stage 5 user action)
- `stage_4_chunks` (for subtitle timing)
- `stage_2_script` (for title card)

**Execution:**

1. **Claude Code** generates the video composition using the existing `war-video` Remotion project as a template:
   - Updates `src/Root.tsx` with the new script, image count, and duration
   - Maps `stage_4_chunks` to subtitle lines (each chunk = one subtitle display)
   - Configures Ken Burns zoom, transitions, and color grading per the existing war-video patterns
   - Generates a new `src/components/Scene.tsx` and `src/utils/timing.ts` adapted for this video's image count and duration
2. **Python tool** `tools/render_remotion.py`:
   - Runs `npx remotion render WarVideo --out=out/video.mp4`
   - Returns render status and output path

**Composition rules:**
- Title card: first 3 seconds, fade in/out
- Images distributed evenly across voiceover duration (Ken Burns zoom + drift)
- Subtitles synced to chunk timestamps from `stage_4_chunks`
- Transition effects between scenes (flash cut, glitch, smoke — configurable)
- Cinematic color grading: dark, desaturated, high contrast
- Film grain overlay
- Letterbox feel (dark vignette)

**Output:**
```json
{
  "video_file": "out/video.mp4",
  "duration_seconds": number,
  "resolution": "1920x1080",
  "fps": 30,
  "composition_files": ["list of modified/created source files"]
}
```

**Pipeline manifest field:** `stage_6_video`

**Files created/modified:**
- `src/Root.tsx` — main composition
- `src/components/Scene.tsx` — per-scene effects (Ken Burns, color grading)
- `src/components/Subtitles.tsx` — subtitle sync
- `src/components/Transitions.tsx` — transition effects
- `src/utils/timing.ts` — chunk-to-timestamp mapping
- `tools/render_remotion.py` — render automation

---

## 4. Pipeline Manifest

**File:** `.pipeline/state.json`

The manifest is the single source of truth for the entire pipeline. Each stage writes its outputs to the manifest and sets a `completed` flag. If the pipeline crashes, restarting picks up from the first incomplete stage.

```json
{
  "pipeline_version": "1.0.0",
  "created_at": "ISO-8601 timestamp",
  "updated_at": "ISO-8601 timestamp",
  "niche": "string",
  "elevenlabs_voice_id": "string",
  "stages": {
    "1_research": {
      "completed": false,
      "started_at": "ISO-8601 or null",
      "completed_at": "ISO-8601 or null",
      "data": null
    },
    "2_script": {
      "completed": false,
      "started_at": null,
      "completed_at": null,
      "selected_topic_rank": null,
      "data": null
    },
    "3_audio": {
      "completed": false,
      "started_at": null,
      "completed_at": null,
      "data": null
    },
    "4_chunking": {
      "completed": false,
      "started_at": null,
      "completed_at": null,
      "user_approved": false,
      "data": null
    },
    "5_t2i": {
      "completed": false,
      "started_at": null,
      "completed_at": null,
      "data": null
    },
    "6_remotion": {
      "completed": false,
      "started_at": null,
      "completed_at": null,
      "data": null
    }
  }
}
```

---

## 5. File Layout

```
d:/Claude Code/
├── .pipeline/
│   └── state.json              # Pipeline manifest (auto-generated)
├── tools/                       # Python WAT tools
│   ├── scrape_google_trends.py
│   ├── scrape_reddit.py
│   ├── scrape_youtube.py
│   ├── generate_elevenlabs_audio.py
│   ├── search_nano_banana.py
│   └── render_remotion.py
├── workflows/                   # Pipeline workflow markdown (optional orchestration)
│   └── youtube_video_pipeline.md
├── docs/
│   └── superpowers/
│       └── specs/
│           └── 2026-04-16-youtube-video-pipeline-design.md
├── war-video/                   # Existing Remotion project
│   ├── src/
│   │   ├── Root.tsx             # Modified per video
│   │   ├── components/
│   │   │   ├── Scene.tsx        # Modified per video
│   │   │   ├── Subtitles.tsx
│   │   │   ├── Transitions.tsx
│   │   │   └── ...
│   │   └── utils/
│   │       ├── timing.ts        # Modified per video
│   │       └── effects.ts
│   └── assets/
│       ├── voiceover.mp3        # Generated by Stage 3
│       └── images/              # Generated by Stage 5 (user)
│           ├── Image_1.jpg
│           ├── Image_2.jpg
│           └── ...
└── .env                         # API keys
    ├── ELEVENLABS_API_KEY=
    ├── YOUTUBE_API_KEY=
    └── SERP_API_KEY=            # Optional: for Google Trends
```

---

## 6. User Interaction Points

| Stage | Human Action Required | Decision Made |
|-------|----------------------|---------------|
| Start | Provide: niche, ElevenLabs voice ID | Input |
| Stage 1 → Stage 2 | Select 1 topic from 15 | Choice |
| Stage 3 | None (automated) | — |
| Stage 4 | Review flagged chunks, approve chunk list | Approval gate |
| Stage 5 | Run prompts through Nano Banana, download + place images | Creation |
| Stage 6 | None (automated) | — |

---

## 7. Error Handling

| Failure Point | Recovery |
|--------------|---------|
| Research scraping fails | Retry each source tool 3x with exponential backoff. If all fail, report which sources are down. |
| ElevenLabs API fails | Retry 3x. If voice ID is invalid, surface the error with ElevenLabs API docs link. |
| Audio duration ≠ script word count mismatch | Claude Code re-estimates chunk timings based on actual audio duration returned by ElevenLabs. |
| Nano Banana skill not installed | Claude Code downloads and installs it: `npx skills i YouMind-OpenLab/nano-banana-pro-prompts-recommend-skill`. Falls back to `tools/search_nano_banana.py` reading the JSON directly. |
| Remotion render fails | Surface FFmpeg/Remotion error. Check asset paths. Offer to re-run with verbose logging. |
| Image count ≠ chunk count | If user provides wrong number of images, prompt them to reconcile before Stage 6. |
| Pipeline interrupted mid-stage | On restart, check manifest. Resume from first incomplete `completed: false` stage. |

---

## 8. Skills & Dependencies

| Skill / Tool | Purpose | Install Command |
|---|---|---|
| `nano-banana-pro-prompts-recommend-skill` | Prompt library for Gemini 3 Pro | `npx skills i YouMind-OpenLab/nano-banana-pro-prompts-recommend-skill` |
| `remotion-best-practices` | Remotion video editing patterns | Already available at `C:\Users\shrey\.claude\skills\remotion-best-practices` |
| `gstack/browse` | Web scraping for research | Already available in CLAUDE.md |

**New Python packages:**
- `elevenlabs` — ElevenLabs TTS SDK
- `pydub` — audio concatenation
- `requests` — API calls

---

## 9. Implementation Priority

| Priority | Components |
|----------|-----------|
| **P0** | Pipeline manifest + orchestrator scaffold |
| **P0** | Stage 3 — ElevenLabs audio generation (most reliable first) |
| **P0** | Stage 4 — Chunking agent (most creative risk) |
| **P1** | Stage 1 — Research agents (3 scrapers + ranking) |
| **P1** | Stage 5 — Nano Banana integration + character cards |
| **P1** | Stage 2 — Script agent |
| **P2** | Stage 6 — Remotion assembly (reuses existing war-video patterns) |

P0 first — these are the hardest creative steps that benefit most from getting right before the rest of the pipeline is built around them.

---

## 10. Success Criteria

- Pipeline generates a complete video from niche → `.mp4` with no manual steps beyond the 4 interaction points listed in Section 6
- Stage 4 chunks are verified: zero broken sentences, zero orphaned clauses, all chunks 4-6s
- Stage 5 character cards produce consistent character appearance across all images of the same character
- Final video renders at 1920×1080, 30fps, with synced subtitles and Ken Burns effects
- Pipeline is resumable at any stage via the manifest
