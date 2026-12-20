/**
 * ============================================================================
 * js/quiz.js - 초등 4~5학년 적정 수준 암산 암호 퀴즈 생성기
 * ============================================================================
 * 너무 어렵지도, 너무 시시하지도 않은 '초등 4~5학년이 즐겁게 암산할 수 있는'
 * 딱 좋은 난이도의 문제(곱셈, 나눗셈, 덧셈/뺄셈, 자연수 혼합계산, 쉬운 약수·배수,
 * 삼각형·직사각형 넓이)를 출제합니다!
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
    const offsets = [-12, -10, -8, -6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8, 10, 12];
    for (const off of shuffle(offsets)) {
      if (set.size >= 4) break;
      const cand = answer + off;
      if (cand > 0) set.add(cand);
    }
    while (set.size < 4) set.add(answer + set.size * 3);
    return shuffle(Array.from(set));
  }

  /**
   * 초등 4~5학년 적정 암산 문제 생성
   * @param {"spear"|"suit"|"letter"|"gate"} topic
   */
  function generateQuiz(topic = "spear") {
    let question = "";
    let answer = 0;
    let hint = "";
    let gradeTag = "초등 4~5학년 암산";

    if (topic === "spear") {
      // 4학년: 두 자리 × 한 자리 곱셈 OR 세 자리 ± 두 자리 암산
      const type = randInt(0, 1);
      if (type === 0) {
        const a = randInt(12, 24);
        const b = randInt(3, 6);
        answer = a * b;
        const tens = Math.floor(a / 10) * 10;
        const ones = a % 10;
        question = `${a} × ${b} = ?`;
        hint = `(${tens} × ${b}) + (${ones} × ${b}) = ${tens * b} + ${ones * b} 로 나눠서 계산해 보세요!`;
        gradeTag = "초등 4학년 · 곱셈 암산";
      } else {
        const a = randInt(130, 250);
        const b = randInt(35, 75);
        answer = a - b;
        question = `${a} - ${b} = ?`;
        hint = `${a}에서 먼저 ${Math.floor(b / 10) * 10}을 빼고, 남은 ${b % 10}을 한 번 더 빼 보세요!`;
        gradeTag = "초등 4학년 · 뺄셈 암산";
      }
    } else if (topic === "suit") {
      // 4~5학년: 깔끔한 나눗셈 OR 직사각형·삼각형 넓이
      const type = randInt(0, 1);
      if (type === 0) {
        const divisor = randInt(3, 7);
        const quotient = randInt(12, 20);
        const dividend = divisor * quotient;
        answer = quotient;
        question = `${dividend} ÷ ${divisor} = ?`;
        hint = `${divisor} × 10 = ${divisor * 10} 을 먼저 빼고 남은 ${dividend - divisor * 10}을 ${divisor}로 나눠 보세요!`;
        gradeTag = "초등 4학년 · 나눗셈 암산";
      } else {
        const base = randInt(4, 9) * 2;
        const height = randInt(4, 9);
        answer = (base * height) / 2;
        question = `밑변 ${base}, 높이 ${height}인 삼각형 넓이는?`;
        hint = `(밑변 × 높이) ÷ 2! 먼저 ${base} ÷ 2 = ${base / 2}에 ${height}를 곱해 보세요!`;
        gradeTag = "초등 5학년 · 삼각형의 넓이";
      }
    } else if (topic === "letter") {
      // 5학년: 쉬운 최대공약수·최소공배수 OR 괄호 혼합 계산
      const type = randInt(0, 1);
      if (type === 0) {
        const pairs = [
          [12, 18, 6, "최대공약수"], [16, 24, 8, "최대공약수"], [15, 20, 5, "최대공약수"],
          [4, 6, 12, "최소공배수"], [6, 8, 24, "최소공배수"], [6, 9, 18, "최소공배수"],
        ];
        const [x, y, ans, kind] = pick(pairs);
        answer = ans;
        question = `${x}와(과) ${y}의 ${kind}는?`;
        hint = kind === "최대공약수"
          ? `${x}와 ${y}를 둘 다 나누어떨어지게 하는 가장 큰 수를 찾아보세요!`
          : `${y}의 배수(${y}, ${y * 2}, ${y * 3}...) 중 ${x}로 나누어떨어지는 가장 작은 수예요!`;
        gradeTag = "초등 5학년 · 약수와 배수";
      } else {
        const a = randInt(8, 16);
        const b = randInt(4, 9);
        const c = randInt(3, 6);
        answer = (a + b) * c;
        question = `(${a} + ${b}) × ${c} = ?`;
        hint = `괄호 안 ${a} + ${b} = ${a + b} 을 먼저 구한 뒤 ${c}를 곱해 보세요!`;
        gradeTag = "초등 5학년 · 혼합 계산";
      }
    } else {
      // 고대 수문 최종 암호: 초등 5학년 적정 혼합 계산
      const type = randInt(0, 1);
      if (type === 0) {
        const a = randInt(5, 9);
        const b = randInt(4, 8);
        const c = randInt(12, 30);
        answer = a * b + c;
        question = `${a} × ${b} + ${c} = ?`;
        hint = `곱셈(${a} × ${b} = ${a * b})을 먼저 계산한 뒤 ${c}를 더해 보세요!`;
        gradeTag = "초등 5학년 · 혼합 계산";
      } else {
        const b = randInt(3, 6);
        const q = randInt(8, 14);
        const a = b * q;
        const c = randInt(10, 25);
        answer = q + c;
        question = `${a} ÷ ${b} + ${c} = ?`;
        hint = `나눗셈(${a} ÷ ${b})을 먼저 계산하고 ${c}를 더해 보세요!`;
        gradeTag = "초등 5학년 · 혼합 계산";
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
