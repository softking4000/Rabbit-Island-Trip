/**
 * ============================================================================
 * js/maps.js - 리모델링된 「평화의 섬」(챕터 1) + 「심해 & 인어기지」(챕터 2)
 * ============================================================================
 * [챕터 1: 리모델링된 평화의 섬 (28열 x 20행)]
 * - 단순 평지가 아니라 북쪽 신목 고원, 중앙 원주민 마을, 동쪽 야자수 밀림 미로,
 *   남서쪽 바위 암초 해안, 남동쪽 비밀 곶, 남쪽 나무 부두로 입체적으로 리모델링!
 * - 🔱 돌창 & 🤿 검은 잠수복은 숲 깊숙한 비밀 오솔길 / 암초 뒤 숨겨진 암호 보물상자에 숨김!
 *   (초등 3~6학년 암산 퀴즈를 풀어야 보물상자가 열립니다!)
 *
 * [챕터 2: 심해 & 숨겨진 인어기지 던전 (26열 x 18행)]
 * - 구역 1: 심해 산호초 입구 & 순찰 인어
 * - 구역 2: 제1 함정 회랑 (주기적 성게 가시 함정)
 * - 구역 3: 제2 함정 회랑 (조개 물방울 대포 탄막 + 해류 밀어내기 함정)
 * - 구역 4: 고대 수문 퍼즐 (좌·우 스위치 2개 작동 + 암산 암호 해제) -> 대장인어 알현실 입구!
 */

