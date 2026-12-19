// alliza 프로젝트(ALLIZA 케이스 스터디 페이지)의 정적 파일을 닷홈 FTP의
// remoteRoot + /alliza/ 경로에 업로드한다.
// 18차(2026-12-19): 이미지 세트를 assets/img/biz, assets/img/pro로 교체하면서 파일 목록을
// 하드코딩 대신 두 폴더를 실제로 읽어 동적으로 구성하도록 바꿈 — 이미지가 추가/교체돼도
// 이 스크립트를 매번 고칠 필요가 없게.
const ftp = require("basic-ftp");
const path = require("path");
const fs = require("fs");
const cfg = require("../deploy.config.js");

const LOCAL_ROOT = path.join(__dirname, "..", "alliza");
const REMOTE_DIR = cfg.remoteRoot.replace(/\/$/, "") + "/alliza";

function listImgDir(sub) {
  const dir = path.join(LOCAL_ROOT, "assets", "img", sub);
  return fs.readdirSync(dir).map((f) => `assets/img/${sub}/${f}`);
}

const FILES = [
  "index.html", "css/style.css", "js/main.js",
  ...listImgDir("hero"),
  ...listImgDir("biz"),
  ...listImgDir("pro"),
];

(async () => {
  const client = new ftp.Client(30000);
  try {
    await client.access({ host: cfg.host, port: cfg.port, user: cfg.username, password: cfg.password, secure: false });
    console.log("접속 성공");

    await client.ensureDir(REMOTE_DIR);
    await client.ensureDir(REMOTE_DIR + "/css");
    await client.ensureDir(REMOTE_DIR + "/js");
    await client.ensureDir(REMOTE_DIR + "/assets/img/hero");
    await client.ensureDir(REMOTE_DIR + "/assets/img/biz");
    await client.ensureDir(REMOTE_DIR + "/assets/img/pro");
    console.log(`원격 폴더 준비: ${REMOTE_DIR}`);

    for (const rel of FILES) {
      const local = path.join(LOCAL_ROOT, rel);
      const remote = REMOTE_DIR + "/" + rel;
      await client.uploadFrom(local, remote);
      console.log(` ✓ ${rel} → ${remote}`);
    }

    console.log("배포 완료!");
  } catch (err) {
    console.error("배포 실패:", err.message);
    process.exitCode = 1;
  } finally {
    client.close();
  }
})();
