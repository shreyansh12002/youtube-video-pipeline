# Stage 1 — Research Agent Workflow Prompt

> Claude Code executes this workflow to discover 15 viral-worthy topics within the given niche.

## Inputs

From manifest:
```python
from tools.manifest import load_manifest
state = load_manifest()
niche = state["niche"]  # e.g., "WWII intelligence operations"
```

## The Task

Discover 15 topics that YouTube audiences want to watch. Combine signals from Google, Reddit, and YouTube.

## Execution Steps

### Step 1: Generate Search Query Strategy

Based on the niche, generate a list of search queries for each source:

**Google Trends queries** (generate 5-8):
- Core topic queries
- Subtopic queries
- "Why do people search X" queries
- "How to" / "What is" queries (educational demand)
- Controversy / mystery queries

**Reddit subreddits + search terms:**
- Identify 3-5 relevant subreddits
- Write 2-3 search terms per subreddit

**YouTube search terms:**
- Exact match queries
- Broader topic queries
- Related topic queries
- "Documentary" / "Story" variations (your videos are story-based)

### Step 2: Run Research Tools

Run all three scrapers in parallel:

```bash
python tools/scrape_google_trends.py "<primary_query>" --output .pipeline/google_trends.json
python tools/scrape_reddit.py "<niche>" --output .pipeline/reddit_research.json
python tools/scrape_youtube.py "<niche>" --output .pipeline/youtube_research.json
```

### Step 3: Analyze Combined Signals

Read the output from all three tools. For each potential topic, compile:
1. **Google signal:** Is there search demand?
2. **Reddit signal:** Are communities actively discussing this? What questions?
3. **YouTube signal:** Do videos exist? Are they getting views? Is there an engagement gap?

### Step 4: Rank and Select Top 15 Topics

Score each topic 1-5 on:
- **Search demand** — Clear evidence of people actively searching
- **Narrative hook** — Can this be told as a compelling story with mystery/hooks?
- **Visual potential** — Can this be illustrated with AI-generated images?
- **Audience gap** — Are existing videos missing something?
- **Uniqueness** — Fresh topic or overdone?

Select top 15 by total score.

### Step 5: Format Output

```python
from tools.manifest import complete_stage

topics_output = {
    "topics": [
        {
            "rank": 1,
            "title": "string",
            "hook_angle": "string — 1-2 sentence hook for the viewer (no spoilers)",
            "research_signals": {
                "google_trends": "string",
                "reddit": "string",
                "youtube": "string"
            },
            "total_score": float,
            "subreddits_mentioned": ["list of relevant subreddits"],
            "youtube_engagement_gap": "string — note if gap found"
        }
        # ... 15 total
    ]
}

complete_stage("1_research", topics_output)
```

## Output Requirements

- Exactly 15 topics
- Each topic has a clear hook_angle (1-2 sentences, viewer-focused, NO spoilers)
- Topics should be diverse within the niche (different angles, sub-topics, story types)
- No generic topics ("History of X"). Make them specific stories or angles.

## Example Format

```json
{
  "topics": [
    {
      "rank": 1,
      "title": "Operation Mincemeat: The Corpse That Saved WWII",
      "hook_angle": "A dead homeless man was turned into a fake British officer — and his body fooled Hitler into moving his entire army.",
      "research_signals": {
        "google_trends": "Highest autocomplete volume, 3 'how' questions in top 10",
        "reddit": "12K+ upvotes on r/WWII post, top comment: 'never heard this story'",
        "youtube": "Top video 2.1M views, comments requesting 'full documentary'"
      },
      "total_score": 23,
      "subreddits_mentioned": ["WWII", "History", "AskHistorians"],
      "youtube_engagement_gap": "No dedicated story-video with cinematic treatment exists"
    }
  ]
}
```

## Human Gate

Present the 15 topics to the user and ask them to select one (by rank number or title).

```python
from tools.manifest import update_stage_field
# user_selected_rank is the number the user picks (1-15)
update_stage_field("2_script", "selected_topic_rank", user_selected_rank)
```
