import Phaser from "phaser";
import {
  PLANETS,
  LAYOUT,
  MAX_LEVEL,
  HIGH_SCORE_KEY,
  DEADLINE_GRACE_MS,
  getPlanet,
  randomDroppableLevel,
  type PlanetConfig,
} from "../config";

const PLANET_LEVEL_KEY = "level";
const MERGING_FLAG = "merging";
const ENTERED_BOX_KEY = "enteredBox";
const DANGER_MS_KEY = "dangerMs";

interface MergeRequest {
  goA: Phaser.GameObjects.Image;
  goB: Phaser.GameObjects.Image;
  midX: number;
  midY: number;
  levelA: number;
}

export class GameScene extends Phaser.Scene {
  private nextLevel = 1;
  private nextPreview!: Phaser.GameObjects.Image;
  private canDrop = true;
  private mergeQueue: MergeRequest[] = [];

  // 점수 / 게임오버
  private score = 0;
  private highScore = 0;
  private hasNewHighScore = false;
  private isGameOver = false;
  private scoreText!: Phaser.GameObjects.Text;
  private highScoreText!: Phaser.GameObjects.Text;

  // 활성 행성 추적 (데드라인 체크용)
  private activePlanets = new Set<Phaser.Physics.Matter.Image>();

  constructor() {
    super({ key: "Game" });
  }

  preload(): void {
    PLANETS.forEach((p) => {
      if (p.textureUrl) {
        this.load.image(this.textureKey(p.level), p.textureUrl);
      }
    });
  }

  create(): void {
    // 재시작 시 상태 리셋
    this.score = 0;
    this.hasNewHighScore = false;
    this.isGameOver = false;
    this.canDrop = true;
    this.mergeQueue = [];
    this.activePlanets.clear();

    this.generateFallbackTextures();
    this.createWalls();
    this.drawBoxOutline();
    this.drawDeadline();
    this.createScoreUI();
    this.spawnNextPreview();
    this.setupInput();
    this.setupMergeListener();
  }

  update(_time: number, delta: number): void {
    if (this.isGameOver) return;
    this.checkDeadline(delta);
  }

  // --- 텍스처 ---

  private textureKey(level: number): string {
    return `planet-${level}`;
  }

