// 18차 전면 재작업: 본문에 쓰지 않은 나머지 화면들을
// 두 줄로 나눠 반대 방향으로 흐르게 한다. 시퀀스를 그대로 한 번 더 이어붙여(A 6회, B 6회 — 4K 화면에서도 빈틈이 없도록)
// translateX(-50%) 루프가 이음매 없이 반복되게 함 — CSS는 style.css의 .az-flow 참고.
(function () {
  const bizAmbient = [
    "01-signup.png", "02-login.png", "05-product-select.png", "08-booking-history.png",
    "10-product-detail.png", "11-purchase.png", "12-purchase2.png", "13-invite.png",
    "14-points.png", "15-shop-setup.png", "16-mall-category.png", "17-mall-points.png",
    "18-mall-payment.png"
  ].map((f) => "assets/img/biz/" + f);

  const proAmbient = [
    "01-login.png", "04-service-sales.png", "05-service-worklog.jpg", "06-service-bc-invite.png",
    "08-mall-main.png", "09-mall-products.png", "10-mall-orders.png", "11-mall-sales.png",
    "12-mall-shipping.jpg", "13-mall-shop-info.png", "14-mall-points.png"
  ].map((f) => "assets/img/pro/" + f);

  function buildTrack(paths) {
    const track = document.createElement("div");
    track.className = "az-flow__track";
    Array(6).fill(paths).flat().forEach((src) => {
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.loading = "eager";
      track.appendChild(img);
    });
    return track;
  }

  const rowA = document.querySelector(".az-flow__row--a");
  const rowB = document.querySelector(".az-flow__row--b");
  if (rowA) rowA.appendChild(buildTrack(bizAmbient));
  if (rowB) rowB.appendChild(buildTrack(proAmbient));
})();

