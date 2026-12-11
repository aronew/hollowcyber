import * as Phaser from 'phaser';
import { W, H, PIXEL, WORLD } from './config.js';
import { RoomScene } from './scenes/RoomScene.js';
import { WorldScene } from './scenes/WorldScene.js';

window.__game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: W, height: H,
  backgroundColor: '#030406',
  pixelArt: PIXEL, antialias: !PIXEL, roundPixels: PIXEL,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  banner: false,
  scene: [WORLD ? WorldScene : RoomScene],
});
