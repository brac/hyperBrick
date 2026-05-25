# HyperBrick — Design Document

> A synthwave roguelike re-imagining of Arkanoid. Geometry Wars chaos meets Breakout discipline.

---

## 1. Concept Summary

HyperBrick is a single-player, run-based brick-breaker. The player controls a paddle to keep one or more balls in play and clear waves of geometric bricks across four worlds, culminating in a boss encounter at World 4. Between stages, the player drafts modifiers that compound into wildly different builds. Lose all balls and the run ends.

**Pillars**
1. **Tight, honest controls.** The paddle is the only input. No aim, no shoot, no twin-stick. Skill expression comes from positioning and bounce angle.
2. **Snowballing builds.** Roguelike modifiers stack into chaotic, screen-filling spectacle by the end of a run.
3. **Synthwave maximalism.** Neon vectors, bloom, CRT scanlines, chromatic aberration, driving arpeggiated soundtrack.
4. **Short runs, high replayability.** Target run length 20–35 minutes. Death is fast and re-entry is faster.

---

## 2. Core Loop

1. Start run → choose paddle class.
2. Enter World 1, Stage 1. Clear bricks.
3. On stage clear, draft 1 of 3 modifiers.
4. Repeat for 4–6 stages per world.
5. World 4 ends in a boss fight.
6. Win → meta-progression unlocks. Lose → meta-progression unlocks (smaller). Return to step 1.

---

## 3. Controls

| Input | Action |
|---|---|
| Left / Right (A/D, ←/→, left stick) | Move paddle horizontally |
| Up / Down (W/S, ↑/↓, left stick) | Move paddle within a constrained vertical band (bottom ~25% of play field) |
| Launch (Space, A button) | Release ball at run start and after recovery pauses |
| Pause (Esc, Start) | Pause menu |

**Hard rule:** the player cannot directly steer the ball. Ball trajectory is determined entirely by the paddle bounce model (see Section 19). No spin input, no English, no aim button.

**Paddle movement bounds**
- Horizontal: full width of play field minus paddle half-width on each side.
- Vertical: a band roughly equal to 25% of play field height at the bottom. Vertical movement lets the player intercept low-angle balls earlier and changes the bounce geometry slightly, but never lets the paddle leave the defensive zone.

---

## 4. Fail State

There is **no life bar and no paddle HP**. The fail state is simply: **zero balls remaining in play**. As long as at least one ball is still bouncing, the run continues.

- If a ball falls below the paddle's lowest reachable Y, it is destroyed.
- When the last ball is destroyed, the run ends and meta-progression resolves.
- Multi-ball modifiers therefore double as defensive insurance.

---

## 5. Play Field

- Fixed-resolution play field rendered at 16:9, letterboxed if needed. Internal resolution suggestion: 1920×1080.
- Bricks occupy roughly the top 55% of the field.
- Paddle band occupies the bottom 25%.
- A 20% buffer between brick zone and paddle band gives reaction time.
- Walls on left, right, and top reflect the ball. Bottom is the death line.

---

## 6. Bricks

Bricks are static. **They do not shoot, move toward the paddle, or attack the player.** Their role is to be cleared and to shape the ball's path.

### Brick Types

| Type | Behavior | Notes |
|---|---|---|
| Standard | 1 hit to destroy | Most common |
| Reinforced | 2–4 hits | Color shifts per hit |
| Prism | Splits the ball that hits it into 2 (temporary clones, expire after 6s) | Build enabler |
| Magnet | Pulls nearby balls slightly while alive | Adds chaos |
| Phase | Periodically intangible | Timing puzzle |
| Mirror | Reflects ball at fixed 90° regardless of incoming angle | Path-shaping |
| Core | Boss-only structural piece; takes many hits | Used in boss design |

### Brick Drops

When destroyed, a brick has a small chance to drop a **temporary pickup** that falls toward the paddle. The player catches it with the paddle.

| Drop | Effect |
|---|---|
| Multi-ball | Spawns 2 extra balls |
| Slow | Reduces ball speed by 30% for 8s |
| Wide | Paddle 50% wider for 10s |
| Shrink | Paddle 30% narrower for 8s (negative — avoid catching) |
| Score | Instant score multiplier bump |
| Heal | Restores 1 ball if currently down to 1 |

Pickups are short-duration and do not stack with modifiers. Modifiers are the persistent build layer; pickups are tactical.

---

## 7. Roguelike Structure

### Run Shape

- 4 Worlds.
- Each World: 4 standard stages + 1 elite stage + 1 boss/mini-boss.
- World 4 final stage is the **main boss**.
- Between every stage, the player drafts 1 of 3 randomized modifiers.

### Modifier Categories

**Ball modifiers**
- Piercing — ball passes through bricks instead of bouncing off
- Splitting — chance on brick break to spawn temporary clone
- Homing — slight curve toward nearest brick
- Explosive — small AoE on brick break
- Heavy — slower but breaks reinforced in fewer hits
- Chain — destroying a brick zaps a random nearby brick

