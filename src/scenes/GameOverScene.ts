import Phaser from "phaser";
import { LAYOUT } from "../config";

export interface GameOverData {
  score: number;
  highScore: number;
  isNewHighScore: boolean;
}

export class GameOverScene extends Phaser.Scene {
  private result!: GameOverData;

  constructor() {
    super({ key: "GameOver" });
  }

  init(data: GameOverData): void {
    this.result = data ?? { score: 0, highScore: 0, isNewHighScore: false };
  }

  create(): void {
    const cx = LAYOUT.canvasWidth / 2;
    const cy = LAYOUT.canvasHeight / 2;

    // 어두운 오버레이
    this.add
      .rectangle(0, 0, LAYOUT.canvasWidth, LAYOUT.canvasHeight, 0x000000, 0.6)
      .setOrigin(0, 0);

    // GAME OVER 타이틀
    this.add
      .text(cx, cy - 120, "GAME OVER", {
        fontSize: "48px",
        color: "#ff6666",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // 최종 점수
    this.add
      .text(cx, cy - 40, `점수: ${this.result.score}`, {
        fontSize: "32px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // 최고 점수 (신기록일 때 강조)
    const bestPrefix = this.result.isNewHighScore ? "★ 신기록  " : "최고 ";
    const bestColor = this.result.isNewHighScore ? "#ffdd44" : "#aaaaaa";
    this.add
      .text(cx, cy + 5, `${bestPrefix}${this.result.highScore}`, {
        fontSize: "22px",
        color: bestColor,
      })
      .setOrigin(0.5);

    // 다시 시작 버튼
    const btn = this.add
      .text(cx, cy + 90, "[ 다시 시작 ]", {
        fontSize: "26px",
        color: "#88ccff",
        backgroundColor: "#16213e",
        padding: { x: 28, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    btn.on("pointerover", () => {
      btn.setColor("#aaddff");
      btn.setBackgroundColor("#1a2a4e");
    });
    btn.on("pointerout", () => {
      btn.setColor("#88ccff");
      btn.setBackgroundColor("#16213e");
    });
    btn.on("pointerdown", () => {
      this.scene.start("Game");
    });
  }
}
