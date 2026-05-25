import { Renderer } from '../rendering/Renderer.ts';
import { PostFx } from '../rendering/PostFx.ts';
import { BackgroundView } from '../rendering/BackgroundView.ts';
import { PlayfieldView } from '../rendering/PlayfieldView.ts';
import { PaddleView } from '../rendering/PaddleView.ts';
import { BallView } from '../rendering/BallView.ts';
import { BrickView } from '../rendering/BrickView.ts';
import { PickupView } from '../rendering/PickupView.ts';
import { ParticleView } from '../rendering/ParticleView.ts';
import { HudView } from '../rendering/HudView.ts';
import { MessageView } from '../rendering/MessageView.ts';
import { DraftScreen } from '../rendering/DraftScreen.ts';
import { ClassSelectScreen } from '../rendering/ClassSelectScreen.ts';
import { DebugOverlay } from '../rendering/DebugOverlay.ts';
import { EventBus } from './EventBus.ts';
import { Input } from './Input.ts';
import { createRun, resetFrameEvents, type Run } from '../state/GameState.ts';
import { loadStage, advanceStage, isRunComplete, STAGES_PER_WORLD } from '../data/stages.ts';
import { worldByIndex, WORLDS } from '../data/worlds.ts';
import { CLASSES } from '../data/classes.ts';
import { generateDraft } from '../systems/DraftSystem.ts';
import { PaddleSystem } from '../systems/PaddleSystem.ts';
import { BallSystem } from '../systems/BallSystem.ts';
import { BrickSystem } from '../systems/BrickSystem.ts';
import { ScoreSystem } from '../systems/ScoreSystem.ts';
import { PickupSystem } from '../systems/PickupSystem.ts';
import { ParticleSystem } from '../systems/ParticleSystem.ts';
import { computeBounce } from '../systems/BounceSystem.ts';
import { clamp } from './math.ts';

// Fixed logic timestep. Gameplay always advances in whole steps of this size,
// independent of render framerate (DESIGN §15: logic decoupled from render
// rate). Combined with the seeded RNG, this makes a run fully reproducible.
const FIXED_DT = 1 / 240;
const MAX_FRAME_DT = 0.25; // clamp a stalled frame's backlog
const MAX_STEPS_PER_FRAME = 16; // spiral-of-death guard

// Spread added to a fresh ball's launch offset so it never goes perfectly
// vertical. Magnetically-stuck balls + fixed-launch classes skip the jitter.
const LAUNCH_OFFSET_SPREAD = 0.35;

export class Game {
  private renderer: Renderer;
  private bus: EventBus;
  private input: Input;
  private run: Run;
  private accumulator = 0;

  private paddleSystem = new PaddleSystem();
  private ballSystem = new BallSystem();
  private brickSystem = new BrickSystem();
  private scoreSystem = new ScoreSystem();
  private particleSystem = new ParticleSystem();
  private pickupSystem = new PickupSystem(this.particleSystem);

  private backgroundView: BackgroundView;
  private playfieldView: PlayfieldView;
  private paddleView: PaddleView;
  private ballView: BallView;
  private brickView: BrickView;
  private pickupView: PickupView;
  private particleView: ParticleView;
  private hudView: HudView;
  private messageView: MessageView;
  private draftScreen: DraftScreen;
  private classSelectScreen: ClassSelectScreen;
  private postFx: PostFx;
  private reducedMotion: boolean;

  constructor(renderer: Renderer, seed = Date.now() >>> 0) {
    this.renderer = renderer;
    this.bus = new EventBus();
    this.input = new Input(this.bus);
    this.run = createRun(seed); // starts in ClassSelect; no stage loaded yet
    this.postFx = new PostFx(renderer);
    this.reducedMotion = this.postFx.reducedMotion;

    this.backgroundView = new BackgroundView(this.renderer.backgroundLayer);
    this.playfieldView = new PlayfieldView(this.renderer.backgroundLayer);
    this.brickView = new BrickView(this.renderer.entityLayer);
    this.pickupView = new PickupView(this.renderer.entityLayer);
    this.paddleView = new PaddleView(this.renderer.entityLayer);
    this.ballView = new BallView(this.renderer.entityLayer);
    this.particleView = new ParticleView(this.renderer.fxLayer);
    this.hudView = new HudView(this.renderer.hudLayer);
    this.messageView = new MessageView(this.renderer.hudLayer);
    this.draftScreen = new DraftScreen(
      this.renderer.hudLayer,
      (i) => this.pickDraft(i),
      () => this.reroll(),
    );
    this.classSelectScreen = new ClassSelectScreen(this.renderer.hudLayer, (i) => this.pickClass(i));
    new DebugOverlay(() => this.run.state, this.postFx, () => this.jumpToBoss());

    this.bus.on('launch', () => this.launch());
    this.bus.on('restart', () => this.restart());
    this.bus.on('reroll', () => this.reroll());
    this.bus.on('pick1', () => this.onNumber(0));
    this.bus.on('pick2', () => this.onNumber(1));
    this.bus.on('pick3', () => this.onNumber(2));
    this.bus.on('pick4', () => this.onNumber(3));
    this.bus.on('pick5', () => this.onNumber(4));
  }

