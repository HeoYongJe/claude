// KCCE case study — 모션. 규칙은 css/style.css의 "모션" 블록과 design.md 참고.
(function () {
  const root = document.documentElement;
  if (!root.classList.contains("motion")) return;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // 덩어리 단위로 화면에 들어오면 한 번 나타난다. 지연·차례 없음.
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
    io.unobserve(e.target);
    e.target.classList.add("in");
  }), { rootMargin: "0px 0px -10% 0px" });
  $$(".kc-meta, .kc-sec > .kc-shell > *, .kc-resp > *, .kc-info__col > *").forEach((el) => {
    if (el.matches(".kc-resp, .kc-info__grid")) return;
    el.dataset.r = "";
    io.observe(el);
  });

  // hero 화면이 스크롤에 따라 아주 조금 늦게 올라간다 / Portfolio 버튼은 내릴 때 숨는다
  const hero = $(".kc-hero"), pc = $(".kc-hero__pc"), m = $(".kc-hero__m"), nav = $(".kc-back");
  const wide = matchMedia("(min-width:901px)");
  let lastY = scrollY, raf = 0;
  const frame = () => {
    raf = 0;
    const y = scrollY, dy = y - lastY;
    lastY = y;
    if (Math.abs(dy) > 2) nav.classList.toggle("is-hidden", dy > 0 && y > 200);
    if (y < hero.offsetHeight) {
      const k = wide.matches ? y : 0;
      pc.style.translate = k ? `0 ${(k * -0.04).toFixed(1)}px` : "";
      m.style.translate = k ? `0 ${(k * -0.1).toFixed(1)}px` : "";
    }
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(frame); }, { passive: true });
  window.kcMotionReady = true;
})();
