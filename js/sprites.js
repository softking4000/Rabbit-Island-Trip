/**
 * ============================================================================
 * js/sprites.js - 64비트 도트 그래픽(Pixel Art) 생성 엔진 (레퍼런스 이미지 기반 리뉴얼)
 * ============================================================================
 * [이미지 폴더 레퍼런스 100% 반영 포인트]
 * 1. 토끼 (토끼.webp):
 *    - 따뜻한 연노랑 버터크림색 2등신 둥근 체형 + 나란히 붙은 긴 귀(안쪽 핑크)
 *    - 귀 뿌리의 노란 꽃 화관 + 연두색 풀치마 (잠수복 착용 시 검은 잠수복으로 변신!)
 *    - 얼굴 중앙 오밀조밀 눈·입(큰 둥근 눈썹, 반짝 눈, ω + 핑크 입, 분홍 홍조 위 3~4줄 빗금)
 * 2. 원주민 (원주민.webp):
 *    - 통일된 웜그레이/회갈색(#9c8d8d) 2등신 + 외잎/쌍잎 2종 바리에이션
 *    - 주름치마/문어발처럼 퍼지는 하단(세로 주름선) + 눈·코·입 생략 + 양 뺨 짧은 빗금 3줄
 * 3. 인어 (인어.webp / 인어.jfif):
 *    - 새하얀 Blob 덩어리 상체 + 정수리 붉은 포인트 & 2가닥 삐침
 *    - 작은 하얀 지느러미 + 코랄레드(#c45353) U자 비늘 물고기 꼬리
 *    - 작고 둥근 점 눈 + 세로로 동그랗게 벌린 입
 * 4. 대장인어 (대장인어.webp):
 *    - 아주 짙은 흑갈색(#261815) 만두 머리(이마 가운데 둥글게 내려오는 앞머리) + 붉은 리본
 *    - 하얀 고양이 얼굴 + 큰 붉은 홍채 눈 + 처진 눈썹 + 얇은 고양이 수염 + ω 입매
 *    - 굵고 둥근 다크 브라운 외곽선 + 얇은 내부 선(비늘·수염·손가락·나무 숟가락 결)
 *    - 하반신 코랄레드 통통 물고기 꼬리!
 */

