/**
 * ============================================================================
 * js/maps.js - 0.5배 컴팩트 리모델링 「평화의 섬」(26x18) + 「심해 인어기지」(18x14)
 * ============================================================================
 * - 이동은 쾌적하게 0.5배 축소하고, 비밀 덤불 상자 은닉 · 북동쪽 끝 동료 원주민 ·
 *   숨겨진 버튼 2개 · 업그레이드 버블 게이저 함정은 그대로 알차게 담았습니다!
 */

(function (global) {
  const TILE_SIZE = 64;

  // ==========================================================================
  // 챕터 1: 0.5배 축소 「평화의 섬」 (26열 x 18행 · 정확히 26글자)
  // ==========================================================================
  const ISLAND_GRID = [
    "WWWWWWWWWWWWWWWWWWWWWWWWWW",
    "WWWGGGFFGGGGGGGGGGGGFFGWWW",
    "WWGGFFGGFFGGGGGGGGGGFFGGWW",
    "WGGGGGGPPGGGGGGGGGGPPGGGGW",
    "WGGGGPPPPPPGGGGGGPPPPGGGGW",
    "WGGGPPGGGGPPPPPPPPGGGGGGGW",
    "WGGGGPPPPPPGGGGGGPPGGFFGGW",
    "WGGGGGGPPGGGGGGGGPPGGGGGGW",
    "WGGFGPPGGGGGGGGGGPPGGGGGGW",
    "WGGGGPPGGGGGGGGGGPPGGGGGGW",
    "WGGGGPPPPPPPPPPPPPPGGGGGGW",
    "WSSSSSSPPSSSSPPSSSSSSSSSSW",
    "WSSSSSSPPSSSSPPSSSSSSSSSSW",
    "WSSSSSSSSSSSSPPSSSSSSSSSSW",
    "WWSSSSSSSSSSSDDSSSSSSSSSWW",
    "WWWWWWWWWWWWWDDWWWWWWWWWWW",
    "WWWWWWWWWWWWWDDWWWWWWWWWWW",
    "WWWWWWWWWWWWWWWWWWWWWWWWWW",
  ];

  // 섬 오브젝트 (상자 3개를 비밀 덤불 뒤에 꼼꼼히 숨기고, 맨 위 오른쪽 끝 동료 원주민 배치!)
  const ISLAND_OBJECTS = [
    { type: "hut", tx: 4.0, ty: 4.0, w: 92, h: 92, radius: 30 },
    { type: "hut", tx: 10.5, ty: 4.0, w: 92, h: 92, radius: 30 },

    // [은닉 1] 북서쪽 꽃밭 (📜 평화편지 상자: 5.5, 1.8)
    { type: "tree", tx: 3.5, ty: 1.8, w: 70, h: 70, radius: 19 },
    { type: "tree", tx: 8.0, ty: 1.8, w: 70, h: 70, radius: 19 },
    { type: "bush", tx: 4.4, ty: 2.5, w: 58, h: 58, radius: 16 },
    { type: "bush", tx: 6.8, ty: 2.5, w: 58, h: 58, radius: 16 },
    { type: "fakeBush", tx: 5.6, ty: 2.5, w: 62, h: 62, radius: 0, passable: true },
    { type: "fakeBush", tx: 5.5, ty: 1.85, w: 62, h: 62, radius: 0, passable: true },

    // [동료 원주민 언덕] 맨 위 오른쪽 끝 (tx: 22.5, ty: 2.2) 장식
    { type: "tree", tx: 20.2, ty: 1.6, w: 70, h: 70, radius: 19 },
    { type: "hut", tx: 23.6, ty: 4.3, w: 88, h: 88, radius: 28 },

    // [은닉 2] 동쪽 야자수 밀림 (🔱 돌창 상자: 23.2, 8.6)
    { type: "tree", tx: 14.5, ty: 3.2, w: 70, h: 70, radius: 19 },
    { type: "tree", tx: 18.0, ty: 3.2, w: 70, h: 70, radius: 19 },
    { type: "tree", tx: 20.2, ty: 6.5, w: 70, h: 70, radius: 19 },
    { type: "tree", tx: 24.4, ty: 7.2, w: 70, h: 70, radius: 19 },
    { type: "rock", tx: 20.5, ty: 9.2, w: 62, h: 62, radius: 20 },
    { type: "bush", tx: 22.0, ty: 10.2, w: 58, h: 58, radius: 16 },
    { type: "fakeBush", tx: 22.0, ty: 8.2, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeBush", tx: 23.2, ty: 8.7, w: 62, h: 62, radius: 0, passable: true },

    // [은닉 3] 남서쪽 바위 암초 해안 (🤿 잠수복 상자: 2.5, 12.2)
    { type: "rock", tx: 2.5, ty: 10.5, w: 62, h: 62, radius: 20 },
    { type: "rock", tx: 4.4, ty: 10.8, w: 62, h: 62, radius: 20 },
    { type: "rock", tx: 4.4, ty: 13.0, w: 62, h: 62, radius: 20 },
    { type: "bush", tx: 2.8, ty: 13.5, w: 58, h: 58, radius: 16 },
    { type: "fakeBush", tx: 3.8, ty: 12.0, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeBush", tx: 2.5, ty: 12.3, w: 62, h: 62, radius: 0, passable: true },

    // 안내 표지판 2개
    {
      type: "sign",
      tx: 9.2,
      ty: 7.2,
      w: 56,
      h: 56,
      radius: 15,
      signTitle: "평화의 섬 비밀 지도",
      signLines: [
        "【숨겨진 암호 상자 & 동료 힌트】",
        "① 📜 평화편지 : 북서쪽 꽃밭 '하늘빛 열매 비밀 덤불' 뒤!",
        "② 🔱 돌창 : 동쪽 밀림 바위와 비밀 덤불 뒤 / 🤿 잠수복 : 남서쪽 암초 비밀 덤불 뒤!",
        "💡 맨 위 오른쪽 끝 [용감한 원주민]에게 평화편지를 건네면 든든한 동료가 되어준다!",
      ],
    },
    {
      type: "sign",
      tx: 12.0,
      ty: 13.4,
      w: 56,
      h: 56,
      radius: 15,
      signTitle: "심해 잠수 부두",
      signLines: [
        "【잠수 안내】 돌창과 잠수복을 챙겼다면 부두 끝에서 [Space]를 누르세요!",
        "🐟 바닷속으로 내려갈 때 10초 동안 [물고기 맞추기 리듬게임]이 시작됩니다! (5번 실패 시 섬 귀환)",
      ],
    },
  ];

  const ISLAND_NPCS = [
    {
      id: "chief",
      name: "원주민 촌장",
      tx: 7.5,
      ty: 5.0,
      variant: 1,
      getLines(state, allyState) {
        if (state.hasSpear && state.hasSuit) {
          return [
            "…! (원주민 촌장이 기쁨으로 지팡이를 흔든다!)",
            "비밀 덤불 뒤에 숨겨둔 돌창과 잠수복을 모두 찾았구나!",
            allyState && allyState.joined
              ? "게다가 [용감한 원주민]까지 동료로 합류했으니 든든해! 남쪽 부두로 가자!"
              : "참! 북서쪽 [평화의 꽃잎 편지]를 얻어 '섬 맨 위 오른쪽 끝' 원주민에게 건네면 동료가 되어줄 거야!",
          ];
        }
        return [
          "…!! (원주민 촌장이 남쪽 바다를 가리킨다!)",
          "남쪽 바다에서 화난 인어들이 계속 기어 올라오고 있어!",
          "하늘빛 열매 비밀 덤불 뒤에서 [돌창]과 [잠수복] 상자를 찾고, 북서쪽 [평화의 꽃잎 편지]도 꼭 챙겨줘!",
        ];
      },
    },
    {
      id: "villager_north",
      name: "꽃밭 원주민",
      tx: 9.0,
      ty: 2.5,
      variant: 0,
      getLines(state) {
        if (state.hasLetter) {
          return ["…♪ 그 [평화의 꽃잎 편지]를 맨 위 오른쪽 끝 [용감한 원주민]에게 건네면 동료가 되어줄 거야!"];
        }
        return ["…! 왼쪽 하늘빛 열매 덤불을 밀고 들어가면 [평화의 꽃잎 편지] 상자가 숨겨져 있어!"];
      },
    },
    {
      id: "ally_recruiter",
      name: "용감한 원주민",
      tx: 22.5,
      ty: 2.2,
      variant: 1,
      isAllyRecruiter: true,
      getLines(state, allyState) {
        if (allyState && allyState.joined) {
          return ["…! (이미 토끼의 동료로 함께하고 있다!)"];
        }
        if (state.hasLetter) {
          return [
            "…!! (용감한 원주민이 [평화의 꽃잎 편지]를 받아들며 묘하게 눈을 반짝였다!)",
            "좋아, 이 편지가 있다면 나도 대장인어를 끝장내러 함께 가겠어!",
            "✨ [용감한 원주민]이 동료로 합류했다! (HP 20 · 보스전 전까지 무적 · 보스전 0.5 데미지 공격!)",
          ];
        }
        return [
          "…! (섬 맨 위 오른쪽 끝에서 지팡이를 쥔 원주민이 바다를 바라보고 있다.)",
          "북서쪽 꽃밭에 숨겨진 [평화의 꽃잎 편지]를 나에게 가져다주면 네 동료가 되어 보스전까지 함께 싸워줄게!",
        ];
      },
    },
  ];

  function createIslandItems() {
    return [
      {
        id: "chest_spear",
        kind: "spear",
        isChest: true,
        hidden: true,
        quizTopic: "spear",
        name: "숨겨진 돌창 상자",
        tx: 23.2,
        ty: 8.6,
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 비밀 덤불 속 상자에서 🔱 [돌창]을 꺼냈다!",
          "강력한 돌창(공격력 2.5!)으로 바다에서 올라오는 인어들을 물리치자!",
        ],
      },
      {
        id: "chest_suit",
        kind: "suit",
        isChest: true,
        hidden: true,
        quizTopic: "suit",
        name: "숨겨진 잠수복 상자",
        tx: 2.5,
        ty: 12.2,
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 암초 틈새 상자에서 🤿 [검은 잠수복]을 찾아 딱 맞게 입었다!",
          "이제 남쪽 나무 부두 끝에서 물고기 맞추기 리듬 잠수로 심해에 내려가자!",
        ],
      },
      {
        id: "chest_letter",
        kind: "letter",
        isChest: true,
        hidden: true,
        quizTopic: "letter",
        name: "비밀 꽃밭 상자",
        tx: 5.5,
        ty: 1.8,
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 📜 [평화의 꽃잎 편지]를 손에 넣었다!",
          "💡 힌트: 섬 맨 위 오른쪽 끝의 [용감한 원주민]에게 건네면 동료로 합류한다!",
        ],
      },
      { id: "onigiri_1", kind: "onigiri", isChest: false, name: "해초 주먹밥", tx: 15.5, ty: 8.5, collected: false, pickupLines: ["🍙 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
      { id: "onigiri_2", kind: "onigiri", isChest: false, name: "해초 주먹밥", tx: 19.5, ty: 12.5, collected: false, pickupLines: ["🍙 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
    ];
  }

  // 남쪽 바다에서 스폰되어 섬으로 점점 올라오는 인어들 (HP 6!)
  const ISLAND_SEA_SPAWNS = [
    { id: "sea_m1", spawnTx: 7.5, spawnTy: 16.5, landTx: 7.5, landTy: 12.2, speed: 1.8 },
    { id: "sea_m2", spawnTx: 18.5, spawnTy: 16.5, landTx: 18.5, landTy: 12.0, speed: 1.85 },
    { id: "sea_m3", spawnTx: 11.5, spawnTy: 16.5, landTx: 11.5, landTy: 11.2, speed: 1.8 },
    { id: "sea_m4", spawnTx: 21.5, spawnTy: 16.2, landTx: 20.5, landTy: 10.5, speed: 1.85 },
    { id: "sea_m5", spawnTx: 5.5, spawnTy: 16.2, landTx: 5.8, landTy: 11.8, speed: 1.85 },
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

  const DIVE_POINT = { tx: 14.0, ty: 16.0, radius: 56 };
  const PLAYER_SPAWN = { x: 7.5 * TILE_SIZE, y: 6.2 * TILE_SIZE };

  // ==========================================================================
  // 챕터 2: 0.5배 축소 「심해 & 숨겨진 인어기지」 알짜 미로 (18열 x 14행 · 정확히 18글자)
  // ==========================================================================
  const BASE_GRID = [
    "##################",
    "#....#______#....#",
    "#.##.#__##__#.##.#",
    "#....#__B___#....#",
    "###..###GG###..###",
    "#....#______#....#",
    "#.##.###__###.##.#",
    "#....#>>__<<#....#",
    "###..#______#..###",
    "#....###__###....#",
    "#.##....__....##.#",
    "#................#",
    "#................#",
    "##################",
  ];

  const BASE_OBJECTS = [
    { type: "coral", tx: 4.5, ty: 11.5, w: 58, h: 58, radius: 17 },
    { type: "coral", tx: 13.5, ty: 11.5, w: 58, h: 58, radius: 17 },
    // 북서쪽 숨겨진 버튼 1 (1.5, 1.5) & 북동쪽 숨겨진 버튼 2 (16.5, 1.5) 비밀 산호!
    { type: "fakeCoral", tx: 1.5, ty: 1.5, w: 62, h: 62, radius: 0, passable: true },
    { type: "fakeCoral", tx: 16.5, ty: 1.5, w: 62, h: 62, radius: 0, passable: true },
    {
      type: "sign",
      tx: 4.5,
      ty: 12.2,
      w: 54,
      h: 54,
      radius: 14,
      signTitle: "심해 인어기지 석판",
      signLines: [
        "【인어기지 안내】 북서쪽과 북동쪽 끝의 '반짝이는 비밀 산호' 뒤에 숨겨진 버튼 2개가 있다!",
        "두 버튼을 밟고 중앙 고대 수문에서 암호를 풀면 대장인어 알현실이 열린다!",
      ],
    },
  ];

  function createBaseUrchins() {
    return [
      { tx: 7.5, ty: 11.5, period: 130, offset: 0 },
      { tx: 10.5, ty: 11.5, period: 130, offset: 65 },
      { tx: 3.5, ty: 7.5, period: 126, offset: 20 },
      { tx: 14.5, ty: 7.5, period: 126, offset: 83 },
    ];
  }

  function createBaseGeysers() {
    return [
      { tx: 8.5, ty: 9.5, period: 145, offset: 0 },
      { tx: 9.5, ty: 5.5, period: 145, offset: 72 },
      { tx: 3.5, ty: 3.5, period: 140, offset: 30 },
      { tx: 14.5, ty: 3.5, period: 140, offset: 95 },
    ];
  }

  function createBaseClams() {
    return [
      { tx: 1.5, ty: 11.5, dirX: 1, dirY: 0, period: 112, timer: 20, spread: false },
      { tx: 16.5, ty: 5.5, dirX: -1, dirY: 0, period: 112, timer: 70, spread: false },
    ];
  }

  function createBaseSwitches() {
    return [
      { id: "sw_left", tx: 1.5, ty: 1.5, pressed: false, hidden: true },
      { id: "sw_right", tx: 16.5, ty: 1.5, pressed: false, hidden: true },
    ];
  }

  function createBaseEnemies() {
    const specs = [
      ["base_m1", 8.5, 11.0, 1.55, 0.5],
      ["base_m2", 3.5, 5.5, 1.6, 1.8],
      ["base_m3", 14.5, 5.5, 1.6, 3.1],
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
      { id: "base_o1", kind: "onigiri", isChest: false, name: "심해 주먹밥", tx: 1.5, ty: 7.5, collected: false, pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
      { id: "base_o2", kind: "onigiri", isChest: false, name: "심해 주먹밥", tx: 16.5, ty: 7.5, collected: false, pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"] },
    ];
  }

  const BASE_SPAWN = { x: 2.5 * TILE_SIZE, y: 12.2 * TILE_SIZE };
  const BASE_GATE_POS = { tx: 9.0, ty: 4.5 };
  const BOSS_PORTAL_POS = { tx: 8.5, ty: 3.5 };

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
