/**
 * ============================================================================
 * js/audio.js - Web Audio API 기반 64비트 감성 레트로 BGM · 효과음 · 캐릭터 음성(TTS) 엔진
 * ============================================================================
 * 1) 별도의 mp3/wav 파일 없이 Web Audio API로 레트로 BGM(섬/심해/보스전/엔딩)과 효과음을 실시간 합성합니다.
 * 2) NPC와 캐릭터들이 대사를 칠 때 브라우저 내장 한국어 음성(Web Speech API)과
 *    캐릭터별 64비트 보이스 블립(음높이 차별화)을 함께 재생해 생생한 RPG 대사를 구현합니다.
 */

(function (global) {
  let audioCtx = null;
  let muted = false;
  let currentTrack = null;
  let bgmTimer = null;
  let stepIdx = 0;
  let cachedKoVoice = null;

  // 음계 주파수 표 (Hz)
  const NOTE = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
    C6: 1046.5,
    G3: 196.0, A3: 220.0, B3: 246.94, E3: 164.81, F3: 174.61, D3: 146.83, C3: 130.81,
  };

  // 상황별 레트로 BGM 멜로디 패턴
  const TRACKS = {
    island: {
      tempoMs: 210,
      wave: "triangle",
      vol: 0.065,
      notes: [
        "C5", "E5", "G5", "E5", "A5", "G5", "E5", null,
        "F5", "A5", "G5", "E5", "D5", "E5", "C5", null,
        "G4", "C5", "E5", "G5", "F5", "E5", "D5", "E5",
        "C5", "G4", "A4", "B4", "C5", null, null, null,
      ],
    },
    base: {
      tempoMs: 250,
      wave: "sine",
      vol: 0.075,
      notes: [
        "E4", "G4", "B4", "E5", "D5", "B4", "G4", null,
        "C4", "E4", "G4", "C5", "B4", "G4", "E4", null,
        "A3", "C4", "E4", "A4", "G4", "E4", "D4", "B3",
        "E4", "G4", "B4", "G4", "E4", null, null, null,
      ],
    },
    boss: {
      tempoMs: 145,
      wave: "square",
      vol: 0.045,
      notes: [
        "E5", "E5", null, "E5", "G5", "F5", "E5", "D5",
        "C5", "D5", "E5", "C5", "B4", "A4", "B4", null,
        "A4", "C5", "E5", "A5", "G5", "F5", "E5", "D5",
        "E5", "B4", "C5", "D5", "E5", null, "G5", null,
      ],
    },
    ending: {
      tempoMs: 240,
      wave: "triangle",
      vol: 0.07,
      notes: [
        "C5", "E5", "G5", "C6", "B5", "A5", "G5", null,
        "F5", "A5", "G5", "E5", "D5", "F5", "E5", null,
        "C5", "D5", "E5", "G5", "A5", "G5", "E5", "D5",
        "C5", "E5", "G5", "C6", null, null, null, null,
      ],
    },
  };

  /** 브라우저에서 사용 가능한 한국어(ko-KR) TTS 음성 탐색 */
  function loadKoreanVoice() {
    if (!global.speechSynthesis) return null;
    const voices = global.speechSynthesis.getVoices() || [];
    if (!voices.length) return cachedKoVoice;
    // 자연스러운 한국어 음성 우선 선택
    cachedKoVoice =
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ko") && /google|heami|sunhi|yuna|sora/i.test(v.name)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ko")) ||
      null;
    return cachedKoVoice;
  }

  if (global.speechSynthesis && typeof global.speechSynthesis.addEventListener === "function") {
    global.speechSynthesis.addEventListener("voiceschanged", loadKoreanVoice);
    loadKoreanVoice();
  }

  /** 사용자의 첫 클릭/터치/키 입력 시 AudioContext 활성화 */
  function ensureContext() {
    if (!audioCtx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    loadKoreanVoice();
    return audioCtx;
  }

  /** 단일 음 재생 */
  function playTone(freq, duration = 0.12, wave = "triangle", volume = 0.1, endFreq = null) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** 화자 이름에 따라 캐릭터별 개성 있는 목소리 프로필(음높이·속도·레트로 음색) 반환 */
  function getVoiceProfile(speakerName = "") {
    const s = String(speakerName);
    if (s.includes("영생")) {
      return { pitch: 0.72, rate: 0.94, blipFreq: 210, wave: "sawtooth" };
    }
    if (s.includes("대장인어") || s.includes("전성기")) {
      return { pitch: 1.32, rate: 1.14, blipFreq: 560, wave: "triangle" };
    }
    if (s.includes("토끼")) {
      return { pitch: 1.5, rate: 1.15, blipFreq: 690, wave: "triangle" };
    }
    if (s.includes("원주민") || s.includes("촌장") || s.includes("동료")) {
      return { pitch: 1.18, rate: 1.08, blipFreq: 455, wave: "sine" };
    }
    if (s.includes("인어")) {
      return { pitch: 1.38, rate: 1.12, blipFreq: 610, wave: "sine" };
    }
    return { pitch: 1.05, rate: 1.08, blipFreq: 495, wave: "triangle" };
  }

  /** TTS로 읽을 때 부자연스러운 이모지·특수기호를 깔끔하게 정제 */
  function sanitizeSpeechText(rawText) {
    return String(rawText || "")
      .replace(/\(ω\)/g, "")
      .replace(/\[([^\]]+)\]/g, "$1")
      .replace(/「|」|『|』|【|】/g, " ")
      // 이모지·기호 문자 제거 (한글·영문·숫자·기본 문장부호만 유지)
      .replace(/[^\uAC00-\uD7A3\u3131-\u318Ea-zA-Z0-9\s.,?!~%+\-:/]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /** 캐릭터 말 시작 시 귀여운 64비트 레트로 보이스 블립 3음절 재생 */
  function playVoiceBlip(speakerName) {
    if (muted) return;
    const prof = getVoiceProfile(speakerName);
    const ratios = [1.0, 1.16, 1.06];
    ratios.forEach((r, idx) => {
      setTimeout(() => {
        if (!muted) {
          playTone(prof.blipFreq * r, 0.055, prof.wave, 0.045, prof.blipFreq * r * 1.05);
        }
      }, idx * 55);
    });
  }

  /** 진행 중인 캐릭터 음성 즉시 정지 */
  function stopVoice() {
    if (global.speechSynthesis) {
      try {
        global.speechSynthesis.cancel();
      } catch (e) {
        // 일부 모바일 웹뷰 예외 무시
      }
    }
  }

  /** NPC·캐릭터 대사를 한국어 음성(TTS) + 레트로 보이스 블립으로 재생! */
  function speakDialogue(speakerName, text) {
    if (muted) return;
    stopVoice();
    playVoiceBlip(speakerName);

    if (!global.speechSynthesis || typeof global.SpeechSynthesisUtterance !== "function") {
      return;
    }

    const clean = sanitizeSpeechText(text);
    if (!clean) return;

    try {
      const prof = getVoiceProfile(speakerName);
      const utter = new global.SpeechSynthesisUtterance(clean);
      utter.lang = "ko-KR";
      utter.pitch = prof.pitch;
      utter.rate = prof.rate;
      utter.volume = 0.95;
      const koVoice = loadKoreanVoice();
      if (koVoice) utter.voice = koVoice;
      global.speechSynthesis.speak(utter);
    } catch (e) {
      // TTS 미지원 환경에서도 보이스 블립으로 안전하게 동작
    }
  }

  /** 효과음 모음 */
  function playSfx(name) {
    if (muted) return;
    if (name === "spear") {
      playTone(440, 0.09, "triangle", 0.11, 210);
    } else if (name === "hit") {
      playTone(220, 0.11, "square", 0.09, 95);
    } else if (name === "hurt") {
      playTone(180, 0.18, "sawtooth", 0.09, 75);
    } else if (name === "talk") {
      playTone(540, 0.045, "triangle", 0.05, 620);
    } else if (name === "switch") {
      playTone(523.25, 0.08, "square", 0.08);
      setTimeout(() => playTone(783.99, 0.14, "square", 0.08), 80);
    } else if (name === "splash") {
      playTone(320, 0.28, "sine", 0.12, 110);
      setTimeout(() => playTone(480, 0.22, "sine", 0.08, 190), 90);
    } else if (name === "correct" || name === "fanfare") {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => setTimeout(() => playTone(n, 0.16, "triangle", 0.11), i * 85));
    } else if (name === "wrong") {
      playTone(210, 0.12, "sawtooth", 0.08);
      setTimeout(() => playTone(160, 0.2, "sawtooth", 0.08), 110);
    } else if (name === "victory") {
      const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
      notes.forEach((n, i) => setTimeout(() => playTone(n, 0.22, "triangle", 0.12), i * 110));
    }
  }

  /** BGM 트랙 전환 */
  function playBgm(trackName) {
    if (currentTrack === trackName && bgmTimer) return;
    stopBgm();
    const track = TRACKS[trackName];
    if (!track) return;

    currentTrack = trackName;
    stepIdx = 0;

    bgmTimer = setInterval(() => {
      if (muted || !audioCtx || audioCtx.state !== "running") return;
      const n = track.notes[stepIdx % track.notes.length];
      stepIdx += 1;
      if (n && NOTE[n]) {
        playTone(NOTE[n], (track.tempoMs / 1000) * 0.85, track.wave, track.vol);
      }
    }, track.tempoMs);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    currentTrack = null;
  }

  function toggleMute() {
    muted = !muted;
    if (muted) stopVoice();
    return muted;
  }

  function isMuted() {
    return muted;
  }

  global.RetroAudio = {
    unlock: ensureContext,
    playSfx,
    playBgm,
    stopBgm,
    speakDialogue,
    stopVoice,
    toggleMute,
    isMuted,
  };
})(window);