// 25차 모션 — 규칙과 의도는 style.css의 "모션" 블록과 design.md 참고.
(function () {
  const root = document.documentElement;
  if (!root.classList.contains("motion")) return;
  const $ = (s, p) => (p || document).querySelector(s);
  const $$ = (s, p) => [...(p || document).querySelectorAll(s)];
  const wide = matchMedia("(min-width:901px)");

  // 화면에 들어오면 한 번만 .in
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      io.unobserve(e.target);
      if (e.target.azEnter) e.target.azEnter();
      e.target.classList.add("in");
    });
  }, { rootMargin: "0px 0px -12% 0px" });

  // ---- 제목: 단어를 감싸 줄 단위로 올린다
  const wrapWords = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 1) return wrapWords(n);
      if (n.nodeType !== 3) return;
      const f = document.createDocumentFragment();
      n.data.split(/(\s+)/).forEach((t) => {
        if (!t.trim()) return f.append(t);
        const w = document.createElement("span"), i = document.createElement("span");
        w.className = "az-w"; i.textContent = t; w.append(i); f.append(w);
      });
      n.replaceWith(f);
    });
  };
  const split = (el, base) => {
    const html = el.innerHTML;
    wrapWords(el);
    el.azEnter = () => {
      let line = -1, top = null;
      $$(".az-w", el).forEach((w) => {
        if (top === null || Math.abs(w.offsetTop - top) > 4) { line++; top = w.offsetTop; }
        w.firstChild.style.setProperty("--d", base + line * 0.1 + "s");
      });
      setTimeout(() => { el.innerHTML = html; }, (base + line * 0.1) * 1000 + 1100);
    };
    el.classList.add("ready");
    io.observe(el);
  };
  split($(".az-hero__title"), 0.1);
  $$(".az-h2").forEach((h) => split(h, 0));

  // ---- 글·카드·화면
  const reveal = (sel, step, base) => $$(sel).forEach((el, i) => {
    el.dataset.r = "";
    el.style.setProperty("--d", (base || 0) + i * (step || 0) + "s");
    io.observe(el);
  });
  reveal(".az-hero__text>:not(h1)", 0.08, 0.4);
  reveal(".az-meta__item", 0.07);
  reveal(".az-lead");
  reveal(".az-ba");
  reveal(".az-card", 0.1);
  reveal(".az-loop__admin");
  reveal(".az-rec__stage>:not(svg)");
  reveal(".az-dash__screen");
  reveal(".az-dash__list");
  reveal(".az-sys__homes figure", 0.12);
  reveal(".az-type>div");
  const md = $(".az-screen--md");
  if (wide.matches) { md.style.setProperty("--d", ".45s"); $(".az-rec__note--biz").style.setProperty("--d", ".55s"); }
  $$(".az-card__icon *").forEach((p) => p.setAttribute("pathLength", "1"));
  $$(".az-swatches li").forEach((li, i) => { $("i", li).style.setProperty("--d", i * 0.06 + "s"); io.observe(li); });
  $$(".az-step").forEach((li, i) => { li.style.setProperty("--s", i * 0.32 + "s"); io.observe(li); });
  const back = $(".az-loop__back");
  back.style.setProperty("--s", ".9s");
  io.observe(back);
  io.observe($(".az-rec__arrow"));

  // ---- 05 설명 ↔ 화면 조명 (PC 전용)
  const dash = $(".az-dash"), items = $$("[data-spot]", dash);
  const spot = document.createElement("div");
  spot.className = "az-spot"; spot.setAttribute("aria-hidden", "true"); spot.innerHTML = "<i></i>";
  $(".az-dash__screen").append(spot);
  let tour = [];
  const show = (li) => {
    items.forEach((x) => x.classList.toggle("on", x === li));
    dash.classList.toggle("is-spot", !!li);
    if (!li) return;
    const [y, h] = li.dataset.spot.split(",");
    spot.firstChild.style.setProperty("--y", y + "%");
    spot.firstChild.style.setProperty("--h", h + "%");
  };
  const stopTour = () => { tour.forEach(clearTimeout); tour = []; };
  if (matchMedia("(hover:hover)").matches) items.forEach((li) => {
    li.addEventListener("mouseenter", () => { if (wide.matches) { stopTour(); show(li); } });
    li.addEventListener("mouseleave", () => show(null));
  });
  // 처음 화면에 충분히 들어왔을 때 위에서 아래로 한 번 짚어준다
  const tourIO = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    tourIO.disconnect();
    if (!wide.matches) return;
    tour = [...items, null].map((li, i) => setTimeout(() => show(li), 900 + i * 1300));
  }, { threshold: 0.6 });
  tourIO.observe($(".az-dash__screen"));

  // ---- 스크롤·포인터에 이어지는 움직임
  const hero = $(".az-hero"), phones = $(".az-hero__phones"), halo = $(".az-hero__halo");
  const book = $(".az-book__screens"), shots = $$("li", book), nav = $(".az-back");
  const flow = $(".az-flow");
  let px = 0, py = 0, cx = 0, cy = 0, lastY = scrollY, boost = 0, raf = 0;
  const frame = () => {
    raf = 0;
    const y = scrollY, dy = y - lastY;
    lastY = y;
    if (Math.abs(dy) > 2) nav.classList.toggle("is-hidden", dy > 0 && y > 200);

    let busy = false;
    if (y < hero.offsetHeight) {
      cx += (px - cx) * 0.08; cy += (py - cy) * 0.08;
      phones.style.translate = `${(cx * 10).toFixed(2)}px ${(cy * 8 - y * 0.06).toFixed(2)}px`;
      halo.style.translate = `${(cx * -14).toFixed(2)}px ${(cy * -10 + y * 0.1).toFixed(2)}px`;
      busy = Math.abs(px - cx) + Math.abs(py - cy) > 0.004;
    }
    // 03: 어긋나 있던 세 화면이 스크롤하면서 한 줄로 맞춰진다
    const r = book.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) {
      const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.75)));
      const k = wide.matches ? (1 - p) * (1 - p) : 0;
      shots.forEach((li, i) => { li.style.translate = k ? `0 ${(k * (60 + i * 70)).toFixed(1)}px` : ""; });
    }
    // 하단 띠: 스크롤 속도만큼 잠깐 빨라진다
    const f = flow.getBoundingClientRect();
    if (f.top < innerHeight && f.bottom > 0) {
      boost = Math.max(boost * 0.94, Math.min(5, Math.abs(dy) / 10));
      if (boost < 0.02) boost = 0;
      tracks().forEach((a) => { a.playbackRate = 1 + boost; });
      busy = busy || boost > 0;
    }
    if (busy) kick();
  };
  let cached;
  const tracks = () => cached || (cached = $$(".az-flow__track").flatMap((t) => t.getAnimations()));
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);
  if (matchMedia("(hover:hover)").matches) hero.addEventListener("pointermove", (e) => {
    px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; kick();
  });
  kick();
  window.azMotionReady = true;
})();
