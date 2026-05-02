# TODOS

다음 세션에서 빠르게 컨텍스트 회복하기 위한 메모.

---

## 진행 상황 (2026-05-02 기준)

### Phase 1 — MVP ✅ 거의 완료
- [x] Phaser 3 + Matter.js 셋업 (480×720 세로)
- [x] 박스(벽 + 바닥) 정적 바디
- [x] 화면 상단 클릭 → 행성 떨어뜨리기 (1~3단계 랜덤)
- [x] 같은 단계 충돌 시 합치기 (collision queue + afterupdate 패턴)
- [x] 9단계 행성 색상/크기 정의
- [x] 합쳐질 때 효과 (scale pop + 흰 링 충격파)
- [x] 점수 표시 (좌상단 + 우상단 최고점)
- [x] 데드라인 + 게임오버 (2초 grace)
- [x] GameOverScene + 다시 시작 버튼
- [x] localStorage 최고 점수 저장

### Phase 2 — 폴리시 (남음)
- [ ] **다음 행성 미리보기 카드** (우상단 박스에 다음 떨어뜨릴 행성 표시)
- [ ] **PNG 에셋 적용 재시도** ← 보류 중. 아래 "보류 메모" 참고
- [ ] 합쳐질 때 파티클 효과
- [ ] 행성마다 그라디언트/음영 (현재 단순 색 원)
- [ ] 효과음 (충돌 / 합치기 / 게임오버)
- [ ] 타이틀 화면 (시작 버튼 + 도감 미리보기)
- [ ] 모바일 터치 테스트
- [ ] 위험 시각화 (데드라인 위 행성 빨갛게 깜빡임)

### Phase 3 — 배포
- [ ] `vite build` 최종 확인
- [ ] GitHub Pages 또는 Vercel 배포
- [ ] Open Graph 메타태그 (SNS 공유 카드)

---

## 보류 메모: PNG 에셋

**현재 상태**: `config.ts`의 `textureUrl` 모두 비워둠. 색 원 fallback이 자동 적용 중.

PNG 파일은 `public/assets/`에 그대로 있음 (mercury, mars, venus, earth, neptune, uranus, saturn-no-ring, seturn, jupitor, sun + `-no-ring` 변형). 원본 백업은 `public/assets/_original/` (gitignore됨).

### 시도해본 것 + 알게 된 것

1. **PNG 그대로 사용** → 사각형 배경이 그대로 보임
2. **사용자가 배경 제거해서 다시 export** → 알파 채널은 추가됐는데 알파 값이 100% `255` (불투명). 진짜 투명 영역 0%. PNG export 도구가 알파 채널만 추가하고 배경 픽셀은 안 지움.
3. **Python `floodfill` 자동 배경 제거** (threshold 30 → 80 → 100, 시드 4코너 + 4엣지) → 일부는 잘 되고 (`jupitor`, `mercury`, `venus` 60~70%) 일부는 격자/노이즈 흔적 남음 (`saturn-no-ring`)
4. **JS 런타임 원형 마스킹** → 동작은 됨. 하지만 PNG 안의 행성이 정사각 영역에 패딩 두고 가운데 있어서 마스킹 후엔 "큰 동그라미 + 작은 행성"
5. **JS bbox 자동 검출 + 패딩 제거** → 결과 어색. 행성마다 패딩이 다양해서 일관성 없음
6. **결론**: 일단 보류. PNG 에셋 살리려면 export 시점에 (a) 정사각형, (b) 행성이 영역을 가득 채우게, (c) 진짜 투명 배경 — 이 셋이 다 만족돼야 함

### 재개할 때
- `config.ts`에 `textureUrl: "assets/mercury.png"` 등 채우면 자동 사용
- 마스킹 코드는 다 지웠으니, PNG가 깔끔하면 그대로 쓰면 됨
- 안 깔끔하면 git history에서 마스킹/bbox 검출 코드 가져오기

### 파일명 정리 필요
- `seturn.png` → `saturn.png` 오타
- `jupitor.png` → `jupiter.png` 오타
- `-no-ring` 변형 중 안 쓸 거 삭제

---

## Phaser 함정 메모 (다시 빠지지 말 것)

### 1. 트윈 + GameObject destroy 크래시
**증상**: `Cannot read properties of undefined (reading 'position')` at `Body.scale → MatterImage.set scaleX → TweenData.update`

**원인**: 트윈이 진행 중인 Matter Image를 destroy하면, 트윈은 다음 프레임에 dead body의 setter를 호출 → 크래시.

**대응**:
- `spawnPlanet`에서 `img.once('destroy', () => this.tweens.killTweensOf(img))` 안전망
- 명시적으로 destroy 직전에 `tweens.killTweensOf` 호출

### 2. Collision 핸들러 안에서 body 변경 금지
**증상**: 연쇄 합치기 시 freeze / 크래시.

**원인**: Matter `collisionstart` 이벤트 핸들러 안에서 `destroy` + 새 `matter.add.image()` 하면, 같은 프레임의 다른 충돌 페어가 stale body 참조.

**대응**:
- 핸들러에선 큐(`mergeQueue`)에 등록만
- `world.on('afterupdate', ...)` 에서 일괄 처리
- 큐 swap 패턴(`const q = this.queue; this.queue = []`)으로 처리 도중 추가되는 작업은 다음 프레임으로 미룸

### 3. Scene restart 시 클래스 멤버 stale
**증상**: `scene.start("Game")` 재시작 → `Cannot read properties of undefined (reading 'sys')` at GameObject setter.

**원인**: Phaser는 scene restart 시 인스턴스를 재사용. 클래스 멤버에 destroy된 GameObject 참조가 stale로 남음. `if (!this.nextPreview)`는 truthy라 falsy 체크 안 됨.

**대응**:
- create() 시작에서 명시 리셋: `this.score = 0` 등
- GameObject 참조는 사용 시점에 stale 체크: `!this.nextPreview || !this.nextPreview.scene` (destroy되면 .scene이 undefined)
- 매번 `add.text/image`로 새로 할당하는 GameObject(`scoreText` 등)는 자연 덮어쓰여져 OK

### 4. 활성 행성 추적은 명시적 Set으로
`matter.world.localWorld.bodies` 직접 접근은 타입 약하고 정적 body까지 섞임. spawnPlanet에서 `Set.add`, destroy 이벤트에서 `Set.delete` 하는 패턴이 안전.

---

## 파일 정리 필요

- `public/assets/.DS_Store` 삭제 (gitignore 추가됨, 다음 push 전에 지워두기)
- 안 쓰는 PNG 변형 (`saturn-no-ring`, `uranus-no-ring`) 정리