(function (global) {
  const TILE_SIZE = 64;

  // ==========================================================================
  // 챕터 1: 전체 리모델링된 「평화의 섬」 (28열 x 20행 · 모든 행 정확히 28글자)
  // G: 잔디, F: 꽃밭, P: 흙길, S: 모래사장, D: 부두, W: 바다
  // ==========================================================================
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

  // 섬 오브젝트 (오두막, 야자수 밀림, 숨겨진 길을 가리는 덤불, 바위, 표지판)
  const ISLAND_OBJECTS = [
    // 원주민 마을 오두막 3채 (아늑한 마을 분위기)
    { type: "hut", tx: 4.5, ty: 4.2, w: 96, h: 96, radius: 32 },
    { type: "hut", tx: 10.2, ty: 4.2, w: 96, h: 96, radius: 32 },
    { type: "hut", tx: 4.2, ty: 8.6, w: 96, h: 96, radius: 32 },

    // 북쪽 신목 고원 (평화편지 보물상자를 감싸는 야자수 & 바위)
    { type: "tree", tx: 6.0, ty: 1.8, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 12.0, ty: 1.8, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 7.5, ty: 2.3, w: 58, h: 58, radius: 17 },
    { type: "bush", tx: 10.6, ty: 2.3, w: 58, h: 58, radius: 17 },

    // 동쪽 야자수 밀림 미로 (🔱 돌창 상자를 깊숙이 숨기는 숲벽!)
    { type: "tree", tx: 15.5, ty: 3.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 17.8, ty: 3.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 20.5, ty: 3.4, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 23.0, ty: 4.0, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 25.5, ty: 5.5, w: 72, h: 72, radius: 19 },
    { type: "tree", tx: 25.5, ty: 8.5, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 19.8, ty: 5.4, w: 58, h: 58, radius: 16 },
    { type: "bush", tx: 21.2, ty: 5.4, w: 58, h: 58, radius: 16 },
    { type: "rock", tx: 20.0, ty: 7.8, w: 64, h: 64, radius: 20 },
    { type: "tree", tx: 22.2, ty: 8.6, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 24.0, ty: 7.2, w: 58, h: 58, radius: 16 },
    { type: "tree", tx: 15.2, ty: 8.5, w: 72, h: 72, radius: 19 },
    { type: "rock", tx: 17.2, ty: 9.2, w: 64, h: 64, radius: 20 },
    { type: "tree", tx: 22.8, ty: 11.4, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 24.4, ty: 11.0, w: 58, h: 58, radius: 16 },

    // 남서쪽 비밀 암초 해안 (🤿 검은 잠수복 상자를 숨기는 바위 & 야자수!)
    { type: "rock", tx: 3.5, ty: 12.2, w: 64, h: 64, radius: 21 },
    { type: "rock", tx: 5.2, ty: 12.4, w: 64, h: 64, radius: 21 },
    { type: "rock", tx: 5.2, ty: 14.2, w: 64, h: 64, radius: 21 },
    { type: "tree", tx: 2.2, ty: 11.8, w: 72, h: 72, radius: 19 },
    { type: "bush", tx: 3.6, ty: 15.2, w: 58, h: 58, radius: 16 },

    // 남동쪽 해변 바위 장식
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
        "【섬의 숨겨진 보물 힌트】",
        "① 🔱 돌창 상자 : 동쪽 야자수 밀림 가장 깊은 '꽃밭 빈터' 뒤쪽에 숨겨져 있음!",
        "② 🤿 잠수복 상자 : 남서쪽 해변 '바위 암초 사이 좁은 틈' 안쪽에 숨겨져 있음!",
        "※ 두 상자 모두 암호가 걸려 있으니 암산 퀴즈를 풀어 열어 보세요!",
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
        "『덤불과 바위 사이로 북동쪽 끝을 잘 살펴보라… 사냥꾼의 돌창이 잠들어 있다!』",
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
        "【부두 안내】 아래 깊은 바닷속에 숨겨진 [인어기지]가 있습니다!",
        "돌창과 검은 잠수복을 모두 찾았다면 부두 끝에서 [Space]를 눌러 잠수하세요.",
      ],
    },
  ];

  // 원주민 NPC (외잎 & 쌍잎 바리에이션 혼합!)
  const ISLAND_NPCS = [
    {
      id: "chief",
      name: "원주민 촌장 (쌍잎)",
      tx: 7.5,
      ty: 5.0,
      variant: 1,
      getLines(state) {
        if (state.hasSpear && state.hasSuit) {
          return [
            "…! (쌍잎 원주민 촌장의 두 나뭇잎이 기쁨으로 팔랑거린다!)",
            "숨겨진 암호 상자에서 돌창이랑 검은 잠수복을 모두 찾아냈구나, 대단해 토끼야!",
            state.hasLetter
              ? "북쪽 꽃밭의 [평화의 꽃잎 편지]까지 챙겼으니 대장인어와 평화협정도 맺을 수 있을 거야!"
              : "이제 남쪽 나무 부두 끝으로 가서 바닷속 숨겨진 인어기지로 잠수해 줘!",
          ];
        }
        return [
          "…!! (원주민 촌장이 양 뺨의 빗금을 흔들며 다급히 도움을 청한다!)",
          "누군가가 금기된 '인어고기'를 먹어버려 인어들이 화나서 해변으로 올라왔어!",
          "위험에 대비해 우리 마을에서 [돌창]과 [잠수복]을 암호 상자에 숨겨뒀는데…",
          "돌창은 [동쪽 밀림 깊숙한 꽃밭], 잠수복은 [남서쪽 암초 해안 틈새]에 있어! 암산 퀴즈를 풀어 꼭 찾아줘!",
        ];
      },
    },
    {
      id: "villager_north",
      name: "꽃밭 원주민 (외잎)",
      tx: 11.2,
      ty: 2.8,
      variant: 0,
      getLines(state) {
        if (state.hasLetter) {
          return [
            "…♪ (외잎이 기분 좋게 살랑거린다.)",
            "[평화의 꽃잎 편지]를 꼭 대장인어에게 전해 줘! 우리 원주민은 인어고기를 먹지 않았어!",
          ];
        }
        return [
          "…! (원주민이 왼쪽 덤불 사이 북쪽 고원을 가리킨다.)",
          "저기 북쪽 꽃밭 숨겨진 상자 안에 우리 마을의 결백을 적은 [평화의 꽃잎 편지]가 들어 있어!",
          "암산 문제를 하나 풀고 챙겨가면 나중에 대장인어와 평화협정을 맺을 수 있을 거야!",
        ];
      },
    },
    {
      id: "villager_beach",
      name: "해변 원주민 (쌍잎)",
      tx: 9.8,
      ty: 11.2,
      variant: 1,
      getLines(state) {
        if (!state.hasSpear) {
          return [
            "…!! (주름치마 하단이 바들바들 떨리고 있다!)",
            "남쪽 해변에 코랄빛 꼬리의 화난 인어들이 올라왔어!",
            "먼저 동쪽 숲 비밀 오솔길에 숨겨진 [돌창 상자]부터 찾아서 무기를 챙겨 와!",
          ];
        }
        return [
          "…! (돌창을 보고 안심한 듯 나뭇잎이 쫑긋 섰다!)",
          "멋진 돌창이야! 이제 남서쪽 해변 바위 암초 사이를 잘 뒤져보면 [잠수복 상자]가 숨겨져 있을 거야!",
        ];
      },
    },
  ];

  // 섬의 숨겨진 암호 보물상자 3개 + 회복용 주먹밥 2개
  function createIslandItems() {
    return [
      {
        id: "chest_spear",
        kind: "spear",
        isChest: true,
        quizTopic: "spear",
        name: "숨겨진 돌창 상자",
        tx: 24.2,
        ty: 5.2, // 동쪽 밀림 바위와 덤불 뒤 비밀 빈터!
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 상자 안에서 🔱 [돌창]을 꺼냈다!",
          "나무막대와 돌을 엮은 든든한 창이다. 이제 [Space / Z]로 화난 인어들을 물리칠 수 있다!",
        ],
      },
      {
        id: "chest_suit",
        kind: "suit",
        isChest: true,
        quizTopic: "suit",
        name: "숨겨진 잠수복 상자",
        tx: 2.3,
        ty: 13.8, // 남서쪽 암초 틈새 안쪽!
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 상자 안에서 🤿 [검은 잠수복]을 찾아 입었다!",
          "단순한 검은색 기본 잠수복으로 싹 갈아입었다! 이제 남쪽 나무 부두에서 바닷속으로 잠수할 수 있다!",
        ],
      },
      {
        id: "chest_letter",
        kind: "letter",
        isChest: true,
        quizTopic: "letter",
        name: "비밀 꽃밭 상자",
        tx: 9.0,
        ty: 1.9, // 북쪽 꽃밭 덤불 사이!
        collected: false,
        pickupLines: [
          "🔓 암호 해제 성공! 📜 [평화의 꽃잎 편지]를 손에 넣었다!",
          "원주민의 결백과 화해의 뜻이 담긴 소중한 편지다. 대장인어와의 만남에서 큰 힘이 될 거야!",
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
        pickupLines: ["🍙 맛있는 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"],
      },
      {
        id: "onigiri_2",
        kind: "onigiri",
        isChest: false,
        name: "해초 주먹밥",
        tx: 21.5,
        ty: 14.0,
        collected: false,
        pickupLines: ["🍙 고소한 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"],
      },
    ];
  }

  // 섬 해변을 습격한 소수의 화난 인어 3마리
  function createIslandEnemies() {
    return [
      {
        id: "mermaid_west",
        name: "화난 인어",
        x: 7.4 * TILE_SIZE,
        y: 13.8 * TILE_SIZE,
        homeX: 7.4 * TILE_SIZE,
        homeY: 13.8 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 1.45,
        knockX: 0,
        knockY: 0,
        hurtTimer: 0,
        defeated: false,
        patrolPhase: 0,
      },
      {
        id: "mermaid_mid",
        name: "화난 인어",
        x: 14.0 * TILE_SIZE,
        y: 13.4 * TILE_SIZE,
        homeX: 14.0 * TILE_SIZE,
        homeY: 13.4 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 1.5,
        knockX: 0,
        knockY: 0,
        hurtTimer: 0,
        defeated: false,
        patrolPhase: 2.0,
      },
      {
        id: "mermaid_east",
        name: "화난 인어",
        x: 19.5 * TILE_SIZE,
        y: 14.2 * TILE_SIZE,
        homeX: 19.5 * TILE_SIZE,
        homeY: 14.2 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 1.4,
        knockX: 0,
        knockY: 0,
        hurtTimer: 0,
        defeated: false,
        patrolPhase: 4.1,
      },
    ];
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
  // 챕터 2: 「심해 & 숨겨진 인어기지」 함정 던전 (26열 x 18행 · 정확히 26글자)
  // # : 심해 암벽 / 기지 성벽 (통과 불가)
  // . : 심해 모래 바닥
  // _ : 인어기지 고대 타일 바닥
  // > : 오른쪽으로 밀어내는 해류 함정
  // < : 왼쪽으로 밀어내는 해류 함정
  // G : 잠긴 고대 수문 (스위치 2개 + 암호 해제 시 개방!)
  // B : 대장인어 알현실 입구 포털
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

  // 심해 & 인어기지 장식 산호 & 안내 석판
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
      signTitle: "심해 석판",
      signLines: [
        "【숨겨진 인어기지 경고문】",
        "동쪽으로 가면 인어기지 내부의 [해류 회랑]과 [성게·조개 함정]이 기다리고 있다!",
        "대장인어 알현실 앞 [고대 수문]은 좌·우 스위치 2개를 누르고 수문 암호를 풀어야 열린다!",
      ],
    },
  ];

  // 함정 1: 주기적으로 솟아오르는 성게 가시 함정
  function createBaseUrchins() {
    return [
      { tx: 7.5, ty: 13.5, period: 130, offset: 0 },
      { tx: 9.5, ty: 15.5, period: 130, offset: 65 },
      { tx: 14.5, ty: 14.5, period: 120, offset: 20 },
      { tx: 18.5, ty: 14.5, period: 120, offset: 80 },
      { tx: 14.5, ty: 7.5, period: 115, offset: 0 },
      { tx: 20.5, ty: 7.5, period: 115, offset: 55 },
    ];
  }

  // 함정 2: 일정 간격으로 물방울 탄막을 발사하는 조개 대포
  function createBaseClams() {
    return [
      { tx: 1.5, ty: 13.5, dirX: 1, dirY: 0, period: 120, timer: 30 },
      { tx: 24.2, ty: 10.5, dirX: -1, dirY: 0, period: 110, timer: 60 },
      { tx: 11.5, ty: 1.5, dirX: 1, dirY: 0, period: 105, timer: 20 },
    ];
  }

  // 고대 수문 해제용 좌·우 바닥 스위치 2개
  function createBaseSwitches() {
    return [
      { id: "sw_left", tx: 11.5, ty: 5.5, pressed: false },
      { id: "sw_right", tx: 23.5, ty: 5.5, pressed: false },
    ];
  }

  // 심해 & 인어기지 순찰 인어 4마리
  function createBaseEnemies() {
    return [
      {
        id: "base_m1",
        name: "경비 인어",
        x: 5.5 * TILE_SIZE,
        y: 7.5 * TILE_SIZE,
        homeX: 5.5 * TILE_SIZE,
        homeY: 7.5 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 1.55,
        knockX: 0,
        knockY: 0,
        hurtTimer: 0,
        defeated: false,
        patrolPhase: 0.5,
      },
      {
        id: "base_m2",
        name: "경비 인어",
        x: 16.5 * TILE_SIZE,
        y: 15.0 * TILE_SIZE,
        homeX: 16.5 * TILE_SIZE,
        homeY: 15.0 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 1.6,
        knockX: 0,
        knockY: 0,
        hurtTimer: 0,
        defeated: false,
        patrolPhase: 2.2,
      },
      {
        id: "base_m3",
        name: "기지 인어",
        x: 13.5 * TILE_SIZE,
        y: 7.5 * TILE_SIZE,
        homeX: 13.5 * TILE_SIZE,
        homeY: 7.5 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 1.65,
        knockX: 0,
        knockY: 0,
        hurtTimer: 0,
        defeated: false,
        patrolPhase: 3.4,
      },
      {
        id: "base_m4",
        name: "기지 인어",
        x: 22.0 * TILE_SIZE,
        y: 7.5 * TILE_SIZE,
        homeX: 22.0 * TILE_SIZE,
        homeY: 7.5 * TILE_SIZE,
        hp: 3,
        maxHp: 3,
        speed: 1.65,
        knockX: 0,
        knockY: 0,
        hurtTimer: 0,
        defeated: false,
        patrolPhase: 1.1,
      },
    ];
  }

  // 심해 회복 주먹밥 2개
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
        pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"],
      },
      {
        id: "base_onigiri_2",
        kind: "onigiri",
        isChest: false,
        name: "심해 해초 주먹밥",
        tx: 17.5,
        ty: 1.5,
        collected: false,
        pickupLines: ["🍙 심해 [해초 주먹밥]을 먹었다! 체력이 2 회복되었다!"],
      },
    ];
  }

  const BASE_SPAWN = {
    x: 2.5 * TILE_SIZE,
    y: 15.5 * TILE_SIZE,
  };

  const BASE_GATE_POS = {
    tx: 17.5,
    ty: 6.5,
  };

  const BOSS_PORTAL_POS = {
    tx: 17.5,
    ty: 4.5,
  };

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
