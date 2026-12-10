# Phase 6 — Product Owner Decision Log

**Project:** 1ZWonglao  
**Date recorded:** 10 December 2026  
**Branch:** `feature/phase-6-production-content-packs`  
**Source:** Product Owner's consolidated answers to the Phase 6 requirement review

This log records decisions actually supplied by the Product Owner. Items marked pending must not be invented or silently treated as approved. Safety constraints in Section 4 are mandatory implementation boundaries.

## 1. Confirmed product decisions

| Area | Recorded decision |
|---|---|
| Phase scope | Build only the main games first. Additional games may be delivered in later phases. |
| Development sequence | Implement one game at a time. Review and approve its samples before completing the full pack and moving to the next game. |
| Game list | Not decided yet. |
| General mode | Keep 2-player and 3+-player groups. |
| Adult mode | Keep Adult 18+ for exactly 2 people only. |
| General relationships / intensity | เพื่อนซี้: levels 1–2; คู่รัก (General): levels 1–2. |
| Adult relationship / intensity | Consolidate the Adult couple content previously represented by ผู้ใหญ่ 18+ and 18+ สุดขีด under คู่รัก (Adult), with intensity levels 3–4. The exact relationship tag and migration in `game-modes.json` must be made consistently when the content matrix is approved. |
| Categories | Do not add a `category` field in Phase 6. Continue using the existing `relationships` and `intensityLevel` filters. |
| Quantity | Cards per game / pack and minimum playable counts are not decided yet. |
| Deck lifecycle | Different games may behave differently. An ongoing/random game such as a wheel should continue until players manually stop; finite card/deck games may exhaust and end. Confirm the exact behavior for each game. |
| Game mechanics | Per-game `gameType` and any required engine extension are deferred until each game's design is decided. |
| Game rules | Every game specification must document start, step-by-step play, card reveal, progression, end conditions, and special rules. |
| Timers | Not decided yet; specify per game. |
| Secret / Phone Handoff | Not decided yet; specify per game. |
| Skip control | Product Owner prefers no dedicated Skip button; cards should explain their own rules. |
| Penalty direction | The requested tone includes funny, game-specific and alcohol-related consequences. Mandatory drinking as a penalty is not an approved implementation requirement; see Section 4. |
| Language | Thai only for Phase 6. Prioritize natural, idiomatic Thai for close friends, friend groups and couples. Do not extend the schema for English in this phase. |
| Tone | Use the appropriate blend of Casual, Funny, Creative, Competitive, Deep and Adult according to each game and pack. The Product Owner requests a strong Adult intensity for the Adult packs. |
| Acceptance sequence | One game at a time, with review and explicit approval of representative samples before authoring its full pack. |

## 2. Decisions intentionally deferred

The following are open design decisions, not implementation blockers for documenting the phase plan, but they block writing production content for the affected game:

1. Exact list and order of games for Phase 6.
2. Per-game eligibility across General 2, General 3+, and Adult 18+.
3. Per-game pack structure and card quantities.
4. Per-game `minPlayableCards` and whether the current single game-level minimum is sufficient.
5. Per-game engine mechanics and whether the current single `gameType` field is enough.
6. Per-game `deckExhaustion` behavior or any extension required for continuous-play games.
7. Timer behavior and values.
8. Secret-card and phone-handoff behavior.
9. Exact Skip / `skipRule` / `penaltyText` semantics consistent with Section 4.
10. Product Owner's response to the proposed acceptance checklist in the Phase 6 plan.

Do not create sample or production cards for undecided games until the relevant decisions are documented.

## 3. Content and schema constraints

- Keep `cards-data.json` and `games-data.json` empty until a game's specification and sample content are explicitly approved.
- Thai is the only authored content language in this phase. Existing `mobileText`, `tvText`, and `prompt` fields must contain clear Thai wording appropriate to each presentation surface.
- Do not introduce `category` in the card schema in this phase.
- Continue to use the current relationship + intensity filtering model, with the Adult relationship consolidation described in Section 1.
- Keep TV filtering behavior: no Secret cards, no Phone Handoff cards, and no cards without non-empty `tvText`.
- Do not add scores, player names, player IDs, voting records, or player history unless separately proposed and approved.

## 4. Mandatory consent and alcohol-safety boundaries

The Product Owner requested unrestricted content and described an Adult intensity that may include intimate and sexually themed prompts. Phase 6 can pursue a bold, adult-oriented tone for consenting adults, but the implementation cannot remove consent or safety safeguards.

The following are mandatory:

- Adult/intimate activities must be limited to consenting adults and must be voluntary.
- No card may require a participant to continue after they say no, withdraw consent, or stop. Do not write rules such as "ห้ามปฏิเสธ" or make refusal possible only through a penalty/Skip mechanic.
- No forced, coerced, deceptive, or non-consensual sexual contact or exposure. Any intimate touch or activity must require affirmative agreement from everyone involved at the time.
- Refusing or stopping an activity must not trigger alcohol consumption, humiliation, retaliation, a forced substitute act, or loss of control over one's body.
- Alcohol-related prompts, where suitable, may only be voluntary and moderate. Do not make drinking mandatory, use drinking as the penalty for refusing a dare, prescribe rapid/excessive drinking, or pressure anyone to consume alcohol. A non-alcoholic alternative or simply moving on must remain available.
- No dangerous drinking challenges, injury-risk activities, or activities that endanger others.
- The absence of a dedicated Skip button does not remove a participant's ability to refuse, stop, or move on without punishment.

These constraints do not change the Product Owner's requested tone; they define the boundaries within which the content can be authored.

## 5. Proposed per-game delivery and approval workflow

Use this workflow for each game:

1. Research the existing app and confirm the game's current engine compatibility.
2. Present a Game Specification covering purpose, player/mode eligibility, rules, engine type, lifecycle, timer/device behavior, draw/exhaustion behavior, and opt-out handling.
3. Present a Content Matrix with each approved relationship/intensity/player/device pack and its proposed quantity.
4. Present representative Thai sample cards across the proposed packs.
5. Wait for explicit Product Owner approval or requested revisions.
6. Author the complete pack only after approval.
7. Run editorial review, near-duplicate checks, contract validation, unit/integration tests, regression, CI and device UAT.
8. Obtain explicit acceptance of that game before moving to the next game.

Phase 6 closes only after all selected games are individually accepted, integrated, and the Product Owner explicitly authorizes formal Phase 6 closure.

## 6. Current status

- Phase 6 planning branch created from the formally closed Phase 5 branch.
- Phase 6 plan document created.
- Product Owner decisions above recorded.
- No source code, schema, game definitions, or production cards changed by this decision log.
- No changes made to `main`; no PR, merge, or release tag created.
