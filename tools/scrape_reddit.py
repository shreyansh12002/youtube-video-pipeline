"""
tools/scrape_reddit.py — Stage 1: Research Reddit community discussions.

Usage:
    python tools/scrape_reddit.py "WWII intelligence" --subreddits history,WWII --output .pipeline/reddit_research.json

Uses Reddit JSON API (no authentication required for public posts).
"""

import argparse
import json
import re
import sys
import time
from collections import Counter
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import URLError

REDDIT_API = "https://www.reddit.com"


def get_subreddits(niche: str) -> list[str]:
    """Guess relevant subreddits from niche keywords."""
    niche_lower = niche.lower()
    guesses = []

    topic_map = {
        "history": ["History", "AskHistorians", "historymemes"],
        "wwii": ["WWII", "AskHistorians", "HistoryPorn"],
        "war": ["WarCollege", "CombatFootage", "History"],
        "crime": ["TrueCrime", "UnresolvedMysteries", "CRIME"],
        "science": ["science", "askscience", "Space"],
        "tech": ["technology", "programming", "tech"],
        "politics": ["politics", "worldnews", "NeutralPolitics"],
        "health": ["health", "medicine", "askscience"],
        "finance": ["finance", "investing", "wallstreetbets"],
        "ai": ["artificial", "MachineLearning", "ChatGPT"],
    }

    for keyword, subs in topic_map.items():
        if keyword in niche_lower:
            guesses.extend(subs)

    # Remove duplicates while preserving order
    seen = set()
    result = []
    for s in guesses:
        if s not in seen:
            seen.add(s)
            result.append(s)
    return result


def fetch_subreddit(subreddit: str, search_query: str, limit: int = 25) -> list[dict]:
    """Fetch posts from a subreddit matching a search query."""
    url = f"{REDDIT_API}/r/{subreddit}/search.json"
    params = f"?q={search_query}&restrict_sr=1&sort=top&limit={limit}"
    full_url = f"{url}{params}"

    headers = {
        "User-Agent": "YouTubeVideoPipeline/1.0 (research tool; contact: shreyansh@example.com)",
        "Accept": "application/json",
    }

    try:
        req = Request(full_url, headers=headers)
        with urlopen(req, timeout=15) as response:
            data = json.loads(response.read().decode("utf-8"))
    except URLError as e:
        print(f"    Warning: Could not fetch r/{subreddit}: {e}")
        return []

    posts = []
    for child in data.get("data", {}).get("children", []):
        post = child.get("data", {})
        if not post.get("title"):
            continue

        posts.append({
            "subreddit": subreddit,
            "title": post.get("title", ""),
            "score": post.get("score", 0),
            "num_comments": post.get("num_comments", 0),
            "upvote_ratio": post.get("upvote_ratio", 0),
            "url": f"https://reddit.com{post.get('permalink', '')}",
            "selftext": post.get("selftext", ""),
            "created_utc": post.get("created_utc", 0),
            "discussion_themes": _extract_discussion_themes(
                post.get("title", "") + " " + post.get("selftext", "")
            ),
        })

    return posts


def _extract_discussion_themes(text: str) -> list[str]:
    """Extract discussion themes: questions people ask, controversies, stories."""
    text_lower = text.lower()
    questions = re.findall(r"[^.!?]*\?[.!?]?", text_lower)
    why_patterns = re.findall(r"\b(why|how|what)\s[\w\s]{5,60}[.!?]?", text_lower)

    themes = []
    themes.extend([q.strip() for q in questions[:5] if len(q.strip()) > 10])
    themes.extend([p.strip() for p in why_patterns[:5] if len(p.strip()) > 10])

    seen = set()
    unique = []
    for t in themes:
        if t not in seen:
            seen.add(t)
            unique.append(t)
    return unique[:10]


def analyze_engagement(posts: list[dict]) -> dict:
    """Analyze engagement patterns across posts."""
    if not posts:
        return {"top_posts": [], "avg_score": 0, "total_comments": 0}

    sorted_posts = sorted(posts, key=lambda p: p["score"], reverse=True)
    top_posts = sorted_posts[:10]

    return {
        "top_posts": [
            {
                "title": p["title"],
                "score": p["score"],
                "comments": p["num_comments"],
                "subreddit": p["subreddit"],
                "themes": p["discussion_themes"],
            }
            for p in top_posts
        ],
        "avg_score": sum(p["score"] for p in posts) / len(posts),
        "total_comments": sum(p["num_comments"] for p in posts),
        "highest_scoring_theme": _most_common_theme(posts),
    }


def _most_common_theme(posts: list[dict]) -> str:
    """Find the most frequently discussed theme."""
    all_themes = []
    for post in posts:
        all_themes.extend(post.get("discussion_themes", []))
    if not all_themes:
        return ""
    words = " ".join(all_themes).lower().split()
    word_counts = Counter(words)
    return ", ".join(w for w, _ in word_counts.most_common(3))


def main():
    parser = argparse.ArgumentParser(description="Scrape Reddit for niche community discussions")
    parser.add_argument("niche", help="The niche/topic to research")
    parser.add_argument("--subreddits", "-s",
                        help="Comma-separated subreddits (auto-detected if omitted)")
    parser.add_argument("--output", "-o", default=".pipeline/reddit_research.json",
                        help="Output JSON path")
    parser.add_argument("--limit", "-l", type=int, default=25,
                        help="Posts per subreddit")
    args = parser.parse_args()

    print(f"Researching Reddit discussions for: {args.niche}")

    if args.subreddits:
        subreddits = [s.strip() for s in args.subreddits.split(",")]
    else:
        subreddits = get_subreddits(args.niche)

    print(f"Subreddits: {', '.join(subreddits)}")

    all_posts = []
    for subreddit in subreddits:
        print(f"  Fetching r/{subreddit}...")
        posts = fetch_subreddit(subreddit, args.niche, limit=args.limit)
        all_posts.extend(posts)
        print(f"    {len(posts)} posts")
        time.sleep(0.5)  # Rate limit protection

    print(f"\nTotal posts collected: {len(all_posts)}")

    engagement = analyze_engagement(all_posts)
    output = {
        "niche": args.niche,
        "subreddits_searched": subreddits,
        "posts_collected": len(all_posts),
        "engagement": engagement,
        "all_posts_sample": all_posts[:50],
    }

    Path(args.output).parent.mkdir(parents=True, exist_ok=True)
    with open(args.output, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print(f"\nResults written to: {args.output}")
    print(f"\nTop engaging posts:")
    for p in engagement["top_posts"][:5]:
        print(f"  [{p['score']:,} upvotes] r/{p['subreddit']}: {p['title'][:80]}")


if __name__ == "__main__":
    main()