  start(): void {
    this.renderer.app.ticker.add((ticker) => {
      const realDt = Math.min(ticker.elapsedMS / 1000, MAX_FRAME_DT);
      this.input.poll();

      this.accumulator += realDt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
        this.step(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
      }

      this.updateCosmetic(realDt);
      this.postFx.update(realDt);
      this.render(realDt);
    });
  }

  private step(dt: number): void {
    const { state, rng } = this.run;
    if (state.phase !== 'Playing') return;

    resetFrameEvents(state);
    state.time += dt;

    this.brickSystem.update(dt, state);
    this.paddleSystem.update(
      dt,
      state.paddle,
      this.input.current,
      state.mods.horizontalSpeedMul,
      state.mods.verticalSpeedMul,
    );
    this.ballSystem.update(dt, state, rng);
    this.scoreSystem.update(state);
    this.pickupSystem.update(dt, state, rng);
    this.particleSystem.update(dt, state);

    this.checkTransitions();
  }

  private checkTransitions(): void {
    const { state } = this.run;
    if (state.bricks.every((b) => b.destroyed)) {
      if (isRunComplete(state.world, state.stage)) {
        state.phase = 'RunComplete';
      } else {
        this.enterDraft();
      }
    } else if (state.balls.length === 0) {
      state.phase = 'GameOver';
    }
  }

  // Number keys route to whichever picker the current phase owns.
  private onNumber(index: number): void {
    if (this.run.state.phase === 'ClassSelect') this.pickClass(index);
    else if (this.run.state.phase === 'Draft') this.pickDraft(index);
  }

  private pickClass(index: number): void {
    const { state } = this.run;
    if (state.phase !== 'ClassSelect') return;
    const cls = CLASSES[index];
    if (!cls) return;
    cls.apply(this.run);
    state.world = 1;
    state.stage = 1;
    loadStage(this.run); // sets phase to 'Playing'
  }

  private enterDraft(): void {
    const { state, rng } = this.run;
    state.rerollCharges += state.mods.freeRerollsPerDraft;
    state.draftOptions = generateDraft(rng, state.ownedModifierIds, state.mods.draftOptions);
    state.phase = 'Draft';
  }

  private pickDraft(index: number): void {
    const { state } = this.run;
    if (state.phase !== 'Draft') return;
    const choice = state.draftOptions[index];
    if (!choice) return;

    choice.apply(this.run);
    state.ownedModifierIds.push(choice.id);
    state.draftOptions = [];
    advanceStage(state);
    loadStage(this.run); // sets phase back to 'Playing'
  }

  // Debug: skip straight to the final stage of the last world (which becomes the
  // boss encounter in Phase 6). Picks Standard if no class was chosen yet.
  private jumpToBoss(): void {
    const { state } = this.run;
    if (state.phase === 'ClassSelect') CLASSES[0].apply(this.run);
    state.world = WORLDS.length;
    state.stage = STAGES_PER_WORLD;
    loadStage(this.run);
  }

  private reroll(): void {
    const { state, rng } = this.run;
    if (state.phase !== 'Draft' || state.rerollCharges <= 0) return;
    state.rerollCharges -= 1;
    state.draftOptions = generateDraft(rng, state.ownedModifierIds, state.mods.draftOptions);
  }

  private launch(): void {
    const { state, rng } = this.run;
    if (state.phase !== 'Playing') return;
    for (const ball of state.balls) {
      if (ball.launched) continue;
      // Stuck or fixed-launch balls use their exact offset; fresh balls jitter.
      const jitter =
        ball.stuck || state.mods.fixedLaunch ? 0 : rng.range(-LAUNCH_OFFSET_SPREAD, LAUNCH_OFFSET_SPREAD);
      const offset = clamp(ball.stuckOffset + jitter, -1, 1);
      const v = computeBounce(offset, ball.speed, state.bounce);
      ball.vx = v.vx;
      ball.vy = v.vy;
      ball.launched = true;
      ball.stuck = false;
    }
  }

  // Real-time, non-deterministic, purely cosmetic updates (screen shake).
  private updateCosmetic(realDt: number): void {
    this.run.state.shakeTimer = Math.max(0, this.run.state.shakeTimer - realDt);
  }

  private render(realDt: number): void {
    const { state } = this.run;
    const world = worldByIndex(state.world);

    // Reduced motion freezes the animated grid scroll.
    this.backgroundView.update(this.reducedMotion ? 0 : realDt, world);
    this.playfieldView.update(world);
    this.brickView.update(state.bricks);
    this.pickupView.update(state.pickups);
    this.paddleView.update(state.paddle);
    this.ballView.update(state.balls);
    this.particleView.update(state.particles);
    this.hudView.update(state);
    this.messageView.update(state);
    this.classSelectScreen.update(state);
    this.draftScreen.update(state);

    if (state.shakeTimer > 0 && !this.reducedMotion) {
      // Math.random() is fine here: shake is purely visual and never feeds back
      // into gameplay, so it doesn't break run reproducibility.
      const s = state.shakeIntensity * (state.shakeTimer / 0.5);
      this.renderer.applyShake((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
    } else {
      this.renderer.applyShake(0, 0);
    }
  }

  private restart(): void {
    // New run returns to class select (a fresh seed = a fresh run).
    this.run = createRun(Date.now() >>> 0);
    this.accumulator = 0;
  }
}
