// alliza 프로젝트(ALLIZA 케이스 스터디 페이지)의 정적 파일을 닷홈 FTP의
// remoteRoot + /alliza/ 경로에 업로드한다.
const ftp = require("basic-ftp");
const path = require("path");
const cfg = require("../deploy.config.js");

const LOCAL_ROOT = path.join(__dirname, "..", "alliza");
const REMOTE_DIR = cfg.remoteRoot.replace(/\/$/, "") + "/alliza";

const FILES = [
  "index.html", "css/style.css", "js/main.js",
  "assets/img/hero/hero-visual.webp",
  "assets/img/hero/biz-home.webp",
  "assets/img/hero/biz-pro-select.webp",
  "assets/img/hero/biz-booking.webp",
  "assets/img/hero/biz-purchase.webp",
  "assets/img/hero/pro-login.webp",
  "assets/img/hero/pro-recommend.webp",
  "assets/img/hero/pro-home.webp",
  "assets/img/hero/pro-points.webp",
  ...Array.from({ length: 36 }, (_, i) => `assets/img/flow/${String(i + 1).padStart(2, "0")}.webp`),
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
    await client.ensureDir(REMOTE_DIR + "/assets/img/flow");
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