**Paddle modifiers**
- Wider base width
- Magnetic — ball sticks on contact, re-launch with input
- Curved surface — exaggerated angle change near edges
- Faster vertical movement
- Reflect shield — incoming ball briefly survives one bottom-line crossing per stage

**Run modifiers**
- Bonus modifier drafts (see 4 options instead of 3 next stage)
- Reroll charges
- Score multiplier scaling
- Extra ball at stage start
- Curses (high-risk): faster ball, more reinforced bricks, fewer drafts — in exchange for substantially better drafts after

### Synergies

Design intent: a Piercing + Chain + Explosive build should feel completely different from a Heavy + Magnetic + Curved build. Pursue intentional synergy clusters during balancing.

---

## 8. Paddle Classes

Unlocked via meta-progression. Each is a starting archetype.

| Class | Starting trait |
|---|---|
| Standard | No bonus, no penalty. Baseline. |
| Splitter | Starts with 2 balls. Slightly narrower paddle. |
| Heavyweight | Starts with Heavy ball. Slower paddle horizontal speed. |
| Trickster | Starts with one free reroll per draft. No starting modifier. |
| Magnetar | Starts with Magnetic paddle. Ball launches at fixed angle. |

---

## 9. Worlds

Each world has a distinct palette, brick mix, and music track.

| World | Theme | Palette | New Brick |
|---|---|---|---|
| 1. Grid Dawn | Sunrise on the neon horizon | Magenta, cyan, navy | Standard, Reinforced |
| 2. Vector Reef | Underwater synthwave | Teal, purple, hot pink | Prism |
| 3. Chrome Highway | Endless night drive | Orange, red, black | Mirror, Phase |
| 4. Cathedral | Massive geometric monolith | White, violet, gold | Core (boss only), Magnet |

---

## 10. Boss: The Cathedral (World 4)

A single massive entity occupying the upper play field.

### Phases

**Phase 1 — Construction**
The boss assembles a wall of Standard and Reinforced bricks around a central Core. Player must break through to reach the Core.

**Phase 2 — Pulse**
Boss rotates its remaining brick shell slowly. Player must time shots through gaps. Core takes damage when struck directly.

**Phase 3 — Mirror Hall**
Boss spawns Mirror bricks in shifting patterns. Ball geometry becomes maze-like. Core is exposed but only reachable through deliberate ricochets.

**Phase 4 — Collapse**
Boss shell shatters. Core moves slowly across the upper field while spawning Phase bricks. Final damage phase.

The boss does **not** damage the player directly. The threat is environmental: more bricks in motion, more deflections, more chances to lose ball control and fail to recover. Consistent with the no-attack-back rule.

---

## 11. Meta-Progression

Run currency: **Fragments**, earned per stage cleared and per boss damaged. Carries over on win or loss.

Unlocks:
- New paddle classes
- New modifiers added to draft pool
- New brick types added to pool
- Cosmetic palettes
- Daily run seed access

Meta-progression should be generous enough that an average player sees most content in 10–15 runs, but deep enough that completionists have a 40+ hour tail.

---

## 12. Scoring

- Brick destroyed: base points by type.
- Multiplier increases per brick destroyed without the paddle touching the ball. Resets on paddle contact.
- Stage clear bonus scales with remaining ball count and time.
- Boss kill bonus scales with phases completed without losing a ball.

Leaderboards: daily seed, weekly seed, all-time score.

---

## 13. Audio

- Soundtrack: original synthwave, 4 main tracks (one per world) + boss theme + menu theme.
- Driving arpeggiated leads, gated reverb drums, FM bass.
- SFX: every brick break, paddle bounce, modifier pickup, and pickup catch has a distinct synthesized sound. Boss phase transitions get musical stings.
- Audio reacts to multiplier — filter opens, layers add as score chain builds.

---

## 14. Visual Direction

- Pure vector aesthetic. Every brick, ball, paddle, and effect is geometric.
- Heavy bloom, mild chromatic aberration, optional CRT scanline overlay.
- Particle explosions on every brick destruction. Color matches brick type.
- Background: animated grid horizon (Tron / Outrun style) with parallax. Different sun/moon/horizon element per world.
- UI: thin neon stroked geometry, monospaced or wide-tracked sans display font.
- Screen shake calibrated low for standard hits, heavier for boss phase transitions.

---

## 15. Technical Notes

These are starting suggestions; engineering decides final stack.

- **Engine candidates:** Unity (2D), Godot 4, or a custom WebGL/Canvas build if targeting browser-first. Godot is a strong default for indie scope.
- **Target platforms:** PC (Steam) first. Controller support from day one. Web build for marketing demos.
- **Physics:** custom 2D continuous collision detection for the ball. Standard rigid-body physics will fail at high ball speeds — must use swept-collision or raycast-based stepping to prevent tunneling.
- **Determinism:** run seed must produce identical brick layouts, drop rolls, and modifier drafts. Required for daily seeds and leaderboard integrity.
- **Framerate:** target 144Hz on PC, 60Hz floor. Game logic decoupled from render rate.
- **Save data:** local-first JSON, with optional cloud sync via platform (Steam Cloud).

---

