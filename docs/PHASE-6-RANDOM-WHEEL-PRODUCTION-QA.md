# Phase 6 — Random Wheel Production Pack & QA

**Branch:** `feature/phase-6-production-content-packs`  
**Owner approval:** Random Wheel specification, matrix, and sample set approved by the Product Owner on 10 December 2026.  
**Scope:** Game 1 only; this does not approve other games or close Phase 6.

## Production packs

| Pack | Mode | Relationship | Level | Cards |
|---|---|---|---:|---:|
| RW-G1 | General | เพื่อนซี้, คู่รัก | 1 | 60 |
| RW-G2 | General | เพื่อนซี้, คู่รัก | 2 | 60 |
| RW-A3 | Adult 18+ | คู่รัก | 3 | 60 |
| RW-A4 | Adult 18+ | คู่รัก | 4 | 60 |
| **Total** | | | | **240** |

Each pack contains 8 cards in the first four Wheel Categories and 7 in each of the remaining four categories.

## Data and runtime contract

- Cards keep the existing Card Schema; no `category` property is added.
- `wheel-categories.json` maps the eight categories to card IDs.
- The Game Definition uses `mechanic: "wheel"`.
- All cards support exactly two players, have no timer, are public, require no phone handoff, and include TV text.
- Adult cards use only the approved `คู่รัก` relationship tag at levels 3–4.
- Skip is immediate and requires no explanation. The neutral result of declining is that the other participant gets the next spin; no forced drinking or intimate action.
- Category draw is uniform across eight segments, followed by a uniform card draw inside the selected category.
- Both category and card draws are with replacement. Players spin until manually ending the game.
- Default spin is 5,000 ms, then 500 ms before revealing the card. Reduced Motion uses 120 ms for the spin while preserving the same random result.
- No deck-exhaustion behavior is used.

## QA

- [x] Four packs contain 60 cards each (240 total).
- [x] Card IDs are unique; each card maps to exactly one category.
- [x] Eight non-empty Wheel Categories exist.
- [x] All cards use two-player limits, no timer, and non-empty TV text.
- [x] Adult cards use คู่รัก and levels 3–4.
- [ ] CI: lint, typecheck, unit tests, content validation and build.
- [ ] Owner UAT on mobile and TV layout.
- [ ] Physical TV / remote behavior remains subject to hardware testing.

The owner-edited `PHASE-6-RANDOM-WHEEL-SAMPLES.md` and `PHASE-6-OWNER-DECISIONS.md` are intentionally unchanged.
