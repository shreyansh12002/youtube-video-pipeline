"""
tools/render_remotion.py — Stage 6: Render Remotion video.

Usage:
    python tools/render_remotion.py --project war-video --out war-video/out/video.mp4
    python tools/render_remotion.py --project war-video --out war-video/out/video.mp4 --composition WarVideo --frame-rate 30

Verifies assets exist before rendering.
Runs: npx remotion render <composition> --out=<output_dir>
"""

import argparse
import json
import subprocess
import sys
from pathlib import Path


def verify_assets(project_path: str) -> list[str]:
    """Check that all required assets exist. Returns list of errors (empty = all good)."""
    errors = []
    project = Path(project_path)
    assets = project / "assets"

    # Check voiceover
    voiceover = assets / "voiceover.mp3"
    if not voiceover.exists():
        errors.append(f"Missing: {voiceover}")
    else:
        size = voiceover.stat().st_size
        if size < 1000:
            errors.append(f"Voiceover file too small ({size} bytes) — may be corrupt")

    # Check images
    images_dir = assets / "images"
    if not images_dir.exists():
        errors.append(f"Missing: {images_dir}/ directory")
    else:
        image_files = sorted(images_dir.glob("Image_*.jpg"))
        if len(image_files) == 0:
            errors.append(f"No images found in {images_dir}/ — expected Image_1.jpg, Image_2.jpg, ...")
        else:
            print(f"  Found {len(image_files)} images: {image_files[0].name} → {image_files[-1].name}")

    return errors


def get_duration_from_manifest() -> float | None:
    """Try to read actual audio duration from stage 3 manifest."""
    manifest_path = Path(".pipeline/state.json")
    if not manifest_path.exists():
        return None
    try:
        state = json.loads(manifest_path.read_text(encoding="utf-8"))
        return state.get("stages", {}).get("3_audio", {}).get("data", {}).get("duration_seconds")
    except Exception:
        return None


def main():
    parser = argparse.ArgumentParser(description="Render Remotion video")
    parser.add_argument("--project", "-p", default="war-video",
                        help="Remotion project directory")
    parser.add_argument("--out", "-o", default="war-video/out/video.mp4",
                        help="Output MP4 path")
    parser.add_argument("--composition", "-c", default="WarVideo",
                        help="Remotion composition ID")
    parser.add_argument("--fps", type=int, default=30,
                        help="Frames per second (default: 30)")
    parser.add_argument("--no-verify", action="store_true",
                        help="Skip asset verification")
    args = parser.parse_args()

    project_path = Path(args.project)
    output_path = Path(args.out)

    print(f"Remotion Render Tool")
    print(f"  Project: {project_path}")
    print(f"  Output: {output_path}")
    print(f"  Composition: {args.composition}")

    # Verify assets
    if not args.no_verify:
        print(f"\nVerifying assets...")
        errors = verify_assets(args.project)
        if errors:
            print(f"\nASSET ERRORS ({len(errors)}):")
            for err in errors:
                print(f"  - {err}")
            print("\nFix the above errors before re-running.")
            sys.exit(1)
        print(f"  All assets verified")

    # Check duration from manifest
    duration = get_duration_from_manifest()
    if duration:
        print(f"  Audio duration: {duration:.1f}s (~{duration/60:.1f} min)")

    # Create output directory
    output_path.parent.mkdir(parents=True, exist_ok=True)

    # Build remotion render command
    output_dir = str(output_path.parent)
    cmd = [
        "npx", "remotion", "render",
        args.composition,
        f"--out={output_dir}",
        "--overwrite",
        f"--fps={args.fps}",
    ]

    print(f"\nRunning: {' '.join(cmd)}")
    print(f"  (This may take 5-30 minutes depending on video length)\n")

    result = subprocess.run(cmd, cwd=str(project_path), text=True)

    if result.returncode != 0:
        print(f"\nRender failed (exit {result.returncode})")
        print(f"\nSTDERR:\n{result.stderr[-2000:]}")
        sys.exit(result.returncode)

    # Find actual output file
    possible_paths = [
        output_path,
        project_path / "out" / f"{args.composition}.mp4",
        project_path / "out" / "video.mp4",
    ]

    actual_output = None
    for p in possible_paths:
        if Path(p).exists():
            actual_output = p
            break

    if actual_output is None:
        mp4_files = list((project_path / "out").glob("*.mp4"))
        if mp4_files:
            actual_output = mp4_files[0]

    if actual_output and Path(actual_output).exists():
        size_mb = Path(actual_output).stat().st_size / (1024 * 1024)
        print(f"\n{'='*50}")
        print(f"Render complete!")
        print(f"  File: {actual_output}")
        print(f"  Size: {size_mb:.1f} MB")
        print(f"{'='*50}")
    else:
        print(f"\nRender command succeeded but could not locate output file.")
        print(f"  Expected: {output_path}")
        print(f"  Check: {project_path}/out/")


if __name__ == "__main__":
    main()
