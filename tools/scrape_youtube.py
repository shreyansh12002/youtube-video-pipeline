"""
tools/scrape_youtube.py — Stage 1: Research YouTube audience demand.

Usage:
    python tools/scrape_youtube.py "WWII spy documentaries" --output .pipeline/youtube_research.json

Uses YouTube Data API v3 if YOUTUBE_API_KEY is set.
Falls back to scraping YouTube search results page if no API key.
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import URLError

YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3"

try:
    import requests
    HAS_REQUESTS = True
except ImportError:
    HAS_REQUESTS = False


def scrape_with_api(query: str, output_path: str) -> dict:
    """Use YouTube Data API v3 to search for videos."""
    api_key = os.environ.get("YOUTUBE_API_KEY", "")
    if not api_key:
        raise RuntimeError("YOUTUBE_API_KEY not set")

    # Search for videos
    search_url = f"{YOUTUBE_API_BASE}/search"
    search_params = {
        "part": "snippet",
        "q": query,
        "type": "video",
        "maxResults": 20,
        "key": api_key,
        "relevanceLanguage": "en",
    }

    print("  Calling YouTube Data API (search)...")
    search_response = requests.get(search_url, params=search_params, timeout=15)
    if search_response.status_code != 200:
        raise RuntimeError(f"YouTube API error: {search_response.status_code} {search_response.text}")

    search_results = search_response.json()
    video_ids = [item["id"]["videoId"] for item in search_results.get("items", [])]

    # Get video statistics
    videos_url = f"{YOUTUBE_API_BASE}/videos"
    videos_params = {
        "part": "statistics,contentDetails,snippet",
        "id": ",".join(video_ids),
        "key": api_key,
    }

    print("  Calling YouTube Data API (statistics)...")
    videos_response = requests.get(videos_url, params=videos_params, timeout=15)
    video_stats = {}
    if videos_response.status_code == 200:
        for item in videos_response.json().get("items", []):
            video_stats[item["id"]] = {
                "views": int(item.get("statistics", {}).get("viewCount", 0)),
                "likes": int(item.get("statistics", {}).get("likeCount", 0)),
                "duration": item.get("contentDetails", {}).get("duration", ""),
                "published": item.get("snippet", {}).get("publishedAt", ""),
                "channel": item.get("snippet", {}).get("channelTitle", ""),
            }

    # Build results
    results = []
    for item in search_results.get("items", []):
        video_id = item["id"]["videoId"]
        stats = video_stats.get(video_id, {})
        snippet = item["snippet"]

        results.append({
            "video_id": video_id,
            "title": snippet.get("title", ""),
            "description": snippet.get("description", ""),
            "channel": snippet.get("channelTitle", ""),
            "published_at": snippet.get("publishedAt", ""),
            "views": stats.get("views", 0),
            "likes": stats.get("likes", 0),
            "url": f"https://youtube.com/watch?v={video_id}",
        })

    # Analysis
    analysis = _analyze_videos(results, query)

    output = {
        "query": query,
        "source": "youtube_data_api_v3",
        "results": results,
        "analysis": analysis,
    }

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    return output


def scrape_without_api(query: str, output_path: str) -> dict:
    """Fallback: scrape YouTube search page HTML directly."""
    search_url = f"https://www.youtube.com/results?search_query={query.replace(' ', '+')}"

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    }

    print("  Using direct scrape fallback (no API key)...")
    req = Request(search_url, headers=headers)
    with urlopen(req, timeout=20) as response:
        html = response.read().decode("utf-8")

    # Extract video IDs and titles from HTML
    video_pattern = r'"videoId":"([a-zA-Z0-9_-]{11})".*?"title":"([^"]+)"'
    matches = re.findall(video_pattern, html)

    results = []
    seen_ids = set()
    for video_id, title in matches:
        if video_id in seen_ids or len(results) >= 20:
            continue
        seen_ids.add(video_id)
        results.append({
            "video_id": video_id,
            "title": title.replace("\\u0026", "&"),
            "description": "",
            "channel": "",
            "views": 0,
            "likes": 0,
            "url": f"https://youtube.com/watch?v={video_id}",
        })

    output = {
        "query": query,
        "source": "direct_scrape",
        "results": results,
        "analysis": {"note": "Limited data — views/likes not available without API"},
    }

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    return output


def _analyze_videos(results: list[dict], query: str) -> dict:
    """Analyze YouTube results to find audience desire signals."""
    if not results:
        return {}

    sorted_by_views = sorted(results, key=lambda r: r["views"], reverse=True)
    titles = [r["title"] for r in results]

    return {
        "total_results": len(results),
        "total_views": sum(r["views"] for r in results),
        "avg_views": sum(r["views"] for r in results) / len(results) if results else 0,
        "top_5_by_views": [
            {"title": r["title"], "views": r["views"], "url": r["url"]}
            for r in sorted_by_views[:5]
        ],
        "title_patterns": _extract_title_patterns(titles),
        "audience_desire_signals": _extract_desire_signals(results),
    }


def _extract_title_patterns(titles: list[str]) -> list[str]:
    """Extract common title patterns (hooks, structures)."""
    patterns = []
    hooks = [
        ("The truth about", "revelation hook"),
        ("How", "how-to/educational"),
        ("Why", "explanation hook"),
        ("What", "curiosity hook"),
        ("Secret", "mystery hook"),
        ("You didn't know", "surprise hook"),
        ("The real story", "authentic hook"),
        ("Untold", "underexplored hook"),
    ]

    for phrase, pattern_name in hooks:
        if any(phrase.lower() in t.lower() for t in titles):
            patterns.append(pattern_name)

    return patterns


def _extract_desire_signals(results: list[dict]) -> list[str]:
    """What audiences clearly want more of."""
    signals = []
    high_view = [r for r in results if r["views"] > 100_000]
    if high_view:
        signals.append(f"{len(high_view)} videos with 100K+ views — high demand confirmed")
    if len(results) > 10:
        signals.append(f"{len(results)} relevant results — active topic")
    low_satisfaction = [r for r in results if r["views"] > 10_000 and r["likes"] < 100]
    if low_satisfaction:
        signals.append(f"{len(low_satisfaction)} videos with low engagement despite views — opportunity gap")
    return signals


def main():
    parser = argparse.ArgumentParser(description="Scrape YouTube for audience demand research")
    parser.add_argument("query", help="The topic/niche to research on YouTube")
    parser.add_argument("--output", "-o", default=".pipeline/youtube_research.json",
                        help="Output JSON path")
    args = parser.parse_args()

    print(f"Researching YouTube demand for: {args.query}")

    output = None
    if os.environ.get("YOUTUBE_API_KEY") and HAS_REQUESTS:
        try:
            output = scrape_with_api(args.query, args.output)
            print(f"  Got {len(output['results'])} results via YouTube API")
        except Exception as e:
            print(f"  YouTube API failed: {e}")
            output = None

    if output is None:
        output = scrape_without_api(args.query, args.output)
        print(f"  Got {len(output['results'])} results via direct scrape")

    Path(args.output).parent.mkdir(parents=True, exist_ok=True)

    print(f"\nResults written to: {args.output}")
    print(f"\nTop 5 by views:")
    for v in output.get("analysis", {}).get("top_5_by_views", [])[:5]:
        print(f"  [{v['views']:,} views] {v['title'][:70]}")


if __name__ == "__main__":
    main()
