"use client";

import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import { STAGES, fullWon, todayStr, won, type Lead, type StageId } from "@/lib/leads";

const OWNER_COLOR_COUNT = 7;

function ownerColor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `var(--owner-${h % OWNER_COLOR_COUNT})`;
}

function DateTag({ date }: { date: string }) {
  if (!date) return null;
  const today = todayStr();
  if (date < today) return <Badge tone="down" title="기한 지남">⚠ {date.slice(5)}</Badge>;
  if (date === today) return <Badge tone="warn">오늘</Badge>;
  return <span className="tag">{date.slice(5)}</span>;
}

type CardProps = { lead: Lead; onOpen: () => void; onDragStart: () => void; onDragEnd: () => void };

function Card({ lead, onOpen, onDragStart, onDragEnd }: CardProps) {
  const [dragging, setDragging] = useState(false);
  const closed = lead.stage === "won" || lead.stage === "lost";
  return (
    <div
      className={`card p-${lead.priority}${dragging ? " dragging" : ""}`}
      draggable
      tabIndex={0}
      role="button"
      onClick={onOpen}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", lead.id);
        setDragging(true);
        onDragStart();
      }}
      onDragEnd={() => {
        setDragging(false);
        onDragEnd();
      }}
    >
      <div className="card-top">
        <div className="card-company" title={lead.company}>{lead.company}</div>
        <div className="card-value">{won(lead.value)}</div>
      </div>
      {lead.contact && <div className="card-contact">{lead.contact}</div>}
      <div className="card-meta">
        {!closed && lead.nextAction && <span className="tag" title={lead.nextAction}>{lead.nextAction}</span>}
        {!closed && <DateTag date={lead.nextDate} />}
        {lead.owner && (
          <span className="avatar" style={{ background: ownerColor(lead.owner) }} title={lead.owner}>
            {lead.owner[0]}
          </span>
        )}
      </div>
    </div>
  );
}

type BoardProps = {
  leads: Lead[];
  flash: StageId | null;
  onOpen: (lead: Lead) => void;
  onAdd: (stage: StageId) => void;
  onMove: (id: string, stage: StageId) => void;
};

export function Board({ leads, flash, onOpen, onAdd, onMove }: BoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [over, setOver] = useState<StageId | null>(null);

  return (
    <main className="board">
      {STAGES.map((stage) => {
        const items = leads
          .filter((l) => l.stage === stage.id)
          .sort((a, b) => (a.nextDate || "9999").localeCompare(b.nextDate || "9999"));
        const sum = items.reduce((total, l) => total + l.value, 0);
        const closed = stage.id === "won" || stage.id === "lost";
        return (
          <div
            key={stage.id}
            id={`column-${stage.id}`}
            className={`column${over === stage.id ? " drag-over" : ""}${flash === stage.id ? " flash" : ""}`}
            onDragOver={(e) => {
              if (!draggingId) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              setOver(stage.id);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              if (draggingId) onMove(draggingId, stage.id);
              setDraggingId(null);
            }}
          >
            <div className="col-head">
              <div className="col-title">
                <span className="dot" style={{ background: `var(--stage-${stage.id})` }} />
                {stage.name}
                <span className="count">{items.length}</span>
                <Button size="sm" icon className="col-add" title={`${stage.name}에 리드 추가`} onClick={() => onAdd(stage.id)}>
                  +
                </Button>
              </div>
              <div className="col-sum">
                {fullWon(sum)}
                {!closed && ` · 확률 ${Math.round(stage.prob * 100)}%`}
              </div>
            </div>
            <div className="cards">
              {items.length ? (
                items.map((lead) => (
                  <Card
                    key={lead.id}
                    lead={lead}
                    onOpen={() => onOpen(lead)}
                    onDragStart={() => setDraggingId(lead.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setOver(null);
                    }}
                  />
                ))
              ) : (
                <div className="empty">여기로 카드를 끌어오세요</div>
              )}
            </div>
          </div>
        );
      })}
    </main>
  );
}