  private generateFallbackTextures(): void {
    // textureUrl 없는 단계는 색 원으로 fallback. 외부 에셋 있으면 preload에서 이미 로드됨.
    PLANETS.forEach((p) => {
      const key = this.textureKey(p.level);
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

  // --- 박스 ---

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

  // --- 미리보기 + 입력 ---

  private spawnNextPreview(): void {
    this.nextLevel = randomDroppableLevel();
    const planet = getPlanet(this.nextLevel);

    // 재시작 시 stale 참조 방지: destroy된 GameObject는 .scene이 undefined.
    // (Phaser는 scene restart 시 인스턴스를 재사용하므로 멤버에 stale 참조가 남음)
    const isStale = !this.nextPreview || !this.nextPreview.scene;
    if (isStale) {
      this.nextPreview = this.add.image(
        LAYOUT.canvasWidth / 2,
        LAYOUT.dropY,
        this.textureKey(this.nextLevel)
      );
      this.nextPreview.setAlpha(0.6);
    } else {
      // 기존 위치 유지하면서 텍스처만 교체 → 떨어뜨린 자리에 그대로 등장
      this.nextPreview.setTexture(this.textureKey(this.nextLevel));
    }

    this.nextPreview.setDisplaySize(planet.radius * 2, planet.radius * 2);

    // 새 행성 반지름에 맞춰 X 다시 클램프 (큰 행성이면 박스 침범 방지)
    this.nextPreview.x = Phaser.Math.Clamp(
      this.nextPreview.x,
      LAYOUT.boxLeft + planet.radius,
      LAYOUT.boxRight - planet.radius
    );

    this.nextPreview.setVisible(true);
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
    const x = this.nextPreview.x;
    this.spawnPlanet(x, LAYOUT.dropY, this.nextLevel);

    this.nextPreview.setVisible(false);
    this.time.delayedCall(500, () => {
      this.spawnNextPreview();
      this.canDrop = true;
    });
  }

  // --- 행성 스폰 (드롭 + 합치기 결과 둘 다 사용) ---

  private spawnPlanet(
    x: number,
    y: number,
    level: number
  ): Phaser.Physics.Matter.Image {
    const planet = getPlanet(level);
    const img = this.matter.add.image(
      x,
      y,
      this.textureKey(level),
      undefined,
      {
        shape: { type: "circle", radius: planet.radius },
        friction: 0.005,
        restitution: 0.2,
        density: 0.001,
      }
    );
    // 외부 에셋 사이즈가 달라도 강제 정규화
    img.setDisplaySize(planet.radius * 2, planet.radius * 2);
    img.setData(PLANET_LEVEL_KEY, level);
    // 데드라인 추적용 — 박스 안에 한 번 들어왔는지 + 위험 누적 시간
    img.setData(ENTERED_BOX_KEY, false);
    img.setData(DANGER_MS_KEY, 0);

    this.activePlanets.add(img);

    // 안전망: 어떤 경로로든 이 image가 destroy되면 진행 중 트윈도 같이 정리.
    // 트윈이 destroy된 Matter body를 건드리면 "Cannot read 'position'" 크래시 발생.
    img.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.tweens.killTweensOf(img);
      this.activePlanets.delete(img);
    });

    return img;
  }

  // --- 합치기 ---

  private setupMergeListener(): void {
    // collision 이벤트에서는 큐에만 등록 (시뮬레이션 도중 body 변경 금지)
    this.matter.world.on(
      "collisionstart",
      (event: Phaser.Physics.Matter.Events.CollisionStartEvent) => {
        for (const pair of event.pairs) {
          this.queueMerge(pair.bodyA, pair.bodyB);
        }
      }
    );
    // matter step 끝난 직후 안전하게 destroy + spawn
    this.matter.world.on("afterupdate", () => this.processMergeQueue());
  }

  private queueMerge(
    bodyA: MatterJS.BodyType,
    bodyB: MatterJS.BodyType
  ): void {
    const goA = bodyA.gameObject as Phaser.GameObjects.Image | null;
    const goB = bodyB.gameObject as Phaser.GameObjects.Image | null;
    if (!goA || !goB) return; // 한 쪽이 벽 등 정적 바디
    if (!goA.active || !goB.active) return; // 이미 destroy 예정/완료
    if (goA.getData(MERGING_FLAG) || goB.getData(MERGING_FLAG)) return;

    const levelA = goA.getData(PLANET_LEVEL_KEY) as number | undefined;
    const levelB = goB.getData(PLANET_LEVEL_KEY) as number | undefined;
    if (levelA == null || levelB == null) return;
    if (levelA !== levelB) return;

    // 같은 프레임 중복 매칭 방지: 이 두 행성은 곧 사라질 예정으로 표시
    goA.setData(MERGING_FLAG, true);
    goB.setData(MERGING_FLAG, true);

    this.mergeQueue.push({
      goA,
      goB,
      midX: (goA.x + goB.x) / 2,
      midY: (goA.y + goB.y) / 2,
      levelA,
    });
  }

  private processMergeQueue(): void {
    if (this.mergeQueue.length === 0) return;

    // 큐를 일단 비워서 처리 도중 추가되는 것은 다음 프레임으로 미룸
    const queue = this.mergeQueue;
    this.mergeQueue = [];

    for (const req of queue) {
      // 한 행성이 동시에 두 짝과 매칭됐을 가능성 — active 체크로 방어
      if (!req.goA.active || !req.goB.active) continue;

      // 진행 중인 트윈이 destroy된 body를 건드리지 못하도록 먼저 kill
      this.tweens.killTweensOf(req.goA);
      this.tweens.killTweensOf(req.goB);

      req.goA.destroy();
      req.goB.destroy();

      if (req.levelA >= MAX_LEVEL) {
        this.playMergeRing(req.midX, req.midY, getPlanet(MAX_LEVEL).radius);
        this.onMaxLevelMerged();
        continue;
      }

      const newLevel = req.levelA + 1;
      const newPlanet = this.spawnPlanet(req.midX, req.midY, newLevel);
      this.playMergePopAnim(newPlanet);
      this.playMergeRing(req.midX, req.midY, getPlanet(newLevel).radius);
      this.onPlanetMerged(newLevel);
    }
  }

  // --- 합쳐질 때 시각 효과 ---

  private playMergePopAnim(planet: Phaser.GameObjects.Image): void {
    // 외부 에셋이 있을 수 있어서 절대 scale이 아닌 현재 scale 기반으로 처리
    const targetScaleX = planet.scaleX;
    const targetScaleY = planet.scaleY;
    planet.setScale(targetScaleX * 0.4, targetScaleY * 0.4);
    this.tweens.add({
      targets: planet,
      scaleX: targetScaleX,
      scaleY: targetScaleY,
      duration: 180,
      ease: "Back.Out",
    });
  }

  private playMergeRing(x: number, y: number, baseRadius: number): void {
    const ring = this.add.circle(x, y, baseRadius * 0.6, 0xffffff, 0);
    ring.setStrokeStyle(3, 0xffffff);
    ring.setDepth(100);
    this.tweens.add({
      targets: ring,
      scale: 2.2,
      alpha: 0,
      duration: 280,
      ease: "Cubic.Out",
      onComplete: () => ring.destroy(),
    });
  }

  // --- 점수 ---

  private onPlanetMerged(level: number): void {
    this.addScore(level * 10);
  }

  private onMaxLevelMerged(): void {
    // 9단계(태양) + 9단계 보너스
    this.addScore(MAX_LEVEL * 10 * 2);
  }

  private addScore(amount: number): void {
    this.score += amount;
    this.scoreText.setText(String(this.score));
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.highScoreText.setText(`최고  ${this.highScore}`);
      this.hasNewHighScore = true;
    }
  }

