// crm_app 비밀번호를 만들고, Supabase SQL과 Vercel용 POSTGRES_URL을 차례로 클립보드에 담는다.
// 비밀번호는 화면·파일에 남기지 않는다. SQL에는 평문 대신 SCRAM 해시가 들어간다.
// 사용: node scripts/supabase-setup.mjs "<Supabase Transaction pooler 주소>"
import { spawnSync } from "node:child_process";
import { createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";

function stop(message) {
  console.error(message);
  process.exit(1);
}

// 대시보드의 주소에는 [YOUR-PASSWORD] 자리표시자가 있어 URL 파서 대신 정규식으로 읽는다.
const match = (process.argv[2] ?? "")
  .trim()
  .match(/^postgres(?:ql)?:\/\/postgres\.([a-z0-9]+)(?::\[YOUR-PASSWORD\])?@([a-z0-9-]+\.pooler\.supabase\.com):\d+\/(\w+)/);
if (!match) {
  stop('Supabase의 Connect → Transaction pooler 주소를 비밀번호를 채우지 말고 그대로 따옴표 안에 넣어 주세요.\n형식: "postgresql://postgres.<ref>:[YOUR-PASSWORD]@<리전>.pooler.supabase.com:6543/postgres"');
}
const [, ref, host, database] = match;

function copy(text) {
  const [command, args] =
    process.platform === "win32" ? ["clip", []] : process.platform === "darwin" ? ["pbcopy", []] : ["xclip", ["-selection", "clipboard"]];
  if (spawnSync(command, args, { input: text }).status !== 0) stop("클립보드에 복사하지 못했습니다.");
}

const password = randomBytes(32).toString("hex");
const salt = randomBytes(16);
const iterations = 4096;
const salted = pbkdf2Sync(password, salt, iterations, 32, "sha256");
const hmac = (key) => createHmac("sha256", salted).update(key).digest();
const storedKey = createHash("sha256").update(hmac("Client Key")).digest("base64");
const verifier = `SCRAM-SHA-256$${iterations}:${salt.toString("base64")}$${storedKey}:${hmac("Server Key").toString("base64")}`;

const input = createInterface({ input: process.stdin, output: process.stdout });

copy(`alter role crm_app with login password '${verifier}';`);
console.log("\n[1/2] 비밀번호 설정 SQL을 클립보드에 복사했습니다.");
console.log(`  Supabase 프로젝트(${ref})의 SQL Editor에 붙여넣고 Run을 누르세요. (schema.sql을 먼저 적용해야 합니다)`);
await input.question("  성공을 확인한 뒤 Enter: ");

copy(`postgresql://crm_app.${ref}:${password}@${host}:6543/${database}`);
console.log("\n[2/2] POSTGRES_URL 값을 클립보드에 복사했습니다.");
console.log("  Vercel → Settings → Environment Variables → 이름 POSTGRES_URL, 타입 Secret, Production에 붙여넣고 저장하세요.");
await input.question("  저장한 뒤 Enter (클립보드를 비웁니다): ");
copy(" ");
input.close();
console.log("완료. 이제 Vercel에서 다시 배포하세요. 클립보드 기록(Win+V)을 켜 두었다면 기록도 지워 주세요.");
