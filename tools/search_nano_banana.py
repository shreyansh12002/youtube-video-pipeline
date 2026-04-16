"""
tools/search_nano_banana.py — Stage 5: Search Nano Banana prompt library.

Usage:
    python tools/search_nano_banana.py "war officer nighttime fog" --top 3
    python tools/search_nano_banana.py "surreal dissolving figure" --top 2
    python tools/search_nano_banana.py "dark cinematic warehouse 1940" --top 5

Searches the comic-storyboard.json by keyword matching.
Returns top N matches with full prompt details.
"""

import argparse
import json
import sys
from pathlib import Path

# Ensure stdout/stderr handle Unicode on Windows
if sys.platform == "win32":
    for _stream in [sys.stdout, sys.stderr]:
        try:
            _stream.reconfigure(encoding="utf-8", errors="replace")
            break
        except Exception:
            pass

PROMPTS_PATH = Path(__file__).parent / "nano_banana_prompts" / "comic-storyboard.json"


def load_prompts() -> list[dict]:
    """Load the Nano Banana prompt library."""
    if not PROMPTS_PATH.exists():
        raise FileNotFoundError(
            f"Nano Banana prompts not found at {PROMPTS_PATH}. "
            f"Run: curl -sL 'https://raw.githubusercontent.com/YouMind-OpenLab/nano-banana-pro-prompts-recommend-skill/main/references/comic-storyboard.json' "
            f"-o tools/nano_banana_prompts/comic-storyboard.json"
        )
    with open(PROMPTS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def search_prompts(query: str, prompts: list[dict], top_n: int = 3) -> list[dict]:
    """
    Search prompts by keyword matching on title, description, and content.
    Returns top N matches sorted by relevance score.
    """
    query_words = query.lower().split()
    scored = []

    for prompt in prompts:
        score = 0
        matched_keywords = []

        title = prompt.get("title", "").lower()
        description = prompt.get("description", "").lower()
        content = prompt.get("content", "").lower()

        for word in query_words:
            if len(word) < 3:
                continue
            if word in title:
                score += 10
                matched_keywords.append(f"title:{word}")
            if word in description:
                score += 5
                matched_keywords.append(f"desc:{word}")
            if word in content:
                score += 2
                matched_keywords.append(f"content:{word}")

        if query.lower() in content:
            score += 15
            matched_keywords.append(f"phrase:{query.lower()}")

        if score > 0:
            scored.append({
                "id": prompt.get("id"),
                "title": prompt.get("title"),
                "description": prompt.get("description"),
                "content": prompt.get("content"),
                "source_media": prompt.get("sourceMedia", []),
                "need_reference_images": prompt.get("needReferenceImages", False),
                "score": score,
                "matched_keywords": matched_keywords,
            })

    scored.sort(key=lambda x: x["score"], reverse=True)
    return scored[:top_n]


def render_prompt_for_cli(prompt: dict) -> str:
    """Format a prompt entry for terminal display."""
    return (
        f"\n{'='*60}\n"
        f"ID: {prompt['id']} | Score: {prompt['score']}\n"
        f"Title: {prompt['title']}\n"
        f"Description: {prompt['description']}\n"
        f"Keywords: {', '.join(prompt['matched_keywords'])}\n"
        f"{'='*60}\n"
        f"\nPROMPT:\n{prompt['content']}\n"
    )


def main():
    parser = argparse.ArgumentParser(description="Search Nano Banana prompt library")
    parser.add_argument("query", help="Search query (keywords or phrase)")
    parser.add_argument("--top", "-n", type=int, default=3,
                        help="Number of top results to return (default: 3)")
    parser.add_argument("--output", "-o",
                        help="Output JSON path (prints to stdout if omitted)")
    parser.add_argument("--json-only", action="store_true",
                        help="Output only the JSON array, no formatting")
    args = parser.parse_args()

    print(f"Searching Nano Banana for: {args.query}", file=sys.stderr)

    prompts = load_prompts()
    print(f"  Loaded {len(prompts)} prompts from library", file=sys.stderr)

    results = search_prompts(args.query, prompts, top_n=args.top)

    if not results:
        print(f"No matches found for: {args.query}", file=sys.stderr)
        sys.exit(0)

    print(f"  Found {len(results)} matches\n", file=sys.stderr)

    if args.json_only:
        print(json.dumps(results, indent=2, ensure_ascii=False))
    else:
        for result in results:
            print(render_prompt_for_cli(result))

    if args.output:
        Path(args.output).parent.mkdir(parents=True, exist_ok=True)
        with open(args.output, "w", encoding="utf-8") as f:
            json.dump(results, f, indent=2, ensure_ascii=False)
        print(f"\nResults written to: {args.output}", file=sys.stderr)


if __name__ == "__main__":
    main()
