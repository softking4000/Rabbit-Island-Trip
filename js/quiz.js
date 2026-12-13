/**
 * ============================================================================
 * js/quiz.js - 초등 3~6학년 암산 암호 퀴즈 생성기
 * ============================================================================
 * 돌창 상자, 검은 잠수복 상자, 숨겨진 평화편지, 인어기지 고대 수문을 열 때
 * 초등 3~6학년 수준에서 즐겁게 암산할 수 있는 수학 암호 문제를 출제합니다.
 *
 * [출제 유형]
 * - 두 자리 × 한 자리 곱셈 암산 (예: 14 × 6, 25 × 4, 18 × 5)
 * - 세 자리 덧셈·뺄셈 암산 (예: 145 + 68, 230 - 75)
 * - 깔끔하게 나누어떨어지는 나눗셈 (예: 96 ÷ 4, 108 ÷ 9)
 * - 괄호/사칙 혼합 계산 (예: (12 + 8) × 4, 9 × 8 + 18)
 */

(function (global) {
  /** 정수 [min, max] 범위 난수 생성 */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /** 배열 셔플 (피셔-예이츠) */
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /** 정답과 비슷한 매력적인 오답 보기 3개 만들기 (총 4지선다) */
  function makeChoices(answer) {
    const set = new Set([answer]);
    const offsets = [-12, -10, -8, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 8, 10, 12];
    const shuffled = shuffle(offsets);
    for (const off of shuffled) {
      if (set.size >= 4) break;
      const cand = answer + off;
      if (cand > 0) set.add(cand);
    }
    while (set.size < 4) {
      set.add(answer + set.size * 3);
    }
    return shuffle(Array.from(set));
  }

  /**
   * 난이도/유형별 암산 문제 1개 생성
   * @param {"spear"|"suit"|"letter"|"gate"} topic
   */
  function generateQuiz(topic = "spear") {
    let question = "";
    let answer = 0;
    let hint = "";
    let gradeTag = "초등 3~4학년 암산";

    if (topic === "spear") {
      // 돌창 암호: 두 자리 × 한 자리 곱셈 암산 또는 깔끔한 덧셈·뺄셈
      const type = randInt(0, 1);
      if (type === 0) {
        const a = randInt(12, 29);
        const b = randInt(3, 7);
        answer = a * b;
        const tens = Math.floor(a / 10) * 10;
        const ones = a % 10;
        question = `${a} × ${b} = ?`;
        hint = `(${tens} × ${b}) + (${ones} × ${b}) = ${tens * b} + ${ones * b} 로 나눠서 계산해 보세요!`;
        gradeTag = "초등 3~4학년 곱셈 암산";
      } else {
        const a = randInt(120, 260);
        const b = randInt(35, 85);
        answer = a + b;
        question = `${a} + ${b} = ?`;
        hint = `십의 자리끼리(${Math.floor((a % 100) / 10) * 10} + ${Math.floor(b / 10) * 10})와 일의 자리끼리(${a % 10} + ${b % 10}) 따로 더해 보세요!`;
        gradeTag = "초등 3학년 덧셈 암산";
      }
    } else if (topic === "suit") {
      // 잠수복 암호: 깔끔한 나눗셈 또는 세 자리 뺄셈 암산
      const type = randInt(0, 1);
      if (type === 0) {
        const divisor = randInt(4, 9);
        const quotient = randInt(11, 24);
        const dividend = divisor * quotient;
        answer = quotient;
        question = `${dividend} ÷ ${divisor} = ?`;
        hint = `${divisor} × 10 = ${divisor * 10} 을 먼저 빼고 남은 수(${dividend - divisor * 10})를 ${divisor}로 나눠 보세요!`;
        gradeTag = "초등 4학년 나눗셈 암산";
      } else {
        const a = randInt(210, 420);
        const b = randInt(45, 95);
        answer = a - b;
        question = `${a} - ${b} = ?`;
        hint = `${a}에서 먼저 ${Math.floor(b / 10) * 10}을 빼고, 남은 ${b % 10}을 한 번 더 빼 보세요!`;
        gradeTag = "초등 3~4학년 뺄셈 암산";
      }
    } else if (topic === "letter") {
      // 평화편지 암호: 묶어서 곱하기 / 간단한 혼합 계산
      const a = randInt(11, 19);
      const b = randInt(6, 14);
      const c = randInt(3, 6);
      answer = (a + b) * c;
      question = `(${a} + ${b}) × ${c} = ?`;
      hint = `괄호 안 ${a} + ${b} = ${a + b} 을 먼저 구한 다음 ${c}를 곱해 보세요!`;
      gradeTag = "초등 5학년 혼합 계산 암산";
    } else {
      // 인어기지 고대 수문 암호: 초등 5~6학년 암산 혼합 계산
      const type = randInt(0, 1);
      if (type === 0) {
        const a = randInt(6, 12);
        const b = randInt(6, 9);
        const c = randInt(15, 45);
        answer = a * b + c;
        question = `${a} × ${b} + ${c} = ?`;
        hint = `곱셈(${a} × ${b} = ${a * b})을 먼저 계산한 뒤 ${c}를 더해 보세요!`;
        gradeTag = "초등 5~6학년 혼합 계산";
      } else {
        const b = randInt(4, 8);
        const q = randInt(12, 18);
        const a = b * q;
        const extra = randInt(10, 30);
        answer = q + extra;
        question = `${a} ÷ ${b} + ${extra} = ?`;
        hint = `나눗셈(${a} ÷ ${b})을 먼저 계산하고 ${extra}를 더해 보세요!`;
        gradeTag = "초등 5~6학년 혼합 계산";
      }
    }

    return {
      topic,
      gradeTag,
      question,
      answer,
      hint,
      choices: makeChoices(answer),
    };
  }

  global.MathQuiz = {
    generateQuiz,
  };
})(window);
