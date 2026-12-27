/**
 * ============================================================================
 * js/game.js - 완결판 메인 게임 엔진
 *   타이틀 · 인트로 · 챕터1 평화의 섬(암산 보물찾기) · 챕터2 심해 인어기지
 *   · 챕터3 대장인어 보스전 · 승리 후 운명의 선택(처리 / 평화협정) & 멀티 엔딩 2종
 *   · 레트로 Web Audio BGM & SFX
 * ============================================================================
 */

(function () {
  // --------------------------------------------------------------------------
  // 1. 캔버스 & DOM 요소 참조
  // --------------------------------------------------------------------------
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const portraitCanvas = document.getElementById("portraitCanvas");
  const portraitCtx = portraitCanvas.getContext("2d");
  portraitCtx.imageSmoothingEnabled = false;

  const choicePortraitCanvas = document.getElementById("choicePortraitCanvas");
  const choicePortraitCtx = choicePortraitCanvas.getContext("2d");
  choicePortraitCtx.imageSmoothingEnabled = false;

  const titleOverlay = document.getElementById("titleOverlay");
  const cutsceneOverlay = document.getElementById("cutsceneOverlay");
  const cutsceneBadge = document.getElementById("cutsceneBadge");
  const cutsceneText = document.getElementById("cutsceneText");
  const dialogueBox = document.getElementById("dialogueBox");
  const dialogueName = document.getElementById("dialogueName");
  const dialogueText = document.getElementById("dialogueText");

  const quizModal = document.getElementById("quizModal");
  const quizGradeTag = document.getElementById("quizGradeTag");
  const quizTitle = document.getElementById("quizTitle");
  const quizAttempts = document.getElementById("quizAttempts");
  const quizQuestion = document.getElementById("quizQuestion");
  const quizChoices = document.getElementById("quizChoices");
  const quizInput = document.getElementById("quizInput");
  const quizFeedback = document.getElementById("quizFeedback");

  const bossChoiceModal = document.getElementById("bossChoiceModal");
  const peaceOptionDesc = document.getElementById("peaceOptionDesc");

  const endingOverlay = document.getElementById("endingOverlay");
  const endingBadge = document.getElementById("endingBadge");
  const endingClearTime = document.getElementById("endingClearTime");
  const endingTitle = document.getElementById("endingTitle");
  const endingText = document.getElementById("endingText");
  const endingTip = document.getElementById("endingTip");
  const btnEndingNext = document.getElementById("btnEndingNext");
  const btnEndingReplayBoss = document.getElementById("btnEndingReplayBoss");
  const btnEndingRestart = document.getElementById("btnEndingRestart");

  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const gameOverDesc = document.getElementById("gameOverDesc");
  const rhythmControls = document.getElementById("rhythmControls");
  const rhythmStatus = document.getElementById("rhythmStatus");
  const rhythmFailOverlay = document.getElementById("rhythmFailOverlay");
  const rhythmFailDesc = document.getElementById("rhythmFailDesc");

  const hudHp = document.getElementById("hud-hp");
  const hudAlly = document.getElementById("hud-ally");
  const hudSpear = document.getElementById("hud-spear");
  const hudSuit = document.getElementById("hud-suit");
  const hudLetter = document.getElementById("hud-letter");
  const btnMute = document.getElementById("btnMute");
  const btnToggleTouch = document.getElementById("btnToggleTouch");
  const btnFullscreen = document.getElementById("btnFullscreen");
  const gameShell = document.querySelector(".game-shell");
  const mobileControls = document.getElementById("mobileControls");
  const touchStickZone = document.getElementById("touchStickZone");
  const touchStickKnob = document.getElementById("touchStickKnob");
  const btnTouchAction = document.getElementById("btnTouchAction");
  const btnTouchMap = document.getElementById("btnTouchMap");
  const btnTouchReset = document.getElementById("btnTouchReset");
  const questText = document.getElementById("questText");
  const zoneBadge = document.getElementById("zoneBadge");
  const spriteGallery = document.getElementById("spriteGallery");

  const Audio = window.RetroAudio;
  const sprites = window.PixelSprites.buildAllSprites();
  const Maps = window.GameMaps;
  const TILE_SIZE = Maps.TILE_SIZE;
  const { INTRO_SCENES, HIDDEN_INTRO_SCENES, ENDINGS, getCurrentQuestText, getZoneName } = window.GameStory;

  // --------------------------------------------------------------------------
  // 2. 게임 전역 상태
  // --------------------------------------------------------------------------
  // mode: "title" | "intro" | "hidden_intro" | "island" | "diving" | "rhythm" | "base" | "boss" | "ending" | "gameover"
  let mode = "title";
  let lastPlayMode = "island";
  let introIndex = 0;
  let hiddenIntroIndex = 0;
  let globalTick = 0;
  let diveTimer = 0;
  let showMinimap = true;
  let runStartTime = Date.now(); // 클리어 타임 측정용 시작 시각

  const player = {
    x: Maps.PLAYER_SPAWN.x,
    y: Maps.PLAYER_SPAWN.y,
    hp: 20, // 토끼 체력 20으로 증가!
    maxHp: 20,
    speed: 3.5,
    dir: "down",
    hasSpear: false,
    hasSuit: false,
    hasLetter: false,
    walkTimer: 0,
    isMoving: false,
    attackTimer: 0,
    spearReturnTimer: 0, // 공격 후 창이 자연스럽게 돌아오는 페이드 타이머!
    attackHitSet: new Set(),
    invulnTimer: 0,
    knockX: 0,
    knockY: 0,
  };

  // 챕터 1 상태 (처음엔 섬에 인어 없음 -> 바다에서 주기적으로 스폰되어 상륙!)
  let islandItems = Maps.createIslandItems();
  let islandEnemies = Maps.createIslandEnemies();
  let islandSpawnIndex = 0;
  let islandSpawnTimer = 140;

  // 챕터 2 (확장된 34x24 심해 & 인어기지) 상태
  let baseState = {
    urchins: Maps.createBaseUrchins(),
    geysers: Maps.createBaseGeysers(),
    clams: Maps.createBaseClams(),
    switches: Maps.createBaseSwitches(),
    enemies: Maps.createBaseEnemies(),
    items: Maps.createBaseItems(),
    bullets: [],
    bubbles: [],
    gateOpen: false,
  };

  // 데미지 상수 (토끼: 기존 1 + 1.5 = 2.5 / 동료 원주민: 0.5)
  const PLAYER_DAMAGE = 2.5;
  const ALLY_DAMAGE = 0.5;

  // 동료 원주민 (섬 맨 위 오른쪽 끝에서 평화의 편지를 건네면 합류!)
  // HP 20, 보스전 전까지는 무적 & 비공격, 보스전 시작 시 무적 해제 & 0.5 데미지로 보스 공격!
  const ally = {
    joined: false,
    x: Maps.PLAYER_SPAWN.x - 52,
    y: Maps.PLAYER_SPAWN.y,
    hp: 20,
    maxHp: 20,
    speed: 3.15,
    invulnTimer: 0,
    attackTimer: 0,
    attackCooldown: 0,
    fainted: false,
    knockX: 0,
    knockY: 0,
  };

  // 떠다니는 데미지 텍스트 (-2.5, -0.5 등)
  let floatingTexts = [];

  // 바다 잠수 10초 심해 물고기 맞추기 리듬게임 상태
  let rhythmState = {
    active: false,
    elapsed: 0,
    duration: 600,
    notes: [],
    hits: 0,
    failCount: 0, // 5번 실패 시 즉시 섬으로 귀환!
    maxFails: 5,
    combo: 0,
    maxCombo: 0,
    totalNotes: 0,
    feedbackText: "",
    feedbackColor: "#ffe066",
    feedbackTimer: 0,
    rabbitTilt: 0,
    laneFlashL: 0,
    laneFlashR: 0,
  };

  // 챕터 3 (보스전 아레나 — 1배 크기 1600x1024 복원 · 투척물 엄폐벽 8개 · 3분 30초 제한!)
  const ARENA_MARGIN = 68;
  const BOSS_ARENA_W = 1600;
  const BOSS_ARENA_H = 1024;
  const BOSS_TIME_LIMIT = 210 * 60; // 3분 30초 = 210초 @ 60fps
  const BOSS_WALLS = [
    { x: 256, y: 256, w: 192, h: 64 },
    { x: 1152, y: 256, w: 192, h: 64 },
    { x: 256, y: 704, w: 192, h: 64 },
    { x: 1152, y: 704, w: 192, h: 64 },
    { x: 512, y: 448, w: 64, h: 160 },
    { x: 1024, y: 448, w: 64, h: 160 },
    { x: 736, y: 148, w: 128, h: 52 },
    { x: 736, y: 824, w: 128, h: 52 },
  ];

  let bossState = {
    bossKind: "normal", // "normal" (HP 60) | "prime" (전성기 인어 HP 100) | "immortal" (영생의 원주민 HP 200)
    x: 800,
    y: 340,
    hp: 60,
    maxHp: 60,
    phase: 1,
    timeRemaining: BOSS_TIME_LIMIT,
    action: "idle",
    actionTimer: 60,
    comboLeft: 0,
    spiralAngle: 0,
    dashVx: 0,
    dashVy: 0,
    targetX: 800,
    targetY: 760,
    hurtTimer: 0,
    defeated: false,
    defeatTimer: 0,
    choiceOpened: false,
    bullets: [],
    mines: [],
    minions: [],
    onigiri: null,
    onigiriSpawnTimer: 520,
  };

  // 엔딩 상태
  let endingState = {
    type: "peace", // "defeat" | "peace"
    lineIndex: 0,
  };

  let particles = [];
  const camera = { x: 0, y: 0 };

  const dialogue = {
    active: false,
    name: "",
    lines: [],
    index: 0,
    onClose: null,
  };

  const quizState = {
    active: false,
    current: null,
    title: "",
    topic: "spear",
    wrongCount: 0,
    maxWrong: 2,
    onSolved: null,
    onReset: null,
  };

  const keys = {};
  // 모바일 가상 조이스틱 상태 (8방향 부드러운 이동 지원)
  const touchMove = {
    active: false,
    dx: 0,
    dy: 0,
    pointerId: null,
  };

  function initDeepBubbles() {
    baseState.bubbles = [];
    for (let i = 0; i < 24; i++) {
      baseState.bubbles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 2 + Math.random() * 4,
        spd: 0.4 + Math.random() * 0.9,
      });
    }
  }
  initDeepBubbles();

  // --------------------------------------------------------------------------
  // 3. UI & 상태 전환
  // --------------------------------------------------------------------------
  function updateHud() {
    hudHp.querySelector("span").textContent = `${player.hp} / ${player.maxHp}`;
    hudHp.classList.toggle("equipped", player.hp >= 12);

    if (!ally.joined) {
      hudAlly.querySelector("span").textContent = "미합류";
      hudAlly.classList.remove("equipped");
    } else if (mode === "boss" && bossState.bossKind === "normal") {
      hudAlly.querySelector("span").textContent = ally.fainted ? "기절" : `${ally.hp}/${ally.maxHp}`;
      hudAlly.classList.toggle("equipped", !ally.fainted && ally.hp > 5);
    } else if (mode === "boss") {
      hudAlly.querySelector("span").textContent = bossState.bossKind === "immortal" ? "배신!" : "이탈";
      hudAlly.classList.remove("equipped");
    } else {
      hudAlly.querySelector("span").textContent = `무적 (${ally.hp})`;
      hudAlly.classList.add("equipped");
    }

    hudSpear.querySelector("span").textContent = player.hasSpear ? "장착 완료" : "미획득";
    hudSpear.classList.toggle("equipped", player.hasSpear);

    hudSuit.querySelector("span").textContent = player.hasSuit ? "착용 완료" : "미획득";
    hudSuit.classList.toggle("equipped", player.hasSuit);

    hudLetter.querySelector("span").textContent = player.hasLetter ? "보유 중" : "미획득";
    hudLetter.classList.toggle("equipped", player.hasLetter);

    questText.textContent = getCurrentQuestText(mode, player, baseState, bossState);
    zoneBadge.textContent = getZoneName(mode, player.x, player.y, TILE_SIZE, bossState.bossKind);
  }

  function hideAllOverlays() {
    if (Audio && Audio.stopVoice) Audio.stopVoice();
    titleOverlay.classList.add("hidden");
    cutsceneOverlay.classList.add("hidden");
    dialogueBox.classList.add("hidden");
    quizModal.classList.add("hidden");
    bossChoiceModal.classList.add("hidden");
    endingOverlay.classList.add("hidden");
    rhythmControls.classList.add("hidden");
    rhythmFailOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
  }

  function resetAllState() {
    runStartTime = Date.now();
    player.x = Maps.PLAYER_SPAWN.x;
    player.y = Maps.PLAYER_SPAWN.y;
    player.hp = player.maxHp;
    player.dir = "down";
    player.hasSpear = false;
    player.hasSuit = false;
    player.hasLetter = false;
    player.attackTimer = 0;
    player.spearReturnTimer = 0;
    player.invulnTimer = 0;
    player.knockX = 0;
    player.knockY = 0;

    islandItems = Maps.createIslandItems();
    islandEnemies = Maps.createIslandEnemies();
    islandSpawnIndex = 0;
    islandSpawnTimer = 140;
    ally.joined = false;
    ally.hp = ally.maxHp;
    ally.fainted = false;
    ally.x = Maps.PLAYER_SPAWN.x - 52;
    ally.y = Maps.PLAYER_SPAWN.y;
    floatingTexts = [];
    resetBaseState();
    resetBossState();
    particles = [];
    dialogue.active = false;
    quizState.active = false;
    updateHud();
  }

  function resetBaseState() {
    baseState.urchins = Maps.createBaseUrchins();
    baseState.geysers = Maps.createBaseGeysers();
    baseState.clams = Maps.createBaseClams();
    baseState.switches = Maps.createBaseSwitches();
    baseState.enemies = Maps.createBaseEnemies();
    baseState.items = Maps.createBaseItems();
    baseState.bullets = [];
    baseState.gateOpen = false;
    initDeepBubbles();
  }

  function resetBossState(kind = "normal") {
    const maxHp = kind === "immortal" ? 200 : kind === "prime" ? 100 : 60;
    bossState = {
      bossKind: kind,
      x: 800,
      y: 340,
      hp: maxHp,
      maxHp,
      phase: 1,
      timeRemaining: BOSS_TIME_LIMIT,
      action: "idle",
      actionTimer: 50,
      comboLeft: 0,
      spiralAngle: 0,
      dashVx: 0,
      dashVy: 0,
      targetX: 800,
      targetY: 760,
      hurtTimer: 0,
      defeated: false,
      defeatTimer: 0,
      choiceOpened: false,
      bullets: [],
      mines: [],
      minions: [],
      onigiri: null,
      onigiriSpawnTimer: 520,
    };
  }

  /** 히든 스토리 인트로 컷신 (전성기 대장인어 격파 후 -> 영생의 원주민 각성!) */
  function startHiddenIntro() {
    Audio.playBgm("boss");
    hideAllOverlays();
    mode = "hidden_intro";
    hiddenIntroIndex = 0;
    showHiddenIntroScene(0);
    cutsceneOverlay.classList.remove("hidden");
    updateHud();
  }

  function showHiddenIntroScene(idx) {
    const scene = HIDDEN_INTRO_SCENES[idx];
    cutsceneBadge.textContent = scene.badge;
    cutsceneText.textContent = scene.text;
    Audio.speakDialogue(idx === 1 ? "영생의 원주민" : "진실의 나레이션", scene.text);
  }

  function advanceHiddenIntro() {
    hiddenIntroIndex += 1;
    if (hiddenIntroIndex >= HIDDEN_INTRO_SCENES.length) {
      enterBossArena(true, "immortal");
    } else {
      showHiddenIntroScene(hiddenIntroIndex);
    }
  }

  function startIntro() {
    Audio.unlock();
    Audio.playBgm("island");
    hideAllOverlays();
    mode = "intro";
    introIndex = 0;
    showIntroScene(0);
    cutsceneOverlay.classList.remove("hidden");
    updateHud();
  }

  function showIntroScene(idx) {
    const scene = INTRO_SCENES[idx];
    cutsceneBadge.textContent = scene.badge;
    cutsceneText.textContent = scene.text;
    Audio.speakDialogue("스토리 나레이션", scene.text);
  }

  function advanceIntro() {
    introIndex += 1;
    if (introIndex >= INTRO_SCENES.length) enterIsland(true);
    else showIntroScene(introIndex);
  }

  function enterIsland(showWelcome = true) {
    Audio.unlock();
    Audio.playBgm("island");
    hideAllOverlays();
    mode = "island";
    lastPlayMode = "island";
    updateHud();
    if (showWelcome) {
      openDialogue(
        "토끼의 다짐",
        [
          "좋아! 먼저 마을 원주민들과 대화하고, 숲과 해변에 숨겨진 보물상자를 찾아보자!",
          "상자에 걸린 암산 암호를 풀면 [돌창]과 [검은 잠수복]을 얻을 수 있을 거야!",
        ],
        sprites.rabbit.base_hand.down[0]
      );
    }
  }

  /** 바다 잠수 10초 심해 물고기 맞추기 리듬게임 시작! (5번 실패 시 섬 귀환) */
  function startDiveRhythm() {
    Audio.unlock();
    Audio.playBgm("base");
    Audio.playSfx("splash");
    hideAllOverlays();
    mode = "rhythm";
    player.hasSpear = true;
    player.hasSuit = true;

    const pattern = ["L", "R", "L", "R", "L", "R", "L", "L", "R", "R", "L", "R", "L", "R", "L", "R"];
    const notes = pattern.map((side, i) => ({
      id: i,
      side,
      targetFrame: 70 + i * 32,
      hit: false,
      missed: false,
    }));

    rhythmState = {
      active: true,
      elapsed: 0,
      duration: 600,
      notes,
      hits: 0,
      failCount: 0,
      maxFails: 5,
      combo: 0,
      maxCombo: 0,
      totalNotes: notes.length,
      feedbackText: "🐟 내려오는 심해 물고기를 왼(←)·오(→)로 맞추세요!",
      feedbackColor: "#ffe066",
      feedbackTimer: 55,
      rabbitTilt: 0,
      laneFlashL: 0,
      laneFlashR: 0,
    };

    rhythmControls.classList.remove("hidden");
    updateHud();
  }

  /** 리듬게임 5번 실패 시 즉시 평화의 섬으로 강제 귀환! */
  function triggerRhythmWashBack() {
    rhythmState.active = false;
    rhythmControls.classList.add("hidden");
    Audio.playSfx("hurt");
    Audio.playBgm("island");
    mode = "island";
    lastPlayMode = "island";
    player.x = Maps.PLAYER_SPAWN.x;
    player.y = Maps.PLAYER_SPAWN.y;
    if (ally.joined) {
      ally.x = player.x - 52;
      ally.y = player.y;
    }
    updateHud();
    openDialogue(
      "거센 심해 물살!",
      ["토끼가 물살에 휩쓸려 섬으로 돌아갔습니다"],
      sprites.rabbit.suit_hand.down[0]
    );
  }

  /** 리듬게임 왼(L) / 오(R) 물고기 맞추기 판정 */
  function handleRhythmInput(side) {
    if (mode !== "rhythm" || !rhythmState.active) return;

    if (side === "L") {
      rhythmState.laneFlashL = 12;
      rhythmState.rabbitTilt = -12;
    } else {
      rhythmState.laneFlashR = 12;
      rhythmState.rabbitTilt = 12;
    }

    let bestNote = null;
    let bestDiff = Infinity;
    for (const n of rhythmState.notes) {
      if (n.hit || n.missed) continue;
      const diff = Math.abs(n.targetFrame - rhythmState.elapsed);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestNote = n;
      }
    }

    const hitX = side === "L" ? 280 : 520;
    const hitY = 345;

    if (bestNote && bestNote.side === side && bestDiff <= 22) {
      bestNote.hit = true;
      rhythmState.hits += 1;
      rhythmState.combo += 1;
      if (rhythmState.combo > rhythmState.maxCombo) rhythmState.maxCombo = rhythmState.combo;

      if (bestDiff <= 10) {
        rhythmState.feedbackText = `🐟 PERFECT CATCH!! (${rhythmState.combo} COMBO)`;
        rhythmState.feedbackColor = "#ffe066";
      } else {
        rhythmState.feedbackText = `🐟 GOOD! 물고기 명중! (${rhythmState.combo} COMBO)`;
        rhythmState.feedbackColor = "#8ef5b5";
      }
      rhythmState.feedbackTimer = 28;
      Audio.playSfx(side === "L" ? "talk" : "switch");
      spawnParticles(hitX, hitY, side === "L" ? "#ffbe4f" : "#5be0f0", 16, 3.8);
    } else {
      rhythmState.combo = 0;
      rhythmState.failCount += 1;
      rhythmState.feedbackText = `💦 빗나감! (실패 ${rhythmState.failCount} / ${rhythmState.maxFails})`;
      rhythmState.feedbackColor = "#ff7890";
      rhythmState.feedbackTimer = 24;
      Audio.playSfx("wrong");
      if (rhythmState.failCount >= rhythmState.maxFails) {
        triggerRhythmWashBack();
      }
    }
  }

  /** 심해 물고기 맞추기 리듬게임 업데이트 */
  function updateDiveRhythm() {
    if (!rhythmState.active) return;
    rhythmState.elapsed += 1;
    if (rhythmState.feedbackTimer > 0) rhythmState.feedbackTimer -= 1;
    if (rhythmState.laneFlashL > 0) rhythmState.laneFlashL -= 1;
    if (rhythmState.laneFlashR > 0) rhythmState.laneFlashR -= 1;
    rhythmState.rabbitTilt *= 0.85;

    baseState.bubbles.forEach((b) => {
      b.y -= b.spd * 2.2;
      if (b.y < -10) {
        b.y = canvas.height + 10;
        b.x = Math.random() * canvas.width;
      }
    });

    for (const n of rhythmState.notes) {
      if (!n.hit && !n.missed && rhythmState.elapsed - n.targetFrame > 22) {
        n.missed = true;
        rhythmState.failCount += 1;
        rhythmState.combo = 0;
        rhythmState.feedbackText = `💦 물고기를 놓쳤어요! (실패 ${rhythmState.failCount} / ${rhythmState.maxFails})`;
        rhythmState.feedbackColor = "#ff7890";
        rhythmState.feedbackTimer = 24;
        Audio.playSfx("wrong");
        if (rhythmState.failCount >= rhythmState.maxFails) {
          triggerRhythmWashBack();
          return;
        }
      }
    }

    const remainSec = Math.max(0, (rhythmState.duration - rhythmState.elapsed) / 60).toFixed(1);
    rhythmStatus.textContent = `⏱️ ${remainSec}초 · 🐟 명중 ${rhythmState.hits} · ❌ 실패 ${rhythmState.failCount}/${rhythmState.maxFails}`;

    // 5번 미만 실수로 10초 완주 성공 -> 심해 인어기지 진입!
    if (rhythmState.elapsed >= rhythmState.duration) {
      rhythmState.active = false;
      rhythmControls.classList.add("hidden");
      Audio.playSfx("fanfare");
      player.hp = player.maxHp;
      enterUnderwaterBase(true);
    }
  }

  /** 10초 심해 물고기 맞추기 리듬게임 렌더링 */
  function renderDiveRhythm() {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#145b87");
    grad.addColorStop(0.55, "#0d3a5c");
    grad.addColorStop(1, "#071e36");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 심해 빛줄기 + 기포
    ctx.save();
    ctx.fillStyle = "rgba(158, 249, 255, 0.06)";
    for (let i = 0; i < 3; i++) {
      const sx = 160 + i * 240 + Math.sin(globalTick * 0.02 + i) * 20;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 65, 0);
      ctx.lineTo(sx - 40, canvas.height);
      ctx.lineTo(sx - 105, canvas.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(180, 245, 255, 0.5)";
    ctx.lineWidth = 2;
    baseState.bubbles.forEach((b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();

    const laneL = 280;
    const laneR = 520;
    const hitY = 345;

    [
      { x: laneL, label: "🐟 왼쪽 물고기 (← / A)", col: "#ffbe4f", flash: rhythmState.laneFlashL },
      { x: laneR, label: "🐟 오른쪽 물고기 (→ / D)", col: "#5be0f0", flash: rhythmState.laneFlashR },
    ].forEach((lane) => {
      ctx.save();
      ctx.fillStyle = lane.flash > 0 ? "rgba(255, 255, 255, 0.22)" : "rgba(6, 22, 38, 0.48)";
      ctx.fillRect(lane.x - 66, 48, 132, 350);
      ctx.strokeStyle = lane.col;
      ctx.lineWidth = 3;
      ctx.strokeRect(lane.x - 66, 48, 132, 350);

      // 판정 타겟 그물 링
      ctx.fillStyle = lane.flash > 0 ? lane.col : "rgba(255, 255, 255, 0.14)";
      ctx.beginPath();
      ctx.arc(lane.x, hitY, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff8eb";
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#fff8eb";
      ctx.font = "bold 12px 'Malgun Gothic', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lane.label, lane.x, 70);
      ctx.restore();
    });

    // 중앙에서 잠수복 입고 심해로 내려가는 토끼 (동료가 있으면 옆에서 같이 내려감!)
    ctx.save();
    ctx.translate(400, 220 + Math.sin(globalTick * 0.14) * 8);
    ctx.rotate((rhythmState.rabbitTilt * Math.PI) / 180);
    const rFrames = sprites.rabbit.suit_spear.down;
    const rImg = rFrames[Math.floor(globalTick / 8) % rFrames.length];
    ctx.drawImage(rImg, -50, -50, 100, 100);
    ctx.restore();

    if (ally.joined) {
      const aImg = sprites.nativeTwoLeaf[Math.floor(globalTick / 16) % 2];
      ctx.drawImage(aImg, 368, 305 + Math.cos(globalTick * 0.12) * 5, 64, 64);
    }

    // 심해로 내려오며 나타나는 64비트 도트 물고기들!
    const speedPxPerFrame = 4.6;
    rhythmState.notes.forEach((n) => {
      if (n.hit || n.missed) return;
      const ny = hitY - (n.targetFrame - rhythmState.elapsed) * speedPxPerFrame;
      if (ny < 45 || ny > 405) return;
      const nx = n.side === "L" ? laneL : laneR;
      const swimWiggle = Math.sin(globalTick * 0.25 + n.id) * 6;
      const fishImg = n.side === "L" ? sprites.objects.rhythmFishL : sprites.objects.rhythmFishR;

      ctx.save();
      ctx.translate(nx + swimWiggle, ny);
      ctx.drawImage(fishImg, -34, -34, 68, 68);
      ctx.restore();
    });

    // 상단 잠수 깊이 바 (0m -> 100m) + 실패 허용 횟수
    const pct = Math.min(1, rhythmState.elapsed / rhythmState.duration);
    ctx.save();
    ctx.fillStyle = "rgba(18, 28, 44, 0.88)";
    ctx.fillRect(110, 12, 580, 26);
    ctx.strokeStyle = "#9ef9ff";
    ctx.lineWidth = 3;
    ctx.strokeRect(110, 12, 580, 26);
    ctx.fillStyle = "#4ee088";
    ctx.fillRect(113, 15, Math.round(574 * pct), 20);
    ctx.fillStyle = "#fff8eb";
    ctx.font = "bold 13px 'Malgun Gothic', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      `🐟 심해 물고기 맞추기 · 깊이 ${Math.round(pct * 100)}m / 100m · 실수 ${rhythmState.failCount} / ${rhythmState.maxFails}`,
      400,
      30
    );
    ctx.restore();

    if (rhythmState.feedbackTimer > 0 && rhythmState.feedbackText) {
      drawTag(400, 106, rhythmState.feedbackText, "rgba(34, 21, 15, 0.92)");
    }

    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
    });
    ctx.globalAlpha = 1;
  }

  function enterUnderwaterBase(showIntroMsg = true) {
    Audio.unlock();
    Audio.playBgm("base");
    hideAllOverlays();
    mode = "base";
    lastPlayMode = "base";
    player.hasSpear = true;
    player.hasSuit = true;
    player.x = Maps.BASE_SPAWN.x;
    player.y = Maps.BASE_SPAWN.y;
    player.dir = "right";
    player.invulnTimer = 30;
    if (ally.joined) {
      ally.x = player.x - 42;
      ally.y = player.y;
      ally.fainted = false;
    }
    camera.x = 0;
    camera.y = Maps.BASE_GRID.length * TILE_SIZE - canvas.height;
    updateHud();

    if (showIntroMsg) {
      openDialogue(
        "심해 인어기지 입구",
        [
          "🌊 뽀글뽀글… 물고기 리듬 잠수 성공! 드디어 확장된 [심해 인어기지 미로]에 도착했다!",
          "반짝이는 비밀 산호 뒤에 숨겨진 버튼 2개를 찾고 고대 수문을 열자! (기절해도 인어기지 입구에서 바로 다시 시작할 수 있어!)",
        ],
        sprites.rabbit.suit_spear.down[0]
      );
    }
  }

  /** 챕터 3: 보스전 진입 (kind: "normal" HP60 | "prime" 전성기 HP100 | "immortal" 영생의 원주민 HP200) */
  function enterBossArena(showIntroDialogue = true, kind = "normal") {
    Audio.unlock();
    Audio.playBgm("boss");
    hideAllOverlays();
    mode = "boss";
    lastPlayMode = "boss";
    resetBossState(kind);

    player.hasSpear = true;
    player.hasSuit = true;
    player.hp = player.maxHp;
    player.x = 800;
    player.y = 800;
    player.dir = "up";
    player.invulnTimer = 30;
    player.knockX = 0;
    player.knockY = 0;

    if (ally.joined && kind === "normal") {
      ally.hp = ally.maxHp;
      ally.fainted = false;
      ally.invulnTimer = 30;
      ally.attackCooldown = 25;
      ally.x = 730;
      ally.y = 800;
    }

    camera.x = Math.max(0, Math.min(BOSS_ARENA_W - canvas.width, player.x - canvas.width / 2));
    camera.y = Math.max(0, Math.min(BOSS_ARENA_H - canvas.height, player.y - canvas.height / 2));
    particles = [];
    floatingTexts = [];
    updateHud();

    if (showIntroDialogue) {
      if (kind === "prime") {
        openDialogue(
          "🔥 전성기 대장인어 (가짜 편지와 진실)",
          [
            "그 냄새… 틀림없다냥!! 네가 데려온 그 원주민이 그날 밤 우리 동료를 먹어치운 진짜 범인이다냥!!",
            "평화편지는 나를 없애기 위한 가짜였다냥!! 분노와 슬픔이 폭발해 전성기의 힘이 깨어났다냥!! (HP 100)",
          ],
          sprites.bossPortrait.angry
        );
      } else if (kind === "immortal") {
        openDialogue(
          "👁️ 영생의 원주민 (히든 최종보스)",
          [
            "후후후… 인어고기의 영생이여, 이제 모든 진실은 어둠 속에 묻어버리겠다!!",
            "체력 200과 끝없는 저주의 패턴을 3분 30초 안에 뚫어낼 수 있겠느냐, 작은 토끼야!!",
          ],
          sprites.immortalPortrait
        );
      } else {
        const allyMsg = ally.joined
          ? "오호~ 원주민 동료까지 데려왔냥?! 좋다냥, 둘 다 상대해 주겠다냥! (3분 30초 제한)"
          : "신전의 석벽 뒤에 숨어 내 투척물을 피하고, 숟가락 돌진 후 1.3초 틈을 노려보라냥! (3분 30초 제한)";
        openDialogue(
          "대장인어",
          [
            "후후~ 심해 미로를 뚫고 여기까지 내려오다니 꽤 대단한 토끼다냥! (ω)",
            allyMsg,
            "내 체력 60과 바다의 노래를 이겨낸다면… 네 이야기도 들어주겠다냥! 각오하라냥!!",
          ],
          sprites.bossPortrait.angry
        );
      }
    }
  }

  /** 결투 승리 후 '운명의 선택' 모달 표시 */
  function openBossChoiceModal() {
    bossState.choiceOpened = true;
    choicePortraitCtx.clearRect(0, 0, 96, 96);
    choicePortraitCtx.drawImage(sprites.bossPortrait.defeated || sprites.bossPortrait.smug, 0, 0, 96, 96);
    peaceOptionDesc.textContent = player.hasLetter
      ? "📜 [평화의 꽃잎 편지] 보유 중! 편지를 건네 오해를 풀고 즉시 평화협정을 맺는다! (TRUE ENDING B)"
      : "마지막 평화협정 암산 암호를 풀어 진심을 전하고 섬과 바다의 화해를 이룬다! (TRUE ENDING B)";
    bossChoiceModal.classList.remove("hidden");
  }

  /** 멀티 엔딩 컷신 시작 (defeat / peace / hidden) + 클리어 타임 표시! */
  function startEnding(type) {
    Audio.playBgm("ending");
    Audio.playSfx("victory");
    hideAllOverlays();
    mode = "ending";
    endingState.type = type;
    endingState.lineIndex = 0;

    // 총 클리어 시간 계산 (분 · 초)
    const elapsedSec = Math.max(1, Math.floor((Date.now() - runStartTime) / 1000));
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;
    endingClearTime.textContent = `⏱️ 클리어 타임: ${mins}분 ${String(secs).padStart(2, "0")}초`;

    renderEndingCard();
    endingOverlay.classList.remove("hidden");
    updateHud();
  }

  function renderEndingCard() {
    const data = ENDINGS[endingState.type];
    endingBadge.textContent = data.badge;
    endingTitle.textContent = data.title;
    endingText.textContent = data.lines[endingState.lineIndex];

    const isLast = endingState.lineIndex >= data.lines.length - 1;
    endingTip.textContent = isLast ? data.tip : "";
    btnEndingNext.classList.toggle("hidden", isLast);
    btnEndingReplayBoss.classList.toggle("hidden", !isLast);
    btnEndingRestart.classList.toggle("hidden", !isLast);
    Audio.speakDialogue(data.title, data.lines[endingState.lineIndex]);
  }

  function openDialogue(name, lines, portraitSource, onClose = null) {
    dialogue.active = true;
    dialogue.name = name;
    dialogue.lines = Array.isArray(lines) ? lines : [lines];
    dialogue.index = 0;
    dialogue.onClose = onClose;

    dialogueName.textContent = name;
    dialogueText.textContent = dialogue.lines[0];
    renderPortrait(portraitSource);
    dialogueBox.classList.remove("hidden");
    Audio.speakDialogue(name, dialogue.lines[0]);
  }

  function advanceDialogue() {
    dialogue.index += 1;
    if (dialogue.index >= dialogue.lines.length) {
      dialogue.active = false;
      dialogueBox.classList.add("hidden");
      Audio.stopVoice();
      const cb = dialogue.onClose;
      dialogue.onClose = null;
      if (cb) cb();
    } else {
      dialogueText.textContent = dialogue.lines[dialogue.index];
      Audio.speakDialogue(dialogue.name, dialogue.lines[dialogue.index]);
    }
  }

  function renderPortrait(sourceCanvas) {
    portraitCtx.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
    if (!sourceCanvas) return;
    portraitCtx.imageSmoothingEnabled = false;
    portraitCtx.drawImage(sourceCanvas, 0, 0, portraitCanvas.width, portraitCanvas.height);
  }

  // --------------------------------------------------------------------------
  // 4. 초등 3~6학년 암산 암호 퀴즈 모달 (2번 실패 시 퍼즐 즉시 초기화!)
  // --------------------------------------------------------------------------
  function updateQuizAttemptBadge() {
    const remain = Math.max(0, quizState.maxWrong - quizState.wrongCount);
    if (remain <= 1) {
      quizAttempts.textContent = `🚨 마지막 기회! (${remain} / ${quizState.maxWrong}) — 한 번 더 틀리면 퍼즐 초기화!`;
      quizAttempts.classList.add("danger");
    } else {
      quizAttempts.textContent = `⚠️ 남은 기회: ${remain} / ${quizState.maxWrong} (2번 틀리면 퍼즐 초기화!)`;
      quizAttempts.classList.remove("danger");
    }
  }

  function openMathQuiz(title, topic, onSolved, onReset = null) {
    quizState.active = true;
    quizState.title = title;
    quizState.topic = topic;
    quizState.wrongCount = 0;
    quizState.onSolved = onSolved;
    quizState.onReset = onReset;
    updateQuizAttemptBadge();
    loadNewQuizProblem();
    quizModal.classList.remove("hidden");
    setTimeout(() => quizInput.focus(), 50);
  }

  function loadNewQuizProblem() {
    const q = window.MathQuiz.generateQuiz(quizState.topic);
    quizState.current = q;
    quizGradeTag.textContent = q.gradeTag;
    quizTitle.textContent = `🔒 ${quizState.title}`;
    quizQuestion.textContent = q.question;
    quizInput.value = "";
    quizFeedback.textContent = "암산으로 정답을 골라 보거나 숫자를 입력해 주세요!";
    quizFeedback.className = "quiz-feedback hint";

    quizChoices.innerHTML = "";
    q.choices.forEach((choiceVal) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-choice-btn";
      btn.textContent = String(choiceVal);
      btn.addEventListener("click", () => checkQuizAnswer(choiceVal));
      quizChoices.appendChild(btn);
    });
  }

  function checkQuizAnswer(val) {
    if (!quizState.active || !quizState.current) return;
    const num = Number(val);
    if (Number.isNaN(num)) {
      quizFeedback.textContent = "숫자를 입력해 주세요!";
      quizFeedback.className = "quiz-feedback";
      return;
    }
    if (num === quizState.current.answer) {
      Audio.playSfx("correct");
      const cb = quizState.onSolved;
      closeMathQuiz();
      if (cb) cb();
    } else {
      quizState.wrongCount += 1;
      updateQuizAttemptBadge();

      // 2번 이상 풀지 못하면 퍼즐 즉시 초기화!!
      if (quizState.wrongCount >= quizState.maxWrong) {
        Audio.playSfx("hurt");
        const titleBackup = quizState.title;
        const resetCb = quizState.onReset;
        closeMathQuiz();
        if (resetCb) resetCb();
        openDialogue(
          "🚨 암호 퍼즐 초기화!",
          [
            `[${titleBackup}]의 암산 암호를 2번 틀려서 보안 장치가 작동했습니다!`,
            "퍼즐이 완전히 초기화되어 새로운 암호로 변경되었습니다. 마음을 가다듬고 다시 도전해 보세요!",
          ],
          sprites.objects.chestClosed
        );
        return;
      }

      Audio.playSfx("wrong");
      quizFeedback.textContent = `❌ 오답! (${num}은 아니에요) 남은 기회 1번! 한 번 더 틀리면 퍼즐이 초기화됩니다!`;
      quizFeedback.className = "quiz-feedback";
      quizInput.select();
    }
  }

  function closeMathQuiz() {
    quizState.active = false;
    quizState.wrongCount = 0;
    quizState.onSolved = null;
    quizState.onReset = null;
    quizModal.classList.add("hidden");
  }

  function spawnParticles(x, y, color, count = 10, speed = 2.8) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = speed * (0.5 + Math.random() * 0.8);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.4,
        life: 20 + Math.floor(Math.random() * 14),
        maxLife: 34,
        size: 4 + Math.floor(Math.random() * 4),
        color,
      });
    }
  }

  // --------------------------------------------------------------------------
  // 5. 충돌 판정 & 토끼 피해 처리
  // --------------------------------------------------------------------------
  function getCurrentGrid() {
    return mode === "base" ? Maps.BASE_GRID : Maps.ISLAND_GRID;
  }

  function getCurrentObjects() {
    return mode === "base" ? Maps.BASE_OBJECTS : Maps.ISLAND_OBJECTS;
  }

  /** 보스 아레나 엄폐 벽(BOSS_WALLS) 충돌 검사 (반경 pad 확장 지원) */
  function hitsBossWall(px, py, pad = 0) {
    for (const w of BOSS_WALLS) {
      if (px >= w.x - pad && px <= w.x + w.w + pad && py >= w.y - pad && py <= w.y + w.h + pad) {
        return true;
      }
    }
    return false;
  }

  function isTileBlocked(px, py) {
    if (mode === "boss") {
      if (
        px < ARENA_MARGIN ||
        px > BOSS_ARENA_W - ARENA_MARGIN ||
        py < ARENA_MARGIN + 10 ||
        py > BOSS_ARENA_H - ARENA_MARGIN + 10
      ) {
        return true;
      }
      return hitsBossWall(px, py, 0);
    }
    const grid = getCurrentGrid();
    const col = Math.floor(px / TILE_SIZE);
    const row = Math.floor(py / TILE_SIZE);
    if (row < 0 || row >= grid.length || col < 0 || col >= grid[0].length) return true;
    const ch = grid[row][col];
    if (mode === "base") {
      if (ch === "#") return true;
      if (ch === "G" && !baseState.gateOpen) return true;
      return false;
    }
    return ch === "W";
  }

  function canWalkTo(nx, ny) {
    const r = 14;
    const footY = ny + 14;
    if (
      isTileBlocked(nx - r, footY - 8) ||
      isTileBlocked(nx + r, footY - 8) ||
      isTileBlocked(nx - r, footY + 8) ||
      isTileBlocked(nx + r, footY + 8)
    ) {
      return false;
    }

    if (mode !== "boss") {
      for (const obj of getCurrentObjects()) {
        // passable: true인 비밀 위장 덤불(fakeBush)은 통과 가능!
        if (obj.passable || obj.radius <= 0) continue;
        const ox = obj.tx * TILE_SIZE;
        const oy = obj.ty * TILE_SIZE + 8;
        if (Math.hypot(nx - ox, footY - oy) < obj.radius + 13) return false;
      }
    }
    return true;
  }

  function damagePlayer(fromX, fromY, dmg = 1) {
    if (player.invulnTimer > 0 || mode === "gameover" || mode === "ending") return;
    // 히든보스 「영생의 원주민」전에서는 모든 피격 데미지가 정확히 0.5 고정!
    const actualDmg = mode === "boss" && bossState.bossKind === "immortal" ? 0.5 : dmg;
    Audio.playSfx("hurt");
    player.hp = Math.max(0, +(player.hp - actualDmg).toFixed(1));
    player.invulnTimer = 38;
    const dx = player.x - fromX;
    const dy = player.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    player.knockX = (dx / d) * 6.5;
    player.knockY = (dy / d) * 6.5;
    spawnParticles(player.x, player.y, "#ff7890", 14, 3.5);
    spawnFloatingText(player.x, player.y - 34, `-${actualDmg}`, "#ff6b8b");
    updateHud();

    if (player.hp <= 0) {
      lastPlayMode = mode;
      mode = "gameover";
      gameOverDesc.textContent =
        lastPlayMode === "boss"
          ? "석벽 뒤에 숨어 투척물을 피하고 반격해 보세요! 보스전을 다시 시작합니다!"
          : lastPlayMode === "base"
          ? "인어기지 입구에서 체력을 모두 회복하고 다시 도전합니다!"
          : "원주민들이 토끼를 마을 광장으로 옮겨 정성껏 치료해 주었어요!";
      gameOverOverlay.classList.remove("hidden");
    }
  }

  // --------------------------------------------------------------------------
  // 6. 상호작용 & 돌창 전투
  // --------------------------------------------------------------------------
  function handlePlayAction() {
    if (quizState.active || bossState.choiceOpened) return;
    if (dialogue.active) {
      advanceDialogue();
      return;
    }

    if (mode === "island") {
      for (const item of islandItems) {
        if (item.collected || !item.isChest) continue;
        const ix = item.tx * TILE_SIZE;
        const iy = item.ty * TILE_SIZE;
        if (Math.hypot(player.x - ix, player.y - iy) < 68) {
          openMathQuiz(
            item.name,
            item.quizTopic,
            () => {
              item.collected = true;
              Audio.playSfx("fanfare");
              spawnParticles(ix, iy, "#ffe066", 24, 4.0);
              if (item.kind === "spear") player.hasSpear = true;
              else if (item.kind === "suit") player.hasSuit = true;
              else if (item.kind === "letter") player.hasLetter = true;
              updateHud();
              openDialogue(item.name, item.pickupLines, sprites.items[item.kind]);
            },
            () => {
              // 2회 실패 초기화 시 상자에서 붉은 경보 스파크 & 토끼 살짝 튕겨남!
              spawnParticles(ix, iy, "#ff4d6a", 20, 4.0);
              const dx = player.x - ix;
              const dy = player.y - iy;
              const d = Math.hypot(dx, dy) || 1;
              player.knockX = (dx / d) * 6.5;
              player.knockY = (dy / d) * 6.5;
            }
          );
          return;
        }
      }

      for (const npc of Maps.ISLAND_NPCS) {
        // 이미 동료로 합류한 북동쪽 원주민은 고정 NPC에서 숨김!
        if (npc.isAllyRecruiter && ally.joined) continue;
        const nx = npc.tx * TILE_SIZE;
        const ny = npc.ty * TILE_SIZE;
        if (Math.hypot(player.x - nx, player.y - ny) < 76) {
          const portrait = npc.variant === 1 ? sprites.nativeTwoLeaf[0] : sprites.native[0];
          const onClose =
            npc.isAllyRecruiter && player.hasLetter && !ally.joined
              ? () => {
                  ally.joined = true;
                  ally.hp = ally.maxHp;
                  ally.fainted = false;
                  ally.x = nx;
                  ally.y = ny;
                  Audio.playSfx("fanfare");
                  spawnParticles(nx, ny, "#ffe066", 26, 4.2);
                  updateHud();
                }
              : null;
          openDialogue(npc.name, npc.getLines(player, ally), portrait, onClose);
          return;
        }
      }

      for (const obj of Maps.ISLAND_OBJECTS) {
        if (!obj.signLines) continue;
        const ox = obj.tx * TILE_SIZE;
        const oy = obj.ty * TILE_SIZE;
        if (Math.hypot(player.x - ox, player.y - oy) < 76) {
          openDialogue(obj.signTitle, obj.signLines, sprites.objects.sign);
          return;
        }
      }

      const diveX = Maps.DIVE_POINT.tx * TILE_SIZE;
      const diveY = Maps.DIVE_POINT.ty * TILE_SIZE;
      if (Math.hypot(player.x - diveX, player.y - diveY) < Maps.DIVE_POINT.radius + 36) {
        if (player.hasSpear && player.hasSuit) {
          openDialogue(
            "심해 인어기지 입구",
            [
              "🤿 [검은 잠수복]과 🔱 [돌창] 모두 준비 완료!",
              "깊은 바닷속 숨겨진 인어기지를 향해… 풍덩! 잠수한다!!",
            ],
            sprites.rabbit.suit_spear.down[0],
            () => {
              Audio.playSfx("splash");
              mode = "diving";
              diveTimer = 0;
              spawnParticles(player.x, player.y + 10, "#b4ebff", 24, 4.2);
              updateHud();
            }
          );
        } else {
          const missing = [];
          if (!player.hasSpear) missing.push("🔱 돌창 상자 (동쪽 밀림 깊은 꽃밭)");
          if (!player.hasSuit) missing.push("🤿 잠수복 상자 (남서쪽 암초 해안)");
          openDialogue(
            "아직 잠수할 수 없어!",
            [
              "바닷속 인어기지는 함정이 많아서 맨몸으로는 내려갈 수 없어!",
              `먼저 숨겨진 [ ${missing.join(", ")} ]을(를) 찾아 암산 암호를 풀어 오자!`,
            ],
            sprites.rabbit.base_hand.down[0]
          );
        }
        return;
      }
    } else if (mode === "base") {
      for (const obj of Maps.BASE_OBJECTS) {
        if (!obj.signLines) continue;
        const ox = obj.tx * TILE_SIZE;
        const oy = obj.ty * TILE_SIZE;
        if (Math.hypot(player.x - ox, player.y - oy) < 76) {
          openDialogue(obj.signTitle, obj.signLines, sprites.objects.sign);
          return;
        }
      }

      if (!baseState.gateOpen) {
        const gx = Maps.BASE_GATE_POS.tx * TILE_SIZE;
        const gy = Maps.BASE_GATE_POS.ty * TILE_SIZE + 28;
        if (Math.hypot(player.x - gx, player.y - gy) < 92) {
          const pressed = baseState.switches.filter((s) => s.pressed).length;
          if (pressed < 2) {
            openDialogue(
              "굳게 닫힌 고대 수문",
              [
                `아직 수문 동력이 부족해! 좌·우 통로 끝에 있는 바닥 스위치 2개를 먼저 밟고 오자! (현재 ${pressed} / 2)`,
              ],
              sprites.objects.switchOff
            );
          } else {
            openMathQuiz("인어기지 고대 수문 최종 암호", "gate", () => {
              baseState.gateOpen = true;
              Audio.playSfx("fanfare");
              spawnParticles(gx, gy - 20, "#9ef9ff", 28, 4.5);
              updateHud();
              openDialogue(
                "쿠구궁—! 고대 수문 개방!",
                [
                  "🔓 최종 암산 암호 해제 성공! 인어기지 고대 수문이 활짝 열렸다!",
                  "이제 붉게 빛나는 [대장인어 알현실 포털]로 들어가 대장인어를 만나자!",
                ],
                sprites.bossPortrait.smug
              );
            });
          }
          return;
        }
      }
    }

    // 돌창 전방 찌르기 공격
    if (player.hasSpear && player.attackTimer === 0) {
      player.attackTimer = 14;
      player.attackHitSet.clear();
      Audio.playSfx("spear");
    }
  }

  function checkAutoPickups() {
    if (mode === "boss") {
      if (bossState.onigiri && player.hp < player.maxHp) {
        const o = bossState.onigiri;
        if (Math.hypot(player.x - o.x, player.y - o.y) < 38) {
          player.hp = Math.min(player.maxHp, player.hp + 2);
          Audio.playSfx("fanfare");
          spawnParticles(o.x, o.y, "#ffe066", 16, 3.2);
          bossState.onigiri = null;
          updateHud();
        }
      }
      return;
    }

    const list = mode === "base" ? baseState.items : islandItems;
    for (const item of list) {
      if (item.collected || item.isChest) continue;
      const ix = item.tx * TILE_SIZE;
      const iy = item.ty * TILE_SIZE;
      if (Math.hypot(player.x - ix, player.y - iy) < 42) {
        if (item.kind === "onigiri" && player.hp >= player.maxHp) continue;
        item.collected = true;
        Audio.playSfx("fanfare");
        spawnParticles(ix, iy, "#ffe066", 16, 3.2);
        if (item.kind === "onigiri") player.hp = Math.min(player.maxHp, player.hp + 2);
        updateHud();
        openDialogue(item.name, item.pickupLines, sprites.items[item.kind]);
        return;
      }
    }
  }

  /** 떠다니는 데미지 숫자 추가 (-2.5, -0.5 등) */
  function spawnFloatingText(x, y, text, color = "#ffe066") {
    floatingTexts.push({ x, y, text, color, life: 36, maxLife: 36 });
  }

  /** 대장인어 / 전성기 인어 / 영생의 원주민 보스 피해 공통 함수 */
  function damageBoss(dmg, srcX, srcY, isAlly = false) {
    if (bossState.defeated) return;
    bossState.hp = Math.max(0, +(bossState.hp - dmg).toFixed(1));
    bossState.hurtTimer = isAlly ? 6 : 14;
    Audio.playSfx(isAlly ? "talk" : "hit");
    spawnParticles(bossState.x, bossState.y, isAlly ? "#ffe066" : "#fff8eb", isAlly ? 8 : 16, isAlly ? 2.8 : 4.0);
    spawnFloatingText(
      bossState.x + (Math.random() - 0.5) * 30,
      bossState.y - 44,
      `-${dmg}`,
      isAlly ? "#a8f5c8" : "#ffe066"
    );

    const p2Thresh = Math.round(bossState.maxHp * 0.66);
    const p3Thresh = Math.round(bossState.maxHp * 0.33);
    if (bossState.hp <= p2Thresh && bossState.phase === 1) {
      bossState.phase = 2;
      spawnParticles(bossState.x, bossState.y, "#ff5c70", 28, 5.0);
      Audio.playSfx("switch");
    } else if (bossState.hp <= p3Thresh && bossState.phase === 2) {
      bossState.phase = 3;
      spawnParticles(bossState.x, bossState.y, "#ff2a55", 36, 5.6);
      Audio.playSfx("splash");
    }

    if (bossState.hp <= 0) {
      bossState.defeated = true;
      bossState.bullets = [];
      bossState.mines = [];
      bossState.minions = [];
      Audio.playSfx("victory");
      spawnParticles(bossState.x, bossState.y, "#ffe066", 34, 5.0);
      updateHud();

      // ★ 분기 1: 일반 대장인어(HP 60)를 동료 원주민이 막타로 쓰러뜨리면 -> 히든루트 「가짜 편지와 진실」!!
      if (bossState.bossKind === "normal" && isAlly) {
        openDialogue(
          "👁️ 히든 이벤트 발동: 가짜 편지와 진실!",
          [
            "동료 원주민이 대장인어에게 최후의 일격을 날린 그 순간— 품에서 불길한 [가짜 평화편지]가 툭 떨어졌다!!",
            "대장인어: 「잠깐… 그 냄새!! 네가 바로 인어고기를 먹은 녀석이잖아냥!! 용서 못 한다냥!!」",
            "🔥 대장인어가 분노로 각성해 전성기의 힘(체력 100 · 전성기 패턴)을 되찾았다!!",
          ],
          sprites.bossPortrait.angry,
          () => enterBossArena(true, "prime")
        );
        return;
      }

      // ★ 분기 2: 전성기 대장인어(HP 100)를 이기면 -> 진짜 범인 정체 인트로 -> 히든보스 영생의 원주민(HP 200)!
      if (bossState.bossKind === "prime") {
        openDialogue(
          "대장인어",
          [
            "크흑… 전성기의 힘으로도 토끼를 이기지 못했다냥… 하지만 들어줘, 토끼야…!",
            "진짜 인어고기를 먹고 영생을 얻은 흑막이… 지금 바로 네 뒤에 있다냥!!",
          ],
          sprites.bossPortrait.defeated || sprites.bossPortrait.smug,
          () => startHiddenIntro()
        );
        return;
      }

      // ★ 분기 3: 히든 최종보스 「영생의 원주민 (HP 200)」 격파 -> 히든 진엔딩!
      if (bossState.bossKind === "immortal") {
        openDialogue(
          "👁️ 영생의 원주민 (패배)",
          [
            "끄아아악…!! 인어고기로 얻은 나의 영생이… 고작 작은 토끼의 돌창에 깨지다니…!!",
            "✨ 영생의 붉은 보석이 산산조각 나며 섬과 바다를 뒤덮던 어둠이 완전히 걷혔다!",
          ],
          sprites.immortalPortrait,
          () => startEnding("hidden")
        );
        return;
      }

      // 일반 대장인어(HP 60) 토끼 막타 승리 -> 기존 운명의 선택지!
      openDialogue(
        "대장인어",
        [
          "으으… 졌다냥…! 체력 60에 3페이즈 전력까지 다 썼는데 밀리다니…",
          "이제… 어쩔 셈이냥? 나를 이대로 처리할 셈이냥… 아니면 할 말이 있냥?",
        ],
        sprites.bossPortrait.defeated || sprites.bossPortrait.smug,
        () => openBossChoiceModal()
      );
    }
  }

  /** 동료 원주민 피격 처리 (보스전에서만 무적 해제! 섬/심해에서는 완전 무적!) */
  function damageAlly(fromX, fromY, dmg = 1) {
    if (!ally.joined || ally.fainted || mode !== "boss") return;
    if (ally.invulnTimer > 0) return;
    ally.hp = Math.max(0, ally.hp - dmg);
    ally.invulnTimer = 42;
    const dx = ally.x - fromX;
    const dy = ally.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    ally.knockX = (dx / d) * 5.2;
    ally.knockY = (dy / d) * 5.2;
    spawnParticles(ally.x, ally.y, "#ff9eaa", 10, 3.0);
    spawnFloatingText(ally.x, ally.y - 34, `-${dmg}`, "#ff7890");
    if (ally.hp <= 0) {
      ally.fainted = true;
      spawnParticles(ally.x, ally.y, "#fff8eb", 20, 3.6);
    }
    updateHud();
  }

  /** 동료 원주민 AI (섬/심해: 토끼 뒤 추적·무적·비공격 / 보스전: 무적 해제·0.5뎀 보스 공격!) */
  function updateAlly() {
    if (!ally.joined) return;
    if (ally.invulnTimer > 0) ally.invulnTimer -= 1;
    if (ally.attackTimer > 0) ally.attackTimer -= 1;
    if (ally.attackCooldown > 0) ally.attackCooldown -= 1;

    if (mode === "boss") {
      // 전성기 대장인어 / 영생의 원주민(히든 루트)에서는 동료 원주민이 함께 싸우지 않음!
      if (bossState.bossKind !== "normal" || ally.fainted || bossState.defeated) return;

      if (Math.abs(ally.knockX) > 0.2 || Math.abs(ally.knockY) > 0.2) {
        if (!isTileBlocked(ally.x + ally.knockX, ally.y)) ally.x += ally.knockX;
        if (!isTileBlocked(ally.x, ally.y + ally.knockY)) ally.y += ally.knockY;
        ally.knockX *= 0.8;
        ally.knockY *= 0.8;
      }

      const dx = bossState.x - ally.x;
      const dy = bossState.y - ally.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 66) {
        const vx = (dx / dist) * ally.speed;
        const vy = (dy / dist) * ally.speed;
        if (!hitsBossWall(ally.x + vx, ally.y, 16)) ally.x += vx;
        if (!hitsBossWall(ally.x, ally.y + vy, 16)) ally.y += vy;
      } else if (ally.attackCooldown <= 0) {
        ally.attackTimer = 12;
        ally.attackCooldown = 46;
        damageBoss(ALLY_DAMAGE, ally.x, ally.y, true);
      }
    } else if (mode === "island" || mode === "base") {
      const dx = player.x - ally.x;
      const dy = player.y - ally.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 260) {
        ally.x = player.x - 40;
        ally.y = player.y;
      } else if (dist > 54) {
        const spd = Math.min(player.speed + 0.2, (dist - 46) * 0.14 + 1.4);
        ally.x += (dx / dist) * spd;
        ally.y += (dy / dist) * spd;
      }
    }
  }

  function checkSpearHit() {
    if (player.attackTimer <= 4 || player.attackTimer >= 13) return;
    let hx = player.x;
    let hy = player.y;
    const reach = 48;
    if (player.dir === "right") hx += reach;
    else if (player.dir === "left") hx -= reach;
    else if (player.dir === "up") hy -= reach;
    else hy += reach;

    if (mode === "boss") {
      if (!bossState.defeated && !player.attackHitSet.has("boss")) {
        if (Math.hypot(hx - bossState.x, hy - bossState.y) < 58) {
          player.attackHitSet.add("boss");
          damageBoss(PLAYER_DAMAGE, player.x, player.y, false);
        }
      }

      bossState.minions.forEach((m) => {
        if (m.defeated || player.attackHitSet.has(m.id)) return;
        if (Math.hypot(hx - m.x, hy - m.y) < 46) {
          player.attackHitSet.add(m.id);
          m.hp = +(m.hp - PLAYER_DAMAGE).toFixed(1);
          m.hurtTimer = 14;
          Audio.playSfx("hit");
          spawnParticles(m.x, m.y, "#fff8eb", 12, 3.4);
          spawnFloatingText(m.x, m.y - 26, `-${PLAYER_DAMAGE}`, "#ffe066");
          if (m.hp <= 0) {
            m.defeated = true;
            spawnParticles(m.x, m.y, "#e89898", 18, 3.8);
          }
        }
      });
      return;
    }

    const enemies = mode === "base" ? baseState.enemies : islandEnemies;
    for (const enemy of enemies) {
      if (enemy.defeated || enemy.dying || player.attackHitSet.has(enemy.id)) continue;
      if (Math.hypot(hx - enemy.x, hy - enemy.y) < 46) {
        player.attackHitSet.add(enemy.id);
        enemy.hp = Math.max(0, +(enemy.hp - PLAYER_DAMAGE).toFixed(1));
        enemy.hurtTimer = 14;
        Audio.playSfx("hit");
        const dx = enemy.x - player.x;
        const dy = enemy.y - player.y;
        const dist = Math.hypot(dx, dy) || 1;
        enemy.knockX = (dx / dist) * 7.2;
        enemy.knockY = (dy / dist) * 7.2;
        spawnParticles(enemy.x, enemy.y, "#fff8eb", 12, 3.6);
        spawnFloatingText(enemy.x, enemy.y - 28, `-${PLAYER_DAMAGE}`, "#ffe066");
        if (enemy.hp <= 0) {
          enemy.dying = true;
          enemy.deathTimer = 45;
          spawnParticles(enemy.x, enemy.y, "#e89898", 16, 3.6);
        }
      }
    }
  }

  /** 챕터 1: 남쪽 바다에서 인어들이 차례로 스폰되어 섬으로 점점 올라오는 시스템! */
  function updateIslandSeaSpawner() {
    if (islandSpawnIndex >= Maps.ISLAND_SEA_SPAWNS.length) return;
    islandSpawnTimer -= 1;
    if (islandSpawnTimer <= 0) {
      const spec = Maps.ISLAND_SEA_SPAWNS[islandSpawnIndex];
      const mermaid = Maps.spawnSeaMermaid(spec, islandSpawnIndex);
      islandEnemies.push(mermaid);
      spawnParticles(mermaid.x, mermaid.y, "#9ef9ff", 18, 3.6);
      Audio.playSfx("splash");
      islandSpawnIndex += 1;
      islandSpawnTimer = 240; // 4초마다 한 마리씩 바다에서 스폰되어 섬으로 상륙!
    }
  }

  function updateEnemies() {
    const enemies = mode === "base" ? baseState.enemies : islandEnemies;
    for (const e of enemies) {
      if (e.defeated) continue;
      if (e.dying) {
        e.deathTimer -= 1;
        if (e.deathTimer <= 0) {
          e.defeated = true;
          e.dying = false;
          spawnParticles(e.x, e.y, "#9ef9ff", 14, 3.2);
        }
        continue;
      }
      if (e.hurtTimer > 0) e.hurtTimer -= 1;

      if (Math.abs(e.knockX) > 0.2 || Math.abs(e.knockY) > 0.2) {
        if (e.emerging || !isTileBlocked(e.x + e.knockX, e.y + 12)) e.x += e.knockX;
        if (e.emerging || !isTileBlocked(e.x, e.y + e.knockY + 12)) e.y += e.knockY;
        e.knockX *= 0.8;
        e.knockY *= 0.8;
        continue;
      }

      // 바다에서 스폰돼 섬으로 점점 기어 올라오는 중!
      if (e.emerging) {
        const dx = e.homeX - e.x;
        const dy = e.homeY - e.y;
        const d = Math.hypot(dx, dy);
        e.isChasing = false;
        if (d < 16) {
          e.emerging = false;
          spawnParticles(e.x, e.y, "#f5dc9c", 10, 2.2);
        } else {
          const climbSpd = 1.15;
          e.x += (dx / d) * climbSpd;
          e.y += (dy / d) * climbSpd;
          if (globalTick % 14 === 0) {
            spawnParticles(e.x, e.y + 14, "#b4ebff", 3, 1.4);
          }
        }
        if (Math.hypot(player.x - e.x, player.y - e.y) < 35) damagePlayer(e.x, e.y, 1);
        continue;
      }

      const dist = Math.hypot(player.x - e.x, player.y - e.y);
      let vx = 0;
      let vy = 0;
      const canChase = mode === "base" ? dist < 240 : dist < 250;
      e.isChasing = canChase;

      if (canChase) {
        vx = ((player.x - e.x) / (dist || 1)) * e.speed;
        vy = ((player.y - e.y) / (dist || 1)) * e.speed;
      } else {
        e.patrolPhase += 0.025;
        const tx = e.homeX + Math.sin(e.patrolPhase) * 58;
        const ty = e.homeY + Math.cos(e.patrolPhase * 0.7) * 18;
        const d = Math.hypot(tx - e.x, ty - e.y);
        if (d > 2) {
          vx = ((tx - e.x) / d) * 0.9;
          vy = ((ty - e.y) / d) * 0.9;
        }
      }

      if (!isTileBlocked(e.x + vx, e.y + 12)) e.x += vx;
      if (!isTileBlocked(e.x, e.y + vy + 12)) e.y += vy;

      if (dist < 35) damagePlayer(e.x, e.y, 1);
    }
  }

  /** 챕터 2 심해 인어기지 함정 & 스위치 & 보스 포털 */
  function updateBaseMechanics() {
    baseState.bubbles.forEach((b) => {
      b.y -= b.spd;
      if (b.y < -10) {
        b.y = canvas.height + 10;
        b.x = Math.random() * canvas.width;
      }
    });

    const col = Math.floor(player.x / TILE_SIZE);
    const row = Math.floor((player.y + 14) / TILE_SIZE);
    if (row >= 0 && row < Maps.BASE_GRID.length && col >= 0 && col < Maps.BASE_GRID[0].length) {
      const ch = Maps.BASE_GRID[row][col];
      // 설치 난이도 완화: 부드러운 해류 밀어내기
      if (ch === ">" && canWalkTo(player.x + 1.45, player.y)) player.x += 1.45;
      else if (ch === "<" && canWalkTo(player.x - 1.45, player.y)) player.x -= 1.45;
    }

    baseState.urchins.forEach((u) => {
      const phase = (globalTick + u.offset) % u.period;
      if (phase < u.period * 0.42) {
        const ux = u.tx * TILE_SIZE;
        const uy = u.ty * TILE_SIZE;
        if (Math.hypot(player.x - ux, player.y - uy) < 32) damagePlayer(ux, uy, 1);
      }
    });

    // 업그레이드 함정: 심해 버블 게이저 (0~60% 휴식, 60~80% 경고, 80~100% 분출!)
    baseState.geysers.forEach((g) => {
      const ratio = ((globalTick + g.offset) % g.period) / g.period;
      if (ratio >= 0.8) {
        const gx = g.tx * TILE_SIZE;
        const gy = g.ty * TILE_SIZE;
        if (Math.hypot(player.x - gx, player.y - gy) < 34) {
          damagePlayer(gx, gy, 1);
        }
      }
    });

    baseState.clams.forEach((c) => {
      c.timer += 1;
      if (c.timer >= c.period) {
        c.timer = 0;
        const baseAng = Math.atan2(c.dirY, c.dirX);
        const angles = c.spread ? [baseAng - 0.28, baseAng, baseAng + 0.28] : [baseAng];
        angles.forEach((ang) => {
          baseState.bullets.push({
            x: c.tx * TILE_SIZE + c.dirX * 22,
            y: c.ty * TILE_SIZE + c.dirY * 22,
            vx: Math.cos(ang) * 3.1,
            vy: Math.sin(ang) * 3.1,
            life: 220,
          });
        });
      }
    });

    for (let i = baseState.bullets.length - 1; i >= 0; i--) {
      const b = baseState.bullets[i];
      b.x += b.vx;
      b.y += b.vy;
      b.life -= 1;
      if (b.life <= 0 || isTileBlocked(b.x, b.y)) {
        spawnParticles(b.x, b.y, "#9ef9ff", 6, 2.0);
        baseState.bullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(player.x - b.x, player.y - b.y) < 26) {
        damagePlayer(b.x, b.y, 1);
        spawnParticles(b.x, b.y, "#9ef9ff", 10, 2.5);
        baseState.bullets.splice(i, 1);
      }
    }

    baseState.switches.forEach((sw) => {
      if (sw.pressed) return;
      const sx = sw.tx * TILE_SIZE;
      const sy = sw.ty * TILE_SIZE;
      if (Math.hypot(player.x - sx, player.y - sy) < 34) {
        sw.pressed = true;
        Audio.playSfx("switch");
        spawnParticles(sx, sy, "#4ee088", 20, 3.6);
        const count = baseState.switches.filter((s) => s.pressed).length;
        updateHud();
        openDialogue(
          "수문 스위치 작동!",
          [
            count >= 2
              ? "✨ 딸깍! 좌·우 스위치 2개가 모두 켜졌다! 이제 중앙 [고대 수문] 앞으로 가서 암호를 풀자!"
              : "✨ 딸깍! 첫 번째 스위치를 밟았다! 반대편 통로의 스위치도 마저 밟으러 가자!",
          ],
          sprites.objects.switchOn
        );
      }
    });

    // 열린 수문 너머 대장인어 알현실 포털 -> 챕터 3 보스전 진입!
    if (baseState.gateOpen) {
      const bx = Maps.BOSS_PORTAL_POS.tx * TILE_SIZE;
      const by = Maps.BOSS_PORTAL_POS.ty * TILE_SIZE;
      if (Math.hypot(player.x - bx, player.y - by) < 34) {
        enterBossArena(true);
      }
    }
  }

  /** 챕터 3: 보스전 AI (3분 30초 시간제한 · 일반 대장인어 60 / 전성기 대장인어 100 / 히든보스 영생의 원주민 200) */
  function updateBossBattle() {
    baseState.bubbles.forEach((b) => {
      b.y -= b.spd;
      if (b.y < -10) {
        b.y = canvas.height + 10;
        b.x = Math.random() * canvas.width;
      }
    });

    if (bossState.defeated) {
      bossState.defeatTimer += 1;
      return;
    }
    if (bossState.hurtTimer > 0) bossState.hurtTimer -= 1;

    // ★ 보스전 3분 30초 제한시간 카운트다운! 시간 초과 시 보스전 초기화!
    if (bossState.timeRemaining > 0) {
      bossState.timeRemaining -= 1;
      if (bossState.timeRemaining <= 0) {
        bossState.timeRemaining = 0;
        Audio.playSfx("hurt");
        openDialogue(
          "⏱️ 보스전 제한시간 초과!",
          [
            "3분 30초 안에 보스를 쓰러뜨리지 못해 심해의 해류가 다시 거세졌습니다!",
            "보스전이 처음 상태로 초기화됩니다! 다시 도전해 보세요!",
          ],
          bossState.bossKind === "immortal" ? sprites.immortalPortrait : sprites.bossPortrait.angry,
          () => enterBossArena(false, bossState.bossKind)
        );
        return;
      }
    }

    // 회복용 해초 주먹밥 스폰 (1600x1024 아레나에서 벽과 겹치지 않는 빈 공간에 스폰!)
    if (!bossState.onigiri) {
      bossState.onigiriSpawnTimer -= 1;
      if (bossState.onigiriSpawnTimer <= 0) {
        for (let tries = 0; tries < 20; tries++) {
          const ox = 160 + Math.random() * (BOSS_ARENA_W - 320);
          const oy = 180 + Math.random() * (BOSS_ARENA_H - 360);
          if (!hitsBossWall(ox, oy, 32)) {
            bossState.onigiri = { x: ox, y: oy };
            break;
          }
        }
        bossState.onigiriSpawnTimer = 560;
      }
    }

    bossState.actionTimer -= 1;
    const ph = bossState.phase;
    const kind = bossState.bossKind; // "normal" | "prime" | "immortal"
    const isPrime = kind === "prime";
    const isImmortal = kind === "immortal";
    const allyActive = ally.joined && kind === "normal" && !ally.fainted;

    // 보스 종류별 쿨타임 설정
    const cool = isImmortal
      ? (ph === 3 ? 28 : ph === 2 ? 36 : 44)
      : isPrime
      ? (ph === 3 ? 34 : ph === 2 ? 42 : 50)
      : (ph === 3 ? 48 : ph === 2 ? 58 : 68);

    if (bossState.action === "idle") {
      // 1배 넓은 아레나(1600x1024) 안에서 토끼 주변으로 부드럽게 유영
      const ang = globalTick * (isImmortal ? 0.032 : isPrime ? 0.026 : 0.02 + ph * 0.004);
      const orbitX = isImmortal ? 250 : 260;
      const orbitY = isImmortal ? 200 : 220;
      const tx = Math.max(200, Math.min(BOSS_ARENA_W - 200, player.x + Math.cos(ang) * orbitX));
      const ty = Math.max(200, Math.min(BOSS_ARENA_H - 200, player.y + Math.sin(ang) * orbitY));
      const moveLerp = isImmortal ? 0.042 : isPrime ? 0.035 : 0.028;
      const nx = bossState.x + (tx - bossState.x) * moveLerp;
      const ny = bossState.y + (ty - bossState.y) * moveLerp;
      if (!hitsBossWall(nx, bossState.y, 32)) bossState.x = nx;
      if (!hitsBossWall(bossState.x, ny, 32)) bossState.y = ny;

      if (bossState.actionTimer <= 0) {
        const roll = Math.random();
        const aliveMinions = bossState.minions.filter((m) => !m.defeated).length;

        if (isImmortal) {
          // ★★★ 히든 최종보스 「영생의 원주민 (HP 200 · 데미지 0.5 고정)」 7대 다채로운 패턴! ★★★
          if (aliveMinions < 3 && roll < 0.12) {
            // 히든 패턴 1: 저주 환영 인어 소환 (2기 동시!)
            for (let s = 0; s < 2 && aliveMinions + s < 3; s++) {
              bossState.minions.push({
                id: `im_minion_${globalTick}_${s}`,
                x: Math.max(110, Math.min(BOSS_ARENA_W - 110, bossState.x + (s === 0 ? -55 : 55))),
                y: Math.max(110, Math.min(BOSS_ARENA_H - 110, bossState.y + 26)),
                hp: 3,
                maxHp: 3,
                speed: 1.65,
                hurtTimer: 0,
                defeated: false,
              });
            }
            spawnParticles(bossState.x, bossState.y, "#c870ff", 22, 4.0);
            Audio.playSfx("switch");
            bossState.actionTimer = cool;
          } else if (roll < 0.27) {
            // 히든 패턴 2: 쌍방향 저주 소용돌이 (시계 + 반시계 4줄기!)
            bossState.action = "immortal_spiral";
            bossState.actionTimer = 64;
            bossState.spiralAngle = Math.atan2(player.y - bossState.y, player.x - bossState.x);
            Audio.playSfx("splash");
          } else if (roll < 0.42) {
            // 히든 패턴 3: 부채꼴 독잎 2연사 (7발 조준 사격!)
            bossState.action = "immortal_fan";
            bossState.actionTimer = 40;
            bossState.comboLeft = 2;
            Audio.playSfx("spear");
          } else if (roll < 0.56) {
            // 히든 패턴 4: 공간 도약 순간이동 + 12발 보라빛 폭발!
            bossState.action = "immortal_tp";
            bossState.actionTimer = 28;
            spawnParticles(bossState.x, bossState.y, "#c870ff", 24, 4.2);
            Audio.playSfx("switch");
          } else if (roll < 0.71) {
            // 히든 패턴 5: 영생의 저주 지뢰 4~5개 투하 (6방향 폭발!)
            const mineCount = ph === 3 ? 5 : 4;
            for (let i = 0; i < mineCount; i++) {
              const mx = i === 0 ? player.x : Math.max(110, Math.min(BOSS_ARENA_W - 110, player.x + (Math.random() - 0.5) * 380));
              const my = i === 0 ? player.y : Math.max(110, Math.min(BOSS_ARENA_H - 110, player.y + (Math.random() - 0.5) * 280));
              bossState.mines.push({ x: mx, y: my, timer: 64, maxTimer: 64, exploded: false, rays: 6 });
            }
            Audio.playSfx("switch");
            bossState.actionTimer = cool;
          } else if (roll < 0.85) {
            // 히든 패턴 6: 십자(+) & X자 교차 3연속 파동!
            bossState.action = "immortal_cross";
            bossState.actionTimer = 54;
            bossState.comboLeft = 3;
            Audio.playSfx("splash");
          } else {
            // 히든 패턴 7: 영생의 지팡이 3연속 고속 돌진 (+ 1.3초 빈틈!)
            bossState.action = "triple_prep";
            bossState.comboLeft = ph === 3 ? 4 : 3;
            bossState.targetX = player.x;
            bossState.targetY = player.y;
            bossState.actionTimer = 24;
          }
        } else if (isPrime) {
          // ★★★ 전성기 대장인어 (HP 100 · 가짜 편지와 진실) 전성기 패턴! ★★★
          if (aliveMinions < 3 && roll < 0.14) {
            bossState.minions.push({
              id: `prime_minion_${globalTick}`,
              x: bossState.x + (Math.random() < 0.5 ? -50 : 50),
              y: bossState.y + 24,
              hp: 3,
              maxHp: 3,
              speed: 1.65,
              hurtTimer: 0,
              defeated: false,
            });
            spawnParticles(bossState.x, bossState.y, "#ff5c70", 18, 3.8);
            Audio.playSfx("switch");
            bossState.actionTimer = cool;
          } else if (roll < 0.34) {
            // 전성기 5줄기 고속 소용돌이!
            bossState.action = "spiral";
            bossState.actionTimer = 58;
            bossState.spiralAngle = Math.atan2(player.y - bossState.y, player.x - bossState.x);
            Audio.playSfx("splash");
          } else if (roll < 0.52) {
            // 전성기 성게 지뢰 4개 폭격!
            const mineCount = ph === 3 ? 4 : 3;
            for (let i = 0; i < mineCount; i++) {
              const mx = i === 0 ? player.x : Math.max(110, Math.min(BOSS_ARENA_W - 110, player.x + (Math.random() - 0.5) * 360));
              const my = i === 0 ? player.y : Math.max(110, Math.min(BOSS_ARENA_H - 110, player.y + (Math.random() - 0.5) * 260));
              bossState.mines.push({ x: mx, y: my, timer: 64, maxTimer: 64, exploded: false, rays: 4 });
            }
            Audio.playSfx("switch");
            bossState.actionTimer = cool;
          } else if (roll < 0.76) {
            // 전성기 3~4연속 지그재그 숟가락 돌진!
            bossState.action = "triple_prep";
            bossState.comboLeft = ph === 3 ? 4 : 3;
            bossState.targetX = player.x;
            bossState.targetY = player.y;
            bossState.actionTimer = 24;
          } else {
            // 전성기 이중 원형 파동 (12발 + 반박자 뒤 10발!)
            bossState.action = "prime_double_ring";
            bossState.actionTimer = 36;
            fireBossRing(12, 0, 2.9 + ph * 0.25);
            Audio.playSfx("splash");
          }
        } else {
          // ★★★ 일반 대장인어 (HP 60) 6대 패턴 ★★★
          if (ph >= 2 && aliveMinions < 2 && roll < 0.14) {
            bossState.minions.push({
              id: `minion_${globalTick}`,
              x: bossState.x + (Math.random() < 0.5 ? -50 : 50),
              y: bossState.y + 24,
              hp: 3,
              maxHp: 3,
              speed: 1.45,
              hurtTimer: 0,
              defeated: false,
            });
            spawnParticles(bossState.x, bossState.y, "#ffb3c6", 16, 3.4);
            Audio.playSfx("switch");
            bossState.actionTimer = cool;
          } else if (roll < 0.30) {
            bossState.action = "spiral";
            bossState.actionTimer = 50;
            bossState.spiralAngle = Math.atan2(player.y - bossState.y, player.x - bossState.x);
            Audio.playSfx("splash");
          } else if (roll < 0.46) {
            const mineCount = ph === 3 ? 3 : 2;
            for (let i = 0; i < mineCount; i++) {
              const mx = i === 0 ? player.x : Math.max(110, Math.min(BOSS_ARENA_W - 110, player.x + (Math.random() - 0.5) * 340));
              const my = i === 0 ? player.y : Math.max(110, Math.min(BOSS_ARENA_H - 110, player.y + (Math.random() - 0.5) * 260));
              bossState.mines.push({ x: mx, y: my, timer: 74, maxTimer: 74, exploded: false, rays: 4 });
            }
            Audio.playSfx("switch");
            bossState.actionTimer = cool;
          } else if (ph >= 2 && roll < 0.64) {
            bossState.action = "triple_prep";
            bossState.comboLeft = ph === 3 ? 3 : 2;
            bossState.targetX = player.x;
            bossState.targetY = player.y;
            bossState.actionTimer = 32;
          } else if (roll < 0.84) {
            bossState.action = "dash_prep";
            bossState.targetX = player.x;
            bossState.targetY = player.y;
            bossState.actionTimer = 36;
          } else {
            bossState.action = "ring";
            bossState.actionTimer = 32;
            fireBossRing(ph === 3 ? 10 : ph === 2 ? 8 : 6, 0, 2.3 + ph * 0.25);
            Audio.playSfx("splash");
          }
        }
      }
    } else if (bossState.action === "dash_prep" || bossState.action === "triple_prep") {
      if (bossState.actionTimer <= 0) {
        const dx = bossState.targetX - bossState.x;
        const dy = bossState.targetY - bossState.y;
        const d = Math.hypot(dx, dy) || 1;
        const spd =
          isImmortal ? 7.6 + ph * 0.35
          : isPrime ? 7.3 + ph * 0.35
          : bossState.action === "triple_prep" ? 6.6 + ph * 0.3 : 6.2 + ph * 0.35;
        bossState.dashVx = (dx / d) * spd;
        bossState.dashVy = (dy / d) * spd;
        bossState.action = bossState.action === "triple_prep" ? "triple_dash" : "dash";
        bossState.actionTimer = isImmortal ? 34 : 40;
        Audio.playSfx("spear");
      }
    } else if (bossState.action === "dash" || bossState.action === "triple_dash") {
      const nx = bossState.x + bossState.dashVx;
      const ny = bossState.y + bossState.dashVy;
      const hitWall =
        nx <= ARENA_MARGIN + 26 ||
        nx >= BOSS_ARENA_W - ARENA_MARGIN - 26 ||
        ny <= ARENA_MARGIN + 26 ||
        ny >= BOSS_ARENA_H - ARENA_MARGIN - 26 ||
        hitsBossWall(nx, ny, 30);

      if (!hitWall) {
        bossState.x = nx;
        bossState.y = ny;
      } else {
        spawnParticles(bossState.x, bossState.y, "#ffe066", 14, 3.2);
        Audio.playSfx("hit");
        bossState.actionTimer = 0;
        bossState.comboLeft = 0;
      }

      if (globalTick % 3 === 0) {
        spawnParticles(bossState.x, bossState.y, isImmortal ? "#c870ff" : "#ff96ae", 3, 1.8);
      }

      if (bossState.actionTimer <= 0) {
        if (bossState.action === "triple_dash" && bossState.comboLeft > 1) {
          bossState.comboLeft -= 1;
          bossState.action = "triple_prep";
          bossState.targetX = player.x;
          bossState.targetY = player.y;
          bossState.actionTimer = isImmortal || isPrime ? 18 : 24;
        } else {
          // ★ 돌진 종료 후 1.3초(78프레임 @ 60fps) 딜레이 진입!
          bossState.action = "dash_recover";
          bossState.actionTimer = 78;
        }
      }
    } else if (bossState.action === "dash_recover") {
      if (bossState.actionTimer <= 0) {
        bossState.action = "idle";
        bossState.actionTimer = Math.round(cool * 0.5);
      }
    } else if (bossState.action === "ring") {
      if (bossState.actionTimer <= 0) {
        bossState.action = "idle";
        bossState.actionTimer = cool;
      }
    } else if (bossState.action === "prime_double_ring") {
      if (bossState.actionTimer === 18) {
        fireBossRing(10, Math.PI / 10, 3.2 + ph * 0.25);
        Audio.playSfx("splash");
      }
      if (bossState.actionTimer <= 0) {
        bossState.action = "idle";
        bossState.actionTimer = cool;
      }
    } else if (bossState.action === "spiral") {
      const step = isPrime ? 9 : 12;
      if (bossState.actionTimer % step === 0) {
        const arms = isPrime ? 5 : 3;
        const spd = isPrime ? 2.9 + ph * 0.25 : 2.4 + ph * 0.2;
        for (let i = 0; i < arms; i++) {
          const a = bossState.spiralAngle + (Math.PI * 2 * i) / arms;
          bossState.bullets.push({
            x: bossState.x,
            y: bossState.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 240,
            color: i % 2 === 0 ? "#ffd166" : "#ff6b8b",
          });
        }
        bossState.spiralAngle += isPrime ? 0.42 : 0.36;
        Audio.playSfx("talk");
      }
      if (bossState.actionTimer <= 0) {
        bossState.action = "idle";
        bossState.actionTimer = cool;
      }
    } else if (bossState.action === "immortal_spiral") {
      // 영생의 원주민: 시계 + 반시계 쌍방향 보라빛 탄막!
      if (bossState.actionTimer % 8 === 0) {
        const arms = 4;
        for (let i = 0; i < arms; i++) {
          const a1 = bossState.spiralAngle + (Math.PI * 2 * i) / arms;
          const a2 = -bossState.spiralAngle + (Math.PI * 2 * i) / arms;
          bossState.bullets.push({
            x: bossState.x,
            y: bossState.y,
            vx: Math.cos(a1) * (2.8 + ph * 0.25),
            vy: Math.sin(a1) * (2.8 + ph * 0.25),
            life: 220,
            color: "#c870ff",
          });
          bossState.bullets.push({
            x: bossState.x,
            y: bossState.y,
            vx: Math.cos(a2) * (2.5 + ph * 0.2),
            vy: Math.sin(a2) * (2.5 + ph * 0.2),
            life: 220,
            color: "#ff4066",
          });
        }
        bossState.spiralAngle += 0.34;
        Audio.playSfx("talk");
      }
      if (bossState.actionTimer <= 0) {
        bossState.action = "idle";
        bossState.actionTimer = cool;
      }
    } else if (bossState.action === "immortal_fan") {
      // 영생의 원주민: 7발 부채꼴 저주 탄막 2연사!
      if (bossState.actionTimer === 34 || bossState.actionTimer === 14) {
        const base = Math.atan2(player.y - bossState.y, player.x - bossState.x);
        for (let i = -3; i <= 3; i++) {
          const a = base + i * 0.19;
          bossState.bullets.push({
            x: bossState.x,
            y: bossState.y,
            vx: Math.cos(a) * (3.5 + ph * 0.3),
            vy: Math.sin(a) * (3.5 + ph * 0.3),
            life: 210,
            color: i % 2 === 0 ? "#8ef5a8" : "#c870ff",
          });
        }
        Audio.playSfx("spear");
      }
      if (bossState.actionTimer <= 0) {
        bossState.action = "idle";
        bossState.actionTimer = cool;
      }
    } else if (bossState.action === "immortal_tp") {
      // 영생의 원주민: 빈 공간으로 순간이동 후 12발 보라빛 폭발!
      if (bossState.actionTimer === 12) {
        for (let tries = 0; tries < 25; tries++) {
          const nx = 130 + Math.random() * (BOSS_ARENA_W - 260);
          const ny = 130 + Math.random() * (BOSS_ARENA_H - 260);
          if (!hitsBossWall(nx, ny, 38) && Math.hypot(nx - player.x, ny - player.y) > 150) {
            bossState.x = nx;
            bossState.y = ny;
            break;
          }
        }
        spawnParticles(bossState.x, bossState.y, "#c870ff", 28, 4.5);
        fireBossRing(12, 0, 3.0 + ph * 0.25);
        Audio.playSfx("splash");
      }
      if (bossState.actionTimer <= 0) {
        bossState.action = "idle";
        bossState.actionTimer = cool;
      }
    } else if (bossState.action === "immortal_cross") {
      // 영생의 원주민: 십자(+) & X자 교차 8방향 3연발!
      if (bossState.actionTimer === 48 || bossState.actionTimer === 30 || bossState.actionTimer === 12) {
        const off = bossState.actionTimer === 30 ? Math.PI / 8 : 0;
        for (let i = 0; i < 8; i++) {
          const a = off + (Math.PI / 4) * i;
          bossState.bullets.push({
            x: bossState.x,
            y: bossState.y,
            vx: Math.cos(a) * (3.2 + ph * 0.25),
            vy: Math.sin(a) * (3.2 + ph * 0.25),
            life: 210,
            color: off ? "#ffe066" : "#ff4066",
          });
        }
        Audio.playSfx("splash");
      }
      if (bossState.actionTimer <= 0) {
        bossState.action = "idle";
        bossState.actionTimer = cool;
      }
    }

    // 시한부 심해 성게/저주 지뢰 장판 업데이트
    for (let i = bossState.mines.length - 1; i >= 0; i--) {
      const mn = bossState.mines[i];
      mn.timer -= 1;
      if (mn.timer <= 0) {
        spawnParticles(mn.x, mn.y, "#c453e8", 18, 4.0);
        Audio.playSfx("hit");
        if (Math.hypot(player.x - mn.x, player.y - mn.y) < 48) {
          damagePlayer(mn.x, mn.y, 1);
        }
        if (allyActive && Math.hypot(ally.x - mn.x, ally.y - mn.y) < 48) {
          damageAlly(mn.x, mn.y, 1);
        }
        const rays = mn.rays || 4;
        for (let k = 0; k < rays; k++) {
          const a = ((Math.PI * 2) / rays) * k + (ph === 3 ? Math.PI / rays : 0);
          bossState.bullets.push({
            x: mn.x,
            y: mn.y,
            vx: Math.cos(a) * 2.9,
            vy: Math.sin(a) * 2.9,
            life: 180,
            color: isImmortal ? "#c870ff" : "#c88cff",
          });
        }
        bossState.mines.splice(i, 1);
      }
    }

    if (Math.hypot(player.x - bossState.x, player.y - bossState.y) < 38) {
      damagePlayer(bossState.x, bossState.y, 1);
    }
    if (allyActive && Math.hypot(ally.x - bossState.x, ally.y - bossState.y) < 38) {
      damageAlly(bossState.x, bossState.y, 1);
    }

    for (let i = bossState.bullets.length - 1; i >= 0; i--) {
      const b = bossState.bullets[i];
      b.x += b.vx;
      b.y += b.vy;
      b.life -= 1;
      if (
        b.life <= 0 ||
        b.x < ARENA_MARGIN - 8 ||
        b.x > BOSS_ARENA_W - ARENA_MARGIN + 8 ||
        b.y < ARENA_MARGIN - 8 ||
        b.y > BOSS_ARENA_H - ARENA_MARGIN + 8 ||
        hitsBossWall(b.x, b.y, 6)
      ) {
        spawnParticles(b.x, b.y, b.color || "#9ef9ff", 5, 2.0);
        bossState.bullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(player.x - b.x, player.y - b.y) < 22) {
        damagePlayer(b.x, b.y, 1);
        bossState.bullets.splice(i, 1);
        continue;
      }
      if (allyActive && Math.hypot(ally.x - b.x, ally.y - b.y) < 22) {
        damageAlly(b.x, b.y, 1);
        bossState.bullets.splice(i, 1);
      }
    }

    bossState.minions.forEach((m) => {
      if (m.defeated) return;
      if (m.hurtTimer > 0) m.hurtTimer -= 1;
      const d = Math.hypot(player.x - m.x, player.y - m.y) || 1;
      const vx = ((player.x - m.x) / d) * m.speed;
      const vy = ((player.y - m.y) / d) * m.speed;
      if (!hitsBossWall(m.x + vx, m.y, 18)) m.x += vx;
      if (!hitsBossWall(m.x, m.y + vy, 18)) m.y += vy;
      if (d < 34) damagePlayer(m.x, m.y, 1);
      if (allyActive && Math.hypot(ally.x - m.x, ally.y - m.y) < 34) {
        damageAlly(m.x, m.y, 1);
      }
    });
  }

  /** 원형 탄막 헬퍼 */
  function fireBossRing(count, angleOffset, speed) {
    const baseAng = Math.atan2(player.y - bossState.y, player.x - bossState.x) + angleOffset;
    for (let i = 0; i < count; i++) {
      const a = baseAng + (Math.PI * 2 * i) / count;
      bossState.bullets.push({
        x: bossState.x,
        y: bossState.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 220,
        color: i % 2 === 0 ? "#ff96ae" : "#9ef9ff",
      });
    }
  }

  // --------------------------------------------------------------------------
  // 7. 메인 업데이트 루프
  // --------------------------------------------------------------------------
  function update() {
    globalTick += 1;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= 1;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 0.7;
      ft.life -= 1;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    if (mode === "diving") {
      diveTimer += 1;
      if (diveTimer % 6 === 0) {
        spawnParticles(player.x + (Math.random() - 0.5) * 34, player.y + 20, "#d8fcff", 4, 2.2);
      }
      // 잠수 연출 후 10초 왼·오 리듬게임 시작!!
      if (diveTimer > 55) startDiveRhythm();
      return;
    }

    if (mode === "rhythm") {
      updateDiveRhythm();
      return;
    }

    if (mode !== "island" && mode !== "base" && mode !== "boss") return;

    if (player.attackTimer > 0) {
      player.attackTimer -= 1;
      checkSpearHit();
      // 공격이 끝나는 순간 -> 들고 있던 창이 자연스럽게 돌아오는 페이드인 타이머 시작!
      if (player.attackTimer === 0 && player.hasSpear) {
        player.spearReturnTimer = 14;
      }
    } else if (player.spearReturnTimer > 0) {
      player.spearReturnTimer -= 1;
    }
    if (player.invulnTimer > 0) player.invulnTimer -= 1;

    if (dialogue.active || quizState.active || bossState.choiceOpened) {
      player.isMoving = false;
      return;
    }

    if (Math.abs(player.knockX) > 0.2 || Math.abs(player.knockY) > 0.2) {
      if (canWalkTo(player.x + player.knockX, player.y)) player.x += player.knockX;
      if (canWalkTo(player.x, player.y + player.knockY)) player.y += player.knockY;
      player.knockX *= 0.8;
      player.knockY *= 0.8;
    }

    let dx = 0;
    let dy = 0;
    if (keys["ArrowUp"] || keys["KeyW"]) { dy -= 1; player.dir = "up"; }
    if (keys["ArrowDown"] || keys["KeyS"]) { dy += 1; player.dir = "down"; }
    if (keys["ArrowLeft"] || keys["KeyA"]) { dx -= 1; player.dir = "left"; }
    if (keys["ArrowRight"] || keys["KeyD"]) { dx += 1; player.dir = "right"; }

    // 모바일 가상 조이스틱 입력 합산!
    if (touchMove.active && (Math.abs(touchMove.dx) > 0.15 || Math.abs(touchMove.dy) > 0.15)) {
      dx += touchMove.dx;
      dy += touchMove.dy;
      if (Math.abs(touchMove.dx) > Math.abs(touchMove.dy)) {
        player.dir = touchMove.dx > 0 ? "right" : "left";
      } else {
        player.dir = touchMove.dy > 0 ? "down" : "up";
      }
    }

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      const vx = (dx / len) * player.speed;
      const vy = (dy / len) * player.speed;
      if (canWalkTo(player.x + vx, player.y)) player.x += vx;
      if (canWalkTo(player.x, player.y + vy)) player.y += vy;
      player.isMoving = true;
      player.walkTimer += 1;
    } else {
      player.isMoving = false;
      player.walkTimer = 0;
    }

    checkAutoPickups();
    updateAlly();

    if (mode === "boss") {
      updateBossBattle();
      const targetX = Math.max(0, Math.min(BOSS_ARENA_W - canvas.width, player.x - canvas.width / 2));
      const targetY = Math.max(0, Math.min(BOSS_ARENA_H - canvas.height, player.y - canvas.height / 2));
      camera.x += (targetX - camera.x) * 0.16;
      camera.y += (targetY - camera.y) * 0.16;
    } else {
      if (mode === "island") updateIslandSeaSpawner();
      updateEnemies();
      if (mode === "base") updateBaseMechanics();

      const grid = getCurrentGrid();
      const worldW = grid[0].length * TILE_SIZE;
      const worldH = grid.length * TILE_SIZE;
      const targetX = Math.max(0, Math.min(worldW - canvas.width, player.x - canvas.width / 2));
      const targetY = Math.max(0, Math.min(worldH - canvas.height, player.y - canvas.height / 2));
      camera.x += (targetX - camera.x) * 0.16;
      camera.y += (targetY - camera.y) * 0.16;
    }

    zoneBadge.textContent = getZoneName(mode, player.x, player.y, TILE_SIZE);
  }

  // --------------------------------------------------------------------------
  // 8. 렌더링 (타이틀 · 인트로 · 섬/심해 · 보스전 아레나 · 멀티 엔딩 2종)
  // --------------------------------------------------------------------------
  function drawShadow(x, y, rx = 18, ry = 7) {
    ctx.save();
    ctx.fillStyle = "rgba(38, 22, 14, 0.26)";
    ctx.beginPath();
    ctx.ellipse(x, y + 25, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTag(x, y, text, bg = "rgba(58, 32, 22, 0.85)") {
    ctx.save();
    ctx.font = "bold 12px 'Malgun Gothic', sans-serif";
    const w = ctx.measureText(text).width + 14;
    const rx = Math.round(x - w / 2);
    const ry = Math.round(y);
    ctx.fillStyle = bg;
    ctx.fillRect(rx, ry, w, 19);
    ctx.fillStyle = "#fff8eb";
    ctx.textAlign = "center";
    ctx.fillText(text, Math.round(x), ry + 14);
    ctx.restore();
  }

  function drawSpearThrust() {
    if (player.attackTimer <= 0) return;
    const progress = Math.sin((player.attackTimer / 14) * Math.PI);
    const reach = 18 + progress * 28;
    let ox = 0;
    let oy = 0;
    let angle = 0;
    if (player.dir === "right") { ox = reach; angle = Math.PI / 4; }
    else if (player.dir === "left") { ox = -reach; angle = -Math.PI * 0.75; }
    else if (player.dir === "up") { oy = -reach; angle = -Math.PI / 4; }
    else { oy = reach; angle = Math.PI * 0.75; }

    ctx.save();
    ctx.translate(player.x + ox, player.y + oy);
    ctx.rotate(angle);
    ctx.drawImage(sprites.items.spear, -28, -28, 56, 56);
    ctx.restore();
  }

  /**
   * 주인공 토끼 공용 렌더링:
   * - 공격 중(attackTimer > 0): 옆에 들고 있는 창을 숨겨(hand 폼) 찌르는 창 1개만 보이게!
   * - 공격 직후(spearReturnTimer > 0): 맨손 토끼 위로 창 든 모습이 부드럽게 페이드인되어 자연스럽게 복귀!
   */
  function drawPlayerEntity(scale = 1, diveOffsetY = 0) {
    const blink = player.invulnTimer > 0 && Math.floor(player.invulnTimer / 4) % 2 === 0;
    if (blink) return;

    const suitKey = player.hasSuit ? "suit" : "base";
    const hideHeldSpear = !player.hasSpear || player.attackTimer > 0;
    const handFrames = sprites.rabbit[`${suitKey}_hand`][player.dir];
    const spearFrames = sprites.rabbit[`${suitKey}_spear`][player.dir];
    const walkFrame = player.isMoving ? Math.floor(player.walkTimer / 7) % handFrames.length : 0;

    drawShadow(player.x, player.y);
    if (player.dir === "up") drawSpearThrust();

    const size = Math.round(72 * scale);
    const dx = Math.round(player.x - size / 2);
    const dy = Math.round(player.y - size / 2 + diveOffsetY);

    if (hideHeldSpear) {
      // 공격 중이거나 창이 없을 땐 들고 있는 창을 숨김!
      ctx.drawImage(handFrames[walkFrame], dx, dy, size, size);
    } else if (player.spearReturnTimer > 0) {
      // 공격이 끝난 뒤 14프레임 동안 창이 자연스럽게 페이드인되며 복귀!
      const alpha = 1 - player.spearReturnTimer / 14;
      ctx.drawImage(handFrames[walkFrame], dx, dy, size, size);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(spearFrames[walkFrame], dx, dy, size, size);
      ctx.restore();
    } else {
      ctx.drawImage(spearFrames[walkFrame], dx, dy, size, size);
    }

    if (player.dir !== "up") drawSpearThrust();
  }

  /** 동료 원주민 렌더링 (섬/심해: 무적 태그 / 보스전: HP 바 + 공격 모션!) */
  function drawAllyEntity(inBoss) {
    if (!ally.joined) return;
    const blink = inBoss && ally.invulnTimer > 0 && Math.floor(ally.invulnTimer / 4) % 2 === 0;
    if (blink) return;

    const animF = Math.floor(globalTick / 18) % 2;
    const img = sprites.nativeTwoLeaf[animF];
    const lunge = ally.attackTimer > 0 ? Math.sin((ally.attackTimer / 12) * Math.PI) * 10 : 0;

    drawShadow(ally.x, ally.y);
    ctx.save();
    if (ally.fainted) ctx.globalAlpha = 0.45;
    ctx.drawImage(img, Math.round(ally.x - 32), Math.round(ally.y - 32 - lunge), 64, 64);
    ctx.restore();

    if (inBoss) {
      if (ally.fainted) {
        drawTag(ally.x, ally.y - 44, "💦 동료 기절", "rgba(90, 60, 60, 0.85)");
      } else {
        const bw = 42;
        ctx.fillStyle = "#3a2016";
        ctx.fillRect(Math.round(ally.x - bw / 2 - 1), Math.round(ally.y - 40), bw + 2, 7);
        ctx.fillStyle = "#4ee088";
        ctx.fillRect(Math.round(ally.x - bw / 2), Math.round(ally.y - 39), Math.round((ally.hp / ally.maxHp) * bw), 5);
        drawTag(ally.x, ally.y - 60, `🌿 동료 ${ally.hp}`, "rgba(22, 122, 111, 0.9)");
      }
    } else {
      drawTag(ally.x, ally.y - 46, "🌿 동료 (무적)", "rgba(22, 122, 111, 0.9)");
    }
  }

  function renderTitleBackground() {
    const wf = Math.floor(globalTick / 26) % 2;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 13; c++) {
        let tile = sprites.tiles.grass;
        if (r === 4 || r === 5) tile = sprites.tiles.sand;
        else if (r >= 6) tile = sprites.tiles.water[wf];
        else if ((r + c) % 3 === 0) tile = sprites.tiles.flower;
        ctx.drawImage(tile, c * 64, r * 64, 64, 64);
      }
    }
    const bob = Math.sin(globalTick * 0.08) * 5;
    const f = Math.floor(globalTick / 22) % 2;
    ctx.drawImage(sprites.objects.tree, 30, 36, 92, 92);
    ctx.drawImage(sprites.objects.tree, 675, 36, 92, 92);
    ctx.drawImage(sprites.native[f], 58, 325 + bob * 0.4, 72, 72);
    ctx.drawImage(sprites.nativeTwoLeaf[1 - f], 124, 330 - bob * 0.4, 72, 72);
    ctx.drawImage(sprites.rabbit.base_hand.down[f], 210, 345 - bob * 0.5, 80, 80);
    ctx.drawImage(sprites.mermaid[f], 560, 345 + bob, 74, 74);
    ctx.drawImage(sprites.bossMermaid[f], 640, 315 - bob, 86, 86);
  }

  function renderIntroCutscene() {
    const scene = INTRO_SCENES[introIndex];
    const f = Math.floor(globalTick / 20) % 2;
    const bob = Math.sin(globalTick * 0.09) * 5;
    const wf = Math.floor(globalTick / 24) % 2;

    if (scene.id === "peaceful_island") {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 13; c++) {
          const tile = r >= 6 ? sprites.tiles.water[wf] : r === 5 ? sprites.tiles.sand : (r + c) % 4 === 0 ? sprites.tiles.flower : sprites.tiles.grass;
          ctx.drawImage(tile, c * 64, r * 64, 64, 64);
        }
      }
      ctx.drawImage(sprites.objects.hut, 110, 60, 128, 128);
      ctx.drawImage(sprites.objects.hut, 550, 60, 128, 128);
      ctx.drawImage(sprites.objects.tree, 340, 48, 96, 96);
      drawShadow(395, 245);
      ctx.drawImage(sprites.rabbit.base_hand.down[f], 355, 200 + bob * 0.6, 84, 84);
      drawShadow(265, 245);
      ctx.drawImage(sprites.native[f], 225, 205 - bob * 0.4, 80, 80);
      drawShadow(525, 245);
      ctx.drawImage(sprites.nativeTwoLeaf[1 - f], 485, 205 + bob * 0.4, 80, 80);
      drawTag(395, 172 + bob * 0.4, "💖 평화로운 휴가 ♪", "rgba(232, 93, 117, 0.9)");
    } else if (scene.id === "mermaid_meat_incident") {
      ctx.fillStyle = "#181e30";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffe89e";
      ctx.beginPath();
      ctx.arc(650, 95, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = "rgba(255, 110, 130, 0.22)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 * i) / 16 + globalTick * 0.01;
        ctx.beginPath();
        ctx.moveTo(400 + Math.cos(a) * 70, 195 + Math.sin(a) * 70);
        ctx.lineTo(400 + Math.cos(a) * 340, 195 + Math.sin(a) * 340);
        ctx.stroke();
      }
      ctx.restore();
      ctx.drawImage(sprites.items.meat, 336, 125 + bob, 128, 128);
      drawTag(400, 96, "⚡ 금기된 「인어고기」 사건 발생! ⚡", "rgba(217, 44, 62, 0.95)");
      ctx.fillStyle = "rgba(10, 10, 18, 0.82)";
      ctx.beginPath();
      ctx.ellipse(245, 235, 36, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      drawTag(245, 172, "??? : 냠냠…", "rgba(58, 32, 22, 0.9)");
    } else if (scene.id === "mermaid_invasion") {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 13; c++) {
          const tile = r >= 5 ? sprites.tiles.water[wf] : r >= 3 ? sprites.tiles.sand : sprites.tiles.grass;
          ctx.drawImage(tile, c * 64, r * 64, 64, 64);
        }
      }
      ctx.fillStyle = "rgba(180, 40, 60, 0.16)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(sprites.native[f], 145, 115 + bob * 0.5, 78, 78);
      ctx.drawImage(sprites.nativeTwoLeaf[1 - f], 255, 130 - bob * 0.5, 78, 78);
      drawTag(200, 88, "😱 으아악! 인어들이 올라온다!!", "rgba(58, 32, 22, 0.92)");
      const march = Math.sin(globalTick * 0.08) * 14;
      ctx.drawImage(sprites.mermaid[f], 420 + march, 195, 78, 78);
      ctx.drawImage(sprites.mermaid[1 - f], 505 - march, 230, 78, 78);
      ctx.drawImage(sprites.mermaid[f], 355 + march, 255, 78, 78);
      ctx.drawImage(sprites.bossMermaid[f], 600, 175 + bob * 0.6, 96, 96);
      drawTag(648, 146, "💢 감히 인어고기를…!", "rgba(217, 44, 62, 0.95)");
    } else {
      ctx.fillStyle = "#224d66";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(150, 235, 240, 0.14)";
      ctx.beginPath();
      ctx.arc(400, 195, 160 + bob * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sprites.rabbit.suit_spear.down[f], 348, 135 + bob * 0.5, 104, 104);
      ctx.drawImage(sprites.objects.chestClosed, 185, 145 - bob, 84, 84);
      drawTag(227, 238, "🔒 숨겨진 돌창 상자", "rgba(58, 32, 22, 0.9)");
      ctx.drawImage(sprites.objects.chestClosed, 525, 145 + bob, 84, 84);
      drawTag(567, 238, "🔒 숨겨진 잠수복 상자", "rgba(58, 32, 22, 0.9)");
      drawTag(400, 104, "✨ 암산 암호를 풀어 보물을 찾자! ✨", "rgba(22, 122, 111, 0.95)");
    }
  }

  /** 챕터 3: 2배 확장 대장인어 보스전 아레나(1600x1024) + 엄폐 벽 8개 렌더링 */
  function renderBossArena() {
    const f = Math.floor(globalTick / 20) % 2;
    const cols = Math.ceil(BOSS_ARENA_W / TILE_SIZE);
    const rows = Math.ceil(BOSS_ARENA_H / TILE_SIZE);

    ctx.save();
    ctx.translate(-Math.round(camera.x), -Math.round(camera.y));

    // 1) 화면에 보이는 신전 바닥 & 외곽 성벽 타일 렌더링
    const startC = Math.max(0, Math.floor(camera.x / TILE_SIZE));
    const endC = Math.min(cols - 1, Math.ceil((camera.x + canvas.width) / TILE_SIZE));
    const startR = Math.max(0, Math.floor(camera.y / TILE_SIZE));
    const endR = Math.min(rows - 1, Math.ceil((camera.y + canvas.height) / TILE_SIZE));

    for (let r = startR; r <= endR; r++) {
      for (let c = startC; c <= endC; c++) {
        const isWall = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        const img = isWall ? sprites.tiles.base_wall : sprites.tiles.base_floor;
        ctx.drawImage(img, c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
    }

    // 아레나 중앙 대형 황금 산호 마법진
    ctx.save();
    ctx.strokeStyle = bossState.phase === 3 ? "rgba(255, 70, 100, 0.45)" : "rgba(158, 249, 255, 0.35)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(BOSS_ARENA_W / 2, BOSS_ARENA_H / 2, 220, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2) 투척물 차단용 심해 석벽 엄폐물 8개 렌더링!
    BOSS_WALLS.forEach((w) => {
      // 석벽 그림자
      ctx.fillStyle = "rgba(12, 24, 40, 0.45)";
      ctx.fillRect(w.x + 5, w.y + 8, w.w, w.h);
      // 64x64 성벽 타일로 꽉 채우기
      for (let py = w.y; py < w.y + w.h; py += 32) {
        for (let px = w.x; px < w.x + w.w; px += 32) {
          const tw = Math.min(32, w.x + w.w - px);
          const th = Math.min(32, w.y + w.h - py);
          ctx.drawImage(sprites.tiles.base_wall, 0, 0, tw, th, px, py, tw, th);
        }
      }
      // 빛나는 산호방어 테두리 (엄폐 벽임을 직관적으로 강조!)
      ctx.strokeStyle = "#88d8f0";
      ctx.lineWidth = 3;
      ctx.strokeRect(w.x + 1.5, w.y + 1.5, w.w - 3, w.h - 3);
      ctx.strokeStyle = "#3a2016";
      ctx.lineWidth = 2;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    });

    // 네 모서리 산호 기둥 장식
    [
      [110, 110], [BOSS_ARENA_W - 110, 110], [110, BOSS_ARENA_H - 110], [BOSS_ARENA_W - 110, BOSS_ARENA_H - 110]
    ].forEach(([cx, cy]) => {
      ctx.drawImage(sprites.objects.coral, cx - 28, cy - 28, 56, 56);
    });

    // 회복 주먹밥 (표기 & 실제 회복 모두 HP+2로 완벽 통일!)
    if (bossState.onigiri) {
      const floatY = Math.sin(globalTick * 0.1) * 4;
      const o = bossState.onigiri;
      drawShadow(o.x, o.y - 4, 14, 5);
      ctx.drawImage(sprites.items.onigiri, Math.round(o.x - 24), Math.round(o.y - 24 + floatY), 48, 48);
      drawTag(o.x, o.y - 38 + floatY, "🍙 HP+2", "rgba(22, 122, 111, 0.92)");
    }

    // 시한부 심해 성게 지뢰 경고 장판
    bossState.mines.forEach((mn) => {
      const ratio = 1 - mn.timer / mn.maxTimer;
      ctx.save();
      ctx.fillStyle = `rgba(217, 44, 90, ${0.18 + ratio * 0.32})`;
      ctx.beginPath();
      ctx.arc(mn.x, mn.y, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ff5c8a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mn.x, mn.y, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffe066";
      ctx.beginPath();
      ctx.arc(mn.x, mn.y, Math.max(4, 46 * (1 - ratio)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      drawTag(mn.x, mn.y - 12, "⚠️ 폭발 임박!", "rgba(180, 25, 65, 0.9)");
    });

    // 숟가락 돌진 / 연속 콤보 예고선 & 1.3초 딜레이 표시
    if ((bossState.action === "dash_prep" || bossState.action === "triple_prep") && !bossState.defeated) {
      ctx.save();
      ctx.strokeStyle = bossState.action === "triple_prep" ? "rgba(255, 224, 60, 0.9)" : "rgba(255, 70, 95, 0.82)";
      ctx.lineWidth = 5;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(bossState.x, bossState.y);
      ctx.lineTo(bossState.targetX, bossState.targetY);
      ctx.stroke();
      ctx.restore();
      drawTag(
        bossState.x,
        bossState.y - 68,
        bossState.bossKind === "immortal"
          ? `⚡ 영생의 지팡이 연속 돌진 (${bossState.comboLeft}회)!`
          : bossState.action === "triple_prep"
          ? `⚡ 연속 숟가락 콤보 (${bossState.comboLeft}회)!`
          : "💢 숟가락 돌진!!",
        "rgba(217, 44, 62, 0.96)"
      );
    } else if (bossState.action === "dash_recover" && !bossState.defeated) {
      const sec = (bossState.actionTimer / 60).toFixed(1);
      drawTag(bossState.x, bossState.y - 68, `💦 빈틈! 반격 찬스 (${sec}초)`, "rgba(22, 138, 118, 0.96)");
    } else if ((bossState.action === "spiral" || bossState.action === "immortal_spiral") && !bossState.defeated) {
      drawTag(
        bossState.x,
        bossState.y - 68,
        bossState.bossKind === "immortal" ? "🌀 쌍방향 영생 저주 소용돌이!!" : "🌀 소용돌이 음표 탄막!!",
        "rgba(155, 50, 210, 0.95)"
      );
    } else if (bossState.action === "immortal_fan" && !bossState.defeated) {
      drawTag(bossState.x, bossState.y - 68, "🍃 독잎 7발 2연사!!", "rgba(35, 135, 85, 0.95)");
    } else if (bossState.action === "immortal_tp" && !bossState.defeated) {
      drawTag(bossState.x, bossState.y - 68, "👁️ 공간 도약 폭발!!", "rgba(130, 40, 200, 0.95)");
    } else if (bossState.action === "immortal_cross" && !bossState.defeated) {
      drawTag(bossState.x, bossState.y - 68, "✚ 영생 십자 교차 파동!!", "rgba(200, 40, 85, 0.95)");
    }

    // 소환 미니 인어들
    bossState.minions.forEach((m) => {
      if (m.defeated) return;
      drawShadow(m.x, m.y, 16, 6);
      ctx.drawImage(sprites.mermaid[f], Math.round(m.x - 32), Math.round(m.y - 32), 64, 64);
    });

    // 보스 본체 렌더링 (일반 대장인어 / 전성기 대장인어 / 히든 최종보스 영생의 원주민!)
    const bob = bossState.action === "dash_recover" ? 0 : Math.sin(globalTick * 0.1) * 4;
    drawShadow(bossState.x, bossState.y + 8, 28, 10);
    ctx.save();
    if (bossState.bossKind === "immortal") {
      // 히든 최종보스 「영생의 원주민」 보라빛 오라!
      ctx.strokeStyle = `rgba(200, 112, 255, ${0.45 + Math.sin(globalTick * 0.14) * 0.25})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(bossState.x, bossState.y, 50 + Math.sin(globalTick * 0.12) * 5, 0, Math.PI * 2);
      ctx.stroke();

      let imImg = sprites.immortalNative[Math.floor(globalTick / 14) % sprites.immortalNative.length];
      if (bossState.hurtTimer > 0 && Math.floor(bossState.hurtTimer / 2) % 2 === 0) {
        ctx.filter = "brightness(1.7)";
      }
      ctx.drawImage(
        imImg,
        Math.round(bossState.x - 52),
        Math.round(bossState.y - 52 + (bossState.defeated ? 10 : bob)),
        104,
        104
      );
    } else {
      if (bossState.bossKind === "prime") {
        // 전성기 대장인어 불타는 황금·붉은 오라!
        ctx.strokeStyle = `rgba(255, 196, 60, ${0.5 + Math.sin(globalTick * 0.16) * 0.3})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(bossState.x, bossState.y, 50 + Math.sin(globalTick * 0.14) * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
      let bossImg = sprites.bossMermaid[Math.floor(globalTick / 16) % sprites.bossMermaid.length];
      if (bossState.defeated && sprites.bossDefeat) {
        const dfIdx = Math.min(3, 1 + Math.floor(bossState.defeatTimer / 14));
        bossImg = sprites.bossDefeat[dfIdx];
      } else if (bossState.hurtTimer > 0 && sprites.bossDefeat) {
        bossImg = sprites.bossDefeat[0];
        if (Math.floor(bossState.hurtTimer / 2) % 2 === 0) ctx.filter = "brightness(1.6)";
      } else if (
        ["dash_prep", "dash", "triple_prep", "triple_dash", "ring", "prime_double_ring", "spiral"].includes(bossState.action) &&
        sprites.bossAttack
      ) {
        bossImg = sprites.bossAttack[Math.floor(globalTick / 7) % sprites.bossAttack.length];
      }
      ctx.drawImage(
        bossImg,
        Math.round(bossState.x - 52),
        Math.round(bossState.y - 52 + (bossState.defeated ? 10 : bob)),
        104,
        104
      );
    }
    ctx.restore();

    // 주인공 토끼 (공격 시 창 숨김 & 자연 복귀 공용 함수 사용!)
    drawPlayerEntity(1, 0);

    // 동료 원주민 렌더링 (일반 대장인어전에서만 동행!)
    if (ally.joined && bossState.bossKind === "normal") {
      drawAllyEntity(true);
    }

    // 보스 투척물 탄막
    bossState.bullets.forEach((b) => {
      ctx.save();
      ctx.fillStyle = "#3a2016";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(b.x - 4, b.y - 4, 3, 3);
      ctx.restore();
    });

    // 파티클 & 떠다니는 데미지 텍스트 (보스전)
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
    });
    floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = "900 16px 'Malgun Gothic', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#3a2016";
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      ctx.restore();
    });
    ctx.globalAlpha = 1;

    ctx.restore(); // 월드 카메라 변환 종료!

    // 화면 고정 심해 기포
    ctx.save();
    ctx.strokeStyle = "rgba(216, 252, 255, 0.42)";
    ctx.lineWidth = 2;
    baseState.bubbles.forEach((b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();

    // 상단 보스 전용 HP 바 + 3분 30초 제한시간 타이머!
    const bw = 370;
    const bx = 24;
    const by = 14;
    ctx.save();
    ctx.fillStyle = "rgba(34, 21, 15, 0.92)";
    ctx.fillRect(bx - 10, by - 4, bw + 20, 38);
    ctx.strokeStyle =
      bossState.bossKind === "immortal" ? "#d59eff"
      : bossState.bossKind === "prime" ? "#ffd166"
      : "#f5dc9c";
    ctx.lineWidth = 3;
    ctx.strokeRect(bx - 10, by - 4, bw + 20, 38);

    const bossTitle =
      bossState.bossKind === "immortal"
        ? `👁️ 영생의 원주민 (${bossState.phase}페이즈 · 피해 0.5)`
        : bossState.bossKind === "prime"
        ? `🔥 전성기 대장인어 (${bossState.phase}페이즈)`
        : bossState.phase === 3
        ? "👑 대장인어 (🔥 3페이즈)"
        : bossState.phase === 2
        ? "👑 대장인어 (💢 2페이즈)"
        : "👑 대장인어 (1페이즈)";

    ctx.fillStyle = "#fff8eb";
    ctx.font = "bold 12px 'Malgun Gothic', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(bossTitle, bx, by + 11);
    ctx.textAlign = "right";
    ctx.fillText(`HP ${bossState.hp} / ${bossState.maxHp}`, bx + bw, by + 11);

    ctx.fillStyle = "#4d232b";
    ctx.fillRect(bx, by + 17, bw, 11);
    ctx.fillStyle =
      bossState.bossKind === "immortal" ? "#b35cff"
      : bossState.bossKind === "prime" ? "#ff9f1c"
      : bossState.phase === 3 ? "#ff1f4b"
      : bossState.phase === 2 ? "#ff4d6a"
      : "#e85d75";
    ctx.fillRect(bx, by + 17, Math.round((bossState.hp / bossState.maxHp) * bw), 11);

    // ★ 3분 30초 카운트다운 타이머 박스 (HP 바 오른쪽!)
    const secLeft = Math.ceil(bossState.timeRemaining / 60);
    const tMin = Math.floor(secLeft / 60);
    const tSec = secLeft % 60;
    const isUrgent = secLeft <= 30;
    const tx = bx + bw + 22;
    const tw = 114;
    ctx.fillStyle = isUrgent && Math.floor(globalTick / 15) % 2 === 0 ? "rgba(180, 25, 45, 0.94)" : "rgba(34, 21, 15, 0.92)";
    ctx.fillRect(tx, by - 4, tw, 38);
    ctx.strokeStyle = isUrgent ? "#ff6b8b" : "#9ef9ff";
    ctx.lineWidth = 3;
    ctx.strokeRect(tx, by - 4, tw, 38);
    ctx.fillStyle = isUrgent ? "#ffe066" : "#9ef9ff";
    ctx.font = "900 15px 'Malgun Gothic', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`⏱️ ${tMin}:${String(tSec).padStart(2, "0")}`, tx + tw / 2, by + 20);
    ctx.restore();

    // 보스 아레나 전용 미니맵!
    renderMinimap();
  }

  /** 히든 루트: 인어고기를 먹은 진짜 정체 & 영생의 원주민 인트로 컷신 (3장면) */
  function renderHiddenIntroCutscene() {
    const scene = HIDDEN_INTRO_SCENES[hiddenIntroIndex];
    const f = Math.floor(globalTick / 18) % 2;
    const bob = Math.sin(globalTick * 0.1) * 5;

    // 어두운 심해 보라빛 신전 배경
    ctx.fillStyle = "#160e26";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 회전하는 보라빛 저주 광선
    ctx.save();
    ctx.strokeStyle = "rgba(195, 110, 255, 0.18)";
    ctx.lineWidth = 5;
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + globalTick * 0.012;
      ctx.beginPath();
      ctx.moveTo(400 + Math.cos(a) * 60, 190 + Math.sin(a) * 60);
      ctx.lineTo(400 + Math.cos(a) * 380, 190 + Math.sin(a) * 380);
      ctx.stroke();
    }
    ctx.restore();

    if (scene.id === "fake_letter_reveal") {
      ctx.drawImage(sprites.items.meat, 230, 120 + bob, 110, 110);
      ctx.drawImage(sprites.items.letter, 460, 130 - bob, 92, 92);
      ctx.drawImage(sprites.nativeTwoLeaf[f], 355, 175, 90, 90);
      drawTag(400, 92, "👁️ 가짜 평화편지와 인어고기의 진짜 범인!", "rgba(155, 40, 210, 0.95)");
    } else if (scene.id === "immortal_awakening") {
      ctx.save();
      ctx.fillStyle = "rgba(180, 70, 255, 0.22)";
      ctx.beginPath();
      ctx.arc(400, 195, 120 + bob * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(sprites.immortalNative[f], 332, 122 + bob * 0.6, 136, 136);
      drawTag(400, 92, "⚡ 히든 최종보스 「영생의 원주민 (HP 200)」 강림! ⚡", "rgba(217, 44, 62, 0.96)");
    } else {
      ctx.drawImage(sprites.rabbit.suit_spear.right[f], 190, 165 + bob * 0.5, 96, 96);
      ctx.drawImage(sprites.bossMermaid[f], 110, 190 - bob * 0.4, 80, 80);
      ctx.drawImage(sprites.immortalNative[f], 520, 130 + bob * 0.6, 130, 130);
      drawTag(400, 95, "⚔️ 최후의 진실 결전! (피격 데미지 0.5 고정 · 3분 30초)", "rgba(180, 35, 95, 0.95)");
    }
  }

  /** 멀티 엔딩 2종 라이브 도트 피날레 씬! */
  function renderEndingScene() {
    const wf = Math.floor(globalTick / 26) % 2;
    const f = Math.floor(globalTick / 20) % 2;
    const bob = Math.sin(globalTick * 0.09) * 5;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 13; c++) {
        const tile = r >= 6 ? sprites.tiles.water[wf] : r >= 4 ? sprites.tiles.sand : (r + c) % 3 === 0 ? sprites.tiles.flower : sprites.tiles.grass;
        ctx.drawImage(tile, c * 64, r * 64, 64, 64);
      }
    }

    ctx.drawImage(sprites.objects.tree, 30, 26, 92, 92);
    ctx.drawImage(sprites.objects.tree, 676, 26, 92, 92);

    if (endingState.type === "hidden") {
      // 히든 진엔딩: 영생의 저주가 깨지고, 토끼·대장인어·원주민·인어 모두의 진짜 화해 축제!!
      ctx.fillStyle = "rgba(255, 224, 150, 0.24)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(sprites.native[f], 110, 165 + bob * 0.5, 78, 78);
      ctx.drawImage(sprites.rabbit.base_spear.down[f], 240, 155 + bob * 0.6, 92, 92);
      ctx.drawImage(sprites.items.onigiri, 360, 208, 48, 48);
      ctx.drawImage(sprites.bossMermaid[f], 425, 150 - bob * 0.6, 98, 98);
      ctx.drawImage(sprites.mermaid[f], 545, 178 + bob * 0.5, 76, 76);
      ctx.drawImage(sprites.mermaid[1 - f], 625, 168 - bob * 0.5, 76, 76);

      drawTag(400, 112 + bob * 0.4, "✨ HIDDEN TRUE ENDING · 진실의 빛과 진짜 평화! 💖", "rgba(145, 45, 200, 0.95)");
    } else if (endingState.type === "peace") {
      // 진엔딩: 평화의 섬 해변에서 토끼·원주민·인어·대장인어가 함께 화해 파티!!
      ctx.fillStyle = "rgba(255, 224, 150, 0.18)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(sprites.native[f], 115, 165 + bob * 0.5, 78, 78);
      ctx.drawImage(sprites.nativeTwoLeaf[1 - f], 205, 180 - bob * 0.5, 78, 78);
      ctx.drawImage(sprites.rabbit.base_hand.down[f], 305, 168 + bob * 0.6, 86, 86);
      ctx.drawImage(sprites.items.onigiri, 386, 215, 44, 44);
      ctx.drawImage(sprites.bossMermaid[f], 435, 155 - bob * 0.6, 94, 94);
      ctx.drawImage(sprites.mermaid[f], 545, 180 + bob * 0.5, 74, 74);
      ctx.drawImage(sprites.mermaid[1 - f], 625, 170 - bob * 0.5, 74, 74);

      drawTag(400, 118 + bob * 0.4, "🤝 섬과 바다의 영원한 평화협정 파티! 💖", "rgba(22, 122, 111, 0.95)");
    } else {
      // 결투 승리 엔딩: 영웅 토끼를 원주민들이 환호하며 축하!
      ctx.drawImage(sprites.objects.hut, 130, 48, 120, 120);
      ctx.drawImage(sprites.objects.hut, 550, 48, 120, 120);
      ctx.drawImage(sprites.native[f], 210, 178 + bob * 0.5, 80, 80);
      ctx.drawImage(sprites.nativeTwoLeaf[1 - f], 510, 178 - bob * 0.5, 80, 80);
      ctx.drawImage(sprites.rabbit.base_spear.down[f], 355, 155 + bob * 0.6, 94, 94);
      drawTag(400, 120 + bob * 0.4, "⚔️ 바다의 수호자 토끼 만세!! ✨", "rgba(217, 44, 62, 0.95)");
    }
  }

  function renderMinimap() {
    if (!showMinimap) return;

    // 보스전 2배 대형 아레나 전용 미니맵!
    if (mode === "boss") {
      const mw = 136;
      const mh = Math.round((BOSS_ARENA_H / BOSS_ARENA_W) * mw);
      const ox = canvas.width - mw - 14;
      const oy = 14;
      const sx = mw / BOSS_ARENA_W;
      const sy = mh / BOSS_ARENA_H;

      ctx.save();
      ctx.fillStyle = "rgba(24, 16, 12, 0.88)";
      ctx.fillRect(ox - 4, oy - 4, mw + 8, mh + 8);
      ctx.fillStyle = "#225c70";
      ctx.fillRect(ox, oy, mw, mh);

      // 엄폐 벽 8개 표시
      ctx.fillStyle = "#88d8f0";
      BOSS_WALLS.forEach((w) => {
        ctx.fillRect(ox + w.x * sx, oy + w.y * sy, Math.max(3, w.w * sx), Math.max(3, w.h * sy));
      });

      // 회복 주먹밥 (노란 점)
      if (bossState.onigiri) {
        ctx.fillStyle = "#ffe066";
        ctx.fillRect(ox + bossState.onigiri.x * sx - 2, oy + bossState.onigiri.y * sy - 2, 4, 4);
      }

      // 대장인어 (빨간 큰 점)
      ctx.fillStyle = "#ff3b5c";
      ctx.fillRect(ox + bossState.x * sx - 4, oy + bossState.y * sy - 4, 8, 8);

      // 토끼 (하얀 점)
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ox + player.x * sx - 2, oy + player.y * sy - 2, 5, 5);
      ctx.restore();
      return;
    }

    const grid = getCurrentGrid();
    const rows = grid.length;
    const cols = grid[0].length;
    const scale = cols > 35 ? 3 : 4;
    const mw = cols * scale;
    const mh = rows * scale;
    const ox = canvas.width - mw - 14;
    const oy = 14;

    ctx.save();
    ctx.fillStyle = "rgba(42, 24, 16, 0.88)";
    ctx.fillRect(ox - 4, oy - 4, mw + 8, mh + 8);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (mode === "base") {
          ctx.fillStyle =
            ch === "#" ? "#12263b"
            : ch === "G" ? (baseState.gateOpen ? "#3f8fa6" : "#ff5c70")
            : ch === "B" ? "#ff96ae"
            : ch === ">" || ch === "<" ? "#4ad8f0"
            : ch === "_" ? "#2c748a"
            : "#1c587a";
        } else {
          ctx.fillStyle =
            ch === "W" ? "#3898c4"
            : ch === "S" ? "#f5dc9c"
            : ch === "P" ? "#d9b37c"
            : ch === "D" ? "#9c6234"
            : "#78c866";
        }
        ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
      }
    }

    if (mode === "base") {
      // 숨겨진 버튼은 미니맵에 미리 보여주지 않고, 밟아서 발견한 버튼만 초록 점으로 표시!
      baseState.switches.forEach((sw) => {
        if (sw.hidden && !sw.pressed) return;
        ctx.fillStyle = "#4ee088";
        ctx.fillRect(ox + sw.tx * scale - 2, oy + sw.ty * scale - 2, 5, 5);
      });
    } else {
      ctx.fillStyle = "#00f0ff";
      ctx.fillRect(ox + Maps.DIVE_POINT.tx * scale - 2, oy + Maps.DIVE_POINT.ty * scale - 2, 5, 5);
    }

    const enemies = mode === "base" ? baseState.enemies : islandEnemies;
    enemies.forEach((e) => {
      if (e.defeated) return;
      ctx.fillStyle = "#ff4057";
      ctx.fillRect(ox + (e.x / TILE_SIZE) * scale - 1, oy + (e.y / TILE_SIZE) * scale - 1, 3, 3);
    });

    const px = ox + (player.x / TILE_SIZE) * scale;
    const py = oy + (player.y / TILE_SIZE) * scale;
    ctx.fillStyle = "#3a2016";
    ctx.fillRect(px - 3, py - 3, 6, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 2, py - 2, 4, 4);
    ctx.restore();
  }

  function renderPlayWorld() {
    const grid = getCurrentGrid();
    const isBase = mode === "base";
    const rows = grid.length;
    const cols = grid[0].length;
    const wf = Math.floor(globalTick / 26) % 2;
    const animFrame = Math.floor(globalTick / 22) % 2;

    ctx.save();
    ctx.translate(-Math.round(camera.x), -Math.round(camera.y));

    const startCol = Math.max(0, Math.floor(camera.x / TILE_SIZE));
    const endCol = Math.min(cols - 1, Math.ceil((camera.x + canvas.width) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(camera.y / TILE_SIZE));
    const endRow = Math.min(rows - 1, Math.ceil((camera.y + canvas.height) / TILE_SIZE));

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const ch = grid[r][c];
        let img = sprites.tiles.grass;
        if (isBase) {
          if (ch === "#") img = sprites.tiles.base_wall;
          else if (ch === ".") img = sprites.tiles.deep_sand;
          else if (ch === "_") img = sprites.tiles.base_floor;
          else if (ch === ">") img = sprites.tiles.current_right[wf];
          else if (ch === "<") img = sprites.tiles.current_left[wf];
          else if (ch === "G") img = baseState.gateOpen ? sprites.tiles.base_floor : sprites.tiles.gate_closed;
          else if (ch === "B") img = sprites.tiles.boss_portal[wf];
        } else {
          if (ch === "F") img = sprites.tiles.flower;
          else if (ch === "P") img = sprites.tiles.path;
          else if (ch === "S") img = sprites.tiles.sand;
          else if (ch === "D") img = sprites.tiles.dock;
          else if (ch === "W") img = sprites.tiles.water[wf];
        }
        ctx.drawImage(img, c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
      }
    }

    if (!isBase) {
      const diveX = Maps.DIVE_POINT.tx * TILE_SIZE;
      const diveY = Maps.DIVE_POINT.ty * TILE_SIZE;
      const pulse = 18 + Math.sin(globalTick * 0.1) * 4;
      ctx.save();
      ctx.strokeStyle = player.hasSpear && player.hasSuit ? "#9ef9ff" : "rgba(255,255,255,0.45)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(diveX, diveY + 18, pulse + 8, pulse * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      drawTag(
        diveX,
        diveY + 26,
        player.hasSpear && player.hasSuit ? "🌊 [Space] 심해로 잠수!" : "⚓ 잠수 입구",
        player.hasSpear && player.hasSuit ? "rgba(22, 122, 111, 0.95)" : "rgba(58, 32, 22, 0.78)"
      );
    } else {
      // 숨겨진 버튼 2개 (비밀 산호 뒤에 은닉! 가까이 다가가야 드러남!)
      baseState.switches.forEach((sw, idx) => {
        const sx = sw.tx * TILE_SIZE;
        const sy = sw.ty * TILE_SIZE;
        const dist = Math.hypot(player.x - sx, player.y - sy);
        if (sw.hidden && !sw.pressed && dist > 100) return;
        ctx.save();
        if (sw.hidden && !sw.pressed && dist > 68) {
          ctx.globalAlpha = Math.max(0.25, 1 - (dist - 68) / 36);
        }
        ctx.drawImage(sw.pressed ? sprites.objects.switchOn : sprites.objects.switchOff, sx - 28, sy - 28, 56, 56);
        ctx.restore();
        if (sw.pressed || dist < 86) {
          drawTag(sx, sy - 42, sw.pressed ? `✅ 숨겨진 버튼 ${idx + 1} ON` : `🔴 숨겨진 버튼 ${idx + 1}`, sw.pressed ? "rgba(22,122,111,0.9)" : "rgba(180,45,65,0.9)");
        }
      });

      baseState.urchins.forEach((u) => {
        const phase = (globalTick + u.offset) % u.period;
        const active = phase < u.period * 0.42;
        ctx.drawImage(active ? sprites.objects.urchinOn : sprites.objects.urchinOff, u.tx * TILE_SIZE - 28, u.ty * TILE_SIZE - 28, 56, 56);
      });

      // 업그레이드 함정: 심해 버블 게이저 6기 렌더링!
      baseState.geysers.forEach((g) => {
        const ratio = ((globalTick + g.offset) % g.period) / g.period;
        const gImg =
          ratio >= 0.8 ? sprites.objects.geyserOn
          : ratio >= 0.6 ? sprites.objects.geyserWarn
          : sprites.objects.geyserOff;
        ctx.drawImage(gImg, g.tx * TILE_SIZE - 30, g.ty * TILE_SIZE - 34, 60, 60);
      });

      baseState.clams.forEach((c) => {
        ctx.drawImage(sprites.objects.clam, c.tx * TILE_SIZE - 28, c.ty * TILE_SIZE - 28, 56, 56);
      });

      if (!baseState.gateOpen) {
        const gx = Maps.BASE_GATE_POS.tx * TILE_SIZE;
        const gy = Maps.BASE_GATE_POS.ty * TILE_SIZE;
        if (Math.hypot(player.x - gx, player.y - (gy + 28)) < 92) {
          drawTag(gx, gy - 20, "[Space] 고대 수문 조사", "rgba(232, 93, 117, 0.95)");
        }
      } else {
        const bx = Maps.BOSS_PORTAL_POS.tx * TILE_SIZE;
        const by = Maps.BOSS_PORTAL_POS.ty * TILE_SIZE;
        drawTag(bx, by - 40, "👑 대장인어 알현실 (입장!)", "rgba(217, 44, 62, 0.95)");
      }
    }

    const floatY = Math.sin(globalTick * 0.09) * 4;
    const itemsList = isBase ? baseState.items : islandItems;
    itemsList.forEach((item) => {
      const ix = item.tx * TILE_SIZE;
      const iy = item.ty * TILE_SIZE;
      if (item.isChest) {
        const dist = Math.hypot(player.x - ix, player.y - iy);
        // 숨겨진 상자(hidden: true)는 가까이 다가가기 전엔 비밀 덤불 뒤에 꽁꽁 숨어있음!
        if (item.hidden && !item.collected && dist > 102) {
          return;
        }
        ctx.save();
        if (item.hidden && !item.collected && dist > 72) {
          ctx.globalAlpha = Math.max(0.25, 1 - (dist - 72) / 35);
        }
        drawShadow(ix, iy - 2, 18, 6);
        const img = item.collected ? sprites.objects.chestOpen : sprites.objects.chestClosed;
        ctx.drawImage(img, Math.round(ix - 30), Math.round(iy - 30), 60, 60);
        ctx.restore();
        if (!item.collected && dist < 84) {
          drawTag(ix, iy - 46, "🔒 [Space] 숨겨진 상자 암호!", "rgba(232, 93, 117, 0.96)");
        }
      } else if (!item.collected) {
        drawShadow(ix, iy - 4, 15, 5);
        ctx.drawImage(sprites.items[item.kind], Math.round(ix - 26), Math.round(iy - 26 + floatY), 52, 52);
        drawTag(ix, iy - 42 + floatY, item.name, "rgba(22, 122, 111, 0.92)");
      }
    });

    const renderables = [];
    getCurrentObjects().forEach((obj) => renderables.push({ type: "object", y: obj.ty * TILE_SIZE + 14, data: obj }));
    if (!isBase) {
      Maps.ISLAND_NPCS.forEach((npc) => {
        if (npc.isAllyRecruiter && ally.joined) return;
        renderables.push({ type: "npc", y: npc.ty * TILE_SIZE, data: npc });
      });
    }
    const enemies = isBase ? baseState.enemies : islandEnemies;
    enemies.forEach((e) => { if (!e.defeated) renderables.push({ type: "enemy", y: e.y, data: e }); });
    if (ally.joined) renderables.push({ type: "ally", y: ally.y, data: ally });
    renderables.push({ type: "player", y: player.y, data: player });
    renderables.sort((a, b) => a.y - b.y);

    renderables.forEach((entry) => {
      if (entry.type === "object") {
        const o = entry.data;
        const ox = o.tx * TILE_SIZE;
        const oy = o.ty * TILE_SIZE;
        ctx.save();
        // 비밀 통과 덤불(fakeBush) 안에 토끼가 들어가면 살짝 반투명하게 열림!
        if (o.passable && Math.hypot(player.x - ox, player.y - oy) < 62) {
          ctx.globalAlpha = 0.42;
        }
        ctx.drawImage(sprites.objects[o.type], Math.round(ox - o.w / 2), Math.round(oy - o.h / 2), o.w, o.h);
        ctx.restore();
        if (o.signLines && Math.hypot(player.x - ox, player.y - oy) < 76) {
          drawTag(ox, oy - 44, "[Space] 읽기", "rgba(232, 93, 117, 0.95)");
        }
      } else if (entry.type === "npc") {
        const n = entry.data;
        const nx = n.tx * TILE_SIZE;
        const ny = n.ty * TILE_SIZE;
        const nImg = n.variant === 1 ? sprites.nativeTwoLeaf[animFrame] : sprites.native[animFrame];
        drawShadow(nx, ny);
        ctx.drawImage(nImg, Math.round(nx - 34), Math.round(ny - 34), 68, 68);
        drawTag(nx, ny - 46, n.name);
        if (Math.hypot(player.x - nx, player.y - ny) < 76) {
          drawTag(nx, ny - 68, "[Space] 대화", "rgba(232, 93, 117, 0.95)");
        }
      } else if (entry.type === "enemy") {
        const e = entry.data;
        drawShadow(e.x, e.y, 17, 6);
        let mImg = sprites.mermaid[Math.floor(globalTick / 14) % sprites.mermaid.length];
        if (e.dying && sprites.mermaidDeath) {
          const progress = 1 - e.deathTimer / 45;
          const dIdx = Math.min(sprites.mermaidDeath.length - 1, Math.floor(progress * sprites.mermaidDeath.length));
          mImg = sprites.mermaidDeath[dIdx];
        } else if (e.isChasing && sprites.mermaidChase) {
          mImg = sprites.mermaidChase[Math.floor(globalTick / 10) % sprites.mermaidChase.length];
        }

        if (e.hurtTimer > 0 && Math.floor(e.hurtTimer / 2) % 2 === 0) {
          ctx.save();
          ctx.filter = "brightness(2.2)";
          ctx.drawImage(mImg, Math.round(e.x - 35), Math.round(e.y - 35), 70, 70);
          ctx.restore();
        } else {
          ctx.drawImage(mImg, Math.round(e.x - 35), Math.round(e.y - 35), 70, 70);
        }
        if (!e.dying) {
          const barW = 36;
          ctx.fillStyle = "#3a2016";
          ctx.fillRect(Math.round(e.x - barW / 2 - 1), Math.round(e.y - 38), barW + 2, 7);
          ctx.fillStyle = "#e85d75";
          ctx.fillRect(Math.round(e.x - barW / 2), Math.round(e.y - 37), Math.round((e.hp / e.maxHp) * barW), 5);
        }
      } else if (entry.type === "ally") {
        drawAllyEntity(false);
      } else {
        let scale = 1;
        let diveOffsetY = 0;
        if (mode === "diving") {
          const t = Math.min(1, diveTimer / 55);
          scale = Math.max(0.25, 1 - t * 0.75);
          diveOffsetY = t * 28;
        }
        drawPlayerEntity(scale, diveOffsetY);
      }
    });

    if (isBase) {
      baseState.bullets.forEach((b) => {
        ctx.save();
        ctx.fillStyle = "#3a2016";
        ctx.beginPath();
        ctx.arc(b.x, b.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#9ef9ff";
        ctx.beginPath();
        ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(b.x - 4, b.y - 4, 3, 3);
        ctx.restore();
      });
    }

    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
    });
    floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = "900 15px 'Malgun Gothic', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#3a2016";
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      ctx.restore();
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    if (isBase) {
      ctx.save();
      ctx.fillStyle = "rgba(18, 92, 130, 0.16)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(158, 249, 255, 0.06)";
      for (let i = 0; i < 3; i++) {
        const sx = 120 + i * 260 + Math.sin(globalTick * 0.015 + i) * 24;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + 70, 0);
        ctx.lineTo(sx - 40, canvas.height);
        ctx.lineTo(sx - 110, canvas.height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(216, 252, 255, 0.55)";
      ctx.lineWidth = 2;
      baseState.bubbles.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();
    }

    if (mode === "diving") {
      const alpha = Math.min(0.88, (diveTimer / 70) * 0.9);
      ctx.fillStyle = `rgba(14, 72, 110, ${alpha})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    renderMinimap();
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (mode === "title") renderTitleBackground();
    else if (mode === "intro") renderIntroCutscene();
    else if (mode === "hidden_intro") renderHiddenIntroCutscene();
    else if (mode === "rhythm") renderDiveRhythm();
    else if (mode === "boss") renderBossArena();
    else if (mode === "ending") renderEndingScene();
    else renderPlayWorld();
  }

  // --------------------------------------------------------------------------
  // 9. 하단 64비트 도트 도감
  // --------------------------------------------------------------------------
  function buildSpriteGallery() {
    const entries = [
      { label: "토끼 (기본)", canvas: sprites.rabbit.base_hand.down[0], desc: "이미지 레퍼런스 반영! 연노랑 2등신 체형, 귀 뿌리 노란 꽃 화관, 연두 풀치마, 중앙 오밀조밀 눈·입과 분홍 홍조 빗금!" },
      { label: "토끼 (잠수복)", canvas: sprites.rabbit.suit_hand.down[0], desc: "숨겨진 암산 상자에서 검은 잠수복을 찾아 입은 모습! 바닷속 인어기지로 잠수할 수 있어요." },
      { label: "원주민(외잎)", canvas: sprites.native[0], desc: "이미지 레퍼런스 반영! 웜그레이 2등신 + 외잎 + 문어발/주름치마 하단 + 눈코입 생략 & 양 뺨 3줄 빗금!" },
      { label: "원주민(쌍잎)", canvas: sprites.nativeTwoLeaf[0], desc: "머리 위에 나뭇잎 2개가 나란히 달린 쌍잎 원주민 촌장님이에요!" },
      { label: "인어 (SD)", canvas: sprites.mermaid[0], desc: "이미지 레퍼런스 반영! 새하얀 Blob 상체 + 정수리 붉은 포인트 + 코랄레드 비늘 꼬리 + 점 눈 & 세로로 벌린 입!" },
      { label: "대장인어", canvas: sprites.bossMermaid[0], desc: "이미지 레퍼런스 반영! 흑갈색 만두 머리 + 붉은 리본 + 붉은 홍채 고양이 눈 + 처진 눈썹 + 수염 + ω 입 + 나무 숟가락 + 코랄레드 꼬리!" },
      { label: "돌창", canvas: sprites.items.spear, desc: "동쪽 밀림 깊숙한 암호 보물상자에 숨겨진 나무막대+돌 창!" },
      { label: "잠수복", canvas: sprites.items.suit, desc: "남서쪽 해변 암초 틈새 암호 보물상자에 숨겨진 검은 잠수복!" },
    ];

    spriteGallery.innerHTML = "";
    entries.forEach((entry) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "gallery-card";

      const thumb = document.createElement("canvas");
      thumb.width = 64;
      thumb.height = 64;
      const tCtx = thumb.getContext("2d");
      tCtx.imageSmoothingEnabled = false;
      tCtx.drawImage(entry.canvas, 0, 0, 64, 64);

      const label = document.createElement("span");
      label.textContent = entry.label;
      card.appendChild(thumb);
      card.appendChild(label);

      card.addEventListener("click", () => {
        if (mode === "title" || mode === "intro" || mode === "ending" || quizState.active || bossState.choiceOpened) return;
        const preview = entry.label === "대장인어" ? sprites.bossPortrait.smug : entry.canvas;
        openDialogue(`도감 · ${entry.label}`, [entry.desc], preview);
      });

      spriteGallery.appendChild(card);
    });
  }

  // --------------------------------------------------------------------------
  // 10. 키보드 및 버튼 이벤트 바인딩
  // --------------------------------------------------------------------------
  window.addEventListener("keydown", (e) => {
    Audio.unlock();
    const code = e.code;

    // ★ F11 키를 누르면 전체화면 즉시 취소!
    if (code === "F11" && document.fullscreenElement) {
      e.preventDefault();
      document.exitFullscreen().catch(() => {});
      return;
    }

    if (quizState.active) {
      if (code === "Escape") closeMathQuiz();
      else if (code === "Enter") checkQuizAnswer(quizInput.value);
      return;
    }

    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      e.preventDefault();
    }
    keys[code] = true;

    if (mode === "title") {
      if (code === "Space" || code === "Enter") {
        resetAllState();
        startIntro();
      }
      return;
    }

    if (mode === "intro") {
      if (code === "Space" || code === "Enter" || code === "KeyZ") advanceIntro();
      else if (code === "Escape") enterIsland(true);
      return;
    }

    if (mode === "hidden_intro") {
      if (code === "Space" || code === "Enter" || code === "KeyZ") advanceHiddenIntro();
      else if (code === "Escape") enterBossArena(true, "immortal");
      return;
    }

    if (mode === "rhythm") {
      if (code === "ArrowLeft" || code === "KeyA") handleRhythmInput("L");
      else if (code === "ArrowRight" || code === "KeyD") handleRhythmInput("R");
      return;
    }

    if (mode === "ending") {
      if (code === "Space" || code === "Enter") {
        const data = ENDINGS[endingState.type];
        if (endingState.lineIndex < data.lines.length - 1) {
          endingState.lineIndex += 1;
          Audio.playSfx("talk");
          renderEndingCard();
        }
      }
      return;
    }

    if (mode === "island" || mode === "base" || mode === "boss") {
      if (code === "Space" || code === "KeyZ" || code === "Enter") {
        handlePlayAction();
      } else if (code === "KeyM") {
        showMinimap = !showMinimap;
      } else if (code === "KeyR" && !dialogue.active) {
        if (mode === "base") {
          player.x = Maps.BASE_SPAWN.x;
          player.y = Maps.BASE_SPAWN.y;
        } else if (mode === "island") {
          player.x = Maps.PLAYER_SPAWN.x;
          player.y = Maps.PLAYER_SPAWN.y;
        }
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  cutsceneOverlay.addEventListener("click", (e) => {
    if (e.target.id === "btnSkipCutscene") return;
    if (mode === "intro") advanceIntro();
    else if (mode === "hidden_intro") advanceHiddenIntro();
  });

  // 대화창을 직접 터치/클릭해도 다음 대사로 진행! (모바일 쾌적 조작)
  dialogueBox.addEventListener("click", () => {
    Audio.unlock();
    if (dialogue.active) advanceDialogue();
  });

  // ★ 모바일 가상 터치 컨트롤러 (8방향 조이스틱 + 공격/대화·지도·복귀 버튼 + 리듬게임 즉각 탭!)
  if (btnToggleTouch && mobileControls) {
    btnToggleTouch.addEventListener("click", () => {
      Audio.unlock();
      const isVisible = window.getComputedStyle(mobileControls).display !== "none";
      if (isVisible) {
        mobileControls.classList.remove("force-show");
        mobileControls.classList.add("force-hide");
      } else {
        mobileControls.classList.remove("force-hide");
        mobileControls.classList.add("force-show");
      }
    });
  }

  if (touchStickZone && touchStickKnob) {
    const maxRadius = 38;
    const updateStickFromEvent = (e) => {
      const rect = touchStickZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rawX = e.clientX - cx;
      const rawY = e.clientY - cy;
      const dist = Math.hypot(rawX, rawY);
      const clamped = Math.min(maxRadius, dist);
      const ang = Math.atan2(rawY, rawX);
      const kx = dist > 2 ? Math.cos(ang) * clamped : 0;
      const ky = dist > 2 ? Math.sin(ang) * clamped : 0;
      touchStickKnob.style.transform = `translate(${kx}px, ${ky}px)`;
      touchMove.dx = clamped > 7 ? Math.cos(ang) : 0;
      touchMove.dy = clamped > 7 ? Math.sin(ang) : 0;
    };

    const resetStick = () => {
      touchMove.active = false;
      touchMove.dx = 0;
      touchMove.dy = 0;
      touchMove.pointerId = null;
      touchStickKnob.style.transform = "translate(0px, 0px)";
    };

    touchStickZone.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      Audio.unlock();
      touchMove.active = true;
      touchMove.pointerId = e.pointerId;
      if (touchStickZone.setPointerCapture) {
        try { touchStickZone.setPointerCapture(e.pointerId); } catch (_) {}
      }
      updateStickFromEvent(e);
    });
    touchStickZone.addEventListener("pointermove", (e) => {
      if (!touchMove.active || e.pointerId !== touchMove.pointerId) return;
      e.preventDefault();
      updateStickFromEvent(e);
    });
    touchStickZone.addEventListener("pointerup", (e) => {
      if (e.pointerId === touchMove.pointerId) resetStick();
    });
    touchStickZone.addEventListener("pointercancel", resetStick);
  }

  if (btnTouchAction) {
    btnTouchAction.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      Audio.unlock();
      btnTouchAction.classList.add("pressed");
      if (mode === "intro") advanceIntro();
      else if (mode === "hidden_intro") advanceHiddenIntro();
      else if (mode === "ending") {
        const data = ENDINGS[endingState.type];
        if (endingState.lineIndex < data.lines.length - 1) {
          endingState.lineIndex += 1;
          renderEndingCard();
        }
      } else if (mode === "island" || mode === "base" || mode === "boss") {
        handlePlayAction();
      }
    });
    const releaseAction = () => btnTouchAction.classList.remove("pressed");
    btnTouchAction.addEventListener("pointerup", releaseAction);
    btnTouchAction.addEventListener("pointercancel", releaseAction);
    btnTouchAction.addEventListener("pointerleave", releaseAction);
  }

  if (btnTouchMap) {
    btnTouchMap.addEventListener("click", () => {
      Audio.unlock();
      showMinimap = !showMinimap;
    });
  }

  if (btnTouchReset) {
    btnTouchReset.addEventListener("click", () => {
      Audio.unlock();
      if (dialogue.active || quizState.active) return;
      if (mode === "base") {
        player.x = Maps.BASE_SPAWN.x;
        player.y = Maps.BASE_SPAWN.y;
      } else if (mode === "island") {
        player.x = Maps.PLAYER_SPAWN.x;
        player.y = Maps.PLAYER_SPAWN.y;
      }
    });
  }

  // 리듬게임 캔버스 직접 좌/우 터치 지원 (스마트폰에서 엄청 편함!)
  canvas.addEventListener("pointerdown", (e) => {
    Audio.unlock();
    if (mode === "rhythm" && rhythmState.active) {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      handleRhythmInput(relX < rect.width / 2 ? "L" : "R");
    }
  });

  // ★ 전체화면 전환 버튼 & 상태 동기화 (F11 키로 전체화면 취소 지원!)
  function syncFullscreenButton() {
    if (!btnFullscreen) return;
    btnFullscreen.textContent = document.fullscreenElement ? "🗗 전체화면 종료 (F11)" : "🖥️ 전체화면";
  }
  if (btnFullscreen && gameShell) {
    btnFullscreen.addEventListener("click", () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (gameShell.requestFullscreen) {
        gameShell.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", syncFullscreenButton);
  }

  // 사운드 음소거 토글
  btnMute.addEventListener("click", () => {
    Audio.unlock();
    const isMuted = Audio.toggleMute();
    btnMute.textContent = isMuted ? "🔇 소리 OFF" : "🔊 소리 ON";
  });

  // 퀴즈 버튼
  document.getElementById("btnQuizSubmit").addEventListener("click", () => checkQuizAnswer(quizInput.value));
  document.getElementById("btnQuizHint").addEventListener("click", () => {
    if (!quizState.current) return;
    quizFeedback.textContent = `💡 힌트: ${quizState.current.hint}`;
    quizFeedback.className = "quiz-feedback hint";
  });
  document.getElementById("btnQuizRefresh").addEventListener("click", () => loadNewQuizProblem());
  document.getElementById("btnQuizCancel").addEventListener("click", () => closeMathQuiz());

  // 운명의 선택 버튼 (대장인어 처리 vs 평화협정)
  document.getElementById("btnChooseDefeat").addEventListener("click", () => {
    bossChoiceModal.classList.add("hidden");
    bossState.choiceOpened = false;
    Audio.playSfx("hit");
    spawnParticles(bossState.x, bossState.y, "#ff5c70", 30, 5.0);
    openDialogue(
      "결투의 마침표",
      [
        "토끼는 돌창을 힘차게 내질러 대장인어를 먼 심해 너머로 완전히 몰아냈다!",
        "「으아악— 기억해 두겠다냥!!」 …이렇게 인어들의 섬 습격은 완전히 막을 내렸다!",
      ],
      sprites.rabbit.suit_spear.down[0],
      () => startEnding("defeat")
    );
  });

  document.getElementById("btnChoosePeace").addEventListener("click", () => {
    bossChoiceModal.classList.add("hidden");
    bossState.choiceOpened = false;

    const completePeace = () => {
      Audio.playSfx("fanfare");
      openDialogue(
        "대장인어 (감동의 미소)",
        [
          player.hasLetter
            ? "어라…?! 이 [평화의 꽃잎 편지]… 원주민들은 채식만 해서 인어고기를 먹은 적이 없다고 적혀 있다냥?!"
            : "그랬구나… 원주민들은 정말 인어고기를 먹지 않았고, 우리와 싸우고 싶지도 않았다는 거냥?!",
          "우리가 크게 오해했다냥…! 미안하다냥, 토끼야! 이제부터 섬과 바다는 영원한 친구로 지내자냥! (ω)",
        ],
        sprites.bossPortrait.happy,
        () => startEnding("peace")
      );
    };

    if (player.hasLetter) {
      completePeace();
    } else {
      openMathQuiz("평화협정 진심의 암산 암호", "letter", () => completePeace());
    }
  });

  // 엔딩 버튼
  btnEndingNext.addEventListener("click", () => {
    const data = ENDINGS[endingState.type];
    if (endingState.lineIndex < data.lines.length - 1) {
      endingState.lineIndex += 1;
      Audio.playSfx("talk");
      renderEndingCard();
    }
  });
  btnEndingReplayBoss.addEventListener("click", () => enterBossArena(false, bossState.bossKind));
  btnEndingRestart.addEventListener("click", () => {
    resetAllState();
    startIntro();
  });

  // 메인/하단 편의 버튼
  document.getElementById("btnStartGame").addEventListener("click", () => {
    resetAllState();
    startIntro();
  });
  document.getElementById("btnSkipIntro").addEventListener("click", () => {
    resetAllState();
    enterIsland(true);
  });
  document.getElementById("btnSkipCutscene").addEventListener("click", () => {
    if (mode === "hidden_intro") enterBossArena(true, "immortal");
    else enterIsland(true);
  });
  document.getElementById("btnToggleMinimap").addEventListener("click", () => { showMinimap = !showMinimap; });
  document.getElementById("btnReplayIntro").addEventListener("click", () => startIntro());
  // 바다 잠수 10초 리듬게임 버튼 바인딩 (모바일 지연 없는 pointerdown 즉시 반응!)
  document.getElementById("btnRhythmLeft").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    Audio.unlock();
    handleRhythmInput("L");
  });
  document.getElementById("btnRhythmRight").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    Audio.unlock();
    handleRhythmInput("R");
  });
  document.getElementById("btnRetryRhythm").addEventListener("click", () => startDiveRhythm());
  document.getElementById("btnCancelRhythm").addEventListener("click", () => {
    rhythmFailOverlay.classList.add("hidden");
    player.x = Maps.DIVE_POINT.tx * TILE_SIZE;
    player.y = (Maps.DIVE_POINT.ty - 1.5) * TILE_SIZE;
    mode = "island";
    Audio.playBgm("island");
    updateHud();
  });
  document.getElementById("btnTestRhythm").addEventListener("click", () => startDiveRhythm());

  document.getElementById("btnWarpBase").addEventListener("click", () => {
    resetBaseState();
    enterUnderwaterBase(true);
  });
  document.getElementById("btnWarpBoss").addEventListener("click", () => enterBossArena(true, "normal"));
  const btnTestHidden = document.getElementById("btnTestHidden");
  if (btnTestHidden) {
    btnTestHidden.addEventListener("click", () => {
      player.hasSpear = true;
      player.hasSuit = true;
      ally.joined = true;
      enterBossArena(true, "prime");
    });
  }
  document.getElementById("btnRespawn").addEventListener("click", () => {
    gameOverOverlay.classList.add("hidden");
    player.hp = player.maxHp;
    player.invulnTimer = 45;
    if (lastPlayMode === "boss") {
      enterBossArena(false, bossState.bossKind);
    } else if (lastPlayMode === "base") {
      // ★ 인어기지(base)에서 죽으면 섬이 아니라 인어기지 입구에서 바로 부활! (물고기 리듬 실패 시에만 섬으로!)
      player.x = Maps.BASE_SPAWN.x;
      player.y = Maps.BASE_SPAWN.y;
      baseState.bullets = [];
      if (ally.joined) {
        ally.x = player.x - 42;
        ally.y = player.y;
        ally.fainted = false;
      }
      camera.x = 0;
      camera.y = Maps.BASE_GRID.length * TILE_SIZE - canvas.height;
      mode = "base";
      Audio.playBgm("base");
    } else {
      player.x = Maps.PLAYER_SPAWN.x;
      player.y = Maps.PLAYER_SPAWN.y;
      if (ally.joined) {
        ally.x = player.x - 52;
        ally.y = player.y;
        ally.fainted = false;
      }
      mode = "island";
      Audio.playBgm("island");
    }
    updateHud();
  });

  function loop() {
    update();
    render();
    requestAnimationFrame(loop);
  }

  buildSpriteGallery();
  window.PixelSprites.loadExternalSpriteSheets(sprites, () => {
    // 대표님 스프라이트 시트(assets/sprites/*.png) 로드 완료 시 하단 도감도 즉시 최신화!
    buildSpriteGallery();
  });
  updateHud();
  loop();
})();
