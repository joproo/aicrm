// 서버와 화면이 함께 쓰는 리드 타입·단계·검증·포맷 함수

export const STAGES = [
  { id: "lead", name: "신규 리드", prob: 0.1 },
  { id: "contact", name: "컨택", prob: 0.2 },
  { id: "meeting", name: "미팅", prob: 0.4 },
  { id: "proposal", name: "제안", prob: 0.6 },
  { id: "nego", name: "협상", prob: 0.8 },
  { id: "won", name: "성사", prob: 1 },
  { id: "lost", name: "실패", prob: 0 },
] as const;

export type StageId = (typeof STAGES)[number]["id"];
export const STAGE = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<StageId, (typeof STAGES)[number]>;

export const PRIORITY_LABEL = { high: "높음", mid: "보통", low: "낮음" } as const;
export type Priority = keyof typeof PRIORITY_LABEL;

export const SOURCES = ["웹사이트", "소개", "콜드콜", "이벤트", "광고", "기타"];
export const MAX_VALUE = 1_000_000_000_000_000;
export const MAX_COMPANY = 200;
export const MAX_TEXT = 500;
export const MAX_NOTES = 10_000;

export type LeadInput = {
  company: string;
  contact: string;
  email: string;
  phone: string;
  value: number;
  stage: StageId;
  priority: Priority;
  owner: string;
  nextAction: string;
  nextDate: string; // YYYY-MM-DD 또는 빈 문자열
  source: string;
  closeDate: string;
  notes: string;
};

export type Lead = LeadInput & { id: string; createdAt: string };

export class ValidationError extends Error {}

export const isStage = (v: unknown): v is StageId => typeof v === "string" && Object.hasOwn(STAGE, v);
export const isPriority = (v: unknown): v is Priority => typeof v === "string" && Object.hasOwn(PRIORITY_LABEL, v);

function text(v: unknown, max = MAX_TEXT) {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length > max) throw new ValidationError(`입력은 ${max}자까지 가능합니다.`);
  return s;
}

function date(v: unknown) {
  const s = text(v);
  if (!s) return "";
  const d = new Date(`${s}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) {
    throw new ValidationError("날짜 형식이 올바르지 않습니다.");
  }
  return s;
}

export function parseLeadInput(raw: unknown): LeadInput {
  if (!raw || typeof raw !== "object") throw new ValidationError("형식이 올바르지 않습니다.");
  const r = raw as Record<string, unknown>;
  const company = text(r.company, MAX_COMPANY);
  if (!company) throw new ValidationError("회사명을 입력해 주세요.");
  const value = Number(r.value ?? 0);
  if (!Number.isInteger(value) || value < 0 || value > MAX_VALUE) {
    throw new ValidationError("예상 금액이 올바르지 않습니다.");
  }
  if (!isStage(r.stage)) throw new ValidationError("단계가 올바르지 않습니다.");
  if (!isPriority(r.priority)) throw new ValidationError("우선순위가 올바르지 않습니다.");
  return {
    company,
    contact: text(r.contact),
    email: text(r.email),
    phone: text(r.phone),
    value,
    stage: r.stage,
    priority: r.priority,
    owner: text(r.owner),
    nextAction: text(r.nextAction),
    nextDate: date(r.nextDate),
    source: text(r.source),
    closeDate: date(r.closeDate),
    notes: text(r.notes, MAX_NOTES),
  };
}

export function fullWon(n: number) {
  return (Number(n) || 0).toLocaleString("ko-KR") + "원";
}

export function won(n: number) {
  n = Number(n) || 0;
  if (Math.abs(n) >= 100_000_000) return (n / 100_000_000).toFixed(n % 100_000_000 ? 1 : 0) + "억";
  if (Math.abs(n) >= 10_000) return Math.round(n / 10_000).toLocaleString("ko-KR") + "만";
  return n.toLocaleString("ko-KR");
}

const pad = (n: number) => String(n).padStart(2, "0");

export function todayStr(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function dateTimeStr(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