## 16. Out of Scope (V1)

To keep scope tight, the following are explicitly excluded from the initial release:

- Multiplayer (local or online).
- Procedurally generated bricks (stage layouts are hand-authored per world, with randomized brick-type fill from a pool).
- Story / narrative scenes.
- Cosmetic monetization.
- Mobile port.

---

## 17. Success Metrics

- Median run length: 20–35 minutes.
- Player completes first run within 5 attempts.
- 40%+ of players reach World 4 boss within first 10 hours.
- 60%+ Day-2 retention on Steam launch week.
- Steam review target: 90%+ positive.

---

## 18. Open Questions for Engineering

1. Engine choice. Recommend Godot 4 for scope but open to alternatives.
2. Maximum simultaneous balls before performance degrades? Sets upper bound on Splitting / Multi-ball stacking.
3. Save schema versioning approach.
4. Daily seed distribution — server-side or deterministic from date?

---

## 19. Paddle Bounce Model

The paddle uses a **curved continuous function** to determine ball exit angle. This is the canonical bounce behavior; physics-based angle-of-incidence reflection is explicitly rejected.

### Why curved continuous

Pure angle-of-incidence (where exit angle equals incoming angle, mirrored) gives the player almost no control over ball direction. Classic Arkanoid's discrete-zone paddle (typically 5–7 hit zones, each mapping to a fixed exit angle) gives control but feels mechanical and dated. A curved continuous function gives the player smooth, predictable, high-skill-ceiling control: the same hit position always produces the same exit angle, and exit angle varies continuously with hit position across the paddle surface.

### The function

Let:
- `p` = paddle center x-position
- `w` = paddle width
- `b` = ball x-position at moment of contact
- `offset = (b - p) / (w / 2)` → normalized contact offset, clamped to `[-1, 1]`
- `maxAngle` = maximum deflection angle from vertical, in radians. **Starting value: 75° (≈1.309 rad).**

Exit angle from vertical:

```
exitAngle = offset * maxAngle
```

Exit velocity vector:

```
vx = ballSpeed * sin(exitAngle)
vy = -ballSpeed * cos(exitAngle)   // negative because up is negative Y
```

This is the **linear curve**. It's the recommended default — predictable, learnable, and feels great.

### Optional non-linear shaping

For more skill expression, the offset can be passed through a shaping function before multiplying by `maxAngle`. Engineering should expose this as a tunable curve, not hardcode it.

**Recommended starting curve: gentle ease-out cubic.**

```
shapedOffset = sign(offset) * (1 - (1 - abs(offset))^3)
exitAngle = shapedOffset * maxAngle
```

Effect: small offsets near the paddle center produce gentler angle changes (forgiving center hits, good for chains), while edge hits ramp aggressively toward `maxAngle` (rewarding precision). This is the feel target.

Alternative curves to prototype:
- **Linear** — `shapedOffset = offset` (baseline, simplest)
- **Ease-out quadratic** — `sign(offset) * (1 - (1 - abs(offset))^2)` (softer than cubic)
- **Smoothstep** — `offset * offset * (3 - 2 * abs(offset))` (S-curve, gentle at both ends and middle is most aggressive — feels weird, included for comparison)

### Speed handling

- Ball **speed magnitude** does not change on paddle contact. Only direction changes.
- Ball speed scales with stage progression, modifiers, and pickups — never as a side effect of bounce position.
- Minimum vertical component: enforce `abs(vy) >= 0.15 * ballSpeed` after bounce. Without this clamp, edge hits at extreme `maxAngle` produce near-horizontal balls that ping-pong endlessly against the side walls.

### Paddle modifier interactions

- **Curved surface modifier** (from Section 7): increases `maxAngle` from 75° to 85° AND swaps the shaping function to a more aggressive ease-out quintic. Edge hits become extreme; center hits become more forgiving. This is a build-defining modifier — telegraph it clearly in the draft UI.
- **Wider paddle modifier**: increases `w` only. The function is normalized to paddle width, so the curve scales naturally — wider paddle means each pixel of contact offset produces less angle change. This is intentional: wider paddle trades precision for coverage.
- **Magnetic paddle modifier**: ball sticks on contact. On re-launch, the stored `offset` at moment of contact is used to compute exit angle from the same function. Re-launch uses the same model, not a separate one.

### Vertical paddle movement

The paddle's vertical position within its band does **not** affect the bounce angle directly — the function is purely based on horizontal contact offset. Vertical movement affects:
- **When** contact happens (intercepting balls earlier or later in their arc).
- **Where on screen** the bounce originates, which changes the ball's path to the brick field.

This keeps the model clean. Vertical paddle position is a tactical positioning tool, not an angle modifier.

### Tuning targets

Engineering should expose all of these as data, not code constants:
- `maxAngle` (default 75°)
- Shaping curve selection (default: ease-out cubic)
- Minimum vertical component (default: 0.15)
- Per-class and per-modifier overrides

Playtesting will dial these in. Expect 2–3 weeks of feel iteration on the bounce model alone — it's the single most important moment-to-moment system in the game.

---

*End of document.*