  private createScoreUI(): void {
    this.highScore = this.loadHighScore();

    this.scoreText = this.add.text(20, 14, "0", {
      fontSize: "32px",
      color: "#ffffff",
      fontStyle: "bold",
    });
    this.add.text(20, 56, "점수", {
      fontSize: "12px",
      color: "#888888",
    });

    this.highScoreText = this.add
      .text(LAYOUT.canvasWidth - 20, 28, `최고  ${this.highScore}`, {
        fontSize: "14px",
        color: "#888888",
      })
      .setOrigin(1, 0);
  }

  private loadHighScore(): number {
    try {
      const v = localStorage.getItem(HIGH_SCORE_KEY);
      const n = v ? Number(v) : 0;
      return Number.isFinite(n) && n >= 0 ? n : 0;
    } catch {
      return 0;
    }
  }

  private saveHighScore(value: number): void {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(value));
    } catch {
      // localStorage 비활성/private 모드 — 무시
    }
  }

  // --- 데드라인 / 게임오버 ---

  private drawDeadline(): void {
    const g = this.add.graphics();
    g.lineStyle(1, 0xff5555, 0.4);
    g.beginPath();
    // 점선 (점선 길이 6, 간격 6)
    for (let x = LAYOUT.boxLeft; x < LAYOUT.boxRight; x += 12) {
      g.moveTo(x, LAYOUT.deadlineY);
      g.lineTo(x + 6, LAYOUT.deadlineY);
    }
    g.strokePath();
  }

  private checkDeadline(delta: number): void {
    for (const go of this.activePlanets) {
      if (!go.active) continue;

      const level = go.getData(PLANET_LEVEL_KEY) as number | undefined;
      if (level == null) continue;

      const planet = getPlanet(level);
      const top = go.y - planet.radius;

      // 박스 안에 한 번도 안 들어온 행성(스폰 직후 등)은 무시.
      // 박스 안 = 행성 윗면이 데드라인 아래로 내려간 적이 있는 상태.
      const enteredBox = go.getData(ENTERED_BOX_KEY) as boolean;
      if (!enteredBox) {
        if (top >= LAYOUT.deadlineY) {
          go.setData(ENTERED_BOX_KEY, true);
        }
        continue;
      }

      if (top < LAYOUT.deadlineY) {
        // 데드라인 위로 올라옴 → 위험 시간 누적
        const elapsed =
          ((go.getData(DANGER_MS_KEY) as number) ?? 0) + delta;
        go.setData(DANGER_MS_KEY, elapsed);
        if (elapsed >= DEADLINE_GRACE_MS) {
          this.triggerGameOver();
          return;
        }
      } else {
        // 안전 구역 → 누적 리셋
        go.setData(DANGER_MS_KEY, 0);
      }
    }
  }

  private triggerGameOver(): void {
    if (this.isGameOver) return;
    this.isGameOver = true;
    this.canDrop = false;

    if (this.hasNewHighScore) {
      this.saveHighScore(this.highScore);
    }

    this.scene.start("GameOver", {
      score: this.score,
      highScore: this.highScore,
      isNewHighScore: this.hasNewHighScore,
    });
  }

  // 외부에서 호출용 (도감 등 미래 기능)
  public listPlanets(): readonly PlanetConfig[] {
    return PLANETS;
  }
}
