"""
tools/scrape_google_trends.py — Stage 1: Research Google search demand.

Usage:
    python tools/scrape_google_trends.py "WWII spy operations" --output .pipeline/google_trends.json

Uses SerpAPI if SERP_API_KEY is set, else Google autocomplete fallback.
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import URLError
import time

# Optional: use requests for SerpAPI
try:
    import requests
    HAS_REQUESTS = True
except ImportError:
    HAS_REQUESTS = False


def scrape_with_serpapi(query: str, output_path: str) -> dict:
    """Scrape Google search results using SerpAPI."""
    api_key = os.environ.get("SERP_API_KEY", "")
    if not api_key:
        raise RuntimeError("SERP_API_KEY not set")

    url = "https://serpapi.com/search.json"
    params = {
        "q": query,
        "api_key": api_key,
        "num": 20,
        "engine": "google",
    }

    response = requests.get(url, params=params, timeout=30)
    if response.status_code != 200:
        raise RuntimeError(f"SerpAPI error: {response.status_code} {response.text}")

    data = response.json()
    results = []

    for result in data.get("organic_results", [])[:20]:
        results.append({
            "title": result.get("title", ""),
            "snippet": result.get("snippet", ""),
            "link": result.get("link", ""),
        })

    output = {
        "query": query,
        "source": "serpapi",
        "results": results,
        "trend_signals": _extract_trend_signals(results),
    }

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    return output


def scrape_with_google_autocomplete(query: str, output_path: str) -> dict:
    """Scrape Google autocomplete suggestions as a free alternative."""
    suggestions_url = "https://suggestqueries.google.com/complete/search"
    params = {
        "client": "firefox",
        "q": query,
    }

    req = Request(suggestions_url, headers={"User-Agent": "Mozilla/5.0"})
    with urlopen(req, timeout=15) as response:
        data = json.loads(response.read().decode("utf-8"))

    suggestions = data[1] if len(data) > 1 else []

    results = [
        {"title": s, "snippet": f"Autocomplete for: {query}", "link": ""}
        for s in suggestions
    ]

    output = {
        "query": query,
        "source": "google_autocomplete",
        "results": results,
        "trend_signals": _extract_trend_signals_from_text(suggestions),
    }

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    return output


def _extract_trend_signals(results: list[dict]) -> dict:
    """Analyze results to extract trend signals."""
    titles_text = " ".join(r.get("title", "") + " " + r.get("snippet", "") for r in results).lower()

    question_pattern = r"(how|why|what|when|where|who|which)\s[\w\s]+[?]"
    questions = re.findall(question_pattern, titles_text, re.IGNORECASE)

    return {
        "question_count": len(questions),
        "questions": questions[:10],
        "topics": _extract_noun_phrases(titles_text)[:10],
    }


def _extract_trend_signals_from_text(texts: list[str]) -> dict:
    """Extract signals from autocomplete suggestion list."""
    combined = " ".join(t.lower() for t in texts)
    return {
        "question_count": combined.count("?"),
        "questions": [t for t in texts if "?" in t][:10],
        "topics": [t for t in texts if len(t) > 5][:10],
    }


def _extract_noun_phrases(text: str) -> list[str]:
    """Simple noun phrase extraction — split on common delimiters."""
    chunks = re.split(r"[,;]", text)
    phrases = [c.strip() for c in chunks if 5 < len(c.strip()) < 80]
    stopwords = {"the", "and", "for", "that", "this", "with", "from", "your", "have", "more"}
    phrases = [p for p in phrases if not p.split()[0].lower() in stopwords]
    return phrases[:10]


def main():
    parser = argparse.ArgumentParser(description="Scrape Google Trends for a niche topic")
    parser.add_argument("niche", help="The niche/topic to research")
    parser.add_argument("--output", "-o", default=".pipeline/google_trends.json",
                        help="Output JSON path")
    args = parser.parse_args()

    print(f"Researching Google demand for: {args.niche}")

    result = None
    if os.environ.get("SERP_API_KEY") and HAS_REQUESTS:
        try:
            print("  Using SerpAPI...")
            result = scrape_with_serpapi(args.niche, args.output)
            print(f"  Got {len(result['results'])} results via SerpAPI")
        except Exception as e:
            print(f"  SerpAPI failed: {e}")

    if result is None:
        try:
            print("  Using Google Autocomplete fallback...")
            result = scrape_with_google_autocomplete(args.niche, args.output)
            print(f"  Got {len(result['results'])} suggestions")
        except Exception as e:
            print(f"  All methods failed: {e}")
            sys.exit(1)

    Path(args.output).parent.mkdir(parents=True, exist_ok=True)
    print(f"\nResults written to: {args.output}")
    print(f"Trend signals: {len(result.get('trend_signals', {}).get('questions', []))} questions found")
    print(f"\nTop results:")
    for r in result["results"][:5]:
        print(f"  - {r['title'][:80]}")


if __name__ == "__main__":
    main()
