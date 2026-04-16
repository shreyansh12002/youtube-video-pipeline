# Stage 4 — Chunking Agent Workflow Prompt

> Claude Code executes this workflow to split the script into timestamped 4-6s sentence chunks.

## Inputs

Read from manifest:
```python
from tools.manifest import load_manifest
state = load_manifest()
script_text = state["stages"]["2_script"]["data"]["script"]
audio_duration = state["stages"]["3_audio"]["data"]["duration_seconds"]
```

## The Task

Split the script into chunks using the rules below. Output a JSON file.

## Chunking Rules (Strictly Enforced)

1. **Complete thoughts only** — Never split mid-sentence. Each chunk must be a standalone sentence.
2. **4-6 second target** — Average speaking rate: 150 wpm (2.5 words/second). Target 10-15 words per chunk.
3. **Long-sentence split** — If a sentence exceeds 6s (~15 words), split at a natural conjunction boundary (`and`, `but`, `however`, `until`, `when`, `because`, `which`, `where`) that preserves grammatical completeness.
4. **No orphan clauses** — After splitting, each result must still read as a complete sentence.
5. **Flow preservation** — Adjacent chunks should read as natural narrative. If a split breaks the flow, add a transitional word at the beginning of the next chunk ("But then...", "And so...", "Meanwhile...").
6. **Minimum 4s** — Merge very short sentences (<4s) with the following sentence.

## Duration Estimation

```
estimated_seconds = word_count / 2.5
```

Add 0.3s per comma, 0.5s per ellipsis (`...`), 0.2s per question mark.

## Output Format

Write to `.pipeline/stage_4_chunks.json`:

```json
{
  "chunks": [
    {
      "chunk_id": 1,
      "sentence_text": "Night settles over wartime Europe like a heavy curtain.",
      "word_count": 10,
      "estimated_duration_s": 4.0,
      "start_ms": 0,
      "end_ms": 4000,
      "split_note": null
    },
    {
      "chunk_id": 2,
      "sentence_text": "In its shadows moves a man who shouldn't exist.",
      "word_count": 9,
      "estimated_duration_s": 3.6,
      "start_ms": 4000,
      "end_ms": 7600,
      "split_note": null
    }
  ],
  "total_chunks": N,
  "total_estimated_duration_s": float,
  "actual_audio_duration_s": float,
  "difference_s": float,
  "split_notes": ["note about any non-obvious split decisions"]
}
```

## Steps

1. Read the script from `.pipeline/state.json` → `stages.2_script.data.script`
2. Split script into sentences on `.` `?` `!` followed by whitespace
3. Estimate duration for each sentence
4. Apply merge rules (short sentences → combine with next)
5. Apply split rules (long sentences → split at conjunctions)
6. Calculate `start_ms` and `end_ms` by accumulating durations from start
7. Verify total estimated duration is within ±10% of actual audio duration
8. Write output to `.pipeline/stage_4_chunks.json`
9. Print the chunk list for user review

## Human Review Gate

After writing the JSON, present the chunk list to the user in this format:

```
Chunk 1 [0:00–0:04] → "Night settles over wartime Europe like a heavy curtain."
Chunk 2 [0:04–0:08] → "In its shadows moves a man who shouldn't exist."
...
```

User can flag any chunks. If flagged:
- Re-apply the rules to that chunk
- Rewrite `.pipeline/stage_4_chunks.json`
- Re-present for approval

Once approved:
```python
from tools.manifest import update_stage_field, complete_stage
update_stage_field("4_chunking", "user_approved", True)
with open(".pipeline/stage_4_chunks.json") as f:
    chunks_data = json.load(f)
complete_stage("4_chunking", chunks_data)
```

## Important

- Do NOT hallucinate or simplify the script. Every word in the final chunks must exactly match the original script text.
- Do NOT reorder chunks. Maintain script order.
- If a sentence is exactly 4-6s, leave it as-is.
- Punctuation within quotes counts toward duration.
