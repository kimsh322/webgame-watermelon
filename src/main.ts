import Phaser from "phaser";
import { GameScene } from "./scenes/GameScene";
import { GameOverScene } from "./scenes/GameOverScene";
import { LAYOUT } from "./config";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: LAYOUT.canvasWidth,
  height: LAYOUT.canvasHeight,
  parent: document.body,
  backgroundColor: "#0a0a1a",
  physics: {
    default: "matter",
    matter: {
      gravity: { x: 0, y: 1 },
      debug: false,
    },
  },
  scene: [GameScene, GameOverScene],
};

new Phaser.Game(config);
