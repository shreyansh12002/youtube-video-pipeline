# YouTube Video Pipeline — Workflow Guide

> This document is the **operational manual** for Claude Code agents executing the pipeline.
> It tells the agent WHAT to do at each stage and HOW to use the tools.

## Prerequisites

Before starting, verify:
1. `.env` exists with all required API keys filled in
2. `war-video/` Remotion project is present and has been tested with `npm run start`
3. Nano Banana skill is installed: `npx skills i YouMind-OpenLab/nano-banana-pro-prompts-recommend-skill`
4. `tools/nano_banana_prompts/comic-storyboard.json` exists

## Pipeline Start

User provides:
- `niche` — the topic niche (e.g., "WWII intelligence operations")
- `elevenlabs_voice_id` — the ElevenLabs voice ID to use

```python
from tools.manifest import init_pipeline, get_first_incomplete_stage

state = init_pipeline(niche=niche, elevenlabs_voice_id=voice_id)
current = get_first_incomplete_stage()
# → "1_research"
```

## Stage Execution Loop

For each stage, follow the corresponding workflow prompt file:

| Stage | Workflow File | Human Gate? |
|-------|--------------|-------------|
| 1 — Research | `workflows/stage_1_research_prompt.md` | Yes — topic selection |
| 2 — Script | `workflows/stage_2_script_prompt.md` | No |
| 3 — Audio | `tools/generate_elevenlabs_audio.py` (run directly) | No |
| 4 — Chunking | `workflows/stage_4_chunking_prompt.md` | Yes — chunk approval |
| 5 — T2I | `workflows/stage_5_t2i_prompt.md` | Yes — image generation |
| 6 — Remotion | `workflows/stage_6_remotion_prompt.md` | No |

## Resuming an Interrupted Pipeline

```python
from tools.manifest import get_first_incomplete_stage, get_pipeline_summary

summary = get_pipeline_summary()
if summary["all_complete"]:
    print("Pipeline complete. Video at: war-video/out/video.mp4")
else:
    current = get_first_incomplete_stage()
    print(f"Resume from stage: {current}")
    # Read the corresponding workflow prompt and continue
```

## Pipeline Exit

When all stages are complete:

```python
from tools.manifest import is_pipeline_complete, load_manifest
state = load_manifest()
video_path = "war-video/out/video.mp4"
print(f"Done! Video at: {video_path}")
print(f"Duration: {state['stages']['6_remotion']['data']['duration_seconds']}s")
```

## Tool Quick Reference

| Tool | Purpose | Stage |
|------|---------|-------|
| `tools/manifest.py` | Read/write pipeline state | All |
| `tools/generate_elevenlabs_audio.py` | ElevenLabs TTS | 3 |
| `tools/scrape_google_trends.py` | Google keyword research | 1 |
| `tools/scrape_reddit.py` | Reddit engagement research | 1 |
| `tools/scrape_youtube.py` | YouTube demand research | 1 |
| `tools/search_nano_banana.py` | Nano Banana prompt search | 5 |
| `tools/render_remotion.py` | Run Remotion render | 6 |
