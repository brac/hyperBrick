import { Renderer } from './rendering/Renderer.ts';
import { Game } from './core/Game.ts';

async function main(): Promise<void> {
  const renderer = new Renderer();
  await renderer.init();

  const game = new Game(renderer);
  game.start();
}

main();
