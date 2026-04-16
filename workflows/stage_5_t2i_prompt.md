# Stage 5 — T2I Prompt Agent Workflow Prompt

> Claude Code executes this workflow to generate Nano Banana image prompts with character consistency.

## Inputs

From manifest:
```python
from tools.manifest import load_manifest
state = load_manifest()
chunks = state["stages"]["4_chunking"]["data"]["chunks"]
script = state["stages"]["2_script"]["data"]["script"]
```

## Execution

### Phase A: Character & Style Cards (DO THIS FIRST)

Before generating ANY image prompts:

1. **Read the full script** to identify:
   - All recurring characters (names, physical descriptions, roles)
   - The time period and setting
   - The visual tone (dark, warm, cold, cinematic)
   - Recurring objects/motifs

2. **Write one master character card per character:**

```json
{
  "character_cards": [
    {
      "character_id": "officer_martin",
      "name": "Major William Martin (fictional)",
      "role": "Drowned courier carrying false invasion plans",
      "nano_banana_argument": "{argument name=\"officer_martin\" default=\"tall gaunt 35-year-old British Naval officer in rumpled 1943 Royal Marines uniform, no hat, hollow weary eyes, pale complexion, soft single key light from the left, dark cinematic mood, photorealistic, 8K\"}",
      "appearances": [2, 5, 9, 14],
      "notes": "Consistent: same face, same uniform, same lighting across all scenes"
    }
  ]
}
```

3. **Write one style card:**

```json
{
  "style_card": {
    "nano_banana_argument": "{argument name=\"scene_style\" default=\"dark cinematic documentary, 1940s wartime Europe, desaturated color grade, dramatic chiaroscuro lighting, film grain, ultra photorealistic, 8K, 16:9 aspect ratio\"}",
    "consistent_elements": ["war-era setting", "dim indoor lighting", "sepia outdoor scenes", "documentary realism"]
  }
}
```

### Phase B: Image Prompt Generation (one per chunk)

For each chunk in `stage_4_chunks.json`:

1. **Search Nano Banana first:**
```bash
python tools/search_nano_banana.py "<chunk description keywords>" --top 1 --output .pipeline/nano_temp.json
```
Use the matched prompt as BASE if score >= 10. If score < 10, generate from scratch.

2. **Build the final prompt:**
   - Start with Nano Banana template (if matched) OR write fresh
   - Inject character `{argument}` placeholders from character cards
   - Inject `scene_style` argument
   - Specify: subject, setting, lighting, camera angle, aspect ratio
   - Reference Nano Banana conventions: `ultra photorealistic`, `8K`, `cinematic`
   - **Include all characters that appear in this chunk**

3. **Write the image prompt entry:**

```json
{
  "chunk_id": 1,
  "prompt": "A dark war-era room in London, 1943. British intelligence officers sit around a wooden table covered in maps and forged documents. Soft lamplight illuminates their tense faces. Heavy cigarette smoke hangs in the air. {argument name=\"scene_style\" default=\"dark cinematic documentary, 1940s wartime Europe, desaturated color grade, dramatic chiaroscuro lighting, film grain, ultra photorealistic, 8K, 16:9 aspect ratio\"}",
  "nano_banana_match_id": null,
  "nano_banana_match_title": null,
  "characters_in_scene": [],
  "scene_notes": "Wide establishing shot, documentary feel"
}
```

### Output

Save to `.pipeline/stage_5_prompts.json`:

```json
{
  "character_cards": [...],
  "style_card": {...},
  "image_prompts": [...]
}
```

Then:
```python
from tools.manifest import complete_stage
with open(".pipeline/stage_5_prompts.json") as f:
    prompts_data = json.load(f)
complete_stage("5_t2i", prompts_data)
```

## Critical Rules

- **Character consistency is critical** — every prompt must reference the same `{argument}` names for the same characters
- **Never omit characters** — if a character appears in a chunk, include them in the prompt
- **Aspect ratio MUST be 16:9** — YouTube standard
- **Nano Banana format** — use `{argument name="..." default="..."}` for all variable elements
- Use `tools/search_nano_banana.py` to search the comic-storyboard.json library

## Human Action Gate

After generating all prompts:
1. Print the prompts organized by chunk number
2. Tell the user: "Run each prompt through Nano Banana (Gemini 3 Pro image generation). Download the resulting images and place them in `war-video/assets/images/` as `Image_1.jpg`, `Image_2.jpg`, ..., `Image_N.jpg`"
3. Verify image count matches chunk count before proceeding to Stage 6
