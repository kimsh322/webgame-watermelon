import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  create(): void {
    const square = this.add.rectangle(400, 100, 60, 60, 0x6666ff);
    this.physics.add.existing(square);

    const body = square.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setBounce(0.8);

    this.add
      .text(400, 560, "Phaser is working! Click to add more.", {
        fontSize: "18px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      const color = Phaser.Math.Between(0x000000, 0xffffff);
      const rect = this.add.rectangle(pointer.x, pointer.y, 40, 40, color);
      this.physics.add.existing(rect);
      const b = rect.body as Phaser.Physics.Arcade.Body;
      b.setCollideWorldBounds(true);
      b.setBounce(0.6 + Math.random() * 0.4);
    });
  }
}
