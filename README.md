# 행성 합치기 (Suika-style)

수박게임 클론. 같은 행성을 합쳐서 태양을 만드는 물리 기반 머지 퍼즐.

## 실행

```bash
pnpm install
pnpm dev      # 개발 서버
pnpm build    # 프로덕션 빌드
```

## 게임 룰

- 화면 상단을 클릭/탭해서 행성을 떨어뜨리기
- 같은 단계 행성 두 개가 부딪히면 한 단계 위 행성으로 합쳐짐
- 9단계까지: 수성 → 화성 → 금성 → 지구 → 해왕성 → 천왕성 → 토성 → 목성 → **태양**
- 떨어뜨릴 수 있는 건 1~3단계 (수성/화성/금성). 그 이상은 합쳐야 등장
- 행성이 빨간 데드라인 위에 **2초 이상** 머무르면 게임오버
- 점수: `합쳐진 단계 × 10`, 9단계 + 9단계는 보너스
- 최고 점수는 localStorage에 저장됨

## 기술 스택

- **Phaser 3** — 게임 프레임워크
- **Matter.js** — 물리 엔진 (Phaser 내장)
- **TypeScript** — 타입
- **Vite** — 빌드 / 개발 서버

## 디렉토리 구조

```
src/
  main.ts                 # Phaser 부트스트랩 + Matter 셋업
  config.ts               # 9단계 행성 데이터 + 레이아웃 상수
  scenes/
    GameScene.ts          # 게임 본체 (드롭, 합치기, 점수, 데드라인)
    GameOverScene.ts      # 게임오버 + 다시 시작

public/
  assets/                 # 행성 PNG (현재 보류, 색 원으로 대체 중)

docs/
  plan.md                 # 게임 기획서

TODOS.md                  # 미해결/다음 작업 + 진행 상황
```

## 진행 상황

Phase 1 (MVP) 거의 완료. 자세한 건 [TODOS.md](./TODOS.md) 참고.
