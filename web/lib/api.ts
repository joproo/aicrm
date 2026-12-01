// 서버 전용: API 공통 처리
import { ConfigError } from "./db";
import { ValidationError } from "./leads";

export function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}

export async function handle(work: () => Promise<Response>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ValidationError) return fail(error.message, 400);
    if (error instanceof ConfigError) {
      console.error("DB 설정 오류:", error.message);
      return fail(error.message, 500);
    }
    const { code, message } = error as { code?: string; message?: string };
    if (code === "23505") return fail("같은 ID의 리드가 중복돼 있습니다.", 400);
    // 접속 정보가 섞이지 않도록 코드와 메시지만 남긴다.
    console.error("API 오류:", code ?? "", message ?? "");
    return fail("서버에서 처리하지 못했습니다. DB 연결과 스키마 적용 상태를 확인해 주세요.", 500);
  }
}

// JSON 요청만 받는다. 다른 사이트의 단순 폼 요청이 로컬 API를 바꾸지 못하게 한다.
export async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw new ValidationError("JSON 요청만 허용합니다.");
  }
  try {
    return await request.json();
  } catch {
    throw new ValidationError("JSON 형식이 올바르지 않습니다.");
  }
}
