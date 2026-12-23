"""Shared XP / level rules so the API, demo seed data and dashboard all agree.

Level N starts at (N - 1) * XP_PER_LEVEL XP, e.g. 1,240 XP -> Level 4 with 260 XP to go,
which matches the dashboard preview ("Lv 4 · 260 XP to Lv 5").
"""

from __future__ import annotations

XP_PER_LEVEL = 375


def level_for_xp(total_xp: int) -> int:
    """Return the student level for a total XP value (minimum level 1)."""
    return 1 + max(0, int(total_xp)) // XP_PER_LEVEL


def xp_to_next_level(total_xp: int) -> int:
    """Return how much XP remains until the next level."""
    return XP_PER_LEVEL - (max(0, int(total_xp)) % XP_PER_LEVEL)
