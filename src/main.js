import * as Phaser from 'phaser';
import { W, H, PIXEL } from './config.js';
import { RoomScene } from './scenes/RoomScene.js';

window.__game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: W, height: H,
  backgroundColor: '#030406',
  pixelArt: PIXEL, antialias: !PIXEL, roundPixels: PIXEL,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  banner: false,
  scene: [RoomScene],
});
