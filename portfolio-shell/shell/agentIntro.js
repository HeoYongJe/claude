/* eslint-disable */
// "에이전트 코드" 인트로 — 전체 페이지 버전(2026-11-11).
// 요청 핵심 3가지:
//  1. 모든 섹션·모든 요소에 적용(히어로만이 아니라 Think/Works/Principles/About/Contact까지).
//     → 사이트에 이미 있는 [data-reveal](섹션마다 체계적으로 붙어있던 "리빌 단위" 표시)을
//       그대로 재사용해 [data-build]로 전부 표시해뒀음(index.html) — 손으로 하나씩 고를
//       필요 없이 이미 있는 곳 전부, 빠짐없이 동일한 기준으로 적용됨.
//  2. 더 정확하게: 히어로 글래스 카드 7장은 `.yj-stage`가 3D로 기울어져 있고(rotateX/rotateY)
//     계속 둥실거리는 애니메이션이 돌고 있어, 뷰포트 기준 평면 사각형으로는 절대 정확히 못
//     맞춘다 — 이 카드들만 박스를 같은 3D 부모(.yj-stage) 안에 로컬 좌표로 넣어 똑같이
//     회전하게 하고, 박스 그리는 동안만 둥실거림을 멈춰서(animationPlayState) 정확히 맞춤.
//  3. 더 빠르게: 모든 타이밍을 짧게, 섹션당 병렬 에이전트 수를 늘림.
// + 완전히 빈 화면에서 시작(index.html 맨 위 인라인 스크립트 + styles.css의
//   `html.yj-intro-pending [data-build]{opacity:0}`로 깜빡임 없이 처리됨) → 히어로 완성 →
//   02 섹션으로 자동 스크롤 → 완성 → 03 → … → 마지막 섹션 완성 → 맨 위로 자동 스크롤.
//   2026-11-11: "새로고침해도 재생 안 됨"이 오히려 이상하다는 피드백 — 매 방문(새로고침 포함)
//   마다 재생(localStorage 제거). 클릭·키로 즉시 건너뛰기 가능(휠은 막기만 함).
// ⚠️ 2026-11-11 재지적 — "순서가 뒤죽박죽(히어로 짓다가 2섹션 갔다가 다시 히어로로)" 원인 발견:
//   script.js의 기존 히어로 패럴랙스(onScroll)가 같은 요소(eyebrow/title/sub/visual)의
//   opacity·transform을 스크롤 위치에 따라 동시에 건드리고 있었음 — 인트로가 자동 스크롤로
//   히어로를 지나가는 바로 그 구간(y < innerHeight*1.2)에서 두 시스템이 같은 속성을 서로 다른
//   값으로 계속 덮어써서 요소가 사라졌다 나타나는 것처럼 보였던 것(실제로 순서가 바뀐 게
//   아니라 이미 완성된 히어로가 패럴랙스 때문에 다시 흔들린 것). script.js에 `yj-intro-pending`
//   동안은 그 패럴랙스를 끄도록 수정해 해결.
(function () {
  "use strict";
  // ⚠️ 모바일/좁은 화면이나 reduced-motion이면 그냥 return만 하면, styles.css의
  // `html.yj-intro-pending [data-build]{opacity:0}`가 계속 걸린 채로 아무도 풀어주지 않아서
  // 콘텐츠가 영원히 안 보이는 버그가 생김(실측으로 발견) — 이 경우엔 클래스를 직접 지워서
  // 그 CSS 규칙 자체가 더 이상 안 걸리게 하고, 애니메이션 없이 평소처럼 바로 보이게 함.
  if (window.innerWidth < 961 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.remove("yj-intro-pending");
    return;
  }
  if (!document.documentElement.classList.contains("yj-intro-pending")) return; // 방어적 가드(이 클래스는 항상 붙어있어야 정상)

  // ---- 타이밍(2026-11-11: "너무 빠르다" 재지적으로 조금 늘림) ----
  const MOVE_MS = 105; // 2026-12-24: "조금만 더 빠르게" 요청 두 번 반영(230 → 140 → 105)
  const GROW_MS = 105;
  const HOLD_MS = 120;
  const CLEAR_MS = 70;
  const TYPE_MS = 7;
  const TYPE_STEP = 2; // 한 번에 써지는 글자 수 — 타이머는 4ms 밑으로 못 내려가서 글자 수로 속도를 올린다
  const SCROLL_MS = 480; // 2026-11-11: 이징을 ease-in-out으로 바꾸면서 살짝 늘려 더 여유롭게
  const AGENTS_WIDE = 5; // 한 묶음(웨이브)당 동시 작업 커서 수

  // ⚠️ 2026-11-11 "강약조절" 요청 — 내비 링크·스킬 칩처럼 작고 수가 많은 조각들을 제목/아이콘과
  // 똑같이 느긋한 속도로 하나씩 지으니 답답하다는 피드백. 요소 자체의 실제 렌더링 크기로
  // "작은 배지류"(내비 링크, 칩, 태그 등)인지 "의미 있는 제목/아이콘/문단"인지 자동 구분해서,
  // 작은 쪽만 훨씬 빠른 속도로 진행한다(순서는 그대로 하나씩 — 속도만 다름). 특정 클래스 이름을
  // 하드코딩하지 않고 크기로만 판정해서, 나중에 비슷한 작은 UI가 추가돼도 자동으로 똑같이 빨라짐.
  const PACE_NORMAL = { move: MOVE_MS, grow: GROW_MS, hold: HOLD_MS, clear: CLEAR_MS, type: TYPE_MS };
  const PACE_FAST = { move: 45, grow: 45, hold: 40, clear: 30, type: 3 };
  // ⚠️ 2026-11-11 "NAV 만들 때 좀 더 빠르게" 요청 — 내비 링크 5개처럼 "동급 조각이 여러 개"인
  // 묶음은 하나씩 순서대로 지어도(앞서 요청한 순서 보장은 그대로 유지) 더 빠르게 훑고 지나가게.
  const PACE_RAPID = { move: 22, grow: 22, hold: 18, clear: 15, type: 2 };
  function paceFor(el) {
    const r = el.getBoundingClientRect();
    return r.width <= 150 && r.height <= 42 ? PACE_FAST : PACE_NORMAL;
  }

  // 2026-11-12: "커서가 너무 많다" 피드백 — 실측(그룹별 [data-build] 요소를 nextCursor()
  // 라운드로빈 순서대로 시뮬레이션해 커서별 담당 영역 bounding rect 합산)으로 활동 영역이
  // 가장 적은 커서를 확정해 1개만 제거. rgb(94,210,180)(teal)이 1440px에서 161,120px²,
  // 1920px에서 230,308px²로 다른 5개(각 251k~790k px²)보다 뚜렷이 작아 제거 대상으로 선정.
  const COLORS = [
    "rgb(51,102,255)", "rgb(120,160,255)", "rgb(167,139,250)",
    "rgb(255,159,67)", "rgb(255,107,157)",
  ];

  function wait(ms) {
    return new Promise((r) => {
      if (ABORTED) { r(); return; }
      setTimeout(r, ms);
    });
  }

  // ---- 전역 상태 ----
  let ABORTED = false;
  // el -> { kind: 'type'|'reveal'(리프) | 'container'(더 잘게 쪼갠 하위 요소들이 있음),
  //         originalHTML(type일 때만), kids(container일 때만, 자식 빌드 대상들) }
  const REGISTRY = new Map();

  // ⚠️ 2026-11-11 "더 잘게 쪼개서, 더 많은 커서가 각자 만드는 것처럼" 요청으로 추가.
  // 예전엔 index.html에 미리 박아둔 [data-build] 하나하나(카드 전체, 칩 묶음 전체 등)를
  // 통째로 한 개의 박스로만 지었음. 이제는 그 안의 실제 "조각"(아이콘/제목/설명/칩 하나하나
  // /내비 링크 하나하나 등)까지 재귀적으로 찾아내 각자 자기 커서로 따로 짓게 한다.
  //  - 어떤 자식이 "그냥 문장의 일부"(예: 제목 안의 <em> 강조색)인지, 아니면 "독자적인 조각"
  //    (칩 배지, 아이콘, 카드 안의 소제목 등)인지는 CSS 계산값 display로 구분한다: 진짜 순수
  //    inline(자기 박스가 없는 텍스트 장식)이면 문장의 일부로 보고 안 쪼갠다. flex/grid 안의
  //    자식은 브라우저가 자동으로 "blockify"해서 display가 inline이어도 계산값은 block/flex
  //    등으로 나오므로, 실제로 레이아웃 박스를 갖는(=쪼갤 가치가 있는) 자식과 자연스럽게
  //    구분된다.
  //  - 점 하나짜리 장식(스킬 칩 앞의 색 점 등 16×10px 미만)은 너무 작아 박스를 그려봐야 의미가
  //    없으므로 "쪼갤 자식" 후보에서 제외(부모 쪽 리프에 묻어서 같이 보임).
  //  - SVG(아이콘 그림) 내부는 절대 더 안 쪼갠다(의미 없고 깨지기 쉬움) — svg 자신이나 svg를
  //    담은 아이콘 래퍼는 항상 "그 자체가 리프"로 멈춘다.
  //  - 히어로의 글래스 카드 7장(`.yj-stage` 안)은 3D 로컬 박스 보정이 카드 단위로만 맞춰져
  //    있어 더 쪼개면 내부 요소 좌표가 깨짐 — `.yj-stage` 안의 요소는 항상 리프로 고정.
  function isProseInline(el) {
    return el.tagName === "BR" || getComputedStyle(el).display === "inline";
  }
  function isTinyDecorative(el) {
    const r = el.getBoundingClientRect();
    return r.width < 16 || r.height < 10;
  }
  // 바로 이 요소에 직접 매달린(=자식 요소 안이 아니라 el 자신의 childNodes에 바로 있는) 의미
  // 있는 텍스트가 있는지. 있으면 "문장"(예: 버튼 라벨+화살표, 제목+강조 스팬)이므로 절대
  // 쪼개지 않는다 — 어떤 자식의 display가 뭐든(flex 안에서 blockify 됐든) 상관없이, 이미
  // typeInto가 중첩 태그를 그대로 보존하며 통째로 타이핑하는 걸 더 잘 처리한다.
  function hasOwnText(el) {
    return Array.from(el.childNodes).some(
      (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0
    );
  }
  function explodableChildren(el) {
    if (el instanceof SVGElement || el.closest(".yj-stage")) return [];
    if (hasOwnText(el)) return [];
    const kids = Array.from(el.children).filter(
      (c) => !(c instanceof SVGElement) && !isTinyDecorative(c)
    );
    if (kids.length < 2) return []; // 쪼갤 조각이 2개는 돼야 쪼갤 가치가 있음
    if (kids.every(isProseInline)) return []; // 전부 순수 inline 텍스트 조각 — 문장이므로 안 쪼갬
    return kids;
  }
  function classify(el) {
    if (!el.children.length) return "type";
    if (Array.from(el.children).some((c) => c instanceof SVGElement)) return "reveal";
    return Array.from(el.children).every(isProseInline) ? "type" : "reveal";
  }
  // 요소 하나를 등록 — 더 쪼갤 수 있으면 'container'로 기록하고 자식들을 재귀 등록(각 리프는
  // 지금 당장 opacity:0으로 숨김, 깊이와 무관하게 전부 — 조상이 나중에 한꺼번에 보여져도
  // 각자 자기 차례가 올 때까지는 숨어있어야 하므로).
  function registerTree(el) {
    const kids = explodableChildren(el);
    if (!kids.length) {
      const kind = classify(el);
      REGISTRY.set(el, { kind, originalHTML: kind === "type" ? el.innerHTML : null });
      el.style.transition = "none";
      el.style.opacity = "0";
      return;
    }
    REGISTRY.set(el, { kind: "container", kids });
    kids.forEach(registerTree);
  }

  // ---- 오버레이(뷰포트 고정 — 핸들·배지·대부분의 박스) ----
  const overlay = document.createElement("div");
  overlay.id = "agent-cursor-overlay";
  overlay.setAttribute("aria-hidden", "true");
  document.body.appendChild(overlay);

  function makeCursor(color) {
    const el = document.createElement("div");
    el.className = "ac-cursor";
    el.innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M3 2 L3 19 L7.2 15.2 L10.2 22 L13 20.7 L10 13.8 L16.5 13.8 Z" fill="' +
      color + '" stroke="#070a11" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    overlay.appendChild(el);
    return el;
  }
  // ⚠️ 2026-11-11 "커서가 사라지지 않고 쭉 보이면서 돌아다니게" 요청 — 예전엔 요소 하나 지을
  // 때마다 커서를 새로 만들고(makeCursor) 다 짓고 나면 지웠음(opacity:0 후 remove) — 그래서
  // 웨이브가 끝나거나 섹션이 바뀔 때마다 커서가 사라졌다가 다음 자리에서 다시 나타났음. 이제는
  // 색상별로 커서를 처음에 딱 한 번만 만들어 전체 인트로가 끝날 때까지 재사용 — 박스·핸들·배지
  // (그릴 때마다 표시되는 "지금 이거 짓는 중" 표식)만 요소 하나 끝날 때마다 사라지고, 커서
  // 화살표 자체는 마지막 위치에 그대로 남아있다가 다음 차례가 되면(drawBox) 그 다음 자리로
  // 부드럽게(기존 CSS transition) 이동한다 — 여러 에이전트가 화면에 계속 상주하며 돌아다니는
  // 느낌.
  const CURSOR_POOL = COLORS.map(makeCursor);
  // ⚠️ 2026-11-11 재지적 "커서가 3개만 일하고 나머지(주황·민트)는 계속 논다" — 원인: 웨이브마다
  // 커서를 `k % 길이`로(웨이브 안에서 0번부터 다시) 배정했는데, 실제 사이트 대부분의 웨이브가
  // 2~3개짜리(해더 3개, 카드 3장 등)라 앞쪽 인덱스(0,1,2)만 거의 매번 쓰이고 뒤쪽(3,4,5)은
  // 웨이브가 어쩌다 4~5개로 큰 몇 번(히어로 카드, Think 스텝)만 걸림 — 실측상 사용 횟수가
  // 8~16회 대 2~3회로 크게 치우침. 해결: 웨이브마다 0번으로 리셋하지 않고, 전체 인트로에 걸쳐
  // 계속 돌아가는 전역 포인터(CURSOR_RR)로 배정 — 작은 웨이브가 연달아 나와도 다음 웨이브는
  // 이어서 다음 순번 커서부터 받으므로, 인트로 전체로 보면 모든 커서가 고르게(실측상 7~8회씩)
  // 작업에 참여하게 됨.
  let CURSOR_RR = 0;
  function nextCursor() {
    const idx = CURSOR_RR % CURSOR_POOL.length;
    CURSOR_RR++;
    return { cursor: CURSOR_POOL[idx], color: COLORS[idx] };
  }
  function makeBoxSet(color, parent) {
    const el = document.createElement("div");
    el.className = "ac-box";
    el.style.borderColor = color;
    parent.appendChild(el);
    const handles = [];
    for (let i = 0; i < 4; i++) {
      const h = document.createElement("div");
      h.className = "ac-handle";
      h.style.borderColor = color;
      overlay.appendChild(h); // 핸들은 항상 뷰포트 고정(점 표시라 기울어진 요소에도 그대로 정확)
      handles.push(h);
    }
    const badge = document.createElement("div");
    badge.className = "ac-badge";
    badge.style.background = color;
    overlay.appendChild(badge); // 배지도 항상 뷰포트 고정(3D 안에 두면 글자가 비스듬히 누움)
    return { el, handles, badge };
  }
  function placeHandles(handles, x, y, w, h) {
    const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]];
    handles.forEach((hd, i) => { hd.style.left = pts[i][0] + "px"; hd.style.top = pts[i][1] + "px"; });
  }
  function removeBoxSet(box) {
    box.el.remove();
    box.handles.forEach((h) => h.remove());
    box.badge.remove();
  }

  function localRectOf(el) {
    const cs = getComputedStyle(el);
    return {
      left: parseFloat(cs.left) || 0,
      top: parseFloat(cs.top) || 0,
      width: parseFloat(cs.width) || 0,
      height: parseFloat(cs.height) || 0,
    };
  }

  // 커서 이동 + 박스를 실제 크기까지 드래그로 확장 — 3D 스테이지 안의 요소(글래스 카드)는
  // 박스 "테두리"만 같은 3D 부모 안에 로컬 좌표로 그려 정확히 겹치게 하고(핸들·배지는
  // 그냥 뷰포트 좌표), 그 외 모든 요소는 통째로 뷰포트 기준.
  async function drawBox(cursor, color, el, pace) {
    const stage = el.closest(".yj-stage");
    if (stage) el.style.animationPlayState = "paused";

    const vRect = el.getBoundingClientRect();
    if (!vRect.width || !vRect.height) { if (stage) el.style.animationPlayState = ""; return null; }
    const boxRect = stage ? localRectOf(el) : vRect;
    if (!boxRect.width || !boxRect.height) { if (stage) el.style.animationPlayState = ""; return null; }

    cursor.style.opacity = "1";
    cursor.style.left = vRect.left + "px";
    cursor.style.top = vRect.top + "px";
    await wait(pace.move);
    if (ABORTED) { if (stage) el.style.animationPlayState = ""; return vRect; }

    const box = makeBoxSet(color, stage || overlay);
    box.el.style.left = boxRect.left + "px";
    box.el.style.top = boxRect.top + "px";
    box.el.style.width = "0px";
    box.el.style.height = "0px";
    box.el.style.opacity = "1";
    void box.el.offsetWidth;
    box.el.style.width = boxRect.width + "px";
    box.el.style.height = boxRect.height + "px";
    cursor.style.left = vRect.left + vRect.width + "px";
    cursor.style.top = vRect.top + vRect.height + "px";
    await wait(pace.grow);

    placeHandles(box.handles, vRect.left, vRect.top, vRect.width, vRect.height);
    box.handles.forEach((h) => (h.style.opacity = "1"));
    box.badge.textContent = Math.round(vRect.width) + " × " + Math.round(vRect.height);
    box.badge.style.left = vRect.left + vRect.width + 8 + "px";
    box.badge.style.top = vRect.top + vRect.height + 6 + "px";
    box.badge.style.opacity = "1";

    return { vRect, box, stage };
  }

  // 커서 화살표 자체는 건드리지 않는다(계속 보여야 함) — 박스·핸들·배지만 지운다.
  function clearBox(cursor, drawn, pace) {
    if (!drawn || !drawn.box) return;
    drawn.box.el.style.opacity = "0";
    drawn.box.handles.forEach((h) => (h.style.opacity = "0"));
    drawn.box.badge.style.opacity = "0";
    setTimeout(() => removeBoxSet(drawn.box), pace.clear + 40);
  }

  // ⚠️ 2026-11-11 "멈춰 서있지 말고 자유롭게 돌아다니다가 할 일이 생기면 그 자리로 가서 짓고,
  // 끝나면 다시 자유롭게 돌아다니게" 요청 — 커서가 할 일이 없는 동안 화면 안에서 계속
  // 무작위로 떠다니도록(살아있는 느낌) 한다. 실제 할 일이 생기면(buildGroup이 그
  // 커서를 다음 작업에 배정) 떠다니기를 멈추고 drawBox가 실제 목표 위치로 데려간다.
  // ⚠️ 재지적 "더 빠릿빠릿하게, 분주하게 작업하는 것처럼" — 느긋한 ease-in-out 드리프트(0.9~
  // 1.6초짜리 한 걸음)는 "자유롭다"기보다 "둥둥 떠다닌다"에 가까워 보였음. 한 걸음 지속시간을
  // 훨씬 짧게(0.22~0.4초) 줄이고, 끝에서 스냅되듯 멈추는 ease-out 곡선으로 바꿔서 빠르게
  // 휙휙 움직이는("분주히 일하는") 느낌으로.
  const WANDER_EASE = "cubic-bezier(.16,1,.3,1)";
  const WANDER_TIMERS = new Map(); // cursor -> timeoutId
  function stopWander(cursor) {
    const t = WANDER_TIMERS.get(cursor);
    if (t) { clearTimeout(t); WANDER_TIMERS.delete(cursor); }
    cursor.style.transition = ""; // 다음 실제 빌드 이동은 CSS 기본 전환 속도로 돌아가게
  }
  function startWander(cursor) {
    if (ABORTED || skipped) return;
    const step = () => {
      if (ABORTED || skipped) return;
      const curLeft = parseFloat(cursor.style.left) || window.innerWidth / 2;
      const curTop = parseFloat(cursor.style.top) || window.innerHeight / 2;
      const nx = Math.min(window.innerWidth - 40, Math.max(20, curLeft + (Math.random() - 0.5) * 360));
      const ny = Math.min(window.innerHeight - 60, Math.max(80, curTop + (Math.random() - 0.5) * 260));
      const dur = 220 + Math.random() * 180;
      cursor.style.transition =
        `left ${dur}ms ${WANDER_EASE}, top ${dur}ms ${WANDER_EASE}, opacity .18s ease`;
      cursor.style.left = nx + "px";
      cursor.style.top = ny + "px";
      // 쉬는 시간 없이(전환이 끝나는 즉시) 바로 다음 목적지로 — 멈춰 서는 구간이 없어진다.
      WANDER_TIMERS.set(cursor, setTimeout(step, dur));
    };
    step();
  }
  function stopAllWander() {
    CURSOR_POOL.forEach(stopWander);
  }

  // ---- 타이핑(중첩 태그·<br> 보존) ----
  async function typeInto(sourceNode, mountParent, speed) {
    for (const node of Array.from(sourceNode.childNodes)) {
      if (ABORTED) return;
      if (node.nodeType === Node.TEXT_NODE) {
        const textNode = document.createTextNode("");
        mountParent.appendChild(textNode);
        const text = node.textContent;
        for (let i = 0; i < text.length; i += TYPE_STEP) {
          if (ABORTED) { textNode.textContent = text; return; }
          textNode.textContent += text.slice(i, i + TYPE_STEP);
          await wait(speed);
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === "BR") {
          mountParent.appendChild(document.createElement("br"));
        } else {
          const clone = node.cloneNode(false);
          mountParent.appendChild(clone);
          await typeInto(node, clone, speed);
        }
      }
    }
  }

  async function buildOne(agentColor, cursor, el, rapid) {
    if (ABORTED) return;
    const info = REGISTRY.get(el);
    if (!info) return;
    el.style.transition = "none";
    el.style.transform = "none";

    // ⚠️ 2026-11-11 "강약조절" 요청 — 내비 링크·스킬 칩처럼 작고 수가 많은 조각은 더 빠르게,
    // 제목·아이콘·문단처럼 의미 있는 덩어리는 기존 속도 그대로. el 자신의 실제 렌더링 크기로
    // 자동 판정(paceFor) — 쪼개진 모든 레벨에서 공통으로 적용되므로 하드코딩 없이 일관됨.
    // 컨테이너(카드처럼 안에 또 쪼갤 내용이 있는 요소)의 "바깥 틀" 자체는 내용이 아니라 그냥
    // 레이아웃 뼈대라, 크기와 무관하게 항상 빠르게 스케치하고 넘어간다(안쪽 진짜 내용은 각자
    // paceFor로 알맞은 속도로 지어짐) — 안 그러면 카드처럼 여러 단계로 중첩된 곳에서 매
    // 단계마다 "바깥 틀 그리기" 시간이 더해져 체감 속도가 눈에 띄게 느려짐.
    // `rapid`: 형제가 4개 이상인 "동급 묶음"(내비 링크 5개, 칩 5개 등) 안에서 내려오는 신호 —
    // 이미 작은(PACE_FAST) 요소라면 한 단계 더 빠른 PACE_RAPID로, 의미 있는 큰 요소는 그대로.
    let pace = info.kind === "container" ? PACE_FAST : paceFor(el);
    if (rapid && pace !== PACE_NORMAL) pace = PACE_RAPID;
    const drawn = await drawBox(cursor, agentColor, el, pace);
    const stage = el.closest(".yj-stage");

    if (info.kind === "container") {
      // 바깥 틀만 먼저 그려두고(위 drawBox), 안쪽 "진짜 조각"들은 opacity:0으로 이미 숨겨둔
      // 채로 하나씩 차례대로 짓는다(같은 커서 재사용 — "이 카드는 이 에이전트 하나가 맡아서
      // 위에서부터 순서대로 완성해나간다"는 느낌).
      // ⚠️ 2026-11-11 재지적 — "아이콘 4개가 한꺼번에 나오고 그 아래 글자 4개가 또 한꺼번에
      // 나온다"(Think 스텝 카드: 아이콘과 제목이 "같은 웨이브"라 Promise.all로 전부 동시에
      // 진행됐던 것) — 카드 내부 조각들은 병렬(buildGroup)이 아니라 순차(for await)로 지어야
      // "아이콘 → 그 아래 제목" 순서가 보장됨. 카드 간(스텝1~4) 병렬성은 바깥 buildGroup의
      // Promise.all이 그대로 담당하므로 그대로 유지됨.
      el.style.opacity = "1";
      const kidsRapid = rapid || info.kids.length >= 4;
      for (const kid of info.kids) {
        if (ABORTED) break;
        await buildOne(agentColor, cursor, kid, kidsRapid);
      }
    } else if (info.kind === "type") {
      const original = document.createDocumentFragment();
      Array.from(el.childNodes).forEach((n) => original.appendChild(n.cloneNode(true)));
      el.style.opacity = "1";
      el.innerHTML = "";
      if (ABORTED) { el.innerHTML = info.originalHTML; }
      else await typeInto(original, el, pace.type);
    } else {
      el.style.transition = "opacity .28s cubic-bezier(.2,.7,.2,1)";
      el.style.opacity = "1";
    }
    if (stage) el.style.animationPlayState = "";

    await wait(pace.hold);
    clearBox(cursor, drawn, pace);
    await wait(pace.clear);
  }

  // 한 묶음(섹션)의 요소들을 N개 병렬 커서로 나눠 돌림.
  // ⚠️ 2026-11-11 재지적 "첫 덩어리들 타이밍이 어긋난다" — 실측으로 2단계 원인을 확정:
  //  1차: 예전엔 레인마다 `idx % lanes`로 자기 몫을 뽑아 독립적으로(서로 기다리지 않고) 쭉
  //     진행했음 — reveal류(즉시 opacity만 바뀜, ~460ms)는 type류(글자 수만큼 타이핑,
  //     700~1200ms)보다 항상 먼저 끝나버려서, 전혀 다른 다음 섹션/다음 줄 요소가 아직 타이핑
  //     중인 제목보다 먼저 완성되는 게 실측됨(Contact: 타이틀이 19619ms로 가장 늦게 끝나는데
  //     Email 카드는 407ms 먼저 끝남). → 레인을 독립 큐 대신 "웨이브"로 바꿔 Promise.all로
  //     한 웨이브가 전부 끝나야 다음 웨이브로 넘어가게 1차 수정.
  //  2차(더 근본 원인): 웨이브를 그냥 문서 순서 4개씩 끊으면, "제목(해더)"과 "그 아래 첫 번째
  //     줄(스텝/스킬/카드) 중 하나"가 우연히 같은 웨이브에 같이 묶여버림 — Think 섹션 실측:
  //     eyebrow+title+lead(해더, 3개)와 "01. Information"(스텝 줄의 첫 요소, 전혀 다른 그룹)이
  //     한 웨이브에 섞여서, 짧은 "01. Information"만 먼저 끝나고(8921ms) 나머지 해더 텍스트는
  //     한참 더 타이핑 중(9160/9541ms)인 채로 남아 "첫 덩어리가 어긋나 보이는" 현상의 진짜
  //     원인이었음. 해결: 웨이브 경계를 고정 개수(4개)가 아니라 **실제 마크업에서 같은 부모를
  //     공유하는 형제 요소 단위**로 나눔 — index.html을 보면 eyebrow/title/lead는 항상 같은
  //     해더용 `<div>`의 자식이고, 스텝/스킬그룹/카드는 항상 별도 줄 컨테이너(`.yj-steps`/
  //     `.yj-skills`/`.yj-contact-grid`)의 자식이라 이 기준이면 "해더 묶음"과 "줄 묶음"이
  //     구조적으로 절대 섞이지 않는다(한 부모의 자식이 4개 넘으면 그 안에서만 추가로 나눔).
  async function buildGroup(elements) {
    if (!elements.length) return;
    const maxLanes = AGENTS_WIDE;
    let i = 0;
    while (i < elements.length) {
      let j = i + 1;
      while (j < elements.length && elements[j].parentElement === elements[i].parentElement && (j - i) < maxLanes) j++;
      const wave = elements.slice(i, j);
      // 커서는 매번 새로 안 만들고 CURSOR_POOL에서 재사용(화면에서 안 사라지게). 이 "묶음
      // 단위" 작업을 맡는 순간만 떠다니기를 멈추고(stopWander) 실제 목표로 이동시키며,
      // 그 작업(내부 재귀 포함) 전체가 끝나면 다시 자유롭게 떠다니게(startWander) 한다 —
      // 한 카드/스텝을 짓는 도중에는 안 멈추고 쭉 이어지게, 카드와 카드 "사이"에서만 떠다님.
      await Promise.all(
        wave.map((el) => {
          const { cursor, color } = nextCursor();
          stopWander(cursor);
          return buildOne(color, cursor, el).then(() => startWander(cursor));
        })
      );
      i = j;
    }
  }

  // ---- 섹션 간 자동 스크롤 ----
  // ⚠️ 2026-11-11 "이징을 넘어서 최대한 부드럽게" 요청 — 예전 easeOutCubic은 시작 속도가 이미
  // 최고 속도라(가속 구간이 없음) 스크롤이 "툭" 치고 나가는 것처럼 보일 수 있었음. 천천히
  // 가속했다가 천천히 감속하는 easeInOutQuint로 바꿔 시작·끝 모두 더 부드럽게, 지속시간도
  // 살짝 늘려 서두르지 않는 느낌으로.
  function easeInOutQuint(p) {
    return p < 0.5 ? 16 * p * p * p * p * p : 1 - Math.pow(-2 * p + 2, 5) / 2;
  }
  function animateScrollTo(targetY, duration) {
    return new Promise((resolve) => {
      if (ABORTED) { window.scrollTo(0, targetY); resolve(); return; }
      const startY = window.scrollY;
      const delta = targetY - startY;
      if (Math.abs(delta) < 2) { resolve(); return; }
      const t0 = performance.now();
      function step(now) {
        if (ABORTED) { resolve(); return; }
        const p = Math.min((now - t0) / duration, 1);
        window.scrollTo(0, startY + delta * easeInOutQuint(p));
        if (p < 1) requestAnimationFrame(step);
        else resolve();
      }
      requestAnimationFrame(step);
    });
  }

  // ---- 스크롤 잠금(사용자 입력만 차단 — 우리 쪽 window.scrollTo는 그대로 동작) ----
  // ⚠️ html(documentElement)에도 overflow:hidden을 걸면 스크롤 컨테이너 자체가 없어져서 우리
  // 쪽 window.scrollTo까지 같이 막혀버림 — body에만 건다(기존 프리로더와 같은 방식).
  const BLOCK_KEYS = new Set([" ", "PageDown", "PageUp", "Home", "End", "ArrowDown", "ArrowUp"]);
  function blockKey(e) { if (BLOCK_KEYS.has(e.key)) e.preventDefault(); }
  function blockWheel(e) { e.preventDefault(); }
  function blockTouch(e) { e.preventDefault(); }
  function lockScroll() {
    document.body.classList.add("yj-noscroll");
    window.addEventListener("keydown", blockKey, { capture: true });
    window.addEventListener("wheel", blockWheel, { passive: false });
    window.addEventListener("touchmove", blockTouch, { passive: false });
  }
  function unlockScroll() {
    document.body.classList.remove("yj-noscroll");
    window.removeEventListener("keydown", blockKey, { capture: true });
    window.removeEventListener("wheel", blockWheel, { passive: false });
    window.removeEventListener("touchmove", blockTouch, { passive: false });
  }

  // ---- 건너뛰기: 즉시 전부 완성 상태로 ----
  function forceFinishAll() {
    REGISTRY.forEach((info, el) => {
      el.style.transition = "none";
      el.style.opacity = "1";
      el.style.transform = "none";
      if (info.kind === "type") el.innerHTML = info.originalHTML;
      if (el.closest(".yj-stage")) el.style.animationPlayState = "";
    });
  }
  let skipped = false;
  function skipIntro() {
    if (skipped) return;
    skipped = true;
    ABORTED = true;
    stopAllWander();
    forceFinishAll();
    overlay.remove();
    window.scrollTo(0, 0);
    unlockScroll();
    document.documentElement.classList.remove("yj-intro-pending");
    window.removeEventListener("click", skipIntro, true);
    window.removeEventListener("keydown", skipIntro, true);
  }

  // ⚠️ 2026-11-11 재지적 "순서가 뒤죽박죽" — 실제 원인: 아래 안전장치 setTimeout(6000ms)이
  // MutationObserver가 정상적으로 먼저 발동해도 취소되지 않고 그대로 남아있어서, 6초 뒤에
  // cb()가 또 한 번 호출됨 — 전체 시퀀스가 통째로 두 번(서로 독립적으로) 동시에 돌면서 둘이
  // 서로 다른 목표로 스크롤을 다투는 바람에 화면이 왔다갔다하는 것처럼 보였던 것. cb()가
  // 정확히 한 번만 불리도록 수정.
  function afterPreloader(cb) {
    const preloader = document.getElementById("yj-preloader");
    if (!preloader) { cb(); return; }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      mo.disconnect();
      clearTimeout(timer);
      cb();
    };
    const mo = new MutationObserver(() => {
      if (!document.getElementById("yj-preloader")) finish();
    });
    mo.observe(document.body, { childList: true });
    const timer = setTimeout(finish, 6000);
  }

  afterPreloader(async () => {
    if (skipped) return;
    lockScroll();
    window.scrollTo(0, 0);
    window.addEventListener("click", skipIntro, true);
    window.addEventListener("keydown", skipIntro, true);

    // 레지스트리 구성(원본 보존, 재귀적으로 더 잘게) — 건너뛰기가 언제 눌려도 즉시 복원 가능해야 함.
    const all = Array.from(document.querySelectorAll("[data-build]"));
    all.forEach(registerTree);

    const nav = document.getElementById("yj-nav");
    const hero = document.getElementById("top");
    const laterSections = ["think", "works", "principles", "about", "contact"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    const group0 = all.filter((el) => (nav && nav.contains(el)) || (hero && hero.contains(el)));
    const groups = [{ els: group0 }];
    laterSections.forEach((sec) => {
      groups.push({ y: null, sectionEl: sec, els: all.filter((el) => sec.contains(el)) });
    });

    for (const g of groups) {
      if (skipped) break;
      if (g.sectionEl) {
        const targetY = g.sectionEl.getBoundingClientRect().top + window.scrollY;
        await animateScrollTo(targetY, SCROLL_MS);
      }
      if (skipped) break;
      await buildGroup(g.els);
    }

    if (!skipped) {
      await animateScrollTo(0, SCROLL_MS);
      stopAllWander();
      overlay.remove();
      unlockScroll();
      document.documentElement.classList.remove("yj-intro-pending");
      window.removeEventListener("click", skipIntro, true);
      window.removeEventListener("keydown", skipIntro, true);
    }
  });
})();
