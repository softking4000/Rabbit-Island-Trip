/**
 * ============================================================================
 * js/audio.js - Web Audio API 기반 64비트 감성 레트로 BGM & 효과음 엔진
 * ============================================================================
 * 별도의 mp3/wav 파일 없이 브라우저 내장 Web Audio API로
 * 귀여운 레트로 RPG 배경음악(섬 / 심해 / 보스전 / 엔딩)과 효과음을 실시간 합성합니다.
 */

(function (global) {
  let audioCtx = null;
  let muted = false;
  let currentTrack = null;
  let bgmTimer = null;
  let stepIdx = 0;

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
      vol: 0.08,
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
      vol: 0.09,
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
      vol: 0.055,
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
      vol: 0.085,
      notes: [
        "C5", "E5", "G5", "C6", "B5", "A5", "G5", null,
        "F5", "A5", "G5", "E5", "D5", "F5", "E5", null,
        "C5", "D5", "E5", "G5", "A5", "G5", "E5", "D5",
        "C5", "E5", "G5", "C6", null, null, null, null,
      ],
    },
  };

  /** 사용자의 첫 클릭/키 입력 시 AudioContext 활성화 */
  function ensureContext() {
    if (!audioCtx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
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
      playTone(540, 0.045, "triangle", 0.06, 620);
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
    toggleMute,
    isMuted,
  };
})(window);
