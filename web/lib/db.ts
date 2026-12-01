// 서버 전용: PostgreSQL 연결
import { Pool, type PoolClient } from "pg";

// 개발 모드에서 파일이 다시 로드돼도 풀을 하나만 유지한다.
const globalForDb = globalThis as unknown as { pool?: Pool };

export function getPool() {
  if (!globalForDb.pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL이 설정되지 않았습니다.");
    globalForDb.pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 5000 });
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
