import Phaser from "phaser";
import {
  PLANETS,
  LAYOUT,
  getPlanet,
  randomDroppableLevel,
} from "../config";

export class GameScene extends Phaser.Scene {
  private nextLevel = 1;
  private nextPreview!: Phaser.GameObjects.Image;
  private canDrop = true;

  constructor() {
    super({ key: "Game" });
  }

  create(): void {
    this.generateTextures();
    this.createWalls();
    this.drawBoxOutline();
    this.spawnNextPreview();
    this.setupInput();
  }

  private generateTextures(): void {
    PLANETS.forEach((p) => {
      const key = `planet-${p.level}`;
      if (this.textures.exists(key)) return;
      const size = p.radius * 2;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(p.color);
      g.fillCircle(p.radius, p.radius, p.radius);
      g.lineStyle(2, 0x000000, 0.25);
      g.strokeCircle(p.radius, p.radius, p.radius);
      g.generateTexture(key, size, size);
      g.destroy();
    });
  }

  private createWalls(): void {
    const { boxLeft, boxRight, boxTop, boxBottom, wallThickness } = LAYOUT;
    const wallY = (boxTop + boxBottom) / 2;
    const wallH = boxBottom - boxTop;

    this.matter.add.rectangle(
      boxLeft - wallThickness / 2,
      wallY,
      wallThickness,
      wallH,
      { isStatic: true }
    );
    this.matter.add.rectangle(
      boxRight + wallThickness / 2,
      wallY,
      wallThickness,
      wallH,
      { isStatic: true }
    );
    this.matter.add.rectangle(
      (boxLeft + boxRight) / 2,
      boxBottom + wallThickness / 2,
      boxRight - boxLeft + wallThickness * 2,
      wallThickness,
      { isStatic: true }
    );
  }

  private drawBoxOutline(): void {
    const { boxLeft, boxRight, boxTop, boxBottom } = LAYOUT;
    const g = this.add.graphics();
    g.lineStyle(2, 0x444466);
    g.strokeRect(boxLeft, boxTop, boxRight - boxLeft, boxBottom - boxTop);
  }

  private spawnNextPreview(): void {
    this.nextLevel = randomDroppableLevel();
    if (this.nextPreview) this.nextPreview.destroy();
    this.nextPreview = this.add.image(
      LAYOUT.canvasWidth / 2,
      LAYOUT.dropY,
      `planet-${this.nextLevel}`
    );
    this.nextPreview.setAlpha(0.6);
  }

  private setupInput(): void {
    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      const planet = getPlanet(this.nextLevel);
      this.nextPreview.x = Phaser.Math.Clamp(
        pointer.x,
        LAYOUT.boxLeft + planet.radius,
        LAYOUT.boxRight - planet.radius
      );
    });
    this.input.on("pointerdown", () => {
      if (this.canDrop) this.dropPlanet();
    });
  }

  private dropPlanet(): void {
    this.canDrop = false;
    const planet = getPlanet(this.nextLevel);
    const x = this.nextPreview.x;

    this.matter.add.image(x, LAYOUT.dropY, `planet-${this.nextLevel}`, undefined, {
      shape: { type: "circle", radius: planet.radius },
      friction: 0.005,
      restitution: 0.2,
      density: 0.001,
    });

    this.nextPreview.setVisible(false);

    this.time.delayedCall(500, () => {
      this.spawnNextPreview();
      this.canDrop = true;
    });
  }
}
