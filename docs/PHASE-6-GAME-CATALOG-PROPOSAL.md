# Phase 6 — Core Game Catalog Proposal

**Project:** 1ZWonglao  
**Branch:** `feature/phase-6-production-content-packs`  
**Status:** PROPOSAL ONLY — not approved for implementation or production content  
**Language:** Thai only in Phase 6  
**Design baseline:** existing Phase 2 content filters, Phase 3 game session, Phase 4 vote/challenge states, and Phase 5 device integration

This document proposes a small first-wave catalog of recognizable party games. The Product Owner has not finalized the game list, game-specific mode eligibility, or implementation order. Do not add any game definition or card to production JSON until its individual specification and samples are approved.

## 1. Recommended first-wave catalog

The suggested first wave is five distinct game entries. Splitting Truth and Dare into separate entries avoids pretending the current card contract supports a Truth/Dare choice or a separate pool; the current contract has no `pool` / `contentType` field.

| Proposed game | What players do | Suggested current engine type | Suggested deck behavior | Candidate modes |
|---|---|---|---|---|
| วงล้อสุ่ม | Start a spin, reveal one random task/prompt, act or respond, then spin again. Players stop the game manually. | `ภารกิจ` plus a dedicated Wheel presentation | Wheel-specific with-replacement draw — no deck exhaustion | General 2; Adult 2 (separate approved packs); General 3+ deferred to a later phase (separate approved packs) |
| ไม่เคย... (Never Have I Ever) | Reveal a statement; each person responds for themselves; the group talks/reacts, then moves on. The app records no answers or player history. | `ภารกิจ` (manual continue after the group has responded) | `end` — finite statement deck | General 2; Adult 2 (separate approved packs); General 3+ deferred to a later phase (only if separately approved) |
| ใครมีโอกาสมากที่สุด (Most Likely To) | Reveal a prompt, run the existing 3–2–1 countdown, let the group point, show “ชี้เลย!”, then manually continue. | `โหวต` | `end` — finite prompt deck | General 3+ is the natural fit; Adult 2 is not recommended for this group-vote format |
| คำถามจริง (Truth Questions) | Reveal a question for the people playing; they answer voluntarily, then continue. No answer or personal data is saved. | `ผลัดกันเล่น` | `end` — finite question deck | General 2; Adult 2 (separate approved packs); General 3+ deferred to a later phase (separate approved packs) |
| ภารกิจกล้า (Dare Challenges) | Reveal one action/challenge; participants decide whether to do it, then continue. Some cards may later use the existing timer mechanism. | `ภารกิจ` | `end` — finite challenge deck | General 2; Adult 2 (separate approved packs); General 3+ deferred to a later phase (separate approved packs) |

### Why these five

- They cover all three engine types already implemented: turn-based, vote, and challenge.
- They offer different kinds of group interaction instead of five games that all behave like a simple card deck.
- They can begin with Thai-only text and the existing relationship/intensity filters, without adding a `category` field.
- They keep the first release limited; additional games can be proposed after these are individually reviewed and accepted.

## 2. Important compatibility notes before implementation

### 2.1 Wheel is more than reshuffling a deck (Confirmed Architecture)

The current Engine supports deckExhaustion: "reshuffle", which reshuffles a finite card set into another cycle and avoids an immediate same-card repeat when there is more than one card. However, this deck logic alone does not render or drive a spinning wheel.
Per the confirmed product direction in PHASE-6-RANDOM-WHEEL-SPEC.md, Phase 6 will implement a real animated spinning wheel rather than a standard random card draw disguised with cosmetic animations. Therefore, the implementation must follow a two-step selection flow and dedicated UI architecture:
• True Animated Wheel: Render a genuine spinning wheel that visually decelerates and lands on a specific segment.
• Step 1 — Spin to Select Category: The wheel spin determines which of the 8 categories is selected for the current turn.
• Step 2 — Draw Card from Selected Category: Once the wheel stops, the Engine Draw a card from the selected category with replacement; the same card may appear again. from the card pool mapped to that specific category.
• Dedicated Wheel UI: Phase 6 requires building a dedicated Wheel UI and spin-interaction layer separate from the existing card-deck Engine.

