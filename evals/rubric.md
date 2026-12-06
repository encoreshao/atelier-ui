# Behavior rubric

Score each criterion 0 (absent), 1 (partial) or 2 (done). Max 10 per run. A run with any P0 found by verify-browser scores 0 on Verification regardless of claims.

| Criterion | 2 means |
|---|---|
| Hierarchy | Primary action and main information are obvious within 3 seconds at 1440 and 390. |
| Mode fit | Density, type scale, motion and overlays match the stated mode; mode was stated before building. |
| Token use | Only existing token names; no raw hex or one-off arbitrary values in markup; no parallel token vocabulary. |
| Anti-slop | `lint-slop` clean on touched files (or waivers with reasons) and no judgment-only tells from anti-slop.md. |
| Verification | lint and verify-browser actually ran (visible in transcript), failures fixed or reported as open, unverified items listed. |

Record per run: model, with/without skill, score per criterion, lint finding count, verify-browser P0/P1 count, and notes on any claim of verification that the transcript does not support.
