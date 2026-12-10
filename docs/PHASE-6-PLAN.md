# Development Phase 6 — Production Game Catalog & Content Packs

**Branch:** `feature/phase-6-production-content-packs`  
**Base:** `feature/phase-5-game-feel-device-integration`  
**Status:** Draft — Phase 6 planning is active. Confirmed Product Owner decisions are recorded in [PHASE-6-OWNER-DECISIONS.md](./PHASE-6-OWNER-DECISIONS.md). Production content remains blocked until each game's specification and samples are approved.  
**Date started:** 10 December 2026

> This branch is based on the formally closed Phase 5 branch. Do not merge into `main`, open a PR, or create a release tag without separate Product Owner approval.

## 1. Goal

Turn the empty production catalog into a set of real, playable, owner-approved games and content packs using the existing Phase 2 Content Contract and Phase 3–5 runtime.

Phase 6 is not a Developer Preview expansion. No sample, fixture, or generated placeholder may be written into production content unless the Product Owner explicitly approves it as production content.

## 1.1 Phase 6 design documents

- [PHASE-6-OWNER-DECISIONS.md](./PHASE-6-OWNER-DECISIONS.md) — confirmed Product Owner decisions, pending decisions, and editorial constraints.
- [PHASE-6-GAME-CATALOG-PROPOSAL.md](./PHASE-6-GAME-CATALOG-PROPOSAL.md) — proposed first-wave games and compatibility notes; proposal only, not approved for implementation.

## 2. Frozen baseline inherited from Phase 2–5

### 2.1 Modes and allowed content combinations

The current `public/content/game-modes.json` defines:

| Mode | Player groups | Allowed relationship / intensity combinations |
|---|---|---|
| General | 2 people; 3+ people | เพื่อนซี้: levels 1–2; คู่รัก: levels 1–2 |
| Adult (18+) | 2 people only | คู่รัก: levels 3–4; ผู้ใหญ่ 18+: levels 3–4; 18+ สุดขีด: levels 3–4 |

Intensity labels currently stored in `intensity-levels.json`:

- Level 1: เบา
- Level 2: ปานกลาง
- Level 3: แรง
- Level 4: สุดขีด

These are the current repository values, not permission to create content for every combination. Game-specific eligibility still requires Product Owner approval.

### 2.2 Existing production data contract

`games-data.json` is an array of `GameDefinition` records:

- `gameId`, `name`, `description`, `gameType`, `minPlayableCards`
- Optional `deckExhaustion`: `end` or `reshuffle`

`cards-data.json` is an array of `GameCard` records:

- Identity and engine mapping: `cardId`, `gameId`, `gameType`
- Filtering: `relationships`, `intensityLevel`, `minPlayers`, `maxPlayers`
- Device behavior: `isSecret`, `requiresPhoneHandoff`, `mobileText`, optional `tvText`
- Gameplay: `prompt`, `hasTimer`, `timerSeconds`
- Card-level guidance: `skipRule`, `penaltyText`

Allowed `gameType` values are `ผลัดกันเล่น`, `โหวต`, and `ภารกิจ`. Card IDs must be unique; each card must reference an existing game and use the same game type as its Game Definition.

### 2.3 Existing filtering rules

- A card must match an allowed relationship + intensity pair in the selected mode.
- General supports the 2-person and 3+-person groups, subject to the card's min/max player limits.
- Adult is restricted to exactly 2 people.
- TV excludes Secret cards, Phone Handoff cards, and cards without non-empty `tvText`.
- A game's playable-card count is calculated after filtering. The game is playable only when that count reaches `minPlayableCards`.
- `hasTimer: true` requires a positive `timerSeconds`; `hasTimer: false` requires `timerSeconds: null`.

### 2.4 Phase 5 integration boundaries

Preserve the accepted Phase 5 SFX, Haptics, Fullscreen, Wake Lock, TV Controls, Reduced Motion, and Preferences behavior. Phase 6 must not silently change Phase 2–5 gameplay mechanics, settings, or device behavior. Any required engine or schema change must be documented and approved before implementation.

## 3. Proposed workstreams

### Workstream A — Game Catalog & Rules

