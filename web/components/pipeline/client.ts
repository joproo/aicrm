// 화면에서 쓰는 API 호출·파일 내보내기
import { PRIORITY_LABEL, STAGE, todayStr, dateTimeStr, type Lead, type LeadInput, type StageId } from "@/lib/leads";

async function request<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new Error("서버에 연결할 수 없습니다.");
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? "요청을 처리하지 못했습니다.");
  return data as T;
}

const leadUrl = (id: string) => `/api/leads/${encodeURIComponent(id)}`;

export const api = {
  list: () => request<{ leads: Lead[] }>("/api/leads").then((r) => r.leads),
  create: (lead: LeadInput) => request("/api/leads", "POST", lead),
  update: (id: string, patch: Partial<LeadInput>) => request(leadUrl(id), "PATCH", patch),
  move: (id: string, stage: StageId) => request(`${leadUrl(id)}/move`, "POST", { stage }),
  remove: (id: string) => request(leadUrl(id), "DELETE"),
};

function download(name: string, content: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function exportJSON(leads: Lead[]) {
  // 프로토타입 백업과 같은 날짜 형식으로 내보낸다.
  const data = leads.map((l) => ({ ...l, createdAt: dateTimeStr(l.createdAt) }));
  download(`pipeline-backup-${todayStr()}.json`, JSON.stringify(data, null, 2), "application/json");
}

export function exportCSV(leads: Lead[]) {
  const cols = [
    ["company", "회사명"], ["contact", "담당자"], ["email", "이메일"], ["phone", "전화"], ["value", "예상금액"],
    ["stage", "단계"], ["priority", "우선순위"], ["owner", "영업담당"], ["nextAction", "다음 액션"],
    ["nextDate", "다음 액션 날짜"], ["source", "유입경로"], ["closeDate", "예상 마감일"], ["notes", "메모"], ["createdAt", "생성일"],
  ] as const;
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [cols.map((c) => cell(c[1])).join(",")].concat(
    leads.map((l) =>
      cols
        .map(([key]) => {
          if (key === "stage") return cell(STAGE[l.stage].name);
          if (key === "priority") return cell(PRIORITY_LABEL[l.priority]);
          if (key === "createdAt") return cell(dateTimeStr(l.createdAt));
          return cell(l[key]);
        })
        .join(","),
    ),
  );
  download(`pipeline-${todayStr()}.csv`, "﻿" + rows.join("\r\n"), "text/csv");
}
