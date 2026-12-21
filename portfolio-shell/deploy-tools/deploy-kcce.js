// kcce 프로젝트(KCCE 리뉴얼 케이스 스터디)의 정적 파일을 닷홈 FTP의 remoteRoot + /kcce/ 경로에 업로드한다.
// 업로드만 하고 원격 파일은 지우지 않는다(원격 삭제 API 사용 금지).
const ftp = require("basic-ftp");
const path = require("path");
const fs = require("fs");
const cfg = require("../deploy.config.js");

const LOCAL_ROOT = path.join(__dirname, "..", "kcce");
const REMOTE_DIR = cfg.remoteRoot.replace(/\/$/, "") + "/kcce";
const IMG = fs.readdirSync(path.join(LOCAL_ROOT, "assets", "img")).map((f) => `assets/img/${f}`);
const FILES = ["index.html", "css/style.css", "js/main.js", ...IMG];

(async () => {
  const client = new ftp.Client(30000);
  try {
    await client.access({ host: cfg.host, port: cfg.port, user: cfg.username, password: cfg.password, secure: false });
    console.log("접속 성공");
    for (const d of ["", "/css", "/js", "/assets/img"]) await client.ensureDir(REMOTE_DIR + d);
    for (const rel of FILES) {
      await client.uploadFrom(path.join(LOCAL_ROOT, rel), REMOTE_DIR + "/" + rel);
      console.log(` ✓ ${rel}`);
    }
    console.log("배포 완료!");
  } catch (err) {
    console.error("배포 실패:", err.message);
    process.exitCode = 1;
  } finally {
    client.close();
  }
})();
