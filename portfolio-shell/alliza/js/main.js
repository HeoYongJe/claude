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

// 26차 모션 — 규칙과 의도는 style.css의 "모션" 블록과 design.md 참고.
(function () {
  const root = document.documentElement;
  if (!root.classList.contains("motion")) return;
  const $ = (s, p) => (p || document).querySelector(s);
  const $$ = (s, p) => [...(p || document).querySelectorAll(s)];
  const wide = matchMedia("(min-width:901px)");
  const hover = matchMedia("(hover:hover)").matches;

  // 덩어리 단위로 화면에 들어오면 한 번 나타난다. 지연·차례 없음.
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
    io.unobserve(e.target);
    e.target.classList.add("in");
  }), { rootMargin: "0px 0px -10% 0px" });
  $$(".az-meta, .az-sec > .az-shell > *, .az-book > *, .az-dash > *").forEach((el) => {
    el.dataset.r = "";
    io.observe(el);
  });

  // 05 설명 ↔ 화면 조명 (PC, 마우스 올릴 때만)
  const dash = $(".az-dash"), items = $$("[data-spot]", dash);
  const spot = document.createElement("div");
  spot.className = "az-spot"; spot.setAttribute("aria-hidden", "true"); spot.innerHTML = "<i></i>";
  $(".az-dash__screen").append(spot);
  const show = (li) => {
    items.forEach((x) => x.classList.toggle("on", x === li));
    dash.classList.toggle("is-spot", !!li);
    if (!li) return;
    const [y, h] = li.dataset.spot.split(",");
    spot.firstChild.style.setProperty("--y", y + "%");
    spot.firstChild.style.setProperty("--h", h + "%");
  };
  if (hover) items.forEach((li) => {
    li.addEventListener("mouseenter", () => { if (wide.matches) show(li); });
    li.addEventListener("mouseleave", () => show(null));
  });

  // 스크롤·포인터에 이어지는 움직임
  const hero = $(".az-hero"), phones = $(".az-hero__phones"), halo = $(".az-hero__halo");
  const steps = $(".az-loop__steps"), stepLis = $$(".az-step", steps);
  const book = $(".az-book__screens"), shots = $$("li", book), nav = $(".az-back"), flow = $(".az-flow");
  const clamp = (v) => Math.min(1, Math.max(0, v));
  let px = 0, py = 0, cx = 0, cy = 0, lastY = scrollY, boost = 0, raf = 0, tracks;
  const frame = () => {
    raf = 0;
    const y = scrollY, dy = y - lastY, H = innerHeight;
    lastY = y;
    if (Math.abs(dy) > 2) nav.classList.toggle("is-hidden", dy > 0 && y > 200);
    let busy = false;
    if (y < hero.offsetHeight) {
      cx += (px - cx) * 0.06; cy += (py - cy) * 0.06;
      phones.style.translate = `${(cx * 8).toFixed(2)}px ${(cy * 6 - y * 0.05).toFixed(2)}px`;
      halo.style.translate = `${(cx * -10).toFixed(2)}px ${(cy * -8 + y * 0.08).toFixed(2)}px`;
      busy = Math.abs(px - cx) + Math.abs(py - cy) > 0.003;
    }
    // 02: 단계 줄이 화면 85%→40% 지점을 지나는 동안 1→4 선이 차오른다
    const s = steps.getBoundingClientRect();
    if (s.top < H && s.bottom > 0) {
      const p = clamp((H * 0.85 - s.top) / (H * 0.45)) * stepLis.length;
      stepLis.forEach((li, i) => {
        li.style.setProperty("--fill", (clamp(p - i) * 100).toFixed(1) + "%");
        li.classList.toggle("on", p > i);
      });
    }
    // 03: 살짝 어긋난 세 화면이 스크롤하며 한 줄로 맞춰진다
    const r = book.getBoundingClientRect();
    if (r.top < H && r.bottom > 0) {
      const k = wide.matches ? (1 - clamp((H - r.top) / (H * 0.8))) ** 2 : 0;
      shots.forEach((li, i) => { li.style.translate = k ? `0 ${(k * (24 + i * 36)).toFixed(1)}px` : ""; });
    }
    // 하단 띠: 스크롤 속도만큼 잠깐 빨라진다
    const f = flow.getBoundingClientRect();
    if (f.top < H && f.bottom > 0) {
      tracks = tracks || $$(".az-flow__track").flatMap((t) => t.getAnimations());
      boost = Math.max(boost * 0.94, Math.min(4, Math.abs(dy) / 12));
      if (boost < 0.02) boost = 0;
      tracks.forEach((a) => { a.playbackRate = 1 + boost; });
      busy = busy || boost > 0;
    }
    if (busy) kick();
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);
  if (hover) hero.addEventListener("pointermove", (e) => {
    px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; kick();
  });
  kick();
  window.azMotionReady = true;
})();
