"""
tools/generate_elevenlabs_audio.py — Stage 3: Generate voiceover from script.

Usage:
    python tools/generate_elevenlabs_audio.py <script_text_file> <output_mp3>

Example:
    python tools/generate_elevenlabs_audio.py .pipeline/current_script.txt assets/voiceover.mp3

Environment:
    ELEVENLABS_API_KEY — required
    ELEVENLABS_VOICE_ID — required (overridden by --voice-id flag if provided)

Uses elevenlabs SDK. Falls back to requests if SDK is unavailable.
"""

import argparse
import os
import sys
import time
import json
from pathlib import Path

# Try SDK first, fall back to requests
try:
    import elevenlabs
    HAS_SDK = True
except ImportError:
    HAS_SDK = False
    import requests


def get_api_key() -> str:
    key = os.environ.get("ELEVENLABS_API_KEY", "")
    if not key:
        raise RuntimeError("ELEVENLABS_API_KEY not set in .env")
    return key


def get_voice_id(cli_override: str | None) -> str:
    if cli_override:
        return cli_override
    voice_id = os.environ.get("ELEVENLABS_VOICE_ID", "")
    if not voice_id:
        raise RuntimeError("ELEVENLABS_VOICE_ID not set in .env and --voice-id not provided")
    return voice_id


def estimate_duration_from_text(text: str) -> float:
    """Estimate audio duration in seconds from word count. ~150 wpm."""
    word_count = len(text.split())
    return word_count / 2.5


def generate_with_sdk(text: str, voice_id: str, output_path: str) -> float:
    """Generate audio using the official ElevenLabs SDK."""
    api_key = get_api_key()
    elevenlabs.api_key = api_key

    # For long scripts (>5000 chars), split by paragraph and concatenate
    if len(text) > 5000:
        return _generate_long_with_sdk(text, voice_id, output_path)

    audio = elevenlabs.generate(
        text=text,
        voice=voice_id,
        model="eleven_monolingual_v1",
        output_format="mp3_44100_128",
    )
    elevenlabs.save(output_path, audio)
    return estimate_duration_from_text(text)


def _generate_long_with_sdk(text: str, voice_id: str, output_path: str) -> float:
    """Split long text by paragraph, generate per paragraph, concatenate with pydub."""
    try:
        from pydub import AudioSegment
    except ImportError:
        raise RuntimeError(
            "pydub required for long scripts (>5000 chars). "
            "Install: pip install pydub"
        )

    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    temp_files = []

    for i, para in enumerate(paragraphs):
        if not para.strip():
            continue
        temp_path = f".tmp_para_{i}.mp3"
        temp_files.append(temp_path)
        audio = elevenlabs.generate(
            text=para,
            voice=voice_id,
            model="eleven_monolingual_v1",
            output_format="mp3_44100_128",
        )
        elevenlabs.save(temp_path, audio)
        # Small pause between paragraphs (300ms)
        silence = AudioSegment.silent(duration=300)
        elevenlabs.save(temp_path, elevenlabs.generate(text=" ", voice=voice_id))
        print(f"  Generated paragraph {i+1}/{len(paragraphs)}")

    # Concatenate all paragraphs
    combined = AudioSegment.empty()
    for tf in temp_files:
        combined += AudioSegment.from_mp3(tf)
        os.remove(tf)  # Clean up temp file

    combined.export(output_path, format="mp3")
    return len(combined) / 1000.0  # ms to seconds


def generate_with_requests(text: str, voice_id: str, output_path: str) -> float:
    """Fallback: generate audio using ElevenLabs REST API directly."""
    api_key = get_api_key()
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"

    headers = {
        "xi-api-key": api_key,
        "Content-Type": "application/json",
    }
    payload = {
        "text": text,
        "model_id": "eleven_monolingual_v1",
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.75,
            "style": 0.0,
            "use_speaker_boost": True,
        },
    }

    print(f"  Calling ElevenLabs API (requests fallback)...")
    response = requests.post(url, headers=headers, json=payload, timeout=120)

    if response.status_code != 200:
        raise RuntimeError(
            f"ElevenLabs API error {response.status_code}: {response.text}\n"
            f"Hint: Check your ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID"
        )

    with open(output_path, "wb") as f:
        f.write(response.content)

    return estimate_duration_from_text(text)


def get_actual_duration(output_path: str) -> float:
    """Get actual audio duration using pydub or mutagen."""
    try:
        from pydub import AudioSegment
        audio = AudioSegment.from_mp3(output_path)
        return len(audio) / 1000.0
    except ImportError:
        try:
            from mutagen.mp3 import MP3
            audio = MP3(output_path)
            return audio.info.length
        except ImportError:
            # Fallback: estimate from file size (rough: ~16KB/s at 128kbps)
            size_kb = os.path.getsize(output_path) / 1024
            return size_kb / 16.0


def main():
    parser = argparse.ArgumentParser(description="Generate ElevenLabs voiceover audio")
    parser.add_argument("script_file", help="Path to text file containing the script")
    parser.add_argument("output_file", help="Path for output MP3 file")
    parser.add_argument("--voice-id", help="Override ElevenLabs voice ID")
    parser.add_argument("--dry-run", action="store_true", help="Print text and exit without generating")
    args = parser.parse_args()

    # Read script
    script_path = Path(args.script_file)
    if not script_path.exists():
        print(f"ERROR: Script file not found: {script_path}")
        sys.exit(1)

    text = script_path.read_text(encoding="utf-8").strip()
    word_count = len(text.split())
    estimated = word_count / 2.5

    print(f"Script: {script_path}")
    print(f"Words: {word_count}")
    print(f"Estimated duration: {estimated:.0f}s ({estimated/60:.1f} min)")

    if args.dry_run:
        print("\n[Dry run — not generating audio]")
        print(f"\n--- Script preview (first 200 chars) ---")
        print(text[:200] + "..." if len(text) > 200 else text)
        return

    # Ensure output directory exists
    Path(args.output_file).parent.mkdir(parents=True, exist_ok=True)

    voice_id = get_voice_id(args.voice_id)
    print(f"Voice ID: {voice_id}")
    print(f"Generating audio...")

    start = time.time()

    if HAS_SDK:
        duration = generate_with_sdk(text, voice_id, args.output_file)
    else:
        duration = generate_with_requests(text, voice_id, args.output_file)

    elapsed = time.time() - start

    # Get actual duration
    actual_duration = get_actual_duration(args.output_file)
    size_kb = os.path.getsize(args.output_file) / 1024

    result = {
        "audio_file": args.output_file,
        "duration_seconds": round(actual_duration, 2),
        "estimated_duration_seconds": round(estimated, 2),
        "voice_id": voice_id,
        "word_count": word_count,
        "elapsed_seconds": round(elapsed, 2),
        "file_size_kb": round(size_kb, 1),
    }

    print(f"\nAudio generated in {elapsed:.1f}s")
    print(f"  File: {args.output_file}")
    print(f"  Duration: {actual_duration:.1f}s ({actual_duration/60:.1f} min)")
    print(f"  Size: {size_kb:.0f} KB")

    # Write result JSON alongside output
    result_path = Path(args.output_file).with_suffix(".json")
    result_path.write_text(json.dumps(result, indent=2))
    print(f"  Result: {result_path}")

    print(f"\n{'='*50}")
    print(f"ACTUAL_DURATION={actual_duration:.2f}")
    print(f"{'='*50}")


if __name__ == "__main__":
    main()
