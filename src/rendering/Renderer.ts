import { Application, Container, Graphics } from 'pixi.js';
import { DESIGN_WIDTH, DESIGN_HEIGHT, BG_COLOR } from '../core/constants.ts';

// Owns the PixiJS Application and the scene-graph layout. Everything is authored
// in the fixed DESIGN_WIDTH x DESIGN_HEIGHT space; this class scales that space
// to fit the window (letterboxing the leftover bars) and exposes the layer
// containers systems draw into.
export class Renderer {
  app!: Application;

  // Layers, in draw order. World layers live under a shakeable container; the
  // HUD sits above the world and never shakes.
  backgroundLayer!: Container;
  entityLayer!: Container;
  fxLayer!: Container;
  hudLayer!: Container;

  private stageRoot!: Container; // holds the letterbox transform
  private worldContainer!: Container; // shake target

  async init(): Promise<void> {
    this.app = new Application();
    await this.app.init({
      background: BG_COLOR,
      resizeTo: window,
      antialias: true,
      resolution: window.devicePixelRatio ?? 1,
      autoDensity: true,
    });
    document.body.appendChild(this.app.canvas);

    this.stageRoot = new Container();
    this.worldContainer = new Container();
    this.backgroundLayer = new Container();
    this.entityLayer = new Container();
    this.fxLayer = new Container();
    this.hudLayer = new Container();

    this.worldContainer.addChild(this.backgroundLayer);
    this.worldContainer.addChild(this.entityLayer);
    this.worldContainer.addChild(this.fxLayer);

    this.stageRoot.addChild(this.worldContainer);
    this.stageRoot.addChild(this.hudLayer);
    this.app.stage.addChild(this.stageRoot);

    // Clip everything to the design rect so nothing bleeds into the bars.
    const mask = new Graphics().rect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT).fill(0xffffff);
    this.stageRoot.addChild(mask);
    this.stageRoot.mask = mask;

    this.app.renderer.on('resize', this.layout);
    this.layout();
  }

  // Compute the uniform scale + centering offset that fits the design space
  // inside the current window.
  private layout = (): void => {
    const sw = this.app.screen.width;
    const sh = this.app.screen.height;
    const scale = Math.min(sw / DESIGN_WIDTH, sh / DESIGN_HEIGHT);
    this.stageRoot.scale.set(scale);
    this.stageRoot.x = (sw - DESIGN_WIDTH * scale) / 2;
    this.stageRoot.y = (sh - DESIGN_HEIGHT * scale) / 2;
  };

  applyShake(dx: number, dy: number): void {
    this.worldContainer.x = dx;
    this.worldContainer.y = dy;
  }

  // The game-world container (background + entities + fx). Post-processing
  // filters attach here so the HUD stays crisp and readable above the effects.
  get worldLayer(): Container {
    return this.worldContainer;
  }
}
