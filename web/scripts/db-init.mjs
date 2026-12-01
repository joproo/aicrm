// 로컬 DB 준비: 앱 사용자·데이터베이스를 만들고 schema.sql, seed.sql을 적용한다.
import { readFile } from "node:fs/promises";
import pg from "pg";

function stop(message) {
  console.error(message);
  process.exit(1);
}

// 운영 DB에 실수로 적용하지 않도록 로컬 주소만 허용한다.
function localUrl(name) {
  const value = process.env[name];
  if (!value) stop(`web/.env.local에 ${name}을 설정해 주세요.`);
  let url;
  try {
    url = new URL(value);
  } catch {
    stop(`${name} 형식이 올바르지 않습니다. 비밀번호의 특수문자는 URL 인코딩해 주세요.`);
  }
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) stop("db:init은 로컬 DB(localhost)에만 실행합니다.");
  return url;
}

const app = localUrl("DATABASE_URL");
const admin = localUrl("DATABASE_ADMIN_URL");
const user = decodeURIComponent(app.username);
const password = decodeURIComponent(app.password);
const database = decodeURIComponent(app.pathname.slice(1));
if (user !== "crm_app" || !password) stop("DATABASE_URL의 사용자는 crm_app이고 비밀번호가 있어야 합니다.");
if (!database) stop("DATABASE_URL에 데이터베이스 이름(ai_crm)이 필요합니다.");

async function run(url, work) {
  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

const sql = (name) => readFile(new URL(`../db/${name}`, import.meta.url), "utf8");

try {
  const server = new URL(admin);
  server.pathname = "/postgres";
  await run(server, async (client) => {
    const role = await client.query("select 1 from pg_roles where rolname = $1", [user]);
    // 역할 이름·비밀번호는 바인딩할 수 없어 escape 함수로 감싼다.
    const verb = role.rowCount ? "alter" : "create";
    await client.query(`${verb} role ${client.escapeIdentifier(user)} login password ${client.escapeLiteral(password)}`);
    const found = await client.query("select 1 from pg_database where datname = $1", [database]);
    if (!found.rowCount) {
      await client.query(`create database ${client.escapeIdentifier(database)}`);
      console.log(`데이터베이스 생성: ${database}`);
    }
  });

  // 표는 관리자가 소유해야 앱 사용자에게 RLS 정책이 적용된다.
  const target = new URL(admin);
  target.pathname = app.pathname;
  await run(target, async (client) => {
    await client.query(await sql("schema.sql"));
    console.log("스키마 적용 완료");
    const seeded = await client.query(await sql("seed.sql"));
    console.log(seeded.rowCount ? `샘플 ${seeded.rowCount}건 입력` : "기존 데이터가 있어 샘플은 건너뜀");
  });

  await run(app, (client) => client.query("select 1 from leads limit 1"));
  console.log("앱 사용자(crm_app) 접속 확인");
} catch (error) {
  stop(`DB 준비 실패: ${error.message || error.code}`);
}
