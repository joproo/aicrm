// 서버 전용: 리드 조회·변경
import { getPool, transaction } from "./db";
import { ValidationError, isStage, parseLeadInput, type Lead, type LeadInput } from "./leads";

const COLUMNS = `
  id, company, contact, email, phone, value, stage, priority, owner,
  next_action as "nextAction",
  coalesce(to_char(next_date, 'YYYY-MM-DD'), '') as "nextDate",
  source,
  coalesce(to_char(close_date, 'YYYY-MM-DD'), '') as "closeDate",
  notes, created_at as "createdAt"`;

type LeadRow = Omit<Lead, "value" | "createdAt"> & { value: string; createdAt: Date };

const toLead = (row: LeadRow): Lead => ({ ...row, value: Number(row.value), createdAt: row.createdAt.toISOString() });

const values = (d: LeadInput) => [
  d.company, d.contact, d.email, d.phone, d.value, d.stage, d.priority, d.owner,
  d.nextAction, d.nextDate || null, d.source, d.closeDate || null, d.notes,
];

export async function listLeads() {
  const { rows } = await getPool().query<LeadRow>(`select ${COLUMNS} from leads order by created_at, id`);
  return rows.map(toLead);
}

export async function createLead(raw: unknown) {
  const { rows } = await getPool().query<LeadRow>(
    `insert into leads (company, contact, email, phone, value, stage, priority, owner,
                        next_action, next_date, source, close_date, notes)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     returning ${COLUMNS}`,
    values(parseLeadInput(raw)),
  );
  return toLead(rows[0]);
}

// 보낸 항목만 바꾼다. 없는 리드면 null.
export async function updateLead(id: string, patch: unknown) {
  if (!patch || typeof patch !== "object") throw new ValidationError("형식이 올바르지 않습니다.");
  return transaction(async (client) => {
    const found = await client.query<LeadRow>(`select ${COLUMNS} from leads where id = $1 for update`, [id]);
    if (!found.rowCount) return null;
    const after = parseLeadInput({ ...toLead(found.rows[0]), ...patch });
    const { rows } = await client.query<LeadRow>(
      `update leads set company = $1, contact = $2, email = $3, phone = $4, value = $5, stage = $6,
              priority = $7, owner = $8, next_action = $9, next_date = $10, source = $11,
              close_date = $12, notes = $13
        where id = $14
        returning ${COLUMNS}`,
      [...values(after), id],
    );
    return toLead(rows[0]);
  });
}

export async function moveLead(id: string, raw: unknown) {
  const stage = (raw as { stage?: unknown } | null)?.stage;
  if (!isStage(stage)) throw new ValidationError("단계가 올바르지 않습니다.");
  const { rows } = await getPool().query<LeadRow>(`update leads set stage = $1 where id = $2 returning ${COLUMNS}`, [stage, id]);
  return rows[0] ? toLead(rows[0]) : null;
}

export async function deleteLead(id: string) {
  const { rowCount } = await getPool().query("delete from leads where id = $1", [id]);
  return !!rowCount;
}
