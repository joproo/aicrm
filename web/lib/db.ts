// 서버 전용: PostgreSQL 연결
import { Pool, type PoolClient, type PoolConfig } from "pg";

// 환경 변수 설정 문제. 메시지에는 변수 이름만 넣고 값(비밀번호)은 넣지 않는다.
export class ConfigError extends Error {}

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

type Env = Record<string, string | undefined>;

export function connectionConfig(env: Env = process.env): PoolConfig {
  const onVercel = !!env.VERCEL;
  const name = onVercel && env.POSTGRES_URL ? "POSTGRES_URL" : "DATABASE_URL";
  const value = env[name]?.trim();
  if (!value) {
    throw new ConfigError(
      onVercel
        ? "POSTGRES_URL이 설정되지 않았습니다. Vercel 환경 변수를 확인하고 다시 배포해 주세요."
        : "DATABASE_URL이 설정되지 않았습니다. web/.env.local을 확인해 주세요.",
    );
  }

  // URL 파싱 오류에는 원문이 담기므로 그대로 던지지 않는다.
  let url: URL;
  let user: string;
  try {
    url = new URL(value);
    user = decodeURIComponent(url.username);
    decodeURIComponent(url.password);
  } catch {
    throw new ConfigError(`${name} 형식이 올바르지 않습니다. 비밀번호의 특수문자는 URL 인코딩해야 합니다.`);
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || !user || !url.password || url.pathname.length < 2) {
    throw new ConfigError(`${name} 형식이 올바르지 않습니다. postgresql://사용자:비밀번호@호스트:포트/DB 형식이어야 합니다.`);
  }

  const local = LOCAL_HOSTS.includes(url.hostname);
  if (onVercel) {
    if (local) throw new ConfigError(`${name}이 localhost를 가리킵니다. Vercel에서는 Supabase pooler 주소를 써야 합니다.`);
    if (/^db\..+\.supabase\.co$/.test(url.hostname)) {
      throw new ConfigError(`${name}이 Supabase 직접 호스트(IPv6 전용)입니다. pooler 주소(포트 6543)를 써야 합니다.`);
    }
  }
  if (url.hostname.endsWith(".pooler.supabase.com")) {
    if (url.port !== "6543") throw new ConfigError(`${name}의 pooler 포트는 6543이어야 합니다.`);
    if (!/^[^.]+\.[a-z0-9]+$/.test(user)) {
      throw new ConfigError(`${name}의 pooler 사용자 이름은 crm_app.<프로젝트 ref> 형식이어야 합니다.`);
    }
  }

  // pg는 URL의 sslmode가 ssl 옵션을 덮어쓰므로 제거한다.
  url.searchParams.delete("sslmode");
  return {
    connectionString: url.toString(),
    // Supabase pooler는 자체 인증 기관을 써서 인증서 검증은 끈다(통신은 암호화).
    ssl: local ? false : { rejectUnauthorized: false },
    // 서버리스는 인스턴스가 여러 개 뜨므로 인스턴스마다 연결을 적게 쓰고 빨리 돌려준다.
    max: onVercel ? 2 : 5,
    idleTimeoutMillis: onVercel ? 5_000 : 30_000,
    connectionTimeoutMillis: onVercel ? 10_000 : 5_000,
  };
}

// 개발 모드에서 파일이 다시 로드돼도 풀을 하나만 유지한다.
const globalForDb = globalThis as unknown as { pool?: Pool };

export function getPool() {
  if (!globalForDb.pool) {
    globalForDb.pool = new Pool(connectionConfig());
    globalForDb.pool.on("error", (error) => console.error("DB 연결 오류:", error.message));
  }
  return globalForDb.pool;
}

export async function transaction<T>(work: (client: PoolClient) => Promise<T>) {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
