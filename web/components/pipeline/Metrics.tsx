import type { ReactNode } from "react";
import { Badge } from "@/components/ui";
import { STAGE, fullWon, todayStr, won, type Lead } from "@/lib/leads";

function Stat({ label, icon, value, title, feature, children }: {
  label: string; icon: ReactNode; value: string; title?: string; feature?: boolean; children: ReactNode;
}) {
  return (
    <div className={`card-surface stat${feature ? " feature" : ""}`}>
      <div className="stat-head">
        {label}
        <span className="stat-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {icon}
          </svg>
        </span>
      </div>
      <div className="stat-value" title={title}>{value}</div>
      {children}
    </div>
  );
}

const sum = (leads: Lead[]) => leads.reduce((total, l) => total + l.value, 0);

export function Metrics({ leads }: { leads: Lead[] }) {
  const open = leads.filter((l) => l.stage !== "won" && l.stage !== "lost");
  const wonLeads = leads.filter((l) => l.stage === "won");
  const closed = wonLeads.length + leads.filter((l) => l.stage === "lost").length;
  const weighted = Math.round(open.reduce((total, l) => total + l.value * STAGE[l.stage].prob, 0));
  const today = todayStr();
  const overdue = open.filter((l) => l.nextDate && l.nextDate < today).length;
  const rate = closed ? Math.round((wonLeads.length / closed) * 100) : 0;
  const money = (n: number) => ({ value: `${won(n)}원`, title: fullWon(n) });

  return (
    <section className="metrics">
      <Stat label="진행 중 파이프라인" icon={<path d="M3 4h18l-7 8v6l-4 2v-8z" />} {...money(sum(open))}>
        <div className="stat-foot">
          <Badge tone="neutral">{open.length}건</Badge>진행 중
          {overdue > 0 && <Badge tone="down">⚠ 기한 지남 {overdue}</Badge>}
        </div>
      </Stat>
      <Stat label="가중 예상 매출" icon={<><path d="M3 17l6-6 4 4 8-8" /><path d="M14 7h7v7" /></>} {...money(weighted)}>
        <div className="stat-foot">
          <Badge tone="brand">단계별 확률 반영</Badge>
        </div>
      </Stat>
      <Stat label="성사 금액" icon={<path d="M20 6 9 17l-5-5" />} {...money(sum(wonLeads))}>
        <div className="stat-foot">
          <Badge tone="up">{wonLeads.length}건</Badge>성사 완료
        </div>
      </Stat>
      <Stat feature label="성사율" icon={<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></>} value={closed ? `${rate}%` : "-"}>
        <div className="progress">
          <span style={{ width: `${rate}%` }} />
        </div>
        <div className="stat-foot">
          성사 {wonLeads.length} / 종료 {closed}건
        </div>
      </Stat>
    </section>
  );
}
