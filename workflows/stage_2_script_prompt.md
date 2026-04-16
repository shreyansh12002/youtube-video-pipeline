# Stage 2 — Script Agent Workflow Prompt

> Claude Code executes this workflow to write the video script.

## Inputs

From manifest:
```python
from tools.manifest import load_manifest
state = load_manifest()
niche = state["niche"]
selected_topic_rank = state["stages"]["2_script"]["selected_topic_rank"]
topics = state["stages"]["1_research"]["data"]["topics"]
selected_topic = topics[selected_topic_rank - 1]
research_signals = selected_topic["research_signals"]
```

## The Task

Write a 1000-1300 word YouTube story script with hooks, mystery, and narrative completeness.

## Script Structure

### Opening Hook (first 2-3 sentences, ~40-60 words)
- Start with a provocative claim, mystery, or striking visual image
- Viewer must feel compelled to keep watching in the first 5 seconds
- **NO generic phrases** ("In today's video", "Welcome back", "Today we're exploring")
- Good hooks:
  - Provocative statement: "He was already dead when he changed the course of WWII."
  - Mystery: "They found a corpse on a Spanish beach carrying secrets that would alter the war."
  - Striking image: "The briefcase handcuffed to a drowned man's wrist contained the most dangerous lie of the century."

### Body (~900 words)
- Build tension paragraph by paragraph
- Introduce characters by what they DO, not just who they are
- Use cliffhanger pacing: end paragraphs on forward-moving revelations
- Mix sentence lengths: short for impact, longer for atmosphere
- Show, don't tell

### Resolution (final 3-4 sentences, ~60-80 words)
- Satisfying payoff that ties the narrative together
- End on a powerful final image or thought
- Something quotable or haunting

## Quality Rules (Enforced)

1. **No exposition dumps** — every paragraph advances the story
2. **Present tense preferred** — creates immediacy
3. **Active voice throughout**
4. **No hedging** — confident, declarative statements
5. **Specific details** — names, dates, places over generic "some people"
6. **Word count:** 1000-1300 words (±5% = 950-1365 acceptable)
7. **No filler phrases** ("in today's video", "basically", "so basically")

## Output Format

```python
from tools.manifest import complete_stage
from pathlib import Path

script_output = {
    "topic": "string — full topic title",
    "rank": number,
    "title": "string — suggested YouTube title (under 60 chars)",
    "script": "string — full script text",
    "word_count": number,
    "hook_preview": "string — first 50 words for thumbnail context",
    "hook_type": "mystery | provocative_claim | striking_image | question",
    "setting": "string — time and place",
    "characters": [
        {
            "name": "string",
            "role": "string",
            "description": "string — 1-2 sentence physical description"
        }
    ]
}

complete_stage("2_script", script_output)

# Also write script text to .pipeline/current_script.txt for Stage 3
Path(".pipeline/current_script.txt").write_text(script_output["script"], encoding="utf-8")
```

## Word Count Validation

```python
word_count = len(script_output["script"].split())
print(f"Word count: {word_count}")
if not 950 <= word_count <= 1365:
    print(f"WARNING: Word count {word_count} outside acceptable range 950-1365")
```

Rewrite until within range.

## YouTube Title Suggestions

Generate 3 title options:
1. **Hook-based:** "The [adjective] [noun] That [verb past tense]" — e.g., "The Dead Spy Who Fooled Hitler"
2. **Question-based:** "[Question about mystery]" — e.g., "How Did a Corpse Win WWII?"
3. **Number list:** "[Number] [adjective] [nouns]" — e.g., "3 Secrets Hidden in a Dead Man's Pocket"

Include all 3 in output. User picks one or writes their own.
