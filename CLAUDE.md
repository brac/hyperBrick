# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Vite dev server (hot reload)
npm run build        # tsc + vite build → dist/
npm run preview      # Preview the production dist
npm run typecheck    # tsc --noEmit (no emit, just type check)
npm test             # vitest run (single pass)
npm run test:watch   # vitest (interactive watch)
```

Run a single test file:
```bash
npx vitest run src/systems/BallSystem.test.ts
```

Run tests matching a name pattern:
```bash
npx vitest run -t "piercing"
```

## Architecture

HyperBrick is a synthwave roguelike brick-breaker built with PixiJS 8 and TypeScript. No game framework — the architecture is hand-rolled around a **fixed-timestep game loop** and a **seeded PRNG**.

### The two invariants that shape everything

1. **Determinism**: Given the same seed, a run must play identically on any machine at any screen size. This means all gameplay randomness goes through `src/core/Rng.ts` (mulberry32). `Math.random()` is only permitted in cosmetic, non-gameplay code (particles, screen shake).

2. **Logic/render decoupling**: Game logic always advances in steps of exactly `1/240` seconds, independent of render framerate. Rendering reads state and produces visuals; it never writes back to state.

### Core data flow

```
Game.start() → ticker → input.poll() → accumulator loop → step(1/240) → render()
```

`step()` calls systems in this order:
1. `BrickSystem` — advances phase brick timers
2. `PaddleSystem` — moves paddle from input
3. `BallSystem` — moves balls, resolves all collisions, writes `frame.brickBreaks` / `frame.paddleHit`
4. `ScoreSystem` — reads `frame` events → updates score/multiplier
5. `PickupSystem` — reads `frame` events → rolls drops, moves pickups, applies effects
6. `ParticleSystem` — reads `frame` events → spawns debris, advances particles

**`FrameEvents`** (`src/state/GameState.ts`) is the decoupling mechanism: `BallSystem` writes what happened this step; everything else reacts to it. They are reset at the top of each step via `resetFrameEvents`.

### Key types

- **`Run`** = `{ state: GameState, rng: Rng }` — bundles mutable game state with its RNG. Always passed together; never split. Lives in `src/state/GameState.ts`.
- **`GameState`** — the single mutable snapshot. Systems read and mutate it in-place (the one sanctioned exception to immutability — see comment in the file).
- **`GameMods`** — the persistent roguelike build layer: boolean flags and numeric multipliers accumulated from drafted modifiers. Systems read `state.mods` each step.
- **`BounceConfig`** — all knobs for the paddle bounce model (§19 in DESIGN.md). Exposed to the debug overlay for live tuning.

### Collision / anti-tunneling

`BallSystem.moveBall()` sub-steps each ball's movement so fast-moving balls never skip through thin bricks. Sub-step count = `ceil(moveDist / ballRadius)`. Collision is circle-vs-AABB (`src/systems/collision.ts`).

### BallWorld interface

`BallSystem` takes a `BallWorld` structural interface rather than the full `GameState`. This keeps the system unit-testable without a full game state — every `BallSystem.test.ts` test constructs a minimal `BallWorld` directly. Follow this pattern for any new system that needs testing.

### Rendering

`src/rendering/Renderer.ts` owns the PixiJS `Application` and four `Container` layers in draw order: `backgroundLayer → entityLayer → fxLayer → hudLayer`. The first three are children of `worldContainer`, which is the shake target. `hudLayer` sits above it and never shakes.

View classes (`BallView`, `BrickView`, etc.) are pure render — they read state and update PixiJS display objects. They never write back to game state.

### Scene flow (GamePhase)

`ClassSelect → Playing → Draft → Playing → … → RunComplete | GameOver`

`loadStage(run)` is the central reset — it generates bricks from the current world's pool + RNG, spawns balls, resets effects, and sets `phase = 'Playing'`. `advanceStage()` increments world/stage before `loadStage` is called.

### Debug overlay

Press **backtick** (`` ` ``) in-browser to open the bounce tuning panel. It live-edits `state.bounce` (maxAngle, minVertical, curve, ball speed) and toggles post-FX. The "Jump to boss" button teleports to W4-S5. This is the primary playtesting tool for feel iteration.

### Adding a new modifier

1. Add a field to `GameMods` in `src/state/GameMods.ts` and initialize it in `createDefaultMods()`.
2. Add a `ModifierDef` entry to `MODIFIERS` in `src/data/modifiers.ts` with an `apply` function that mutates `run.state.mods`.
3. Read the field in the appropriate system.
4. Non-repeatable modifiers are automatically filtered from future drafts by `generateDraft()`.

### Adding a new brick type

1. Add the type to the `BrickType` union in `src/entities/Brick.ts`.
2. Add it to every `Record<BrickType, …>` in `ScoreSystem`, `ParticleSystem`, and `PickupSystem` (TypeScript exhaustiveness will catch omissions with `strict: true`).
3. Add a weight entry to the relevant world's `brickPool` in `src/data/worlds.ts`.
4. Handle any special per-step behavior in `BrickSystem`.
