/**
 * ============================================================================
 * js/maps.js - 하드코어 3배 난이도 + 비밀 위장 보물상자 맵 데이터
 * ============================================================================
 * [업그레이드 포인트]
 * 1. 상자 초은닉 시스템:
 *    - 돌창 / 잠수복 / 평화편지 상자를 '비밀 위장 덤불(fakeBush, 통과 가능)'과
 *      밀림·암초 틈새 깊숙한 곳에 꽁꽁 숨겨 배치! (하늘빛 열매 덤불을 밀고 들어가세요!)
 * 2. 난이도 3배 상향:
 *    - 챕터 1 침공 인어 3마리 -> 7마리 (HP 5, 속도 2.15)
 *    - 챕터 2 경비 인어 4마리 -> 8마리 (HP 5, 속도 2.25)
 *    - 챕터 2 성게 가시 함정 6개 -> 12개 (주기 단축), 조개 대포 3개 -> 6개 (산탄 포함!)
 */

(function (global) {
  const TILE_SIZE = 64;

  // 챕터 1: 평화의 섬 (28열 x 20행)
  const ISLAND_GRID = [
    "WWWWWWWWWWWWWWWWWWWWWWWWWWWW",
    "WWWWWGGGGFFGGGGGGWWWWWWWWWWW",
    "WWWGGFFGGFFGGGGGGGGGGWWWWWWW",
    "WWGGGGGGPPPPGGGGGGGGGFFFWWWW",
    "WWGGGGPPPPPPGGGGGGGGGGGGGGWW",
    "WGGGGPPGGGGPPGGGGGGGGGGGGGGW",
    "WGGGGPPPPPPPPPPPPPPGGGGFFGGW",
    "WGGGGGGPPGGGGGGGGPPGGGGGGGGW",
    "WGGFFGGPPGGGGGGGGPPGGGGGGGGW",
    "WGGGGGGPPGGGGGGGGGGGGGGGFGGW",
    "WWGGGGGPPGGGGGGGGGGPGGGGGGGW",
    "WWSSSSSPPPPPPPPPPPPPGGGGGGWW",
    "WSSSSSSPPSSSSSSSSSSPPGGGGGWW",
    "WSSSSSSPPSSSSSSSSSSPPSSSSSWW",
    "WSSSSSSPPSSSSSSSSSSPPSSSSSWW",
    "WWSSSSSPPPPPPPSSSSSSSSSSSSWW",
    "WWWWSSSSSSSSSDDSSSSSSSSSSWWW",
    "WWWWWWWWWWWWWDDWWWWWWWWWWWWW",
    "WWWWWWWWWWWWWDDWWWWWWWWWWWWW",
    "WWWWWWWWWWWWWWWWWWWWWWWWWWWW",
  ];

  // 섬 오브젝트 (passable: true인 fakeBush는 밀고 통과할 수 있는 비밀 위장 덤불!)
  const ISLAND_OBJECTS = [
    // 원주민 마을 오두막 3채
    { type: "hut", tx: 4.5, ty: 4.2, w: 96, h: 96, radius: 32 },
    { type: "hut", tx: 10.2, ty: 4.2, w: 96, h: 96, radius: 32 },
    { type: "hut", tx: 4.2, ty: 8.6, w: 96, h: 96, radius: 32 },

    // 북쪽 신목 고원 (평화편지 상자를 이중 덤불 뒤에 은닉!)
    { type: "tree", tx: 6.0, ty: 1.8, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 12.0, ty: 1.8, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 7.4, ty: 2.3, w: 58, h: 58, radius: 17 },
    { type: "fakeBush", tx: 9.0, ty: 2.35, w: 62, h: 62, radius: 0, passable: true }, // 비밀 통과 덤불!
    { type: "bush", tx: 10.6, ty: 2.3, w: 58, h: 58, radius: 17 },
    { type: "fakeBush", tx: 9.0, ty: 1.65, w: 60, h: 60, radius: 0, passable: true }, // 상자를 덮는 위장 덤불!

    // 동쪽 야자수 밀림 미로 (🔱 돌창 상자를 비밀 덤불 너머 깊숙이 은닉!)
    { type: "tree", tx: 15.5, ty: 3.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 17.8, ty: 3.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 20.5, ty: 3.4, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 23.0, ty: 3.8, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 26.0, ty: 4.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 26.0, ty: 7.2, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 20.2, ty: 5.2, w: 58, h: 58, radius: 17 },
    { type: "bush", tx: 21.5, ty: 5.2, w: 58, h: 58, radius: 17 },
    { type: "rock", tx: 20.0, ty: 7.8, w: 64, h: 64, radius: 20 },
    { type: "tree", tx: 22.0, ty: 8.4, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 23.6, ty: 6.4, w: 58, h: 58, radius: 17 },
    // 비밀 덤불 벽 (23.8, 5.1) -> 뚫고 들어가면 돌창 상자(25.2, 5.1)가 덤불 속에 숨어있음!
    { type: "fakeBush", tx: 23.8, ty: 5.1, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeBush", tx: 25.1, ty: 5.3, w: 62, h: 62, radius: 0, passable: true },
    { type: "bush", tx: 24.4, ty: 7.3, w: 58, h: 58, radius: 17 },
    { type: "tree", tx: 15.2, ty: 8.5, w: 72, h: 72, radius: 19 },
    { type: "rock", tx: 17.2, ty: 9.2, w: 64, h: 64, radius: 20 },
    { type: "tree", tx: 22.8, ty: 11.4, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 24.4, ty: 11.0, w: 58, h: 58, radius: 16 },

    // 남서쪽 비밀 암초 해안 (🤿 검은 잠수복 상자를 바위+비밀 덤불 뒤 꽁꽁 은닉!)
    { type: "rock", tx: 3.4, ty: 12.1, w: 64, h: 64, radius: 21 },
    { type: "rock", tx: 5.1, ty: 12.3, w: 64, h: 64, radius: 21 },
    { type: "rock", tx: 5.1, ty: 14.3, w: 64, h: 64, radius: 21 },
    { type: "tree", tx: 2.0, ty: 11.9, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 3.5, ty: 15.3, w: 58, h: 58, radius: 17 },
    // 바위 틈새를 완벽하게 가리는 비밀 통과 덤불 2개!
    { type: "fakeBush", tx: 3.7, ty: 13.4, w: 64, h: 64, radius: 0, passable: true },
    { type: "fakeBush", tx: 2.0, ty: 14.3, w: 62, h: 62, radius: 0, passable: true },

    // 남동쪽 해변 장식
    { type: "rock", tx: 23.0, ty: 14.5, w: 64, h: 64, radius: 20 },
    { type: "tree", tx: 24.6, ty: 13.6, w: 72, h: 72, radius: 19 },

    // 탐험 힌트 표지판 3개
    {
      type: "sign",
      tx: 9.2,
      ty: 7.4,
      w: 58,
      h: 58,
      radius: 15,
      signTitle: "마을 비밀 보물 지도",
      signLines: [
        "【숨겨진 암호 상자 탐색 수칙】",
        "① 상자들은 '하늘빛 열매가 달린 비밀 덤불' 뒤에 꽁꽁 숨겨져 있습니다! 덤불을 밀고 들어가세요!",
        "② 🔱 돌창 : 동쪽 야자수 밀림 가장 깊은 구석 / 🤿 잠수복 : 남서쪽 암초 바위 틈새!",
        "⚠️ 주의: 암호 퍼즐을 2번 틀리면 퍼즐이 초기화되니 신중하게 암산하세요!",
      ],
    },
    {
      type: "sign",
      tx: 19.0,
      ty: 6.4,
      w: 58,
      h: 58,
      radius: 15,
      signTitle: "숲속 낡은 팻말",
      signLines: [
        "『동쪽 끝 막다른 덤불처럼 보여도… 하늘빛 열매 덤불을 밀고 들어가면 돌창 상자가 나타난다!』",
      ],
    },
    {
      type: "sign",
      tx: 12.2,
      ty: 15.6,
      w: 58,
      h: 58,
      radius: 15,
      signTitle: "심해 잠수 부두",
      signLines: [
        "【경고】 심해 인어기지는 매우 위험합니다(난이도 3배 상향!).",
        "돌창과 검은 잠수복을 모두 찾았다면 부두 끝에서 [Space]를 눌러 잠수하세요.",
      ],
    },
  ];

  // 원주민 NPC
  const ISLAND_NPCS = [
    {
      id: "chief",
      name: "원주민 촌장",
      tx: 7.5,
      ty: 5.0,
      variant: 1,
      getLines(state) {
        if (state.hasSpear && state.hasSuit) {
          return [
            "…! (원주민 촌장이 기쁨으로 지팡이를 흔든다!)",
            "비밀 덤불 뒤에 숨겨둔 돌창이랑 잠수복을 모두 찾아냈구나, 정말 대단해 토끼야!",
            state.hasLetter
              ? "북쪽 꽃밭의 [평화의 꽃잎 편지]까지 챙겼으니 대장인어와 평화협정도 맺을 수 있을 거야!"
              : "이제 남쪽 나무 부두 끝으로 가서 바닷속 인어기지로 잠수해 줘! 인어들이 엄청 강해졌으니 조심해!",
          ];
        }
        return [
          "…!! (원주민 촌장이 다급하게 경고한다!)",
          "인어들이 평소보다 3배나 사나워져서 섬 곳곳을 배회하고 있어!",
          "도둑맞지 않으려고 [돌창]과 [잠수복] 상자를 '하늘빛 열매가 달린 비밀 덤불' 뒤에 꽁꽁 숨겨뒀어!",
          "상자 암호는 2번 틀리면 초기화되니까 집중해서 암산해 줘, 토끼야!",
        ];
      },
    },
    {
      id: "villager_north",
      name: "꽃밭 원주민",
      tx: 11.2,
      ty: 2.8,
      variant: 0,
      getLines(state) {
        if (state.hasLetter) {
          return [
            "…♪ (쌍잎이 기분 좋게 살랑거린다.)",
            "[평화의 꽃잎 편지]를 꼭 대장인어에게 전해 줘!",
          ];
        }
        return [
          "…! (원주민이 왼쪽 하늘빛 열매 덤불을 가리킨다.)",
          "저기 덤불 사이로 밀고 들어가면 [평화의 꽃잎 편지] 상자가 숨겨져 있어! 꼭 챙겨가!",
        ];
      },
    },
    {
      id: "villager_beach",
      name: "해변 원주민",
      tx: 9.8,
      ty: 11.2,
      variant: 1,
      getLines(state) {
        if (!state.hasSpear) {
          return [
            "…!! (해변 쪽에 화난 인어들이 우글거린다!)",
            "해변에 인어가 7마리나 올라왔어! 맨손으로 갔다간 큰일 나!",
            "동쪽 밀림 깊은 곳 비밀 덤불 뒤에서 [돌창 상자]부터 찾아와!",
          ];
        }
        return [
          "…! (돌창을 보고 안심한 듯 지팡이를 톡톡 두드린다!)",
          "남서쪽 암초 바위 틈의 '하늘빛 열매 덤불'을 밀고 들어가면 [잠수복 상자]가 숨겨져 있어!",
        ];
      },
    },
  ];

  // 섬의 숨겨진 암호 보물상자 3개 (hidden: true -> 가까이 다가가야 정체가 드러남!) + 회복 주먹밥 2개
  function createIslandItems() {
    return [
      {
        id: "chest_spear",
        kind: "spear",
        isChest: true,
        hidden: true,
        quizTopic: "spear",
        name: "숨겨진 돌창 상자",
        tx: 25.1,
        ty: 5.1, // 동쪽 밀림 비밀 덤불 너머!
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 비밀 덤불 속 상자에서 🔱 [돌창]을 꺼냈다!",
          "이제 [Space / Z]로 사나워진 인어들과 맞서 싸울 수 있다!",
        ],
      },
      {
        id: "chest_suit",
        kind: "suit",
        isChest: true,
        hidden: true,
        quizTopic: "suit",
        name: "숨겨진 잠수복 상자",
        tx: 2.0,
        ty: 14.1, // 남서쪽 암초 바위 + 비밀 덤불 뒤!
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 암초 틈새 상자에서 🤿 [검은 잠수복]을 찾아 딱 맞게 입었다!",
          "토끼 몸에 찰떡같이 착 감기는 검은 잠수복이다! 이제 남쪽 나무 부두에서 바닷속으로 잠수하자!",
        ],
      },
      {
        id: "chest_letter",
        kind: "letter",
        isChest: true,
        hidden: true,
        quizTopic: "letter",
        name: "비밀 꽃밭 상자",
        tx: 9.0,
        ty: 1.5, // 북쪽 꽃밭 이중 비밀 덤불 뒤!
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 📜 [평화의 꽃잎 편지]를 손에 넣었다!",
          "대장인어와의 결투 후 평화협정을 맺을 때 결정적인 증거가 될 거야!",
        ],
      },
      {
        id: "onigiri_1",
        kind: "onigiri",
        isChest: false,
        name: "해초 주먹밥",
        tx: 18.2,
        ty: 10.0,
        collected: false,
        pickupLines: ["🍙 [해초 주먹밥]을 먹었다! 체력이 1 회복되었다!"],
      },
      {
        id: "onigiri_2",
        kind: "onigiri",
        isChest: false,
        name: "해초 주먹밥",
        tx: 21.5,
        ty: 14.0,
        collected: false,
        pickupLines: ["🍙 [해초 주먹밥]을 먹었다! 체력이 1 회복되었다!"],
      },
    ];
  }

  // 난이도 3배 상향: 섬 해변 & 밀림 경비 인어 7마리 (HP 5, 빠른 추격!)
  function createIslandEnemies() {
    const specs = [
      ["mermaid_w1", 6.8, 13.4, 2.15, 0.0],
      ["mermaid_w2", 3.6, 13.8, 2.2, 1.3],  // 잠수복 암초 앞 수문장!
      ["mermaid_m1", 11.2, 13.2, 2.15, 2.1],
      ["mermaid_m2", 14.8, 14.4, 2.2, 3.0],
      ["mermaid_e1", 18.8, 13.2, 2.1, 4.1],
      ["mermaid_e2", 22.0, 12.8, 2.15, 5.2],
      ["mermaid_forest", 21.2, 6.6, 2.05, 0.8], // 동쪽 밀림 돌창 경비 인어!
    ];
    return specs.map(([id, tx, ty, speed, phase]) => ({
      id,
      name: "광폭 인어",
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      homeX: tx * TILE_SIZE,
      homeY: ty * TILE_SIZE,
      hp: 5,
      maxHp: 5,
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

  const DIVE_POINT = {
    tx: 14.0,
    ty: 18.0,
    radius: 56,
  };

  const PLAYER_SPAWN = {
    x: 7.5 * TILE_SIZE,
    y: 6.8 * TILE_SIZE,
  };

  // ==========================================================================
  // 챕터 2: 「심해 & 숨겨진 인어기지」 하드코어 3배 난이도 (26열 x 18행)
  // ==========================================================================
  const BASE_GRID = [
    "##########################",
    "#........#_______________#",
    "#..####..#___#########___#",
    "#..#..#..#___#_______#___#",
    "#..#..#..#####___B___#___#",
    "#........#___#_______#___#",
    "######...#___###GGG###___#",
    "#........#_______________#",
    "#..####..####___###___####",
    "#..#........#___#.#___#..#",
    "#..#..####..#___#.#___#..#",
    "#.....#..#..#>>>#.#<<<#..#",
    "####..#..#..#>>>#.#<<<#..#",
    "#........#..#___#.#___#..#",
    "#..#######..#_________#..#",
    "#...........#_________#..#",
    "#.......................##",
    "##########################",
  ];

  const BASE_OBJECTS = [
    { type: "coral", tx: 2.2, ty: 4.8, w: 62, h: 62, radius: 18 },
    { type: "coral", tx: 8.2, ty: 1.6, w: 62, h: 62, radius: 18 },
    { type: "coral", tx: 11.4, ty: 7.5, w: 62, h: 62, radius: 18 },
    { type: "coral", tx: 23.6, ty: 15.2, w: 62, h: 62, radius: 18 },
    {
      type: "sign",
      tx: 4.5,
      ty: 15.0,
      w: 56,
      h: 56,
      radius: 15,
      signTitle: "심해 석판 (고난이도 경고)",
      signLines: [
        "【숨겨진 인어기지 — 경계 경보 발령!】",
        "성게 가시 12개, 3방향 산탄 조개 대포 6문, 강력한 해류와 정예 인어 8마리가 배치되었다!",
        "좌·우 바닥 스위치 2개를 밟고 고대 수문 암산 암호(2회 실패 시 초기화!)를 해제하라!",
      ],
    },
  ];

  // 난이도 3배: 성게 가시 함정 12개 (주기 빠름!)
  function createBaseUrchins() {
    return [
      { tx: 6.5, ty: 13.5, period: 82, offset: 0 },
      { tx: 8.5, ty: 15.5, period: 82, offset: 41 },
      { tx: 11.5, ty: 16.3, period: 80, offset: 20 },
      { tx: 14.5, ty: 14.5, period: 78, offset: 0 },
      { tx: 17.5, ty: 15.2, period: 78, offset: 39 },
      { tx: 20.5, ty: 14.5, period: 78, offset: 18 },
      { tx: 14.5, ty: 10.0, period: 76, offset: 0 },
      { tx: 20.5, ty: 10.0, period: 76, offset: 38 },
      { tx: 13.5, ty: 7.5, period: 74, offset: 10 },
      { tx: 17.5, ty: 7.5, period: 74, offset: 47 },
      { tx: 21.5, ty: 7.5, period: 74, offset: 25 },
      { tx: 17.5, ty: 1.5, period: 72, offset: 0 },
    ];
  }

  // 난이도 3배: 조개 물방울 대포 6문 (빠른 연사 + 일부 3방향 산탄!)
  function createBaseClams() {
    return [
      { tx: 1.5, ty: 13.5, dirX: 1, dirY: 0, period: 68, timer: 15, spread: false },
      { tx: 24.2, ty: 15.2, dirX: -1, dirY: 0, period: 66, timer: 30, spread: true },
      { tx: 24.2, ty: 10.5, dirX: -1, dirY: 0, period: 64, timer: 45, spread: false },
      { tx: 10.5, ty: 7.5, dirX: 1, dirY: 0, period: 70, timer: 10, spread: true },
      { tx: 11.5, ty: 1.5, dirX: 1, dirY: 0, period: 62, timer: 25, spread: false },
      { tx: 23.5, ty: 1.5, dirX: -1, dirY: 0, period: 62, timer: 50, spread: false },
    ];
  }

  function createBaseSwitches() {
    return [
      { id: "sw_left", tx: 11.5, ty: 5.5, pressed: false },
      { id: "sw_right", tx: 23.5, ty: 5.5, pressed: false },
    ];
  }

  // 난이도 3배: 정예 경비 인어 8마리 (HP 5, 빠른 속도!)
  function createBaseEnemies() {
    const specs = [
      ["base_m1", 5.5, 7.5, 2.15, 0.5],
      ["base_m2", 9.5, 16.0, 2.2, 1.4],
      ["base_m3", 16.5, 15.0, 2.25, 2.2],
      ["base_m4", 14.5, 11.5, 2.2, 3.1],
      ["base_m5", 20.5, 11.5, 2.2, 0.9],
      ["base_m6", 13.5, 7.5, 2.3, 3.4],
      ["base_m7", 22.0, 7.5, 2.3, 1.1],
      ["base_m8", 17.5, 1.6, 2.35, 2.7],
    ];
    return specs.map(([id, tx, ty, speed, phase]) => ({
      id,
      name: "정예 인어",
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      homeX: tx * TILE_SIZE,
      homeY: ty * TILE_SIZE,
      hp: 5,
      maxHp: 5,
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
      {
        id: "base_onigiri_1",
        kind: "onigiri",
        isChest: false,
        name: "심해 해초 주먹밥",
        tx: 11.5,
        ty: 15.5,
        collected: false,
        pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 1 회복되었다!"],
      },
      {
        id: "base_onigiri_2",
        kind: "onigiri",
        isChest: false,
        name: "심해 해초 주먹밥",
        tx: 17.5,
        ty: 1.5,
        collected: false,
        pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 1 회복되었다!"],
      },
    ];
  }

  const BASE_SPAWN = { x: 2.5 * TILE_SIZE, y: 15.5 * TILE_SIZE };
  const BASE_GATE_POS = { tx: 17.5, ty: 6.5 };
  const BOSS_PORTAL_POS = { tx: 17.5, ty: 4.5 };

  global.GameMaps = {
    TILE_SIZE,
    ISLAND_GRID,
    ISLAND_OBJECTS,
    ISLAND_NPCS,
    DIVE_POINT,
    PLAYER_SPAWN,
    createIslandItems,
    createIslandEnemies,
    BASE_GRID,
    BASE_OBJECTS,
    BASE_SPAWN,
    BASE_GATE_POS,
    BOSS_PORTAL_POS,
    createBaseUrchins,
    createBaseClams,
    createBaseSwitches,
    createBaseEnemies,
    createBaseItems,
  };
})(window);