(function (global) {
  const OUTLINE = "#3a2016";

  /**
   * 64비트 도트를 1픽셀 단위 칼각으로 그리는 픽셀 버퍼 클래스
   */
  class PixelCanvas {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.pixels = new Array(width * height).fill(null);
    }

    set(x, y, color) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return;
      this.pixels[iy * this.width + ix] = color;
    }

    get(x, y) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return null;
      return this.pixels[iy * this.width + ix];
    }

    fillRect(x, y, w, h, color) {
      const x0 = Math.round(x);
      const y0 = Math.round(y);
      for (let py = y0; py < y0 + h; py++) {
        for (let px = x0; px < x0 + w; px++) {
          this.set(px, py, color);
        }
      }
    }

    fillEllipse(cx, cy, rx, ry, color) {
      const minX = Math.floor(cx - rx);
      const maxX = Math.ceil(cx + rx);
      const minY = Math.floor(cy - ry);
      const maxY = Math.ceil(cy + ry);
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const dx = (x - cx) / rx;
          const dy = (y - cy) / ry;
          if (dx * dx + dy * dy <= 1.0) {
            this.set(x, y, color);
          }
        }
      }
    }

    fillRotatedEllipse(cx, cy, rx, ry, angleRad, color) {
      const cos = Math.cos(-angleRad);
      const sin = Math.sin(-angleRad);
      const bound = Math.ceil(Math.max(rx, ry)) + 1;
      for (let y = Math.floor(cy - bound); y <= Math.ceil(cy + bound); y++) {
        for (let x = Math.floor(cx - bound); x <= Math.ceil(cx + bound); x++) {
          const tx = x - cx;
          const ty = y - cy;
          const rxp = (tx * cos - ty * sin) / rx;
          const ryp = (tx * sin + ty * cos) / ry;
          if (rxp * rxp + ryp * ryp <= 1.0) {
            this.set(x, y, color);
          }
        }
      }
    }

    fillCircle(cx, cy, r, color) {
      this.fillEllipse(cx, cy, r, r, color);
    }

    drawLine(x0, y0, x1, y1, color, thickness = 1) {
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      const ix1 = Math.round(x1);
      const iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;

      while (true) {
        if (thickness <= 1) {
          this.set(ix0, iy0, color);
        } else {
          this.fillCircle(ix0, iy0, thickness * 0.5, color);
        }
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = 2 * err;
        if (e2 > -dy) {
          err -= dy;
          ix0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          iy0 += sy;
        }
      }
    }

    /** 호(Arc) 그리기 - 눈썹, 비늘 결 등 얇은 곡선용 */
    drawArc(cx, cy, rx, ry, startRad, endRad, color) {
      const steps = Math.max(12, Math.ceil(Math.max(rx, ry) * 6));
      for (let i = 0; i <= steps; i++) {
        const a = startRad + ((endRad - startRad) * i) / steps;
        this.set(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, color);
      }
    }

    shadeEllipse(cx, cy, rx, ry, color, onlyOnColor = null) {
      const minX = Math.floor(cx - rx);
      const maxX = Math.ceil(cx + rx);
      const minY = Math.floor(cy - ry);
      const maxY = Math.ceil(cy + ry);
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const cur = this.get(x, y);
          if (!cur) continue;
          if (onlyOnColor && cur !== onlyOnColor) continue;
          const dx = (x - cx) / rx;
          const dy = (y - cy) / ry;
          if (dx * dx + dy * dy <= 1.0) {
            this.set(x, y, color);
          }
        }
      }
    }

    applyThickOutline(outlineColor = OUTLINE, radius = 2.0) {
      const snapshot = this.pixels.slice();
      const rInt = Math.ceil(radius);
      const rSq = radius * radius;
      for (let y = 0; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          if (snapshot[y * this.width + x] !== null) continue;
          let hit = false;
          for (let dy = -rInt; dy <= rInt && !hit; dy++) {
            for (let dx = -rInt; dx <= rInt; dx++) {
              if (dx * dx + dy * dy > rSq) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
                if (snapshot[ny * this.width + nx] !== null) {
                  hit = true;
                  break;
                }
              }
            }
          }
          if (hit) this.pixels[y * this.width + x] = outlineColor;
        }
      }
    }

    blit(other, offsetX = 0, offsetY = 0) {
      for (let y = 0; y < other.height; y++) {
        for (let x = 0; x < other.width; x++) {
          const c = other.get(x, y);
          if (c !== null) this.set(x + offsetX, y + offsetY, c);
        }
      }
    }

    toCanvas() {
      const canvas = document.createElement("canvas");
      canvas.width = this.width;
      canvas.height = this.height;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      for (let y = 0; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          const color = this.pixels[y * this.width + x];
          if (color) {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      return canvas;
    }
  }

  /**
   * --------------------------------------------------------------------------
   * 1. 주인공: 토끼 (64x64 도트 · 토끼.webp 레퍼런스 충실 반영!)
   * --------------------------------------------------------------------------
   * - 따뜻한 연노랑 버터크림색(#fff5cc) 2등신 일체형 둥근 체형
   * - 나란히 가까이 붙어 쫑긋 솟은 긴 토끼 귀 + 귀 뿌리 노란 꽃 화관!
   * - 기본 폼: 아기자기한 연두색 풀치마 / 잠수복 폼: 단순한 검은색 기본 잠수복
   * - 얼굴 중앙 오밀조밀 눈·입, 큰 둥근 눈썹, 양 볼 분홍 홍조 + 세 줄 빗금!
   */
  function createRabbitSprite({ frame = 0, hasSuit = false, hasSpear = false, dir = "down" } = {}) {
    const body = new PixelCanvas(64, 64);
    const bob = frame === 1 || frame === 2 ? -1 : 0;
    const stepL = frame === 1 ? -2 : 0;
    const stepR = frame === 2 ? -2 : 0;
    const furMain = "#fff5cc";
    const furShade = "#f2e2a7";

    // 1) 나란히 가까이 붙어 올라간 토끼 귀 2개
    body.fillRotatedEllipse(27, 12 + bob, 3.8, 9.5, -0.08, furMain);
    body.fillRotatedEllipse(35, 12 + bob, 3.8, 9.5, 0.08, furMain);
    // 귀 안쪽 연분홍
    body.fillRotatedEllipse(27, 13 + bob, 1.8, 6.2, -0.08, "#f9b8c6");
    body.fillRotatedEllipse(35, 13 + bob, 1.8, 6.2, 0.08, "#f9b8c6");

    // 2) 머리와 몸통 경계가 거의 없는 동글동글 2등신 체형
    body.fillEllipse(32, 34 + bob, 16.5, 15.0, furMain);
    body.fillEllipse(32, 44 + bob, 15.2, 10.5, furMain);

    // 짧은 둥근 팔 & 발
    body.fillRotatedEllipse(15, 42 + bob, 4.4, 3.2, -0.45, furMain);
    body.fillRotatedEllipse(49, 42 + bob, 4.4, 3.2, 0.45, furMain);
    body.fillEllipse(25, 55 + stepL, 4.6, 3.2, furMain);
    body.fillEllipse(39, 55 + stepR, 4.6, 3.2, furMain);

    // 부드러운 연노랑 하단 음영
    body.shadeEllipse(32, 50 + bob, 16, 7, furShade, furMain);

    // 3) 복장 분기: 잠수복 착용(단순 검은 잠수복) vs 기본(귀여운 섬 연두 풀치마)
    if (hasSuit) {
      // 얼굴 아래부터 발끝까지 단순한 검은색 기본 잠수복
      for (let y = 41 + bob; y < 60; y++) {
        for (let x = 10; x < 54; x++) {
          if (body.get(x, y) !== null) {
            body.set(x, y, "#242832");
          }
        }
      }
      body.shadeEllipse(26, 45 + bob, 8, 4.5, "#384052", "#242832");
      body.shadeEllipse(32, 54 + bob, 17, 5, "#161920", "#242832");
      body.drawLine(20, 41 + bob, 44, 41 + bob, "#485266", 1);
      body.drawLine(32, 42 + bob, 32, 52 + bob, "#636e85", 1);
      body.set(32, 44 + bob, "#a6b2c9");
    } else {
      // 토끼.webp 의 상큼한 연두색 풀치마 (섬 휴가 느낌!)
      for (let y = 46 + bob; y <= 55 + bob; y++) {
        const t = (y - (46 + bob)) / 9;
        const hw = 13 + t * 5;
        for (let x = Math.round(32 - hw); x <= Math.round(32 + hw); x++) {
          body.set(x, y, "#a5e378");
        }
      }
      body.shadeEllipse(32, 54 + bob, 17, 3, "#84c758", "#a5e378");
    }

    // 4) 귀 뿌리의 귀여운 노란 꽃 화관 (토끼.webp 시그니처!)
    body.fillCircle(24, 21 + bob, 3.2, "#fff280");
    body.fillCircle(31, 20 + bob, 3.4, "#fff280");
    body.fillCircle(38, 21 + bob, 3.2, "#fff280");

    // 5) 굵고 둥근 다크 브라운 외곽선(2px)
    body.applyThickOutline(OUTLINE, 2.0);

    // 얇은 내부 선(1px): 꽃 화관 중심 & 풀치마 세로 주름
    body.set(24, 21 + bob, "#e8a848");
    body.set(31, 20 + bob, "#e8a848");
    body.set(38, 21 + bob, "#e8a848");
    if (!hasSuit) {
      body.drawLine(19, 46 + bob, 45, 46 + bob, OUTLINE, 1);
      [-11, -6, 0, 6, 11].forEach((ox) => {
        body.drawLine(32 + ox, 48 + bob, 32 + ox * 1.15, 54 + bob, "#4c7a30", 1);
      });
    }

    // 6) 얼굴 표현 (중앙 오밀조밀 + 분홍 홍조 위 세 줄 빗금!)
    if (dir === "up") {
      const tail = new PixelCanvas(64, 64);
      tail.fillCircle(32, 48 + bob, 4.2, furMain);
      tail.applyThickOutline(OUTLINE, 1.5);
      body.blit(tail);
    } else {
      const fx = dir === "left" ? -3 : dir === "right" ? 3 : 0;
      const fy = 33 + bob;

      // 둥근 얇은 큰 눈썹 (토끼.webp의 해맑은 눈썹!)
      body.drawArc(26 + fx, fy - 4, 4.5, 2.5, Math.PI * 1.1, Math.PI * 1.85, OUTLINE);
      body.drawArc(38 + fx, fy - 4, 4.5, 2.5, Math.PI * 1.15, Math.PI * 1.9, OUTLINE);

      // 양 볼 분홍 홍조 + 그 위 '세 줄 빗금'
      body.fillEllipse(21 + fx, fy + 3, 4.4, 2.8, "#ffb3c6");
      body.fillEllipse(43 + fx, fy + 3, 4.4, 2.8, "#ffb3c6");
      [-2, 0, 2].forEach((off) => {
        body.drawLine(21 + fx + off - 1, fy + 4, 21 + fx + off + 1, fy + 2, OUTLINE, 1);
        body.drawLine(43 + fx + off - 1, fy + 4, 43 + fx + off + 1, fy + 2, OUTLINE, 1);
      });

      // 중앙 오밀조밀 눈동자 (큰 흰 반짝이!)
      body.fillCircle(28 + fx, fy - 1, 2.1, OUTLINE);
      body.fillCircle(36 + fx, fy - 1, 2.1, OUTLINE);
      body.set(27 + fx, fy - 2, "#ffffff");
      body.set(35 + fx, fy - 2, "#ffffff");

      // 중앙 오밀조밀 입 (앙증맞은 ω 윗입술 + 살짝 벌린 핑크 입!)
      body.set(30 + fx, fy + 1, OUTLINE);
      body.set(31 + fx, fy + 2, OUTLINE);
      body.set(32 + fx, fy + 1, OUTLINE);
      body.set(33 + fx, fy + 2, OUTLINE);
      body.set(34 + fx, fy + 1, OUTLINE);
      body.fillEllipse(32 + fx, fy + 4, 1.6, 2.0, "#f2798f");
      body.drawArc(32 + fx, fy + 4, 2.0, 2.2, 0.1, Math.PI - 0.1, OUTLINE);
    }

    // 7) 돌창 장착 시 손에 쥔 창 합성
    if (hasSpear) {
      body.blit(createHeldSpearLayer(dir, bob));
    }

    return body.toCanvas();
  }

  function createHeldSpearLayer(dir, bob) {
    const sp = new PixelCanvas(64, 64);
    const sx = dir === "left" ? 10 : 54;
    sp.drawLine(sx, 17 + bob, sx, 55 + bob, "#8c5828", 2.4);
    sp.drawLine(sx - 1, 18 + bob, sx - 1, 54 + bob, "#b57a42", 1);
    for (let dy = 0; dy < 11; dy++) {
      const hw = Math.round((dy / 10) * 3.5);
      for (let dx = -hw; dx <= hw; dx++) {
        sp.set(sx + dx, 7 + bob + dy, dx < 0 ? "#c4cfd9" : "#7e8b99");
      }
    }
    sp.fillRect(sx - 2, 17 + bob, 5, 3, "#e8c88c");
    sp.applyThickOutline(OUTLINE, 1.5);
    return sp;
  }

  /**
   * --------------------------------------------------------------------------
   * 2. NPC: 원주민 (64x64 도트 · 원주민.webp 레퍼런스 충실 반영!)
   * --------------------------------------------------------------------------
   * - 전체가 통일된 웜그레이/회갈색(#9c8d8d) 2등신 체형!
   * - 머리 위 나뭇잎 (variant 0: 외잎 / variant 1: 쌍잎!)
   * - 문어발/주름치마처럼 퍼지는 하단 실루엣 + 세로 주름선
   * - 눈·코·입 완전 생략 + 양 뺨의 짧은 빗금 세 줄!
   */
  function createNativeSprite(frame = 0, variant = 0) {
    const pc = new PixelCanvas(64, 64);
    const bob = frame === 1 ? -1 : 0;
    const sway = frame === 1 ? 1 : 0;
    const bodyCol = "#9c8d8d";
    const bodyShade = "#877878";
    const leafCol = "#8a7575";

    // 1) 문어발 / 주름치마처럼 아래로 퍼지는 하단 실루엣
    for (let y = 37 + bob; y <= 55; y++) {
      const t = (y - (37 + bob)) / 18;
      const hw = 12 + t * 8;
      for (let x = Math.round(32 - hw); x <= Math.round(32 + hw); x++) {
        pc.set(x, y, bodyCol);
      }
    }
    pc.shadeEllipse(32, 54, 19, 4, bodyShade, bodyCol);

    // 양옆 작은 둥근 팔
    pc.fillRotatedEllipse(16, 44 + bob, 4.2, 2.8, -0.7, bodyCol);
    pc.fillRotatedEllipse(48, 44 + bob, 4.2, 2.8, 0.7, bodyCol);

    // 2) 커다란 둥근 머리 (2등신)
    pc.fillEllipse(32, 28 + bob, 15.5, 13.5, bodyCol);

    // 3) 머리 위 나뭇잎 (외잎 / 쌍잎 바리에이션!)
    if (variant === 0) {
      pc.fillRotatedEllipse(35 + sway, 10 + bob, 6.2, 3.6, -0.65, leafCol);
    } else {
      pc.fillRotatedEllipse(27 + sway, 11 + bob, 5.4, 3.2, 0.55, leafCol);
      pc.fillRotatedEllipse(37 + sway, 11 + bob, 5.4, 3.2, -0.55, leafCol);
    }

    // 4) 굵고 둥근 다크 브라운 외곽선(2.1px)
    pc.applyThickOutline(OUTLINE, 2.1);

    // 5) 얇은 내부 선(1px): 목 구분 곡선 + 주름치마 밑단 세로 선 + 잎맥!
    pc.drawArc(32, 37 + bob, 12.5, 4.2, 0.15, Math.PI - 0.15, OUTLINE);
    // 문어발/주름치마 밑단 세로 주름선 7개 (원주민.webp 특징!)
    [-14, -9, -4, 1, 6, 11, 15].forEach((ox) => {
      pc.drawLine(32 + ox * 0.85, 49, 32 + ox, 55, OUTLINE, 1);
    });
    // 잎맥
    if (variant === 0) {
      pc.drawLine(32 + sway, 14 + bob, 38 + sway, 7 + bob, OUTLINE, 1);
    } else {
      pc.drawLine(32 + sway, 14 + bob, 24 + sway, 9 + bob, OUTLINE, 1);
      pc.drawLine(32 + sway, 14 + bob, 40 + sway, 9 + bob, OUTLINE, 1);
    }

    // 6) 얼굴: 눈·코·입 완전 생략! 양 뺨에 짧은 빗금 세 줄 (`///`)
    [-2, 0, 2].forEach((off) => {
      pc.drawLine(23 + off - 1, 31 + bob, 23 + off + 1, 29 + bob, OUTLINE, 1);
      pc.drawLine(41 + off - 1, 31 + bob, 41 + off + 1, 29 + bob, OUTLINE, 1);
    });

    return pc.toCanvas();
  }

  /**
   * --------------------------------------------------------------------------
   * 3. 적 캐릭터: 일반 인어 (64x64 도트 · 인어.webp / 인어.jfif 충실 반영!)
   * --------------------------------------------------------------------------
   * - 새하얀 둥근 Blob 상체 + 정수리 붉은 물방울 포인트 & 2가닥 삐침
   * - 양옆 작은 하얀 지느러미 + 코랄레드(#c45353) 비늘 물고기 꼬리!
   * - 작고 둥근 점 눈 + 세로로 동그랗게 벌린 입만!
   */
  function createMermaidSprite(frame = 0) {
    const pc = new PixelCanvas(64, 64);
    const bob = frame === 1 ? -1 : 0;
    const wag = frame === 1 ? -2 : 1;
    const tailRed = "#c45353";
    const tailPink = "#e89898";

    // 1) 코랄레드 물고기 꼬리 하반신 + 두 갈래 꼬리지느러미
    pc.fillRotatedEllipse(37, 46 + bob, 13.5, 9.2, -0.25, tailRed);
    pc.fillRotatedEllipse(50, 44 + bob + wag, 5.5, 3.0, -0.45, tailRed);
    pc.fillRotatedEllipse(49, 51 + bob + wag, 5.5, 3.0, 0.55, tailRed);

    // 2) 새하얀 Blob 덩어리 상체 (머리·몸통 경계 없음!)
    pc.fillEllipse(29, 32 + bob, 15.2, 14.5, "#ffffff");
    // 하얀 상체와 붉은 꼬리 사이 연분홍 경계 띠
    pc.shadeEllipse(34, 44 + bob, 13.5, 4.5, tailPink, tailRed);

    // 양옆 작은 하얀 지느러미
    pc.fillRotatedEllipse(13, 39 + bob, 5.0, 3.0, 0.35, "#ffffff");
    pc.fillRotatedEllipse(44, 37 + bob, 5.0, 3.0, -0.35, "#ffffff");

    // 정수리 붉은 포인트 (인어.webp 시그니처!)
    pc.fillEllipse(26, 20 + bob, 3.6, 3.8, tailRed);

    // 3) 굵고 둥근 다크 브라운 외곽선(2.1px)
    pc.applyThickOutline(OUTLINE, 2.1);

    // 정수리 위 2가닥 얇은 삐침 머리카락 (1px)
    pc.drawLine(25, 16 + bob, 24, 13 + bob, OUTLINE, 1);
    pc.drawLine(28, 16 + bob, 30, 13 + bob, OUTLINE, 1);
    // 정수리 붉은 포인트 테두리 (1px)
    pc.drawArc(26, 20 + bob, 3.8, 4.0, 0.1, Math.PI - 0.1, OUTLINE);

    // 지느러미 얇은 결 (1px)
    pc.drawLine(10, 39 + bob, 14, 39 + bob, OUTLINE, 1);
    pc.drawLine(43, 37 + bob, 47, 37 + bob, OUTLINE, 1);

    // 코랄레드 꼬리 위 얇은 U자 비늘 결 (1px)
    [
      [28, 46], [34, 46], [40, 45],
      [32, 50], [38, 49]
    ].forEach(([sx, sy]) => {
      pc.drawArc(sx, sy + bob, 2.6, 2.0, 0.1, Math.PI - 0.1, OUTLINE);
    });

    // 4) 얼굴: 작고 둥근 점 눈 + 세로로 동그랗게 벌린 입만!
    pc.fillCircle(23, 28 + bob, 1.3, OUTLINE);
    pc.fillCircle(31, 27 + bob, 1.3, OUTLINE);
    // 세로로 동그랗게 벌린 입
    pc.fillEllipse(27, 33 + bob, 2.5, 3.5, OUTLINE);
    pc.fillEllipse(27, 33 + bob, 1.2, 2.2, "#7d4b42");
    pc.set(27, 32 + bob, "#ffffff");

    return pc.toCanvas();
  }

  /**
   * --------------------------------------------------------------------------
   * 4. 보스: 대장인어 (64x64 월드 스프라이트 · 대장인어.webp 충실 반영!)
   * --------------------------------------------------------------------------
   * - 아주 짙은 흑갈색(#261815) 만두 머리(곰 귀) + 이마 중앙 둥글게 내려오는 앞머리
   * - 만두 머리 안쪽 붉은 리본 장식 + 머리 위 미니 인어 장식 포인트!
   * - 하얀 고양이 얼굴 + 큰 붉은 홍채 눈 + 처진 눈썹 + 얇은 수염 + ω 입매
   * - 하얀 상반신 + 나무 숟가락 결 + 손가락 선 + 코랄레드 비늘 물고기 꼬리!
   */
  function createBossMermaidSprite(frame = 0) {
    const pc = new PixelCanvas(64, 64);
    const bob = frame === 1 ? -1 : 0;
    const wag = frame === 1 ? -2 : 1;
    const hairCol = "#261815";
    const tailRed = "#c45353";
    const tailPink = "#eb9e9e";

    // 1) 통통한 코랄레드 물고기 꼬리 (2등신)
    pc.fillRotatedEllipse(39, 49 + bob, 14.5, 10.0, -0.2, tailRed);
    pc.fillRotatedEllipse(54, 42 + bob + wag, 6.2, 3.5, -0.65, tailRed);
    pc.fillRotatedEllipse(55, 50 + bob + wag, 6.2, 3.5, 0.35, tailRed);

    // 2) 하얀 통통 상반신 + 둥근 배
    pc.fillEllipse(28, 42 + bob, 14.2, 12.5, "#ffffff");
    pc.shadeEllipse(38, 46 + bob, 11, 5, tailPink, tailRed);

    // 3) 아주 짙은 흑갈색 만두 머리(곰 귀) + 전체 헤어 실루엣
    pc.fillCircle(17, 13 + bob, 6.6, hairCol);
    pc.fillCircle(41, 13 + bob, 6.6, hairCol);
    pc.fillEllipse(29, 25 + bob, 16.5, 14.2, hairCol);

    // 만두 머리 안쪽 붉은 리본 장식
    pc.fillCircle(17, 13 + bob, 2.8, "#d95555");
    pc.fillCircle(41, 13 + bob, 2.8, "#d95555");

    // 4) 하얀 고양이 얼굴 (이마 중앙에 짙은 흑갈색 앞머리가 둥글게 내려오는 특징!)
    pc.fillEllipse(27, 27 + bob, 13.0, 11.2, "#ffffff");
    pc.fillEllipse(25, 18 + bob, 4.5, 4.8, hairCol); // 특징적인 중앙 앞머리 곡선!

    // 5) 한 손에 든 나무 숟가락 (실루엣 함께 외곽선!)
    pc.drawLine(34, 34 + bob, 27, 45 + bob, "#d9b489", 2.4);
    pc.fillRotatedEllipse(37, 32 + bob, 3.6, 4.8, 0.45, "#e6c398");

    // 6) 전체 실루엣에 굵고 둥근 다크 브라운 외곽선(2.1px)!
    pc.applyThickOutline(OUTLINE, 2.1);

    // ========================================================================
    // 7) 얇은 내부 선(1px)으로 표정 · 수염 · 손가락 · 숟가락 결 · 비늘 강약 조절!
    // ========================================================================
    // 큰 눈동자 (붉은 홍채!)
    const drawRedEye = (cx, cy) => {
      pc.fillEllipse(cx, cy, 3.2, 3.2, "#ffffff");
      pc.fillEllipse(cx, cy, 2.3, 2.5, "#c9494f"); // 붉은 홍채
      pc.fillCircle(cx, cy, 1.0, OUTLINE);
      pc.set(cx - 1, cy - 1, "#ffffff");
      pc.drawArc(cx, cy, 3.2, 3.2, 0, Math.PI * 2, OUTLINE);
    };
    drawRedEye(19, 25 + bob);
    drawRedEye(31, 26 + bob);

    // 처진 눈썹
    pc.drawLine(17, 21 + bob, 20, 20 + bob, OUTLINE, 1);
    pc.drawLine(30, 21 + bob, 33, 22 + bob, OUTLINE, 1);

    // 앙증맞은 ω (오메가) 입매
    pc.set(22, 29 + bob, OUTLINE);
    pc.set(23, 30 + bob, OUTLINE);
    pc.set(24, 29 + bob, OUTLINE);
    pc.set(25, 30 + bob, OUTLINE);
    pc.set(26, 29 + bob, OUTLINE);

    // 얇은 1px 고양이 수염 (양 볼 2줄씩)
    pc.drawLine(13, 29 + bob, 17, 30 + bob, OUTLINE, 1);
    pc.drawLine(13, 32 + bob, 17, 32 + bob, OUTLINE, 1);
    pc.drawLine(31, 30 + bob, 35, 30 + bob, OUTLINE, 1);
    pc.drawLine(31, 33 + bob, 35, 34 + bob, OUTLINE, 1);

    // 얇은 1px 숟가락 나뭇결 & 손가락 구분선
    pc.drawLine(36, 30 + bob, 38, 33 + bob, "#8a6036", 1); // 숟가락 결
    pc.fillCircle(21, 39 + bob, 4.0, "#ffffff");
    pc.drawArc(21, 39 + bob, 4.0, 4.0, 0, Math.PI * 2, OUTLINE);
    pc.set(20, 39 + bob, OUTLINE);
    pc.set(22, 39 + bob, OUTLINE); // 손가락 마디

    // 얇은 1px 코랄레드 꼬리 비늘 결 (U자형)
    [
      [34, 46], [40, 46], [46, 45],
      [37, 51], [43, 50], [48, 49]
    ].forEach(([sx, sy]) => {
      pc.drawArc(sx, sy + bob, 2.8, 2.1, 0.1, Math.PI - 0.1, OUTLINE);
    });

    return pc.toCanvas();
  }

  /**
   * --------------------------------------------------------------------------
   * 4-B. 대장인어 고해상도 도트 포트레이트 (96x96 · 대장인어.webp 기반!)
   * --------------------------------------------------------------------------
   */
  function createBossPortrait(mood = "smug") {
    const pc = new PixelCanvas(96, 96);
    const hairCol = "#261815";
    const tailRed = "#c45353";

    // 따뜻한 살구/피치 배경 (대장인어.webp 감성!)
    for (let y = 0; y < 96; y++) {
      pc.fillRect(0, y, 96, 1, y < 48 ? "#f0c8ab" : "#e5b795");
    }

    const fg = new PixelCanvas(96, 96);

    // 하반신 꼬리 살짝 보임 + 흰 상체
    fg.fillRotatedEllipse(68, 84, 24, 16, -0.25, tailRed);
    fg.fillEllipse(45, 78, 25, 19, "#ffffff");

    // 짙은 흑갈색 만두 머리(곰 귀) + 헤어 볼륨
    fg.fillCircle(28, 22, 13, hairCol);
    fg.fillCircle(66, 22, 13, hairCol);
    fg.fillEllipse(47, 45, 29, 25, hairCol);

    // 붉은 리본 장식 (만두 머리 안쪽)
    fg.fillRotatedEllipse(26, 23, 5.5, 4.2, -0.3, "#d95555");
    fg.fillRotatedEllipse(68, 23, 5.5, 4.2, 0.3, "#d95555");

    // 머리 위 미니 인어 2마리 깨알 디테일! (대장인어.webp 시그니처!)
    fg.fillEllipse(42, 17, 5.5, 6.2, "#ffffff");
    fg.fillEllipse(53, 17, 5.5, 6.2, "#ffffff");
    fg.fillCircle(42, 12, 2.0, tailRed);
    fg.fillCircle(53, 12, 2.0, tailRed);

    // 하얀 고양이 얼굴 + 중앙으로 둥글게 내려오는 흑갈색 앞머리!
    fg.fillEllipse(44, 49, 23, 20, "#ffffff");
    fg.fillEllipse(40, 32, 7.5, 8.5, hairCol);

    // 오른손 나무 숟가락 (대장인어.webp 구도!)
    fg.drawLine(59, 60, 49, 76, "#d9b489", 4);
    fg.fillRotatedEllipse(62, 55, 6.0, 8.2, 0.45, "#e6c398");

    // 굵고 둥근 다크 브라운 외곽선(2.4px)
    fg.applyThickOutline(OUTLINE, 2.4);

    // 얇은 내부 선(1px): 머리 위 미니 인어들 점눈·입!
    [42, 53].forEach((mx) => {
      fg.set(mx - 2, 16, OUTLINE);
      fg.set(mx + 2, 16, OUTLINE);
      fg.fillCircle(mx, 19, 1.3, OUTLINE);
    });

    // 큰 눈동자 (붉은 홍채)
    const drawEye = (cx, cy) => {
      fg.fillEllipse(cx, cy, 6.0, 6.2, "#ffffff");
      fg.fillEllipse(cx + 0.5, cy, 4.5, 5.0, "#c9494f"); // 붉은 홍채
      fg.fillCircle(cx + 0.5, cy, 1.8, OUTLINE);
      fg.fillCircle(cx - 1.5, cy - 2.0, 1.4, "#ffffff");
      fg.drawArc(cx, cy, 6.0, 6.2, 0, Math.PI * 2, OUTLINE);
    };
    drawEye(30, 45);
    drawEye(51, 47);

    // 처진 눈썹 (mood 반영)
    if (mood === "angry") {
      fg.drawLine(25, 36, 34, 39, OUTLINE, 2);
      fg.drawLine(46, 39, 56, 37, OUTLINE, 2);
    } else {
      fg.drawLine(26, 38, 32, 36, OUTLINE, 1.5);
      fg.drawLine(49, 37, 55, 40, OUTLINE, 1.5);
    }

    // 앙증맞은 ω (오메가) 입매
    const my = 54;
    fg.drawLine(34, my, 37, my + 2, OUTLINE, 1);
    fg.drawLine(37, my + 2, 40, my, OUTLINE, 1);
    fg.drawLine(40, my, 43, my + 2, OUTLINE, 1);
    fg.drawLine(43, my + 2, 46, my, OUTLINE, 1);
    fg.drawLine(38, my + 4, 42, my + 4, OUTLINE, 1);
    if (mood === "happy") {
      fg.fillEllipse(40, my + 3, 2.5, 2.2, "#f2798f");
    }

    // 얇은 1px 고양이 수염
    fg.drawLine(18, 52, 26, 54, OUTLINE, 1);
    fg.drawLine(17, 57, 25, 57, OUTLINE, 1);
    fg.drawLine(50, 56, 58, 57, OUTLINE, 1);
    fg.drawLine(50, 60, 57, 63, OUTLINE, 1);

    // 얇은 1px 숟가락 나뭇결 & 손가락
    fg.drawLine(60, 51, 64, 58, "#8c6138", 1);
    fg.drawLine(63, 50, 65, 55, "#fff2db", 1);
    fg.fillCircle(34, 71, 7.5, "#ffffff");
    fg.drawArc(34, 71, 7.5, 7.5, 0, Math.PI * 2, OUTLINE);
    fg.drawLine(31, 69, 31, 73, OUTLINE, 1);
    fg.drawLine(35, 69, 35, 73, OUTLINE, 1);

    // 얇은 1px 꼬리 비늘
    [60, 68, 76].forEach((sx) => {
      fg.drawArc(sx, 83, 3.8, 2.8, 0.1, Math.PI - 0.1, OUTLINE);
    });

    pc.blit(fg);
    return pc.toCanvas();
  }

  /**
   * --------------------------------------------------------------------------
   * 5. 핵심 아이템: 잠수복 & 돌창 & 보너스 아이템
   * --------------------------------------------------------------------------
   */
  function createSuitItemSprite() {
    const pc = new PixelCanvas(64, 64);
    const black = "#242832";
    const hi = "#3c4454";
    const shade = "#161920";

    pc.fillRect(27, 11, 10, 4, "#363d4d");
    pc.fillRect(22, 15, 20, 22, black);
    pc.drawLine(22, 19, 12, 33, black, 7);
    pc.drawLine(42, 19, 52, 33, black, 7);
    pc.fillRect(22, 36, 8, 17, black);
    pc.fillRect(34, 36, 8, 17, black);

    pc.shadeEllipse(27, 22, 6, 8, hi, black);
    pc.shadeEllipse(38, 30, 6, 12, shade, black);
    pc.applyThickOutline(OUTLINE, 2.0);
    pc.drawLine(32, 15, 32, 35, "#6b768c", 1);
    pc.fillRect(31, 16, 3, 2, "#a3b0c7");
    pc.drawLine(27, 15, 37, 15, "#525d73", 1);
    return pc.toCanvas();
  }

  function createSpearItemSprite() {
    const pc = new PixelCanvas(64, 64);
    pc.drawLine(12, 52, 44, 20, "#8c5828", 5.2);
    pc.drawLine(12, 50, 42, 20, "#b57941", 1.8);
    for (let i = 0; i < 15; i++) {
      const cx = 54 - i;
      const cy = 10 + i;
      const w = Math.min(5, Math.round(i * 0.65));
      for (let d = -w; d <= w; d++) {
        const col = d < 0 ? "#c4cfd9" : d === 0 ? "#95a3b0" : "#6b7785";
        pc.set(cx + d, cy + d, col);
      }
    }
    pc.drawLine(39, 19, 45, 25, "#e8c88c", 3.5);
    pc.drawLine(37, 22, 43, 28, "#d4ae6a", 2.8);
    pc.applyThickOutline(OUTLINE, 2.0);
    pc.drawLine(18, 46, 28, 36, "#693e18", 1);
    pc.drawLine(30, 34, 36, 28, "#693e18", 1);
    pc.drawLine(39, 25, 44, 20, "#99743c", 1);
    return pc.toCanvas();
  }

  function createOnigiriSprite() {
    const pc = new PixelCanvas(64, 64);
    for (let y = 16; y <= 48; y++) {
      const t = (y - 16) / 32;
      const hw = Math.round(4 + t * 16);
      for (let x = 32 - hw; x <= 32 + hw; x++) pc.set(x, y, "#fffdf5");
    }
    pc.shadeEllipse(32, 46, 19, 6, "#e8e0cf", "#fffdf5");
    pc.fillRect(22, 36, 20, 13, "#273b2c");
    pc.fillRect(24, 38, 16, 3, "#3b5943");
    pc.applyThickOutline(OUTLINE, 2.0);
    pc.set(29, 25, "#d6ccb8");
    pc.set(35, 29, "#d6ccb8");
    return pc.toCanvas();
  }

  function createLetterSprite() {
    const pc = new PixelCanvas(64, 64);
    pc.fillRect(14, 20, 36, 25, "#fff4d9");
    pc.fillRect(14, 40, 36, 5, "#e8d2a2");
    pc.applyThickOutline(OUTLINE, 2.0);
    pc.drawLine(15, 21, 32, 34, "#a67c46", 1);
    pc.drawLine(49, 21, 32, 34, "#a67c46", 1);
    pc.fillCircle(32, 33, 4.2, "#e84a64");
    pc.set(31, 32, "#ffa8b8");
    return pc.toCanvas();
  }

  function createMeatSprite() {
    const pc = new PixelCanvas(64, 64);
    pc.drawLine(14, 48, 50, 16, "#fff7e6", 5);
    pc.fillCircle(14, 48, 4, "#fff7e6");
    pc.fillCircle(50, 16, 4, "#fff7e6");
    pc.fillRotatedEllipse(32, 32, 15, 11, -0.7, "#ff8799");
    pc.shadeEllipse(28, 28, 8, 5, "#ffb8c4", "#ff8799");
    pc.applyThickOutline(OUTLINE, 2.0);
    pc.drawLine(25, 27, 34, 36, "#d95268", 1);
    pc.drawLine(30, 23, 39, 32, "#d95268", 1);
    return pc.toCanvas();
  }

  /**
   * --------------------------------------------------------------------------
   * 6. 섬 & 심해 인어기지 오브젝트 · 보물상자 · 함정 3종 · 스위치
   * --------------------------------------------------------------------------
   */
  function createTreeSprite() {
    const pc = new PixelCanvas(64, 64);
    pc.fillRect(27, 28, 10, 30, "#9c6234");
    pc.fillRect(27, 28, 3, 30, "#bd7d48");
    pc.fillRect(34, 28, 3, 30, "#754621");
    pc.fillRotatedEllipse(18, 25, 13, 6.5, -0.35, "#47a84f");
    pc.fillRotatedEllipse(46, 25, 13, 6.5, 0.35, "#47a84f");
    pc.fillRotatedEllipse(21, 16, 12, 6.5, 0.45, "#5cc45c");
    pc.fillRotatedEllipse(43, 16, 12, 6.5, -0.45, "#5cc45c");
    pc.fillEllipse(32, 14, 10, 8, "#72db6c");
    pc.fillCircle(28, 27, 4, "#7a4424");
    pc.fillCircle(36, 27, 4, "#7a4424");
    pc.applyThickOutline(OUTLINE, 2.0);
    for (let y = 34; y < 56; y += 5) pc.drawLine(27, y, 36, y, "#633818", 1);
    pc.drawLine(10, 27, 28, 22, "#2f7835", 1);
    pc.drawLine(54, 27, 36, 22, "#2f7835", 1);
    return pc.toCanvas();
  }

  /** 숨겨진 길을 가리는 풍성한 초록 덤불 (64x64) */
  function createBushSprite(isSecret = false) {
    const pc = new PixelCanvas(64, 64);
    pc.fillCircle(22, 38, 12, isSecret ? "#3f9452" : "#469e4d");
    pc.fillCircle(42, 38, 12, isSecret ? "#3f9452" : "#469e4d");
    pc.fillCircle(32, 30, 14, isSecret ? "#52b365" : "#5cbf5c");
    pc.shadeEllipse(28, 24, 9, 6, isSecret ? "#79d483" : "#85de76", isSecret ? "#52b365" : "#5cbf5c");
    pc.applyThickOutline(OUTLINE, 2.0);
    // 비밀 덤불은 아주 미묘하게 열매가 하늘빛/노란빛으로 살짝 달라 눈썰미로 발견 가능!
    pc.fillCircle(22, 35, 2, isSecret ? "#9ef9ff" : "#ff7890");
    pc.fillCircle(41, 37, 2, "#ffe066");
    return pc.toCanvas();
  }

  function createHutSprite() {
    const pc = new PixelCanvas(96, 96);
    pc.fillRect(20, 48, 56, 36, "#c98b53");
    pc.fillRect(20, 48, 56, 6, "#a66c3a");
    pc.fillEllipse(48, 74, 11, 12, "#4a2a1b");
    pc.fillRect(37, 74, 22, 10, "#4a2a1b");
    pc.fillEllipse(48, 44, 36, 22, "#e8bd68");
    pc.fillEllipse(48, 30, 26, 16, "#f2cf7e");
    pc.fillCircle(48, 17, 7, "#63bd59");
    pc.applyThickOutline(OUTLINE, 2.2);
    for (let x = 20; x <= 76; x += 7) pc.drawLine(48, 22, x, 54, "#ba8d3c", 1);
    for (let x = 26; x <= 70; x += 8) {
      if (x > 35 && x < 61) continue;
      pc.drawLine(x, 56, x, 82, "#8f592c", 1);
    }
    return pc.toCanvas();
  }

  function createRockSprite() {
    const pc = new PixelCanvas(64, 64);
    pc.fillEllipse(32, 38, 20, 15, "#9aa6b2");
    pc.shadeEllipse(26, 32, 12, 8, "#c2ccd6", "#9aa6b2");
    pc.shadeEllipse(36, 45, 16, 8, "#6f7b87", "#9aa6b2");
    pc.fillEllipse(26, 29, 8, 4, "#6bc25f");
    pc.applyThickOutline(OUTLINE, 2.0);
    pc.drawLine(24, 41, 36, 39, "#5c6773", 1);
    return pc.toCanvas();
  }

  function createSignSprite() {
    const pc = new PixelCanvas(64, 64);
    pc.fillRect(29, 34, 6, 22, "#8c5828");
    pc.fillRect(14, 16, 36, 20, "#c98b4d");
    pc.fillRect(14, 16, 36, 4, "#e0a563");
    pc.applyThickOutline(OUTLINE, 2.0);
    pc.drawLine(20, 23, 44, 23, "#6b3e1a", 1);
    pc.drawLine(20, 28, 38, 28, "#6b3e1a", 1);
    return pc.toCanvas();
  }

  /** 암호가 걸린 숨겨진 보물상자 (닫힘 / 열림) */
  function createChestSprite(opened = false) {
    const pc = new PixelCanvas(64, 64);
    // 상자 몸통
    pc.fillRect(14, 26, 36, 24, "#b87439");
    pc.fillRect(14, 26, 36, 6, "#8c5223");
    // 상자 뚜껑
    if (!opened) {
      pc.fillRect(12, 18, 40, 12, "#d48b48");
      pc.fillRect(12, 18, 40, 4, "#f0a960");
    } else {
      pc.fillRect(14, 10, 36, 12, "#75431c");
      pc.fillRect(18, 26, 28, 12, "#382012"); // 열린 안쪽 어둠
    }
    // 황금 테두리 띠
    pc.fillRect(18, 20, 4, 30, "#f2c14e");
    pc.fillRect(42, 20, 4, 30, "#f2c14e");
    pc.applyThickOutline(OUTLINE, 2.0);
    // 중앙 황금 자물쇠
    if (!opened) {
      pc.fillRect(28, 26, 8, 9, "#ffd95e");
      pc.drawLine(28, 26, 36, 26, OUTLINE, 1);
      pc.set(32, 30, OUTLINE);
    }
    return pc.toCanvas();
  }

  /** 심해 산호 기둥 (isSecret: 숨겨진 버튼을 가리는 통과 가능 반짝 산호!) */
  function createCoralSprite(isSecret = false) {
    const pc = new PixelCanvas(64, 64);
    pc.fillEllipse(32, 46, 16, 10, isSecret ? "#c75ba8" : "#d95b7a");
    pc.fillRotatedEllipse(22, 32, 6, 14, -0.35, isSecret ? "#e07bc4" : "#f07894");
    pc.fillRotatedEllipse(42, 32, 6, 14, 0.35, isSecret ? "#e07bc4" : "#f07894");
    pc.fillEllipse(32, 28, 7, 15, isSecret ? "#ffa8e2" : "#ff96ae");
    pc.applyThickOutline(OUTLINE, 2.0);
    // 비밀 산호는 은은한 금빛 반짝이 점이 있어 눈썰미로 발견 가능!
    pc.fillCircle(23, 28, 2, isSecret ? "#ffe066" : "#ffd1dc");
    pc.fillCircle(33, 24, 2, isSecret ? "#9ef9ff" : "#ffd1dc");
    return pc.toCanvas();
  }

  /** 리듬게임용 심해 물고기 (colorTheme: "gold" | "aqua") */
  function createRhythmFishSprite(theme = "gold") {
    const pc = new PixelCanvas(64, 64);
    const bodyCol = theme === "gold" ? "#ffbe4f" : "#5be0f0";
    const hiCol = theme === "gold" ? "#ffe999" : "#c7fbff";
    const finCol = theme === "gold" ? "#f0677a" : "#4a8ef0";
    const flip = theme === "aqua"; // 왼쪽 레인은 오른쪽 보고, 오른쪽 레인은 왼쪽 보게!

    const setX = (x) => (flip ? 63 - x : x);

    // 꼬리지느러미
    for (let y = 20; y <= 44; y++) {
      const dist = Math.abs(y - 32);
      const xEnd = 18 - Math.round(dist * 0.45);
      for (let x = 8; x <= xEnd; x++) {
        pc.set(setX(x), y, finCol);
      }
    }
    // 등·배 지느러미
    pc.fillRotatedEllipse(setX(33), 17, 9, 4.5, flip ? 0.3 : -0.3, finCol);
    pc.fillRotatedEllipse(setX(34), 47, 7, 3.8, flip ? -0.3 : 0.3, finCol);

    // 통통한 물고기 몸통
    pc.fillEllipse(setX(36), 32, 17, 13, bodyCol);
    pc.shadeEllipse(setX(36), 25, 12, 5, hiCol, bodyCol);

    // 굵은 다크 브라운 외곽선
    pc.applyThickOutline(OUTLINE, 2.0);

    // 얇은 비늘 & 눈·입 디테일
    pc.fillCircle(setX(45), 29, 3.2, "#ffffff");
    pc.fillCircle(setX(46), 29, 1.8, OUTLINE);
    pc.set(setX(45), 28, "#ffffff");
    pc.drawArc(setX(34), 32, 3.5, 4.5, -1.0, 1.0, OUTLINE);
    pc.drawArc(setX(27), 32, 3.5, 4.5, -1.0, 1.0, OUTLINE);
    return pc.toCanvas();
  }

  /** 업그레이드 함정: 심해 버블 게이저 (off / warn / on) */
  function createGeyserSprite(state = "off") {
    const pc = new PixelCanvas(64, 64);
    // 바닥 분출구 링
    pc.fillEllipse(32, 44, 18, 9, "#1c3f59");
    pc.fillEllipse(32, 44, 12, 5, state === "off" ? "#11283b" : "#4ad8f0");
    if (state === "warn") {
      // 분출 직전 경고 거품!
      pc.fillCircle(26, 36, 4, "#ffe066");
      pc.fillCircle(37, 34, 5, "#9ef9ff");
      pc.fillCircle(32, 28, 3, "#ffffff");
    } else if (state === "on") {
      // 강력한 고압 거품 기둥 분출!
      pc.fillRect(22, 12, 20, 32, "#6ee8ff");
      pc.fillRect(26, 12, 12, 32, "#c9fbff");
      pc.fillCircle(24, 14, 7, "#9ef9ff");
      pc.fillCircle(38, 16, 7, "#9ef9ff");
      pc.fillCircle(32, 10, 8, "#ffffff");
    }
    pc.applyThickOutline("#132c45", 1.8);
    return pc.toCanvas();
  }

  /** 함정 1: 성게 가시 함정 (active: 가시 돌출 / inactive: 숨겨짐) */
  function createUrchinTrapSprite(active = true) {
    const pc = new PixelCanvas(64, 64);
    if (!active) {
      // 가시가 내려간 상태 (바닥 구멍 경고 표시)
      pc.fillCircle(32, 32, 16, "#2c4966");
      pc.fillCircle(32, 32, 11, "#1b2e42");
      pc.applyThickOutline("#142233", 1.5);
      return pc.toCanvas();
    }
    // 뾰족뾰족 성게 가시 8방향 돌출!
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      pc.drawLine(32, 32, 32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24, "#592b6e", 4);
    }
    pc.fillCircle(32, 32, 13, "#783a91");
    pc.shadeEllipse(28, 28, 7, 5, "#a45ec2", "#783a91");
    pc.applyThickOutline(OUTLINE, 2.0);
    // 귀여운 눈 2개
    pc.fillCircle(28, 32, 2, "#ffe066");
    pc.fillCircle(36, 32, 2, "#ffe066");
    return pc.toCanvas();
  }

  /** 함정 2: 조개 물방울 대포 (64x64) */
  function createClamCannonSprite() {
    const pc = new PixelCanvas(64, 64);
    pc.fillEllipse(32, 36, 20, 15, "#e087a0");
    pc.fillEllipse(32, 28, 18, 12, "#f2a7bc");
    pc.fillEllipse(32, 35, 11, 6, "#5e2236"); // 대포 입
    pc.fillCircle(32, 35, 4, "#9ef9ff");      // 빛나는 물방울 진주!
    pc.applyThickOutline(OUTLINE, 2.0);
    pc.drawLine(20, 24, 26, 31, "#b55d76", 1);
    pc.drawLine(44, 24, 38, 31, "#b55d76", 1);
    pc.drawLine(32, 18, 32, 29, "#b55d76", 1);
    return pc.toCanvas();
  }

  /** 인어기지 수문 스위치 (off / on) */
  function createSwitchSprite(pressed = false) {
    const pc = new PixelCanvas(64, 64);
    pc.fillRect(14, 14, 36, 36, "#4d6b8a");
    pc.fillCircle(32, 32, 13, pressed ? "#4ee088" : "#ff5c70");
    pc.shadeEllipse(29, 28, 6, 5, pressed ? "#a8ffd0" : "#ff9eaa");
    pc.applyThickOutline(OUTLINE, 2.0);
    return pc.toCanvas();
  }

  /**
   * 히든 최종보스: 「영생의 원주민」 (64x64 월드 스프라이트 · 2프레임)
   * - 인어고기를 먹고 영생을 얻어 어둠과 황금빛 기운에 각성한 원주민의 본모습!
   */
  function createImmortalNativeSprite(frame = 0) {
    const pc = new PixelCanvas(64, 64);
    const bob = frame === 1 ? -1 : 0;

    // 불길한 보라빛 오라 실루엣
    pc.fillEllipse(32, 34 + bob, 22, 23, "#4d1e6e");

    // 주름치마/문어발 하단 (짙은 흑보라)
    for (let y = 37 + bob; y <= 57; y++) {
      const t = (y - (37 + bob)) / 20;
      const hw = 13 + t * 9;
      for (let x = Math.round(32 - hw); x <= Math.round(32 + hw); x++) {
        pc.set(x, y, "#3a2742");
      }
    }
    pc.shadeEllipse(32, 54, 20, 5, "#24162b", "#3a2742");

    // 거대 둥근 머리 (깊은 어둠 회보라)
    pc.fillEllipse(32, 27 + bob, 16, 14, "#4b3554");
    pc.shadeEllipse(26, 20 + bob, 8, 5, "#6b4f78", "#4b3554");

    // 머리 위 각성한 황금·자주빛 쌍잎 왕관!
    pc.fillRotatedEllipse(24, 10 + bob, 7, 3.8, 0.55, "#e8b93c");
    pc.fillRotatedEllipse(40, 10 + bob, 7, 3.8, -0.55, "#e8b93c");
    pc.fillCircle(32, 11 + bob, 3.5, "#ff3b6b"); // 중앙 인어의 보석(영생의 핵!)

    // 오른손에 쥔 거대 영생의 지팡이
    pc.drawLine(52, 14 + bob, 52, 56 + bob, "#6b3e1a", 3);
    pc.fillCircle(52, 12 + bob, 5, "#ff3b6b");
    pc.fillCircle(52, 12 + bob, 2.5, "#ffe066");

    pc.applyThickOutline("#1c0d24", 2.0);

    // 빛나는 붉은 각성 눈동자 + 뺨의 보라빛 빗금 3줄!
    pc.fillCircle(25, 28 + bob, 2.5, "#ff2a55");
    pc.fillCircle(39, 28 + bob, 2.5, "#ff2a55");
    pc.set(24, 27 + bob, "#ffffff");
    pc.set(38, 27 + bob, "#ffffff");

    [-2, 0, 2].forEach((off) => {
      pc.drawLine(20 + off - 1, 33 + bob, 20 + off + 1, 31 + bob, "#c88cff", 1);
      pc.drawLine(44 + off - 1, 33 + bob, 44 + off + 1, 31 + bob, "#c88cff", 1);
    });

    // 주름치마 황금 문양
    [-12, -6, 0, 6, 12].forEach((ox) => {
      pc.drawLine(32 + ox * 0.85, 49, 32 + ox, 56, "#e8b93c", 1);
    });
    return pc.toCanvas();
  }

  /** 히든 최종보스 「영생의 원주민」 96x96 고해상도 도트 포트레이트 */
  function createImmortalPortrait() {
    const pc = new PixelCanvas(96, 96);
    for (let y = 0; y < 96; y++) {
      pc.fillRect(0, y, 96, 1, y < 48 ? "#2b133d" : "#180a24");
    }
    // 배경 마법 오라 원
    pc.fillCircle(48, 48, 38, "#451c63");
    const fg = new PixelCanvas(96, 96);
    fg.fillEllipse(48, 84, 28, 20, "#3a2742");
    fg.fillEllipse(48, 50, 26, 23, "#4b3554");
    fg.shadeEllipse(38, 38, 12, 8, "#6f537d", "#4b3554");
    // 황금 쌍잎 왕관 + 영생의 붉은 보석
    fg.fillRotatedEllipse(34, 22, 12, 6, 0.5, "#f0c14b");
    fg.fillRotatedEllipse(62, 22, 12, 6, -0.5, "#f0c14b");
    fg.fillCircle(48, 24, 6, "#ff2a55");
    fg.fillCircle(46, 22, 2, "#ffe680");
    fg.applyThickOutline("#160820", 2.4);

    // 붉게 번뜩이는 눈 + 기분 나쁜 미소
    fg.fillEllipse(37, 50, 4.5, 4.5, "#ff2a55");
    fg.fillEllipse(59, 50, 4.5, 4.5, "#ff2a55");
    fg.fillCircle(35, 48, 1.5, "#ffffff");
    fg.fillCircle(57, 48, 1.5, "#ffffff");
    fg.drawArc(48, 57, 9, 5, 0.2, Math.PI - 0.2, "#ffe066");

    [-4, 0, 4].forEach((off) => {
      fg.drawLine(27 + off - 1, 59, 27 + off + 2, 56, "#d49eff", 1);
      fg.drawLine(69 + off - 1, 59, 69 + off + 2, 56, "#d49eff", 1);
    });
    pc.blit(fg);
    return pc.toCanvas();
  }

  /**
   * --------------------------------------------------------------------------
   * 7. 지형 타일 (섬 + 심해 & 인어기지)
   * --------------------------------------------------------------------------
   */
  function createTile(type, frame = 0) {
    const pc = new PixelCanvas(32, 32);

    if (type === "grass" || type === "flower") {
      pc.fillRect(0, 0, 32, 32, "#78c866");
      for (let i = 0; i < 14; i++) {
        const gx = (i * 11 + 3) % 28;
        const gy = (i * 7 + 5) % 28;
        pc.fillRect(gx, gy, 2, 1, "#63b354");
        pc.set(gx + 1, gy - 1, "#94de7c");
      }
      if (type === "flower") {
        const drawFl = (fx, fy, petal) => {
          pc.set(fx, fy - 1, petal);
          pc.set(fx, fy + 1, petal);
          pc.set(fx - 1, fy, petal);
          pc.set(fx + 1, fy, petal);
          pc.set(fx, fy, "#ffe066");
        };
        drawFl(9, 10, "#fff8eb");
        drawFl(22, 22, "#ff9eb5");
      }
    } else if (type === "sand") {
      pc.fillRect(0, 0, 32, 32, "#f5dc9c");
      for (let i = 0; i < 12; i++) {
        const sx = (i * 13 + 2) % 29;
        const sy = (i * 9 + 4) % 29;
        pc.fillRect(sx, sy, 2, 1, "#e2c37d");
        pc.set(sx, sy - 1, "#fff0c4");
      }
    } else if (type === "path") {
      pc.fillRect(0, 0, 32, 32, "#e8c891");
      for (let i = 0; i < 14; i++) {
        const px = (i * 9 + 4) % 28;
        const py = (i * 11 + 3) % 28;
        pc.fillRect(px, py, 2, 1, "#d1ab6e");
        pc.set(px + 1, py + 1, "#f5ddb0");
      }
    } else if (type === "water") {
      pc.fillRect(0, 0, 32, 32, "#3898c4");
      const shift = frame === 1 ? 4 : 0;
      for (let row = 4; row < 30; row += 8) {
        const wx = (row * 3 + shift) % 24;
        pc.fillRect(wx, row, 7, 2, "#63bfe3");
        pc.fillRect(wx + 2, row - 1, 3, 1, "#b4ebff");
      }
    } else if (type === "dock") {
      pc.fillRect(0, 0, 32, 32, "#3898c4");
      pc.fillRect(2, 0, 28, 32, "#b87a42");
      for (let y = 0; y < 32; y += 6) {
        pc.fillRect(2, y, 28, 1, "#7a4c23");
        pc.fillRect(2, y + 1, 28, 1, "#d4975b");
      }
      pc.fillRect(2, 0, 2, 32, "#613918");
      pc.fillRect(28, 0, 2, 32, "#613918");
    } else if (type === "deep_sand") {
      // 심해 모래 바닥
      pc.fillRect(0, 0, 32, 32, "#1c587a");
      for (let i = 0; i < 14; i++) {
        const dx = (i * 11 + 2) % 28;
        const dy = (i * 7 + 3) % 28;
        pc.fillRect(dx, dy, 3, 1, "#256e94");
        pc.set(dx + 1, dy + 1, "#14425e");
      }
    } else if (type === "base_floor") {
      // 인어기지 고대 타일 바닥
      pc.fillRect(0, 0, 32, 32, "#2a6e82");
      pc.drawLine(0, 0, 31, 0, "#1d5163", 1);
      pc.drawLine(0, 0, 0, 31, "#1d5163", 1);
      pc.drawLine(1, 1, 30, 1, "#3f8fa6", 1);
      pc.fillRect(12, 12, 8, 8, "#348096");
    } else if (type === "base_wall") {
      // 심해 암벽 / 인어기지 성벽
      pc.fillRect(0, 0, 32, 32, "#132c45");
      pc.fillRect(2, 2, 28, 12, "#1e4263");
      pc.fillRect(2, 16, 13, 13, "#193857");
      pc.fillRect(17, 16, 13, 13, "#193857");
      pc.drawLine(2, 2, 29, 2, "#32648f", 1);
    } else if (type === "current_right" || type === "current_left") {
      // 해류 함정 타일 (흐르는 물결 화살표!)
      pc.fillRect(0, 0, 32, 32, "#1d6d8f");
      const shift = frame === 1 ? 4 : 0;
      const dir = type === "current_right" ? 1 : -1;
      for (let y = 7; y <= 25; y += 9) {
        const cx = ((14 + dir * shift + 32) % 22) + 5;
        pc.drawLine(cx - dir * 5, y, cx + dir * 5, y, "#8cf2ff", 2);
        pc.drawLine(cx + dir * 2, y - 3, cx + dir * 5, y, "#ffffff", 1);
        pc.drawLine(cx + dir * 2, y + 3, cx + dir * 5, y, "#ffffff", 1);
      }
    } else if (type === "gate_closed") {
      // 잠긴 고대 수문
      pc.fillRect(0, 0, 32, 32, "#1e3a54");
      for (let x = 4; x <= 28; x += 6) {
        pc.fillRect(x, 0, 3, 32, "#8ba6bf");
        pc.fillRect(x, 0, 1, 32, "#cfe4f7");
      }
      pc.fillRect(0, 13, 32, 6, "#d9a441");
      pc.fillRect(13, 11, 6, 10, "#ff5c70");
    } else if (type === "boss_portal") {
      // 대장인어 알현실 입구 포털
      pc.fillRect(0, 0, 32, 32, "#2a6e82");
      pc.fillCircle(16, 16, frame === 1 ? 12 : 10, "#e85d75");
      pc.fillCircle(16, 16, 6, "#ffd1dc");
    }

    return pc.toCanvas();
  }

  function buildAllSprites() {
    const dirs = ["down", "up", "left", "right"];
    const rabbit = {};

    [false, true].forEach((hasSuit) => {
      [false, true].forEach((hasSpear) => {
        const key = `${hasSuit ? "suit" : "base"}_${hasSpear ? "spear" : "hand"}`;
        rabbit[key] = {};
        dirs.forEach((dir) => {
          rabbit[key][dir] = [0, 1, 2].map((frame) =>
            createRabbitSprite({ frame, hasSuit, hasSpear, dir })
          );
        });
      });
    });

    return {
      rabbit,
      native: [createNativeSprite(0, 0), createNativeSprite(1, 0)],
      nativeTwoLeaf: [createNativeSprite(0, 1), createNativeSprite(1, 1)],
      mermaid: [createMermaidSprite(0), createMermaidSprite(1)],
      bossMermaid: [createBossMermaidSprite(0), createBossMermaidSprite(1)],
      immortalNative: [createImmortalNativeSprite(0), createImmortalNativeSprite(1)],
      immortalPortrait: createImmortalPortrait(),
      bossPortrait: {
        smug: createBossPortrait("smug"),
        angry: createBossPortrait("angry"),
        happy: createBossPortrait("happy"),
      },
      items: {
        suit: createSuitItemSprite(),
        spear: createSpearItemSprite(),
        onigiri: createOnigiriSprite(),
        letter: createLetterSprite(),
        meat: createMeatSprite(),
      },
      objects: {
        tree: createTreeSprite(),
        bush: createBushSprite(false),
        fakeBush: createBushSprite(true),
        hut: createHutSprite(),
        rock: createRockSprite(),
        sign: createSignSprite(),
        chestClosed: createChestSprite(false),
        chestOpen: createChestSprite(true),
        coral: createCoralSprite(false),
        fakeCoral: createCoralSprite(true),
        rhythmFishL: createRhythmFishSprite("gold"),
        rhythmFishR: createRhythmFishSprite("aqua"),
        geyserOff: createGeyserSprite("off"),
        geyserWarn: createGeyserSprite("warn"),
        geyserOn: createGeyserSprite("on"),
        urchinOn: createUrchinTrapSprite(true),
        urchinOff: createUrchinTrapSprite(false),
        clam: createClamCannonSprite(),
        switchOff: createSwitchSprite(false),
        switchOn: createSwitchSprite(true),
      },
      tiles: {
        grass: createTile("grass"),
        flower: createTile("flower"),
        sand: createTile("sand"),
        path: createTile("path"),
        water: [createTile("water", 0), createTile("water", 1)],
        dock: createTile("dock"),
        deep_sand: createTile("deep_sand"),
        base_floor: createTile("base_floor"),
        base_wall: createTile("base_wall"),
        current_right: [createTile("current_right", 0), createTile("current_right", 1)],
        current_left: [createTile("current_left", 0), createTile("current_left", 1)],
        gate_closed: createTile("gate_closed"),
        boss_portal: [createTile("boss_portal", 0), createTile("boss_portal", 1)],
      },
    };
  }

  /**
   * --------------------------------------------------------------------------
   * 8. 외부 스프라이트 시트(assets/sprites/*.png) 로더 & 슬라이싱 유틸
   * --------------------------------------------------------------------------
   * 대표님이 준비하신 스프라이트 시트(배경 투명화 완료 PNG)를 로드하여
   * 각 캐릭터의 128x128 애니메이션 프레임으로 자동 업그레이드합니다.
   * (file:// 더블클릭 환경에서도 CORS 에러 없이 drawImage만으로 완벽 작동!)
   */
  function sliceCell(img, col, row, cellSize = 128, flipX = false, overlayFn = null) {
    const c = document.createElement("canvas");
    c.width = cellSize;
    c.height = cellSize;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (flipX) {
      ctx.translate(cellSize, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      img,
      col * cellSize,
      row * cellSize,
      cellSize,
      cellSize,
      0,
      0,
      cellSize,
      cellSize
    );
    ctx.restore();
    if (overlayFn) overlayFn(ctx, cellSize);
    return c;
  }

  /** 토끼 스프라이트 위에 깔끔하게 합성하는 돌창 오버레이 (잠수복은 전용 픽셀 맞춤 시트 사용!) */
  function drawRabbitSpearOverlay(ctx, size, hasSpear, dir) {
    if (!hasSpear) return;
    const sx = dir === "left" ? size * 0.16 : size * 0.84;
    ctx.save();
    ctx.strokeStyle = "#3a2016";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, size * 0.25);
    ctx.lineTo(sx, size * 0.9);
    ctx.stroke();

    ctx.strokeStyle = "#965e2d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, size * 0.25);
    ctx.lineTo(sx, size * 0.9);
    ctx.stroke();

    // 뾰족한 돌촉
    ctx.fillStyle = "#3a2016";
    ctx.beginPath();
    ctx.moveTo(sx, size * 0.08);
    ctx.lineTo(sx - 9, size * 0.28);
    ctx.lineTo(sx + 9, size * 0.28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#aebbc7";
    ctx.beginPath();
    ctx.moveTo(sx, size * 0.12);
    ctx.lineTo(sx - 6, size * 0.26);
    ctx.lineTo(sx + 6, size * 0.26);
    ctx.closePath();
    ctx.fill();

    // 묶음 끈
    ctx.fillStyle = "#e8c88c";
    ctx.fillRect(sx - 5, size * 0.25, 10, 6);
    ctx.restore();
  }

  /** 원주민 숨쉬기 프레임 생성 */
  function createSquashVariant(img, scaleX, scaleY) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const dw = Math.round(128 * scaleX);
    const dh = Math.round(128 * scaleY);
    const dx = Math.round((128 - dw) / 2);
    const dy = 128 - dh;
    ctx.drawImage(img, 0, 0, 128, 128, dx, dy, dw, dh);
    return c;
  }

  /** 대화창 포트레이트용 96x96 캔버스 */
  function createPortraitFromCell(img, col, row, bgCol = "#f0c8ab") {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, 96, 96);
    ctx.drawImage(img, col * 128, row * 128, 128, 128, 2, 2, 92, 92);
    return c;
  }

  /**
   * 5장의 투명 PNG 스프라이트 시트(픽셀 맞춤 잠수복 포함)를 로드해 sprites 객체를 자동 업그레이드!
   */
  function loadExternalSpriteSheets(sprites, onComplete) {
    const files = {
      rabbit: "assets/sprites/rabbit_sheet.png",
      rabbitSuit: "assets/sprites/rabbit_suit_sheet.png",
      native: "assets/sprites/native_sheet.png",
      mermaid: "assets/sprites/mermaid_sheet.png",
      boss: "assets/sprites/boss_sheet.png",
    };

    const loaded = {};
    const keys = Object.keys(files);
    let remaining = keys.length;

    const finalize = () => {
      if (loaded.rabbit) {
        const baseImg = loaded.rabbit;
        const suitImg = loaded.rabbitSuit || loaded.rabbit;
        const dirs = ["down", "up", "left", "right"];
        [false, true].forEach((hasSuit) => {
          const srcImg = hasSuit ? suitImg : baseImg;
          [false, true].forEach((hasSpear) => {
            const key = `${hasSuit ? "suit" : "base"}_${hasSpear ? "spear" : "hand"}`;
            sprites.rabbit[key] = {};
            dirs.forEach((dir) => {
              const flip = dir === "left";
              const overlay = (ctx, s) => drawRabbitSpearOverlay(ctx, s, hasSpear, dir);
              sprites.rabbit[key][dir] = [0, 1, 2, 3].map((col) =>
                sliceCell(srcImg, col, 0, 128, flip, overlay)
              );
            });
          });
        });
        sprites.rabbitExtra = {
          jump: sliceCell(baseImg, 0, 1),
          run: sliceCell(baseImg, 1, 1),
          faint: sliceCell(baseImg, 2, 1),
          prone: sliceCell(baseImg, 3, 1),
        };
      }

      if (loaded.native) {
        const img = loaded.native;
        const f0 = createSquashVariant(img, 1.0, 1.0);
        const f1 = createSquashVariant(img, 1.04, 0.96);
        const f0Flip = sliceCell(f0, 0, 0, 128, true);
        const f1Flip = sliceCell(f1, 0, 0, 128, true);
        sprites.native = [f0, f1];
        sprites.nativeTwoLeaf = [f0Flip, f1Flip];
      }

      if (loaded.mermaid) {
        const img = loaded.mermaid;
        sprites.mermaid = [0, 1, 2, 3].map((col) => sliceCell(img, col, 0));
        sprites.mermaidChase = [0, 1, 2, 3].map((col) => sliceCell(img, col, 1));
        sprites.mermaidDeath = [0, 1, 2, 3, 4].map((col) => sliceCell(img, col, 2));
      }

      if (loaded.boss) {
        const img = loaded.boss;
        sprites.bossMermaid = [0, 1, 2, 3].map((col) => sliceCell(img, col, 0));
        sprites.bossAttack = [0, 1, 2, 3].map((col) => sliceCell(img, col, 1));
        sprites.bossDefeat = [0, 1, 2, 3].map((col) => sliceCell(img, col, 2));
        sprites.bossPortrait = {
          smug: createPortraitFromCell(img, 0, 0, "#f0c8ab"),
          happy: createPortraitFromCell(img, 1, 0, "#ffe4c4"),
          angry: createPortraitFromCell(img, 2, 1, "#f5b8b8"),
          defeated: createPortraitFromCell(img, 3, 2, "#d8d0e0"),
        };
      }

      sprites.sheetsLoaded = true;
      if (onComplete) onComplete(sprites);
    };

    keys.forEach((key) => {
      const img = new Image();
      img.onload = () => {
        loaded[key] = img;
        remaining -= 1;
        if (remaining === 0) finalize();
      };
      img.onerror = () => {
        remaining -= 1;
        if (remaining === 0) finalize();
      };
      img.src = files[key];
    });
  }

  global.PixelSprites = {
    buildAllSprites,
    loadExternalSpriteSheets,
  };
})(window);
