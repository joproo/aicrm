"use client";

import { useState } from "react";
import { Button, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import {
  MAX_COMPANY, MAX_NOTES, MAX_TEXT, MAX_VALUE, PRIORITY_LABEL, SOURCES, STAGES,
  type Lead, type LeadInput, type Priority, type StageId,
} from "@/lib/leads";

type Props = {
  lead: Lead | null; // null이면 새 리드
  initialStage: StageId;
  owners: string[];
  busy: boolean;
  onClose: () => void;
  onSave: (data: LeadInput) => void;
  onDelete: (lead: Lead) => void;
};

function initialForm(lead: Lead | null, stage: StageId): LeadInput {
  return {
    company: lead?.company ?? "",
    contact: lead?.contact ?? "",
    email: lead?.email ?? "",
    phone: lead?.phone ?? "",
    value: lead?.value ?? 0,
    stage: lead?.stage ?? stage,
    priority: lead?.priority ?? "mid",
    owner: lead?.owner ?? "",
    nextAction: lead?.nextAction ?? "",
    nextDate: lead?.nextDate ?? "",
    source: lead?.source ?? "",
    closeDate: lead?.closeDate ?? "",
    notes: lead?.notes ?? "",
  };
}

export function LeadModal({ lead, initialStage, owners, busy, onClose, onSave, onDelete }: Props) {
  const [form, setForm] = useState(() => initialForm(lead, initialStage));
  const set = <K extends keyof LeadInput>(key: K, value: LeadInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const bind = (key: Exclude<keyof LeadInput, "value" | "stage" | "priority">) => ({
    name: key,
    value: form[key],
    maxLength: MAX_TEXT,
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
  });
  // 백업에서 온 목록 밖의 유입 경로도 잃지 않는다.
  const sources = form.source && !SOURCES.includes(form.source) ? [...SOURCES, form.source] : SOURCES;

  return (
    <Modal
      title={lead ? "리드 수정" : "새 리드"}
      onClose={onClose}
      onSubmit={() => form.company.trim() && !busy && onSave(form)}
      footer={
        <>
          {lead && (
            <Button variant="danger" disabled={busy} onClick={() => onDelete(lead)}>
              삭제
            </Button>
          )}
          <span className="spacer" />
          <Button onClick={onClose}>취소</Button>
          <Button type="submit" variant="primary" disabled={busy}>
            저장
          </Button>
        </>
      }
    >
      <Field label="회사명" required>
        <Input {...bind("company")} maxLength={MAX_COMPANY} required autoFocus />
      </Field>
      <Field label="담당자(고객)">
        <Input {...bind("contact")} />
      </Field>
      <Field label="이메일">
        <Input type="email" {...bind("email")} />
      </Field>
      <Field label="전화">
        <Input {...bind("phone")} />
      </Field>
      <Field label="예상 금액 (원)">
        <Input
          name="value"
          inputMode="numeric"
          placeholder="0"
          value={form.value ? form.value.toLocaleString("ko-KR") : ""}
          onChange={(e) => set("value", Math.min(Number(e.target.value.replace(/\D/g, "")), MAX_VALUE))}
        />
      </Field>
      <Field label="단계">
        <Select name="stage" value={form.stage} onChange={(e) => set("stage", e.target.value as StageId)}>
          {STAGES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="우선순위">
        <Select name="priority" value={form.priority} onChange={(e) => set("priority", e.target.value as Priority)}>
          {Object.entries(PRIORITY_LABEL).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="영업담당">
        <Input list="ownerList" {...bind("owner")} />
        <datalist id="ownerList">
          {owners.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      </Field>
      <Field label="다음 액션">
        <Input placeholder="예: 견적서 발송" {...bind("nextAction")} />
      </Field>
      <Field label="다음 액션 날짜">
        <Input type="date" {...bind("nextDate")} />
      </Field>
      <Field label="유입 경로">
        <Select {...bind("source")}>
          <option value="">선택</option>
          {sources.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      <Field label="예상 마감일">
        <Input type="date" {...bind("closeDate")} />
      </Field>
      <Field label="메모" full>
        <Textarea {...bind("notes")} maxLength={MAX_NOTES} />
      </Field>
    </Modal>
  );
}
