/**
 * ============================================================================
 * js/quiz.js - 초등 5~6학년 교육과정 암산 암호 퀴즈 생성기
 * ============================================================================
 * [출제 범위 — 초등 5~6학년 핵심 암산]
 * - 5학년: 자연수의 혼합 계산(괄호/곱셈·나눗셈 우선), 최대공약수(GCD)·최소공배수(LCM),
 *          삼각형·평행사변형 넓이 암산
 * - 6학년: 분수/소수 × 자연수, 비와 비율 · 백분율(%), 비례식(a:b = c:□),
 *          직육면체 부피, 비례배분·할인 가격 암산
 * - 모든 문제는 깔끔한 자연수 정답 + 5~6학년 맞춤 암산 힌트를 제공합니다!
 */

(function (global) {
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function makeChoices(answer) {
    const set = new Set([answer]);
    const offsets = [-15, -12, -10, -8, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15];
    for (const off of shuffle(offsets)) {
      if (set.size >= 4) break;
      const cand = answer + off;
      if (cand > 0) set.add(cand);
    }
    while (set.size < 4) set.add(answer + set.size * 3);
    return shuffle(Array.from(set));
  }

  /**
   * 초등 5~6학년 암산 문제 생성
   * @param {"spear"|"suit"|"letter"|"gate"} topic
   */
  function generateQuiz(topic = "spear") {
    let question = "";
    let answer = 0;
    let hint = "";
    let gradeTag = "초등 5~6학년 암산";

    if (topic === "spear") {
      // 5학년: 혼합 계산 OR 최대공약수·최소공배수
      const type = randInt(0, 2);
      if (type === 0) {
        const a = randInt(18, 34);
        const b = randInt(6, 14);
        const c = randInt(4, 8);
        const d = randInt(12, 35);
        answer = (a - b) * c + d;
        question = `(${a} - ${b}) × ${c} + ${d} = ?`;
        hint = `괄호 안 ${a} - ${b} = ${a - b}을 먼저 구하고, ${c}를 곱한 뒤 ${d}를 더하세요!`;
        gradeTag = "초등 5학년 · 혼합 계산";
      } else if (type === 1) {
        const pairs = [
          [18, 24, 6], [24, 36, 12], [28, 42, 14], [30, 45, 15],
          [16, 24, 8], [27, 36, 9], [32, 48, 16], [20, 35, 5],
        ];
        const [x, y, g] = pick(pairs);
        answer = g;
        question = `${x}와 ${y}의 최대공약수는?`;
        hint = `${x}와 ${y}를 동시에 나누어떨어지게 하는 가장 큰 공약수를 찾아보세요!`;
        gradeTag = "초등 5학년 · 약수와 배수";
      } else {
        const pairs = [
          [6, 8, 24], [8, 12, 24], [6, 9, 18], [9, 12, 36],
          [10, 15, 30], [12, 15, 60], [8, 10, 40], [12, 18, 36],
        ];
        const [x, y, lcm] = pick(pairs);
        answer = lcm;
        question = `${x}과(와) ${y}의 최소공배수는?`;
        hint = `큰 수 ${y}의 배수(${y}, ${y * 2}, ${y * 3}...) 중 ${x}으로 나누어떨어지는 가장 작은 수예요!`;
        gradeTag = "초등 5학년 · 약수와 배수";
      }
    } else if (topic === "suit") {
      // 5~6학년: 삼각형 넓이 / 직육면체 부피 / 분수·소수 곱셈
      const type = randInt(0, 2);
      if (type === 0) {
        const base = randInt(6, 14) * 2;
        const height = randInt(5, 13);
        answer = (base * height) / 2;
        question = `밑변 ${base}, 높이 ${height}인 삼각형 넓이는?`;
        hint = `삼각형 넓이 = (밑변 × 높이) ÷ 2! 먼저 ${base} ÷ 2 = ${base / 2}에 ${height}를 곱하면 쉬워요!`;
        gradeTag = "초등 5학년 · 다각형의 넓이";
      } else if (type === 1) {
        const w = randInt(4, 9);
        const l = randInt(3, 7);
        const h = randInt(4, 8);
        answer = w * l * h;
        question = `가로 ${w}, 세로 ${l}, 높이 ${h} 직육면체 부피는?`;
        hint = `직육면체 부피 = 가로 × 세로 × 높이! (${w} × ${l} = ${w * l}에 ${h}를 곱해 보세요!)`;
        gradeTag = "초등 6학년 · 직육면체 부피";
      } else {
        const sets = [
          ["2.5 × 12", 30, "2.5 × 4 = 10이므로 10 × 3 = 30!"],
          ["2.5 × 16", 40, "2.5 × 4 = 10이므로 10 × 4 = 40!"],
          ["1.5 × 14", 21, "14 + (14의 절반 7) = 21!"],
          ["1.5 × 18", 27, "18 + (18의 절반 9) = 27!"],
          ["48 × (3/4)", 36, "48 ÷ 4 = 12, 여기에 3을 곱하면 36!"],
          ["60 × (2/5)", 24, "60 ÷ 5 = 12, 여기에 2를 곱하면 24!"],
          ["56 × (3/8)", 21, "56 ÷ 8 = 7, 여기에 3을 곱하면 21!"],
          ["45 × (4/9)", 20, "45 ÷ 9 = 5, 여기에 4를 곱하면 20!"],
        ];
        const [expr, ans, h] = pick(sets);
        answer = ans;
        question = `${expr} = ?`;
        hint = h;
        gradeTag = "초등 5~6학년 · 분수·소수 곱셈";
      }
    } else if (topic === "letter") {
      // 6학년: 백분율(%) OR 비례식
      const type = randInt(0, 1);
      if (type === 0) {
        const sets = [
          [200, 35, 70], [200, 45, 90], [160, 25, 40], [240, 25, 60],
          [300, 15, 45], [150, 20, 30], [250, 20, 50], [400, 15, 60],
        ];
        const [base, pct, ans] = pick(sets);
        answer = ans;
        question = `${base}의 ${pct}%는 얼마인가요?`;
        hint = `${base} × (${pct} / 100)! 먼저 10%(${base / 10})를 기준으로 계산해 보세요!`;
        gradeTag = "초등 6학년 · 비와 비율(백분율)";
      } else {
        const a = randInt(2, 6);
        const b = randInt(3, 9);
        const k = randInt(3, 7);
        answer = b * k;
        question = `비례식  ${a} : ${b} = ${a * k} : □  (□=?)`;
        hint = `전항이 ${a}에서 ${a * k}로 ${k}배 커졌으니, 후항 ${b}에도 똑같이 ${k}를 곱하세요!`;
        gradeTag = "초등 6학년 · 비례식";
      }
    } else {
      // 고대 수문 최종 암호 — 초등 6학년 심화 암산 (할인 / 비례배분 / 복합 혼합)
      const type = randInt(0, 2);
      if (type === 0) {
        const sets = [
          [200, 20, 160], [300, 30, 210], [400, 25, 300],
          [500, 15, 425], [250, 20, 200], [600, 35, 390],
        ];
        const [price, disc, ans] = pick(sets);
        answer = ans;
        question = `${price}원의 ${disc}% 할인 가격은?`;
        hint = `할인 금액(${(price * disc) / 100}원)을 빼거나, ${price} × ${100 - disc}%를 계산해 보세요!`;
        gradeTag = "초등 6학년 · 백분율 활용";
      } else if (type === 1) {
        const sets = [
          [45, 2, 3, 27], [56, 3, 5, 35], [72, 4, 5, 40],
          [60, 2, 3, 36], [84, 3, 4, 48], [90, 2, 7, 70],
        ];
        const [total, r1, r2, ans] = pick(sets);
        answer = ans;
        question = `${total}을(를) ${r1}:${r2}로 나눌 때 큰 수는?`;
        hint = `전체 ${total}을 (${r1}+${r2}=${r1 + r2})조각으로 나눈 뒤(1조각=${total / (r1 + r2)}), 큰 비(${r2})를 곱하세요!`;
        gradeTag = "초등 6학년 · 비례배분";
      } else {
        const d = randInt(4, 8);
        const q = randInt(7, 13);
        const a = randInt(12, d * q - 8);
        const b = d * q - a;
        const m = randInt(4, 7);
        answer = q * m;
        question = `(${a} + ${b}) ÷ ${d} × ${m} = ?`;
        hint = `괄호 안 ${a} + ${b} = ${a + b}을 먼저 구하고, ${d}로 나눈 뒤 ${m}을 곱하세요!`;
        gradeTag = "초등 5~6학년 · 혼합 계산";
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
