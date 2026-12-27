/**
 * ============================================================================
 * js/story.js - 전체 스토리 (인트로 · 챕터 1~3 · 히든루트 「가짜 편지와 진실」 · 엔딩 3종)
 * ============================================================================
 */

(function (global) {
  const INTRO_SCENES = [
    {
      id: "peaceful_island",
      badge: "PROLOGUE · 1 / 4  평화로운 남쪽 섬",
      text: "어느 화창한 날, 귀여운 토끼는 휴가를 맞아 푸른 바다 위의 작은 섬에 놀러 왔어요. 그곳에는 머리 위에 나뭇잎이 달린 다정한 원주민들이 평화롭게 살고 있었지요.",
    },
    {
      id: "mermaid_meat_incident",
      badge: "PROLOGUE · 2 / 4  금기된 사건",
      text: "그런데 그날 밤… 정체불명의 누군가가 금기된 「인어고기」를 몰래 먹어버리는 끔찍한 사건이 벌어지고 말았어요!",
    },
    {
      id: "mermaid_invasion",
      badge: "PROLOGUE · 3 / 4  화난 인어들의 습격",
      text: "이 소식을 들은 바닷속 인어들은 잔뜩 화가 났어요! 결국 소수의 인어들이 바다에서 기어 올라와 원주민 마을을 공격하기 시작했답니다!",
    },
    {
      id: "rabbit_resolve",
      badge: "PROLOGUE · 4 / 4  토끼의 결심",
      text: "원주민들을 구하기 위해 토끼는 결심했어요. 「섬 곳곳에 숨겨진 암호 상자의 암산 퀴즈를 풀어 돌창과 잠수복을 찾고, 바닷속 숨겨진 인어기지로 내려가 대장인어를 만나자!」",
    },
  ];

  // ★ 히든 루트: 전성기 대장인어(HP 100) 격파 후 재생되는 「가짜 편지와 진실」 3장면 인트로!
  const HIDDEN_INTRO_SCENES = [
    {
      id: "fake_letter_reveal",
      badge: "HIDDEN TRUTH · 1 / 3  가짜 편지와 진실",
      text: "전성기의 힘까지 쏟아부은 대장인어가 울먹이며 외쳤다! 「그날 밤 우리 동료 인어를 먹어치운 진짜 범인… 바로 네가 데려온 그 원주민이다냥!! 그 평화편지는 나를 없애기 위한 가짜였다냥!!」",
    },
    {
      id: "immortal_awakening",
      badge: "HIDDEN TRUTH · 2 / 3  인어고기를 먹은 진짜 정체",
      text: "어둠의 보라빛 기운과 함께 동료 원주민이 본모습을 드러냈다!! 「후후후… 결국 들켜버렸군! 인어고기를 먹고 영원한 생명을 손에 넣은 나 『영생의 원주민』을 막을 자는 없다!!」",
    },
    {
      id: "final_hidden_battle",
      badge: "HIDDEN TRUTH · 3 / 3  최후의 결전",
      text: "진실을 알게 된 토끼는 돌창을 고쳐 잡았다! 「원주민들과 인어들을 속인 용서 못 할 흑막… 『영생의 원주민』(체력 200)을 지금 여기서 막아내겠어!!」",
    },
  ];

  // 멀티 엔딩 3종 (결투 승리 A / 평화협정 B / 히든 진실 엔딩 C!)
  const ENDINGS = {
    defeat: {
      id: "defeat",
      badge: "ENDING A · 바다의 수호자 (결투 승리)",
      title: "⚔️ 바다의 수호자 토끼!",
      lines: [
        "토끼는 돌창으로 최후의 일격을 날려 대장인어를 먼 심해 너머로 완전히 몰아냈다!",
        "대장인어가 물러나자 해변을 공격하던 화난 인어들도 모두 바다 깊숙이 돌아갔다.",
        "평화의 섬 원주민들은 나뭇잎을 흔들며 토끼를 영웅으로 환영했고, 섬에는 다시 평화가 찾아왔다!",
      ],
      tip: "💡 히든 힌트: 동료 원주민이 대장인어에게 마지막 일격을 가하면 숨겨진 진실이 밝혀집니다!",
    },
    peace: {
      id: "peace",
      badge: "TRUE ENDING B · 섬과 바다의 평화협정 🤝",
      title: "🌈 섬과 바다의 평화협정!",
      lines: [
        "토끼는 돌창을 내려놓고 원주민들이 인어고기를 먹지 않았다는 진심과 화해의 뜻을 전했다!",
        "오해가 풀린 대장인어는 붉은 홍채에 눈물을 글썽이며 「미안하다냥… 우리도 사실 싸우고 싶지 않았다냥!」하고 환하게 웃었다.",
        "그날 저녁, 평화의 섬 해변에서는 토끼와 원주민, 인어들, 그리고 대장인어가 함께 해초 주먹밥을 나누는 성대한 평화 파티가 열렸답니다!",
      ],
      tip: "💡 히든 힌트: 동료 원주민이 대장인어를 쓰러뜨리게 두면 「가짜 편지와 진실」 히든 루트가 열립니다!",
    },
    hidden: {
      id: "hidden",
      badge: "HIDDEN TRUE ENDING · 가짜 편지와 진실 👁️👑",
      title: "🏆 진실의 수호자 · 영생의 저주 해방!",
      lines: [
        "치열한 사투 끝에 토끼는 마침내 인어고기를 먹은 흑막 『영생의 원주민』을 쓰러뜨렸다!",
        "영생의 보석이 깨지자 섬과 바다를 뒤덮던 어둠의 오해가 모두 사라졌고, 대장인어는 토끼에게 진심으로 고마워하며 눈물을 닦았다.",
        "가짜 편지의 진실이 모두 밝혀진 뒤, 원주민 마을과 인어들은 진짜 평화협정을 맺고 토끼와 함께 영원히 행복한 나날을 보냈답니다!",
      ],
      tip: "👑 대단합니다! 숨겨진 최종보스 「영생의 원주민(HP 200)」까지 격파하고 완전 진엔딩을 달성했어요!",
    },
  };

  function getCurrentQuestText(mode, state, baseState, bossState) {
    if (mode === "title") {
      return "타이틀 화면에서 [모험 시작] 버튼을 눌러 스토리를 시작하세요!";
    }
    if (mode === "intro") {
      return "인트로 스토리 감상 중… ([Space / Enter / 클릭]으로 다음 장면)";
    }
    if (mode === "hidden_intro") {
      return "👁️ 히든 스토리 「가짜 편지와 진실」 감상 중… ([Space / Enter / 클릭]으로 다음 장면)";
    }
    if (mode === "diving" || mode === "rhythm") {
      return "🐟 10초 심해 물고기 맞추기! [← / →] 키로 물고기를 맞추세요! (5번 실패 시 섬으로 귀환)";
    }
    if (mode === "boss") {
      if (bossState && bossState.bossKind === "immortal") {
        const dmgTxt = bossState.phase >= 2 ? "피격 1 강화!" : "피격 0.5!";
        return `👁️ 히든 최종보스 [영생의 원주민 (HP 200)]과 결전 중! (3분 30초 제한 · ${dmgTxt})`;
      }
      if (bossState && bossState.bossKind === "prime") {
        return "🔥 [가짜 편지와 진실] 전성기 대장인어(HP 100)와 진검승부! (3분 30초 제한)";
      }
      if (bossState && bossState.defeated) {
        return "👑 대장인어에게 승리했다! 처리할지, 평화협정을 맺을지 운명의 선택을 내리세요!";
      }
      return "⚔️ 대장인어(HP 60)와 결투 중! (3분 30초 제한 · 동료가 막타를 치면 히든루트 발동!)";
    }
    if (mode === "ending") {
      return "🎉 모험 완료! 클리어 타임과 엔딩을 감상하세요!";
    }

    if (mode === "base") {
      const pressed = baseState ? baseState.switches.filter((s) => s.pressed).length : 0;
      if (!baseState || !baseState.gateOpen) {
        if (pressed < 2) {
          return `🌊 심해 미로에서 반짝이는 비밀 산호 뒤에 숨겨진 버튼 2개를 찾으세요! (현재 ${pressed} / 2)`;
        }
        return "🔓 숨겨진 버튼 2개 완료! 중앙 [고대 수문] 앞으로 가서 [Space]로 암산 암호를 풀어 수문을 여세요!";
      }
      return "👑 고대 수문이 열렸다! 붉게 빛나는 [대장인어 알현실 포털]로 들어가 대장인어를 만나세요!";
    }

    if (!state.hasSpear && !state.hasSuit) {
      return "① 원주민들과 대화하고, 비밀 덤불 뒤에 숨겨진 [돌창]·[잠수복]·[평화편지] 상자를 찾으세요!";
    }
    if (state.hasSpear && !state.hasSuit) {
      return "② 돌창 획득! 이제 [남서쪽 암초 해안] 비밀 덤불 뒤의 [검은 잠수복 상자]를 찾으세요!";
    }
    if (!state.hasSpear && state.hasSuit) {
      return "② 잠수복 획득! 이제 [동쪽 밀림] 비밀 덤불 뒤의 [돌창 상자]를 찾으세요!";
    }
    return "③ 돌창 & 잠수복 모두 획득! [남쪽 나무 부두 끝]에서 [Space]로 심해 물고기 리듬 잠수!";
  }

  function getZoneName(mode, x, y, tileSize, bossKind = "normal") {
    if (mode === "rhythm" || mode === "diving") return "🐟 심해 물고기 맞추기";
    if (mode === "hidden_intro") return "👁️ 가짜 편지와 진실";
    if (mode === "boss") {
      if (bossKind === "immortal") return "👁️ 영생의 제단 (히든 최종전)";
      if (bossKind === "prime") return "🔥 전성기 대장인어의 알현실";
      return "👑 대장인어의 알현실";
    }
    if (mode === "ending") return "🌈 피날레";
    if (mode === "base") {
      const tx = x / tileSize;
      const ty = y / tileSize;
      if (ty <= 6.2 && tx >= 13 && tx <= 21) return "👑 대장인어 알현실 입구";
      if (tx >= 10 && tx <= 24) return "🏛️ 숨겨진 인어기지 중앙";
      return "🌊 확장 심해 미로";
    }
    const tx = x / tileSize;
    const ty = y / tileSize;
    if (ty >= 30) return "⚓ 남쪽 긴 나무 부두";
    if (ty >= 23.5) return "🏖️ 남쪽 광활한 해변";
    if (tx >= 40 && ty <= 8.5) return "⛰️ 북동쪽 용감한 원주민 언덕";
    if (tx >= 23) return "🌴 동쪽 야자수 밀림 미궁";
    if (ty <= 7.5 && tx <= 20) return "🌸 북서쪽 신목 꽃밭";
    return "🏘️ 원주민 마을 광장";
  }

  global.GameStory = {
    INTRO_SCENES,
    HIDDEN_INTRO_SCENES,
    ENDINGS,
    getCurrentQuestText,
    getZoneName,
  };
})(window);
