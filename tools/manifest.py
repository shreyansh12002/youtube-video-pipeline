"""
tools/manifest.py — Pipeline manifest read/write/update utilities.

All pipeline stages MUST use these functions to interact with .pipeline/state.json.
Never read/write the manifest file directly.
"""

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

MANIFEST_PATH = Path(__file__).parent.parent / ".pipeline" / "state.json"


def _ensure_manifest() -> dict:
    """Create manifest from schema if it doesn't exist."""
    if not MANIFEST_PATH.exists():
        MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
        schema = {
            "pipeline_version": "1.0.0",
            "created_at": None,
            "updated_at": None,
            "niche": None,
            "elevenlabs_voice_id": None,
            "stages": {
                "1_research": {"completed": False, "started_at": None, "completed_at": None, "data": None},
                "2_script": {"completed": False, "started_at": None, "completed_at": None, "selected_topic_rank": None, "data": None},
                "3_audio": {"completed": False, "started_at": None, "completed_at": None, "data": None},
                "4_chunking": {"completed": False, "started_at": None, "completed_at": None, "user_approved": False, "data": None},
                "5_t2i": {"completed": False, "started_at": None, "completed_at": None, "data": None},
                "6_remotion": {"completed": False, "started_at": None, "completed_at": None, "data": None},
            },
        }
        save_manifest(schema)
    return load_manifest()


def load_manifest() -> dict:
    """Load the current pipeline manifest."""
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def save_manifest(state: dict) -> None:
    """Write the pipeline manifest to disk."""
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)


def init_pipeline(niche: str, elevenlabs_voice_id: str) -> dict:
    """Initialize a new pipeline run. Returns the manifest."""
    state = _ensure_manifest()
    state["niche"] = niche
    state["elevenlabs_voice_id"] = elevenlabs_voice_id
    state["created_at"] = datetime.now(timezone.utc).isoformat()
    state["updated_at"] = datetime.now(timezone.utc).isoformat()
    save_manifest(state)
    return state


def get_stage(stage_key: str) -> dict | None:
    """Get a stage's data from the manifest. Returns None if stage not found."""
    state = load_manifest()
    return state.get("stages", {}).get(stage_key)


def start_stage(stage_key: str) -> None:
    """Mark a stage as started (sets started_at)."""
    state = load_manifest()
    if stage_key not in state["stages"]:
        raise ValueError(f"Unknown stage: {stage_key}")
    state["stages"][stage_key]["started_at"] = datetime.now(timezone.utc).isoformat()
    state["updated_at"] = datetime.now(timezone.utc).isoformat()
    save_manifest(state)


def complete_stage(stage_key: str, data: Any) -> None:
    """Mark a stage as completed and store its output data."""
    state = load_manifest()
    if stage_key not in state["stages"]:
        raise ValueError(f"Unknown stage: {stage_key}")
    state["stages"][stage_key]["completed"] = True
    state["stages"][stage_key]["completed_at"] = datetime.now(timezone.utc).isoformat()
    state["stages"][stage_key]["data"] = data
    state["updated_at"] = datetime.now(timezone.utc).isoformat()
    save_manifest(state)


def update_stage_field(stage_key: str, field: str, value: Any) -> None:
    """Update a specific field in a stage (e.g., user_approved=True)."""
    state = load_manifest()
    if stage_key not in state["stages"]:
        raise ValueError(f"Unknown stage: {stage_key}")
    state["stages"][stage_key][field] = value
    state["updated_at"] = datetime.now(timezone.utc).isoformat()
    save_manifest(state)


def get_first_incomplete_stage() -> str | None:
    """Return the key of the first stage that is not completed. None if all done."""
    state = load_manifest()
    for key, stage in state["stages"].items():
        if not stage["completed"]:
            return key
    return None


def is_pipeline_complete() -> bool:
    """Return True if all stages are completed."""
    return get_first_incomplete_stage() is None


def get_pipeline_summary() -> dict:
    """Return a summary dict: completed count, current stage, niche, voice_id."""
    state = load_manifest()
    completed = sum(1 for s in state["stages"].values() if s["completed"])
    current = get_first_incomplete_stage()
    return {
        "niche": state["niche"],
        "voice_id": state["elevenlabs_voice_id"],
        "completed_stages": completed,
        "total_stages": 6,
        "current_stage": current,
        "all_complete": completed == 6,
    }
