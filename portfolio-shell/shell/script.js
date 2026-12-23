// YUJIN Portfolio — scroll interactions (vanilla JS, no dependencies)
// 표현(색·배경·패딩)은 styles.css가 담당하고, 여기서는 상태 클래스와
// 스크롤 값에 비례하는 값(진행률·패럴랙스)만 다룬다.
(function () {
  const q = (s) => document.querySelector(s);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bar = q("#yj-bar");
  const nav = q("#yj-nav");
  const eyebrow = q("#yj-eyebrow");
  const title = q("#yj-title");
  const sub = q("#yj-sub");
  const visual = q("#yj-visual");
  const navLinks = Array.from(document.querySelectorAll(".yj-navlink"));
  const sections = ["top", "works", "about", "contact"].map((id) => document.getElementById(id));

  // ---- scroll: progress bar, nav state, hero parallax, active link ----
  let ticking = false;
  function onScroll() {
    const y = window.scrollY || window.pageYOffset;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    if (nav) nav.classList.toggle("is-solid", y > 60);
    // 2026-11-11: 에이전트 코드 인트로가 자동 스크롤로 히어로를 벗어날 때 이 히어로 패럴랙스가
    // 같은 요소(eyebrow/title/sub/visual)의 opacity·transform을 동시에 건드려서 인트로가 막
    // 완성해둔 모습과 충돌 — 요소가 사라졌다 나타나는 것처럼 보이던 "뒤죽박죽" 현상의 원인.
    // 인트로가 끝나기 전(`yj-intro-pending`)에는 이 효과를 끈다.
    if (y < window.innerHeight * 1.2 && !document.documentElement.classList.contains("yj-intro-pending")) {
      if (eyebrow) eyebrow.style.opacity = String(Math.max(0, 1 - y / 300));
      if (title) title.style.transform = `translateY(${y * -0.05}px)`;
      if (sub) sub.style.opacity = String(Math.max(0, 1 - y / 420));
      if (visual) visual.style.transform = `translateY(${y * 0.12}px)`;
    }
    const mid = y + window.innerHeight * 0.4;
    let cur = "top";
    sections.forEach((sec) => { if (sec && sec.offsetTop <= mid) cur = sec.id; });
    const map = { top: "top", think: "top", works: "works", principles: "works", about: "about", contact: "contact" };
    const active = map[cur] || cur;
    navLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("data-nav") === active));
    ticking = false;
  }
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---- 모바일 햄버거 메뉴(640px 이하, styles.css 참고) ----
  (function () {
    const burger = q("#yj-nav-burger");
    const menu = q("#yj-nav-menu");
    const backdrop = q("#yj-nav-backdrop");
    if (!burger || !menu || !backdrop) return;

    function setOpen(open) {
      burger.setAttribute("aria-expanded", String(open));
      menu.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      document.body.classList.toggle("yj-noscroll", open);
    }
    burger.addEventListener("click", () => setOpen(burger.getAttribute("aria-expanded") !== "true"));
    backdrop.addEventListener("click", () => setOpen(false));
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
    // 좁은 화면에서 열어둔 채로 데스크톱 폭까지 리사이즈되면(또는 그 반대) 잔상 없이 초기화.
    window.addEventListener("resize", () => { if (window.innerWidth > 640) setOpen(false); });
  })();

  // ---- smooth scroll (lerp) ----
  // 네이티브 스크롤 위치는 그대로 두고(=scrollY 정확 → 패럴랙스/리빌/앵커 모두 정상),
  // 휠 입력을 목표값에 누적한 뒤 매 프레임 현재값을 목표로 부드럽게 보간한다.
  // 터치 기기·reduced-motion에서는 네이티브 스크롤에 맡긴다.
  const canSmooth = !reducedMotion && !window.matchMedia("(pointer: coarse)").matches;
  let smoothRAF = 0;
  if (canSmooth) {
    // 앵커 이동도 아래 lerp 로직으로 처리하므로 CSS smooth를 끈다.
    document.documentElement.classList.add("yj-js-scroll");
    const maxY = () => document.documentElement.scrollHeight - window.innerHeight;
    let target = window.scrollY || 0;
    let current = target;
    let animating = false;

    function loop() {
      current += (target - current) * 0.09; // 0.09 = 감쇠(작을수록 더 부드럽고 길게)
      if (Math.abs(target - current) < 0.4) {
        current = target;
        animating = false;
      }
      window.scrollTo(0, current);
      if (animating) smoothRAF = requestAnimationFrame(loop);
    }
    function kick() {
      if (!animating) { animating = true; smoothRAF = requestAnimationFrame(loop); }
    }
    function scrollTo(y) {
      target = Math.max(0, Math.min(y, maxY()));
      kick();
    }

    window.addEventListener("wheel", (e) => {
      if (e.ctrlKey) return;            // 확대/축소 제스처는 통과
      if (document.body.classList.contains("yj-noscroll")) return; // 프리로더 중엔 무시
      e.preventDefault();
      target = Math.max(0, Math.min(target + e.deltaY, maxY()));
      kick();
    }, { passive: false });

    // 앵커 클릭 → 목표 위치로 부드럽게
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href").slice(1);
        const el = id ? document.getElementById(id) : null;
        if (!el) return;
        e.preventDefault();
        scrollTo(el.getBoundingClientRect().top + window.scrollY);
      });
    });

    // 키보드/기타 경로로 실제 위치가 바뀌면 목표를 재동기화(끊김 방지)
    window.addEventListener("scroll", () => { if (!animating) { target = current = window.scrollY; } }, { passive: true });
    window.addEventListener("resize", () => { target = Math.min(target, maxY()); });
  }

  // ---- reveal on scroll ----
  // 2026-11-11: 최초 방문(agentIntro.js가 처음부터 끝까지 직접 빌드)에서는 이 단순 리빌을
  // 끈다 — 같은 [data-reveal] 요소를 두 시스템이 동시에 건드리면 opacity/transform이 충돌함.
  // 재방문(agentIntro.js가 아무것도 안 함)에서는 그대로 기존처럼 동작.
  const skipScrollReveal = document.documentElement.classList.contains("yj-intro-pending");
  if (!skipScrollReveal) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll("[data-reveal]").forEach((el, i) => {
      el.style.transitionDelay = ((i % 3) * 0.09) + "s";
      io.observe(el);
    });
  }

  // 히어로 회로/노드는 CSS 기본 상태로 처음부터 완성돼 보인다(순차 draw 없음).
  // 잔잔한 빛 흐름만 .yj-flow CSS 애니메이션으로 유지.

  // ---- preloader: 0→100% 카운터 후 위로 걷힘 ----
  const preloader = q("#yj-preloader");
  const pctEl = q("#yj-preloader-count");
  const fillEl = q("#yj-preloader-fill");

  function startSite() {
    document.body.classList.remove("yj-noscroll");
    window.scrollTo(0, 0);
    onScroll();
  }

  let cleared = false;
  function clearPreloader() {
    if (cleared) return;
    cleared = true;
    if (preloader) preloader.remove();
    startSite();
  }

  if (!preloader || reducedMotion) {
    if (preloader) preloader.remove();
  } else {
    document.body.classList.add("yj-noscroll");
    window.scrollTo(0, 0);

    const DURATION = 800; // 2026-12-24: 1300 → 800
    const start = performance.now();
    const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3);
    let raf = 0;
    let revealing = false;

    function reveal() {
      if (revealing || cleared) return;
      revealing = true;
      cancelAnimationFrame(raf);
      preloader.classList.add("is-revealing");
      preloader.addEventListener("transitionend", clearPreloader, { once: true });
      setTimeout(clearPreloader, 1000); // transitionend가 누락돼도 반드시 걷히게
    }

    function tick(now) {
      const p = Math.min((now - start) / DURATION, 1);
      const v = Math.round(easeOutCubic(p) * 100);
      if (pctEl) pctEl.textContent = v;
      if (fillEl) fillEl.style.width = v + "%";
      if (p < 1) raf = requestAnimationFrame(tick);
      else setTimeout(reveal, 220);
    }
    raf = requestAnimationFrame(tick);

    // 안전장치: 백그라운드 탭 등에서 rAF가 지연돼도 로더는 반드시 걷힌다.
    setTimeout(reveal, 4000);
  }
})();
