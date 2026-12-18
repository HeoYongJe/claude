// 2026-12-18: 떠다니는 배경 플로우(.az-flow) — 실제 캡처 44장 중 핵심 8장(BIZ/PRO 플로우 4+4)만
// 위 쇼케이스에 쓰고, 나머지 36장은 여기서 두 줄로 나눠 반대 방향으로 흐르게 한다. 시퀀스를 그대로
// 한 번 더 이어붙여(A+A, B+B) translateX(-50%) 루프가 이음매 없이 반복되게 함 — CSS는 style.css의
// .az-flow__row 참고. lazy loading을 쓰면 뷰포트 진입 시점에 따라 B줄이 처음엔 비어 보였다가 뒤늦게
// 채워지는 문제가 있어, 이 작은 썸네일들은 즉시 로드한다.
(function () {
  const FLOW_COUNT = 36;
  const FLOW_DIR = "assets/img/flow/";

  function buildTrack(nums) {
    const track = document.createElement("div");
    track.className = "az-flow__track";
    // 이음매 없는 루프를 위해 동일 시퀀스를 두 번 반복
    [...nums, ...nums].forEach((n) => {
      const img = document.createElement("img");
      img.src = `${FLOW_DIR}${String(n).padStart(2, "0")}.webp`;
      img.alt = "";
      track.appendChild(img);
    });
    return track;
  }

  const all = Array.from({ length: FLOW_COUNT }, (_, i) => i + 1);
  const half = Math.ceil(all.length / 2);
  const rowANums = all.slice(0, half);
  const rowBNums = all.slice(half);

  const rowA = document.querySelector(".az-flow__row--a");
  const rowB = document.querySelector(".az-flow__row--b");
  if (rowA) rowA.appendChild(buildTrack(rowANums));
  if (rowB) rowB.appendChild(buildTrack(rowBNums));
})();
