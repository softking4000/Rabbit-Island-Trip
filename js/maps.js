/**
 * ============================================================================
 * js/maps.js - 1.8배 초대형 「평화의 섬」(50x36) + 확장 「심해 인어기지」(34x24)
 * ============================================================================
 * [업그레이드 포인트]
 * 1. 평화의 섬 크기 1.8배 확장: 28x20 -> 50x36 (3200 x 2304 px)!
 * 2. 보물상자 3개 초꼼꼼 은닉:
 *    - 📜 평화편지: 북서쪽 신목 꽃밭 깊은 곳 (이중 비밀 덤불 + 나무 숲 뒤)
 *    - 🔱 돌창: 동쪽~남동쪽 광활한 야자수 미로 최심부 (3중 비밀 덤불 + 바위 미궁 뒤)
 *    - 🤿 잠수복: 서쪽~남서쪽 바위 암초 해안 끝 비밀 동굴 터 (암초 + 비밀 덤불 뒤)
 * 3. 섬 맨 위쪽 오른쪽 끝 (tx: 45.5, ty: 3.5):
 *    - 「용감한 원주민」 추가! 평화의 편지를 건네면 동료(HP 20)로 합류!
 */

(function (global) {
  const TILE_SIZE = 64;

  // ==========================================================================
  // 챕터 1: 1.8배 초대형 「평화의 섬」 (50열 x 36행) 프로시저럴 자연 지형 생성
  // ==========================================================================
  function buildGiantIslandGrid() {
    const COLS = 50;
    const ROWS = 36;
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill("W"));

    // 1) 기본 자연 섬 육지 실루엣 (북쪽~중앙 잔디, 남쪽 모래사장)
    for (let r = 2; r <= 30; r++) {
      // 섬 좌우 해안선이 자연스럽게 둥글어지도록 여유 마진 계산
      let left = 2;
      let right = 47;
      if (r === 2) { left = 4; right = 47; }
      else if (r === 3) { left = 3; right = 47; }
      else if (r === 29) { left = 4; right = 45; }
      else if (r === 30) { left = 6; right = 43; }

      for (let c = left; c <= right; c++) {
        if (r >= 24) {
          grid[r][c] = "S"; // 남쪽 광활한 모래사장!
        } else {
          // 곳곳에 들꽃밭 포인트
          const isFlower =
            (r <= 6 && c >= 5 && c <= 17 && (r + c) % 2 === 0) ||
            (r <= 6 && c >= 42 && c <= 47 && (r + c) % 2 === 0) ||
            (r >= 12 && r <= 20 && c >= 38 && c <= 46 && (r + c) % 3 === 0) ||
            ((r * 7 + c * 11) % 19 === 0);
          grid[r][c] = isFlower ? "F" : "G";
        }
      }
    }

    // 서쪽 암초 해변 만입부 (모래사장이 위로 살짝 올라옴)
    for (let r = 20; r <= 24; r++) {
      for (let c = 2; c <= 14; c++) grid[r][c] = "S";
    }

    // 2) 마을과 각 구역을 연결하는 따뜻한 흙길 네트워크(P)
    // 마을 중앙 광장 (c: 9..16, r: 10..15)
    for (let r = 10; r <= 15; r++) {
      for (let c = 9; c <= 16; c++) grid[r][c] = "P";
    }
    // 광장 -> 북서쪽 꽃밭 길
    for (let r = 5; r <= 10; r++) { grid[r][11] = "P"; grid[r][12] = "P"; }
    // 광장 -> 동쪽 밀림 & 북동쪽 끝(동료 원주민 언덕) 메인 도로
    for (let c = 16; c <= 38; c++) { grid[12][c] = "P"; grid[13][c] = "P"; }
    for (let r = 4; r <= 13; r++) { grid[r][37] = "P"; grid[r][38] = "P"; }
    for (let c = 38; c <= 45; c++) { grid[4][c] = "P"; grid[5][c] = "P"; }
    // 광장 -> 남쪽 해변 & 부두 직선 도로
    for (let r = 15; r <= 29; r++) { grid[r][12] = "P"; grid[r][13] = "P"; }
    for (let c = 13; c <= 25; c++) { grid[22][c] = "P"; grid[23][c] = "P"; }
    for (let r = 23; r <= 30; r++) { grid[r][24] = "P"; grid[r][25] = "P"; }

    // 3) 남쪽 긴 나무 부두 (c: 24..25, r: 30..33)
    for (let r = 30; r <= 33; r++) {
      grid[r][24] = "D";
      grid[r][25] = "D";
    }

    return grid.map((row) => row.join(""));
  }

  const ISLAND_GRID = buildGiantIslandGrid();

  // 초대형 섬 오브젝트 (오두막 4채, 울창한 숲, 3개 보물상자를 꽁꼼히 감싸는 다중 비밀 덤불 & 바위 미궁!)
  const ISLAND_OBJECTS = [
    // 원주민 마을 오두막 4채
    { type: "hut", tx: 7.0, ty: 10.2, w: 96, h: 96, radius: 32 },
    { type: "hut", tx: 17.5, ty: 10.2, w: 96, h: 96, radius: 32 },
    { type: "hut", tx: 7.0, ty: 16.5, w: 96, h: 96, radius: 32 },
    { type: "hut", tx: 17.5, ty: 16.5, w: 96, h: 96, radius: 32 },

    // ---- [은닉 구역 1] 북서쪽 깊은 신목 꽃밭 (📜 평화편지 상자: 6.0, 2.8) ----
    { type: "tree", tx: 4.2, ty: 3.0, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 8.5, ty: 2.8, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 4.5, ty: 5.5, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 5.2, ty: 4.4, w: 60, h: 60, radius: 17 },
    { type: "bush", tx: 7.8, ty: 4.4, w: 60, h: 60, radius: 17 },
    { type: "rock", tx: 9.6, ty: 4.2, w: 64, h: 64, radius: 20 },
    // 2중 비밀 통과 덤불로 입구와 상자 완벽 위장!
    { type: "fakeBush", tx: 6.5, ty: 4.5, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeBush", tx: 6.0, ty: 3.0, w: 64, h: 64, radius: 0, passable: true },

    // ---- [동료 원주민 언덕] 맨 위쪽 오른쪽 끝 (tx: 45.5, ty: 3.5) 장식 ----
    { type: "tree", tx: 42.5, ty: 2.4, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 47.0, ty: 2.6, w: 72, h: 72, radius: 19 },
    { type: "rock", tx: 43.0, ty: 6.5, w: 64, h: 64, radius: 20 },
    { type: "hut", tx: 46.2, ty: 6.5, w: 92, h: 92, radius: 30 },

    // ---- [은닉 구역 2] 동쪽~남동쪽 광활한 야자수 밀림 미궁 (🔱 돌창 상자: 45.5, 19.2) ----
    { type: "tree", tx: 23.0, ty: 9.0, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 27.0, ty: 9.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 31.5, ty: 8.8, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 34.5, ty: 10.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 24.5, ty: 16.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 29.0, ty: 16.0, w: 72, h: 72, radius: 19 },
    { type: "rock", tx: 33.0, ty: 16.5, w: 64, h: 64, radius: 20 },
    { type: "tree", tx: 37.0, ty: 16.2, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 41.0, ty: 15.8, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 44.5, ty: 15.8, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 46.8, ty: 17.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 46.8, ty: 20.8, w: 72, h: 72, radius: 19 },
    { type: "rock", tx: 42.5, ty: 18.2, w: 64, h: 64, radius: 20 },
    { type: "bush", tx: 42.5, ty: 20.4, w: 60, h: 60, radius: 17 },
    { type: "bush", tx: 44.2, ty: 21.5, w: 60, h: 60, radius: 17 },
    { type: "bush", tx: 45.8, ty: 21.5, w: 60, h: 60, radius: 17 },
    // 3중 비밀 통과 덤불 터널! (43.8, 17.8) -> (45.2, 18.8) -> 상자 위(45.5, 19.3)
    { type: "fakeBush", tx: 43.8, ty: 17.8, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeBush", tx: 45.0, ty: 18.4, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeBush", tx: 45.5, ty: 19.3, w: 64, h: 64, radius: 0, passable: true },

    // ---- [은닉 구역 3] 서쪽~남서쪽 바위 암초 해안 미궁 (🤿 잠수복 상자: 3.5, 25.5) ----
    { type: "rock", tx: 3.5, ty: 22.0, w: 64, h: 64, radius: 21 },
    { type: "rock", tx: 5.4, ty: 22.2, w: 64, h: 64, radius: 21 },
    { type: "rock", tx: 7.2, ty: 23.0, w: 64, h: 64, radius: 21 },
    { type: "rock", tx: 7.2, ty: 25.2, w: 64, h: 64, radius: 21 },
    { type: "rock", tx: 7.2, ty: 27.2, w: 64, h: 64, radius: 21 },
    { type: "rock", tx: 5.2, ty: 27.8, w: 64, h: 64, radius: 21 },
    { type: "tree", tx: 2.2, ty: 23.5, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 3.5, ty: 27.8, w: 60, h: 60, radius: 17 },
    // 암초 틈새 3중 비밀 통과 덤불!
    { type: "fakeBush", tx: 5.8, ty: 24.4, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeBush", tx: 4.5, ty: 25.2, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeBush", tx: 3.5, ty: 25.6, w: 64, h: 64, radius: 0, passable: true },

    // 섬 곳곳의 풍경 장식 (야자수·바위)
    { type: "tree", tx: 21.0, ty: 5.0, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 28.5, ty: 4.5, w: 72, h: 72, radius: 19 },
    { type: "rock", tx: 33.5, ty: 5.2, w: 64, h: 64, radius: 20 },
    { type: "tree", tx: 19.5, ty: 25.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 32.5, ty: 25.5, w: 72, h: 72, radius: 19 },
    { type: "rock", tx: 38.5, ty: 26.5, w: 64, h: 64, radius: 20 },

    // 탐험 안내 표지판 3개
    {
      type: "sign",
      tx: 14.5,
      ty: 14.5,
      w: 58,
      h: 58,
      radius: 15,
      signTitle: "초대형 섬 비밀 지도",
      signLines: [
        "【1.8배 커진 평화의 섬 탐험 안내】",
        "① 📜 평화편지 : 북서쪽 신목 꽃밭 '하늘빛 열매 비밀 덤불' 뒤!",
        "② 🔱 돌창 : 동쪽 야자수 밀림 가장 깊숙한 바위·비밀 덤불 미궁 뒤!",
        "③ 🤿 잠수복 : 남서쪽 암초 바위 동굴 틈새 '비밀 덤불' 뒤!",
        "💡 특급 비밀 : 맨 위 오른쪽 끝 언덕에 [용감한 원주민]이 평화의 편지를 기다리고 있다!",
      ],
    },
    {
      type: "sign",
      tx: 39.5,
      ty: 14.2,
      w: 58,
      h: 58,
      radius: 15,
      signTitle: "동쪽 밀림 팻말",
      signLines: [
        "▶ 북쪽 언덕 끝 : 용감한 원주민의 거처 (동료 합류!)",
        "▶ 남동쪽 바위와 비밀 덤불 너머 : 숨겨진 [돌창 상자]!",
      ],
    },
    {
      type: "sign",
      tx: 22.8,
      ty: 29.2,
      w: 58,
      h: 58,
      radius: 15,
      signTitle: "심해 잠수 부두",
      signLines: [
        "【잠수 안내】 돌창과 잠수복을 챙겼다면 부두 끝에서 [Space]를 누르세요!",
        "🐟 바닷속으로 내려갈 때 10초 동안 [물고기 맞추기 리듬게임]을 통과해야 합니다! (5번 실패 시 섬 귀환)",
      ],
    },
  ];

  // 섬 원주민 NPC 목록 (맨 위쪽 오른쪽 끝 '용감한 원주민' 포함!)
  const ISLAND_NPCS = [
    {
      id: "chief",
      name: "원주민 촌장",
      tx: 12.5,
      ty: 11.2,
      variant: 1,
      getLines(state, allyState) {
        if (state.hasSpear && state.hasSuit) {
          return [
            "…! (원주민 촌장이 기쁨으로 지팡이를 흔든다!)",
            "넓어진 섬 곳곳의 비밀 덤불 속에서 돌창과 잠수복을 모두 찾았구나!",
            allyState && allyState.joined
              ? "게다가 [용감한 원주민]까지 동료로 함께하니 대장인어와의 결투도 든든할 거야! 남쪽 부두로 가자!"
              : "참! 북서쪽 [평화의 꽃잎 편지]를 얻어 '섬 맨 위 오른쪽 끝' 원주민에게 건네면 든든한 동료가 되어줄 거야!",
          ];
        }
        return [
          "…!! (원주민 촌장이 남쪽 바다를 가리키며 다급하게 외친다!)",
          "남쪽 바다에서 화난 인어들이 한 마리씩 계속 기어 올라오고 있어!",
          "상자들은 '하늘빛 열매 비밀 덤불' 뒤에 아주 꼼꼼히 숨겨뒀으니 밀고 들어가 찾아줘!",
          "그리고 북서쪽 [평화의 꽃잎 편지]를 찾아 '섬 맨 위쪽 오른쪽 끝' 원주민에게 전해주면 함께 싸워줄 동료가 될 거야!",
        ];
      },
    },
    {
      id: "villager_north",
      name: "꽃밭 원주민",
      tx: 10.5,
      ty: 5.5,
      variant: 0,
      getLines(state) {
        if (state.hasLetter) {
          return [
            "…♪ (쌍잎이 기분 좋게 살랑거린다.)",
            "그 [평화의 꽃잎 편지]를 섬 맨 위쪽 오른쪽 끝의 [용감한 원주민]에게도 꼭 보여줘! 같이 모험을 떠날 거야!",
          ];
        }
        return [
          "…! (원주민이 서쪽 나무와 하늘빛 열매 덤불 뒤를 가리킨다.)",
          "저기 이중 비밀 덤불을 밀고 들어가면 [평화의 꽃잎 편지] 상자가 숨겨져 있어!",
        ];
      },
    },
    {
      id: "villager_beach",
      name: "해변 원주민",
      tx: 14.5,
      ty: 22.8,
      variant: 1,
      getLines(state) {
        if (!state.hasSpear) {
          return [
            "…!! (바다에서 인어들이 계속 상륙하고 있다!)",
            "먼저 동쪽 야자수 밀림 가장 깊은 비밀 덤불 미궁에서 [돌창 상자]부터 찾아와!",
          ];
        }
        return [
          "…! (돌창을 보고 안심한 듯 지팡이를 톡톡 두드린다!)",
          "서쪽 끝 거대한 바위 암초 사이 '비밀 덤불'을 뚫고 들어가면 [잠수복 상자]가 숨겨져 있어!",
        ];
      },
    },
    {
      // ★ 섬 맨 위쪽 오른쪽 끝 동료 합류 원주민!
      id: "ally_recruiter",
      name: "용감한 원주민",
      tx: 45.5,
      ty: 3.5,
      variant: 1,
      isAllyRecruiter: true,
      getLines(state, allyState) {
        if (allyState && allyState.joined) {
          return ["…! (이미 토끼의 든든한 동료로 함께하고 있다!)"];
        }
        if (state.hasLetter) {
          return [
            "…!! (용감한 원주민이 토끼가 건넨 [평화의 꽃잎 편지]를 읽고 크게 감동했다!)",
            "이 편지에 담긴 우리 마을의 진심… 나도 가만히 있을 수 없어! 토끼야, 나도 함께 가겠어!",
            "✨ [용감한 원주민]이 동료로 합류했다! (HP 20 · 보스전 전까지 무적 · 보스전에서 0.5 데미지로 함께 공격!)",
          ];
        }
        return [
          "…! (섬 맨 위 오른쪽 끝에서 지팡이를 쥔 용감한 원주민이 바다를 노려보고 있다.)",
          "나도 대장인어에게 맞서고 싶지만 명분이 필요해… 북서쪽 신목 꽃밭에 숨겨진 [평화의 꽃잎 편지]를 가져다주면 네 동료가 되어 보스전까지 끝까지 함께 싸워줄게!",
        ];
      },
    },
  ];

  // 꼼꼼히 숨겨진 암호 보물상자 3개 + 회복 주먹밥 4개
  function createIslandItems() {
    return [
      {
        id: "chest_spear",
        kind: "spear",
        isChest: true,
        hidden: true,
        quizTopic: "spear",
        name: "숨겨진 돌창 상자",
        tx: 45.5,
        ty: 19.2, // 동쪽 밀림 3중 비밀 덤불 최심부!
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 밀림 최심부 상자에서 🔱 [돌창]을 꺼냈다!",
          "강력해진 돌창(공격력 2.5!)으로 바다에서 올라오는 인어들을 물리치자!",
        ],
      },
      {
        id: "chest_suit",
        kind: "suit",
        isChest: true,
        hidden: true,
        quizTopic: "suit",
        name: "숨겨진 잠수복 상자",
        tx: 3.5,
        ty: 25.5, // 남서쪽 암초 미궁 3중 비밀 덤불 최심부!
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 암초 미궁 상자에서 🤿 [검은 잠수복]을 찾아 딱 맞게 입었다!",
          "이제 남쪽 긴 나무 부두 끝에서 물고기 맞추기 리듬 잠수로 심해에 내려갈 수 있다!",
        ],
      },
      {
        id: "chest_letter",
        kind: "letter",
        isChest: true,
        hidden: true,
        quizTopic: "letter",
        name: "비밀 꽃밭 상자",
        tx: 6.0,
        ty: 2.8, // 북서쪽 꽃밭 이중 비밀 덤불 최심부!
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 📜 [평화의 꽃잎 편지]를 손에 넣었다!",
          "💡 힌트: 섬 맨 위 오른쪽 끝의 [용감한 원주민]에게 건네면 동료로 합류해 보스전까지 함께 싸워준다!",
        ],
      },
      { id: "onigiri_1", kind: "onigiri", isChest: false, name: "해초 주먹밥", tx: 26.0, ty: 12.5, collected: false, pickupLines: ["🍙 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
      { id: "onigiri_2", kind: "onigiri", isChest: false, name: "해초 주먹밥", tx: 37.5, ty: 8.0, collected: false, pickupLines: ["🍙 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
      { id: "onigiri_3", kind: "onigiri", isChest: false, name: "해초 주먹밥", tx: 16.5, ty: 26.5, collected: false, pickupLines: ["🍙 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
      { id: "onigiri_4", kind: "onigiri", isChest: false, name: "해초 주먹밥", tx: 35.0, ty: 26.0, collected: false, pickupLines: ["🍙 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
    ];
  }

  // 남쪽 바다에서 스폰되어 초대형 섬으로 점점 올라오는 인어들 (HP 6!)
  const ISLAND_SEA_SPAWNS = [
    { id: "sea_m1", spawnTx: 13.0, spawnTy: 33.8, landTx: 13.0, landTy: 25.0, speed: 1.85 },
    { id: "sea_m2", spawnTx: 33.0, spawnTy: 33.8, landTx: 33.0, landTy: 24.5, speed: 1.9 },
    { id: "sea_m3", spawnTx: 19.0, spawnTy: 33.8, landTx: 19.0, landTy: 22.5, speed: 1.85 },
    { id: "sea_m4", spawnTx: 8.5, spawnTy: 33.5, landTx: 9.5, landTy: 24.5, speed: 1.9 },
    { id: "sea_m5", spawnTx: 40.5, spawnTy: 33.2, landTx: 40.5, landTy: 22.0, speed: 1.95 },
    { id: "sea_m6", spawnTx: 29.0, spawnTy: 33.8, landTx: 29.0, landTy: 20.0, speed: 1.9 },
    { id: "sea_m7", spawnTx: 16.0, spawnTy: 33.8, landTx: 15.0, landTy: 18.5, speed: 1.95 },
    { id: "sea_m8", spawnTx: 37.0, spawnTy: 33.6, landTx: 38.0, landTy: 16.5, speed: 1.95 },
  ];

  function createIslandEnemies() {
    return [];
  }

  function spawnSeaMermaid(spec, index) {
    return {
      id: `${spec.id}_${index}`,
      name: "상륙 인어",
      x: spec.spawnTx * TILE_SIZE,
      y: spec.spawnTy * TILE_SIZE,
      homeX: spec.landTx * TILE_SIZE,
      homeY: spec.landTy * TILE_SIZE,
      emerging: true,
      hp: 6,
      maxHp: 6,
      speed: spec.speed,
      knockX: 0,
      knockY: 0,
      hurtTimer: 0,
      defeated: false,
      dying: false,
      deathTimer: 0,
      isChasing: false,
      patrolPhase: index * 1.1,
    };
  }

  const DIVE_POINT = { tx: 25.0, ty: 33.0, radius: 60 };
  const PLAYER_SPAWN = { x: 12.5 * TILE_SIZE, y: 13.0 * TILE_SIZE };

  // ==========================================================================
  // 챕터 2: 확장된 「심해 & 숨겨진 인어기지」 대형 미로 (34열 x 24행)
  // ==========================================================================
  const BASE_GRID = [
    "##################################",
    "#.......#________________#.......#",
    "#..###..#___##########___#..###..#",
    "#..#.#..#___#________#___#..#.#..#",
    "#....#..#####___B____#####..#....#",
    "####.#..#___#________#___#..#.####",
    "#....#..#___####GG####___#..#....#",
    "#..###..#________________#..###..#",
    "#.......####___####___####.......#",
    "######..#..#___#..#___#..#..######",
    "#.......#..#___#..#___#..#.......#",
    "#..######..#>>>#..#<<<#..######..#",
    "#..#.......#>>>#..#<<<#.......#..#",
    "#..#..######___#..#___######..#..#",
    "#..#..#....#__________#....#..#..#",
    "#.....#....#__________#....#.....#",
    "####..###..####____####..###..####",
    "#.......#.....#____#.....#.......#",
    "#..###..####..#____#..####..###..#",
    "#..#.......#..#____#..#.......#..#",
    "#..#..###..#..........#..###..#..#",
    "#.....#....#..........#....#.....#",
    "#................................#",
    "##################################",
  ];

  const BASE_OBJECTS = [
    { type: "coral", tx: 3.5, ty: 17.5, w: 62, h: 62, radius: 18 },
    { type: "coral", tx: 30.5, ty: 17.5, w: 62, h: 62, radius: 18 },
    { type: "coral", tx: 16.5, ty: 14.8, w: 62, h: 62, radius: 18 },
    { type: "coral", tx: 10.5, ty: 7.5, w: 62, h: 62, radius: 18 },
    { type: "coral", tx: 23.5, ty: 7.5, w: 62, h: 62, radius: 18 },
    { type: "fakeCoral", tx: 4.5, ty: 1.5, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeCoral", tx: 2.5, ty: 4.5, w: 62, h: 62, radius: 0, passable: true },
    { type: "fakeCoral", tx: 29.5, ty: 1.5, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeCoral", tx: 31.5, ty: 4.5, w: 62, h: 62, radius: 0, passable: true },
    {
      type: "sign",
      tx: 5.5,
      ty: 21.5,
      w: 56,
      h: 56,
      radius: 15,
      signTitle: "확장 인어기지 미로 석판",
      signLines: [
        "【거대 심해 미로 탐험 안내】",
        "① 고대 수문을 열 [숨겨진 버튼 2개]는 북서쪽과 북동쪽 끝의 '금빛 반짝이는 비밀 산호' 뒤에 숨겨져 있다!",
        "② 기절해도 인어기지 입구에서 바로 다시 도전할 수 있으니 주먹밥을 챙기며 나아가라!",
      ],
    },
  ];

  function createBaseUrchins() {
    return [
      { tx: 9.5, ty: 22.5, period: 132, offset: 0 },
      { tx: 24.5, ty: 22.5, period: 132, offset: 66 },
      { tx: 14.5, ty: 14.5, period: 128, offset: 0 },
      { tx: 19.5, ty: 14.5, period: 128, offset: 64 },
      { tx: 12.5, ty: 7.5, period: 126, offset: 20 },
      { tx: 21.5, ty: 7.5, period: 126, offset: 83 },
      { tx: 5.5, ty: 8.5, period: 130, offset: 0 },
      { tx: 28.5, ty: 8.5, period: 130, offset: 65 },
    ];
  }

  function createBaseGeysers() {
    return [
      { tx: 16.5, ty: 20.5, period: 150, offset: 0 },
      { tx: 17.5, ty: 17.5, period: 150, offset: 75 },
      { tx: 10.5, ty: 14.5, period: 145, offset: 20 },
      { tx: 23.5, ty: 14.5, period: 145, offset: 92 },
      { tx: 16.5, ty: 7.5, period: 140, offset: 40 },
      { tx: 17.5, ty: 1.5, period: 140, offset: 0 },
    ];
  }

  function createBaseClams() {
    return [
      { tx: 1.5, ty: 17.5, dirX: 1, dirY: 0, period: 114, timer: 20, spread: false },
      { tx: 32.5, ty: 17.5, dirX: -1, dirY: 0, period: 114, timer: 70, spread: false },
      { tx: 10.5, ty: 1.5, dirX: 1, dirY: 0, period: 108, timer: 30, spread: false },
      { tx: 23.5, ty: 1.5, dirX: -1, dirY: 0, period: 108, timer: 80, spread: false },
    ];
  }

  function createBaseSwitches() {
    return [
      { id: "sw_left", tx: 4.5, ty: 1.5, pressed: false, hidden: true },
      { id: "sw_right", tx: 29.5, ty: 1.5, pressed: false, hidden: true },
    ];
  }

  function createBaseEnemies() {
    const specs = [
      ["base_m1", 15.5, 21.0, 1.6, 0.4],
      ["base_m2", 8.5, 14.5, 1.65, 1.6],
      ["base_m3", 25.5, 14.5, 1.65, 2.8],
      ["base_m4", 13.5, 7.5, 1.7, 3.5],
      ["base_m5", 20.5, 7.5, 1.7, 0.9],
    ];
    return specs.map(([id, tx, ty, speed, phase]) => ({
      id,
      name: "기지 인어",
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      homeX: tx * TILE_SIZE,
      homeY: ty * TILE_SIZE,
      hp: 6,
      maxHp: 6,
      speed,
      knockX: 0,
      knockY: 0,
      hurtTimer: 0,
      defeated: false,
      dying: false,
      deathTimer: 0,
      isChasing: false,
      patrolPhase: phase,
    }));
  }

  function createBaseItems() {
    return [
      { id: "base_o1", kind: "onigiri", isChest: false, name: "심해 주먹밥", tx: 1.5, ty: 10.5, collected: false, pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
      { id: "base_o2", kind: "onigiri", isChest: false, name: "심해 주먹밥", tx: 32.5, ty: 10.5, collected: false, pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
      { id: "base_o3", kind: "onigiri", isChest: false, name: "심해 주먹밥", tx: 17.0, ty: 14.5, collected: false, pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
      { id: "base_o4", kind: "onigiri", isChest: false, name: "심해 주먹밥", tx: 17.0, ty: 1.5, collected: false, pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
    ];
  }

  const BASE_SPAWN = { x: 2.5 * TILE_SIZE, y: 21.5 * TILE_SIZE };
  const BASE_GATE_POS = { tx: 17.0, ty: 6.5 };
  const BOSS_PORTAL_POS = { tx: 17.0, ty: 4.5 };

  global.GameMaps = {
    TILE_SIZE,
    ISLAND_GRID,
    ISLAND_OBJECTS,
    ISLAND_NPCS,
    ISLAND_SEA_SPAWNS,
    DIVE_POINT,
    PLAYER_SPAWN,
    createIslandItems,
    createIslandEnemies,
    spawnSeaMermaid,
    BASE_GRID,
    BASE_OBJECTS,
    BASE_SPAWN,
    BASE_GATE_POS,
    BOSS_PORTAL_POS,
    createBaseUrchins,
    createBaseGeysers,
    createBaseClams,
    createBaseSwitches,
    createBaseEnemies,
    createBaseItems,
  };
})(window);
