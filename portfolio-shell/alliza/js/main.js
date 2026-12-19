// 18차 전면 재작업: 본문에 쓰지 않은 나머지 화면들을
// 두 줄로 나눠 반대 방향으로 흐르게 한다. 시퀀스를 그대로 한 번 더 이어붙여(A 4회, B 4회 — 한 세트가 화면보다 좁아 생기던 빈틈 방지)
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
    [...paths, ...paths, ...paths, ...paths].forEach((src) => {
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