- Confirm the game list and each game's purpose.
- Assign the correct engine type: Turn-based, Vote, or Challenge.
- Document each game's rules, start/continue/end flow, deck-exhaustion behavior, and any timer requirements.
- Confirm the General / Adult and player-group eligibility for each game.

### Workstream B — Content Matrix & Quantity

- Build a per-game matrix of eligible mode, relationship, intensity, player group, and device.
- Set a target number of cards for each approved content pack.
- Confirm each game's `minPlayableCards` so the filtered pool remains playable.
- Identify any combinations intentionally excluded from a game.

### Workstream C — Sample Content Approval

- Produce representative samples before authoring full packs.
- Review content tone, clarity, suitability, intensity, device presentation, skip guidance, and penalty wording.
- Obtain explicit Product Owner approval for each game's specification and sample set before producing its full pack.

### Workstream D — Production Pack Authoring & QA

- Author only approved content.
- Validate unique IDs, game references, game type, relationship/intensity eligibility, player limits, timer fields, and TV compatibility.
- Review wording and repetition across the entire pack.
- Keep Developer Preview fixtures separate from production JSON.

### Workstream E — Integration, Regression, CI & UAT

- Integrate the approved game definitions and cards into the existing loader/filter/engine.
- Add automated tests for pack counts, filtering, schema rules, and game-specific behavior.
- Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run validate:content`, and `npm run build`.
- Perform Product Owner UAT on the supported mobile, desktop, and TV-simulation layouts.
- Record real Smart TV / remote testing as not tested unless actual hardware is available.

## 4. Owner decisions required before Production Content

> This section is the original decision checklist. The confirmed responses and the remaining open decisions are maintained in [PHASE-6-OWNER-DECISIONS.md](./PHASE-6-OWNER-DECISIONS.md), which takes precedence wherever the two documents differ.

The following decisions remain open. No full content pack is authorized until these are answered and representative samples are approved.

1. **Game catalog:** Which games must Phase 6 deliver? Provide the game names or confirm that the intended list is the complete project catalog.
2. **Pack coverage:** For each game, which combinations should exist: General / Adult, relationship tags, intensity levels, and 2-person / 3+-person play? Should the content cover every currently allowed combination or only selected combinations?
3. **Pack quantity:** How many cards should each game contain for each approved combination? The current schema has one `minPlayableCards` value per game; confirm whether that remains sufficient or whether the contract needs per-mode/per-pack minimums.
4. **Game-specific rules:** Confirm each game's `gameType`, rules, `deckExhaustion`, timers, Secret / Phone Handoff behavior, and any game-specific restrictions.
5. **Skip and penalty wording:** Define the intended meaning and tone of `skipRule` and `penaltyText` for each game and intensity. Do not assume that these fields authorize new scoring or player tracking.
6. **Language:** The current card schema has `mobileText`, `tvText`, and `prompt`, but no separate English fields. Confirm Thai-only content or approve a schema change for bilingual content before authoring.
7. **Safety and editorial baseline:** Confirm that the existing Product Specification v1.2 and the mode/intensity boundaries above remain authoritative, or identify any changes needed for Phase 6.

## 5. Acceptance gates

- [ ] Game catalog and game-specific specifications approved.
- [ ] Content matrix and pack quantities approved.
- [ ] Representative samples approved for each game / pack direction.
- [ ] Full production content authored and editorially reviewed.
- [ ] No duplicate card IDs, missing game references, or invalid mode/intensity/player combinations.
- [ ] TV filtering removes Secret, Phone Handoff, and cards without usable TV copy.
- [ ] Every selected game meets its playable-card minimum after filtering.
- [ ] Phase 2–5 regression tests pass.
- [ ] CI passes all five required commands.
- [ ] Product Owner UAT passes.
- [ ] Product Owner separately approves formal Phase 6 closure.

## 6. Git & delivery

- Work only on `feature/phase-6-production-content-packs`.
- Base branch: `feature/phase-5-game-feel-device-integration`.
- Do not modify `main`.
- Do not merge, open a PR, or tag a release without separate approval.
- Keep production content empty until the relevant game specification and samples are approved.