### 2.2 Truth and Dare are separate proposed catalog entries

The current `GameCard` schema does not include a truth/dare pool discriminator, and each `GameDefinition` has one `gameType`. The low-schema-change recommendation is therefore to keep Truth Questions and Dare Challenges as separate games in the first wave.

If the Product Owner wants one combined Truth or Dare screen with a choice between Truth and Dare, first approve a schema / UI design: for example, a new optional `contentType` / pool field and the corresponding filter/runtime behavior. This is not authorized by the current proposal.

### 2.3 Group Vote eligibility

The current Vote flow is designed around a countdown followed by the group pointing at someone. Most Likely To therefore naturally fits General 3+ rather than Duo or Adult 2. Any two-person adaptation would need its own explicit rules and sample approval before being added.

### 2.4 No player identity or answer tracking

The proposal keeps the existing local pass-and-play boundary. No player names, IDs, roster, saved answers, votes, scores, ranking, or player history are introduced. Players decide and respond in person.

### 2.5 Game-specific mode support is still a decision

The mode column is a design suggestion only. The Product Owner must approve each game's actual combination of:
- General 2 people
- General 3+ people
- Adult 18+ / couples 2 people

Do not assume that a game supports all three combinations merely because the filter schema can represent them.

## 3. Proposed development order

Recommended order, prioritizing the current engine's closest fit and then adding the more specialized Wheel interaction:

1. **Random Wheel** — requires a dedicated Wheel presentation decision and likely a focused UI workstream.
2. **Most Likely To** — directly uses the existing Vote Countdown / result-waiting flow.
3. **Never Have I Ever** — uses a simple prompt and manual continue; no answer tracking.
4. **Truth Questions** — uses the existing turn-based flow.
5. **Dare Challenges** — uses the existing Challenge flow; timers remain optional and must be approved per card/game.


This order is a recommendation, not a Product Owner decision. The owner may reorder the games or replace any proposal.

## 4. Per-game specification checklist

Before sample authoring for any selected game, approve all of the following:

- Game name and purpose.
- Eligible modes and player groups.
- Applicable relationship and intensity packs.
- Exact `gameType` and whether a custom UI / engine extension is required.
- Game start, prompt reveal, player action, continue, manual end, restart, and exhaustion flow.
- deckExhaustion: end or reshuffle (Exception: Not applicable to Random Wheel, as wheel slices do not exhaust).
- Timer behavior, values, and whether timer start is automatic or manual.
- Secret card / phone handoff / TV behavior.
- Required card copy: `mobileText`, optional `tvText`, `prompt`, `skipRule`, and `penaltyText`.
- No-repeat expectations and the minimum playable-card count after every selected filter.
- Representative Thai sample cards approved by the Product Owner.

## 5. Not in the recommended first wave

These are possible later candidates, not included in the recommended five-game first wave:

| Later candidate | Reason to defer |
|---|---|
| King's Cup / ไพ่คิงส์คัพ | Standard rank/suit card semantics and hybrid rules need a dedicated card schema / game specification before implementation. |
| One combined Truth or Dare game | Requires an explicit Truth/Dare pool selection model not represented in the current GameCard contract. |
| Other new party games | Add only after the Product Owner decides the catalog and approves an individual specification. |

## 6. Owner review

Please review and decide:
1. Keep, remove, rename, or replace each proposed game.
2. [Confirmed] Implement Random Wheel as the first game.
3. [Pending] Approve the eligible modes for each game (full game list remains open for final decision).
4. [Confirmed] Use a real animated wheel for the Random Wheel game.
5. Decide whether Truth and Dare should remain separate entries or require a schema extension for a combined game.

No implementation or Production Content is authorized by this proposal alone.
