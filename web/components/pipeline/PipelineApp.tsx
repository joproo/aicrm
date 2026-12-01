"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Input, Select, Toast } from "@/components/ui";
import { PRIORITY_LABEL, STAGE, STAGES, type Lead, type LeadInput, type StageId } from "@/lib/leads";
import { Board } from "./Board";
import { api, exportCSV, exportJSON } from "./client";
import { LeadModal } from "./LeadModal";
import { Metrics } from "./Metrics";

type Editing = { lead: Lead | null; stage: StageId };

export function PipelineApp() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [owner, setOwner] = useState("");
  const [priority, setPriority] = useState("");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [flash, setFlash] = useState<StageId | null>(null);
  const [toast, setToast] = useState("");
  const loadSeq = useRef(0);

  // 늦게 도착한 이전 응답이 최신 화면을 덮지 않게 순번을 확인한다.
  const reload = useCallback(() => {
    const seq = ++loadSeq.current;
    return api.list().then(
      (data) => {
        if (seq !== loadSeq.current) return;
        setLeads(data);
        setLoadError("");
      },
      (error: Error) => {
        if (seq === loadSeq.current) setLoadError(error.message);
      },
    );
  }, []);

  useEffect(() => {
    reload();
    // 다른 사람의 변경을 반영하도록 창으로 돌아오면 다시 읽는다.
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuOpen]);

  const ready = leads !== null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? "");
      if (e.key !== "n" || e.ctrlKey || e.metaKey || e.altKey || editing || typing || !ready) return;
      e.preventDefault();
      setEditing({ lead: null, stage: "lead" });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [editing, ready]);

  const closeModal = useCallback(() => setEditing(null), []);

  // 변경 요청 후 서버 상태를 다시 읽는다. 실패하면 오류를 알린다.
  async function run(work: () => Promise<string>) {
    setBusy(true);
    try {
      setToast(await work());
      return true;
    } catch (error) {
      setToast((error as Error).message);
      return false;
    } finally {
      await reload();
      setBusy(false);
    }
  }

  const all = leads ?? [];
  const owners = [...new Set(all.map((l) => l.owner).filter(Boolean))].sort();
  const activeOwner = owners.includes(owner) ? owner : "";
  const query = search.trim().toLowerCase();
  const visible = all.filter(
    (l) =>
      (!activeOwner || l.owner === activeOwner) &&
      (!priority || l.priority === priority) &&
      (!query || [l.company, l.contact, l.notes, l.nextAction, l.email, l.owner].join(" ").toLowerCase().includes(query)),
  );

  function move(id: string, stage: StageId) {
    const lead = all.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;
    loadSeq.current++;
    setLeads(all.map((l) => (l.id === id ? { ...l, stage } : l)));
    run(async () => {
      await api.move(id, stage);
      return `${lead.company} → ${STAGE[stage].name}${stage === "won" ? " 🎉" : ""}`;
    });
  }

  async function save(data: LeadInput) {
    const target = editing?.lead;
    const ok = await run(async () => {
      if (target) {
        await api.update(target.id, data);
        return "저장했습니다";
      }
      await api.create(data);
      return `${data.company.trim()} 추가됨`;
    });
    if (ok) closeModal();
  }

  async function remove(lead: Lead) {
    if (!confirm(`"${lead.company}" 리드를 삭제할까요?`)) return;
    const ok = await run(async () => {
      await api.remove(lead.id);
      return "삭제했습니다";
    });
    if (ok) closeModal();
  }

  function goTo(stage: StageId) {
    document.getElementById(`column-${stage}`)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    setFlash(stage);
    setTimeout(() => setFlash(null), 900);
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-mark">P</span>Pipeline CRM
        </div>
        <div>
          <div className="nav-label">보기</div>
          <div className="nav">
            <button type="button" className="nav-item active">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="5" height="16" rx="1.5" />
                <rect x="10" y="4" width="5" height="11" rx="1.5" />
                <rect x="17" y="4" width="4" height="7" rx="1.5" />
              </svg>
              파이프라인
            </button>
          </div>
        </div>
        <div>
          <div className="nav-label">단계로 이동</div>
          <div className="nav">
            {STAGES.map((s) => (
              <button key={s.id} type="button" className="nav-item" onClick={() => goTo(s.id)}>
                <span className="dot" style={{ background: `var(--stage-${s.id})` }} />
                {s.name}
                <span className="n">{visible.filter((l) => l.stage === s.id).length}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="side-foot">
          <b>데이터 백업</b>
          리드는 데이터베이스에 저장됩니다. 정기적으로 백업해 두세요.
          <Button variant="accent" disabled={!ready} onClick={() => exportJSON(all)}>
            JSON 백업 받기
          </Button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div>
            <h1>파이프라인</h1>
            {/* 날짜는 데이터를 읽은 뒤(브라우저에서만) 표시한다. */}
            <div className="sub">
              {ready ? new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" }) : " "}
            </div>
          </div>
          <div className="toolbar">
            <label className="search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <Input type="search" placeholder="회사, 담당자, 메모 검색" aria-label="검색" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <Select aria-label="영업담당" value={activeOwner} onChange={(e) => setOwner(e.target.value)}>
              <option value="">모든 영업담당</option>
              {owners.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </Select>
            <Select aria-label="우선순위" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="">모든 우선순위</option>
              {Object.entries(PRIORITY_LABEL).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
            <Button variant="primary" disabled={!ready} onClick={() => setEditing({ lead: null, stage: "lead" })}>
              + 새 리드
            </Button>
            <div className="menu">
              <Button
                icon
                aria-label="더보기"
                disabled={!ready || busy}
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((open) => !open);
                }}
              >
                ⋯
              </Button>
              <div className={`menu-list${menuOpen ? " open" : ""}`}>
                <button type="button" onClick={() => exportCSV(all)}>CSV 내보내기</button>
                <button type="button" onClick={() => exportJSON(all)}>JSON 백업 내보내기</button>
              </div>
            </div>
          </div>
        </header>

        {loadError && (
          <div className="notice" role="alert">
            <span>{loadError}</span>
            <Button onClick={reload}>다시 시도</Button>
          </div>
        )}

        {ready ? (
          <>
            <Metrics leads={visible} />
            <Board
              leads={visible}
              flash={flash}
              onOpen={(lead) => setEditing({ lead, stage: lead.stage })}
              onAdd={(stage) => setEditing({ lead: null, stage })}
              onMove={move}
            />
          </>
        ) : (
          !loadError && <div className="loading">불러오는 중…</div>
        )}
      </div>

      {/* AI 패널 자리: 지금은 비워 둔다. */}
      <aside className="ai-panel" aria-label="AI 패널" />

      {editing && (
        <LeadModal
          key={editing.lead?.id ?? "new"}
          lead={editing.lead}
          initialStage={editing.stage}
          owners={owners}
          busy={busy}
          onClose={closeModal}
          onSave={save}
          onDelete={remove}
        />
      )}
      <Toast message={toast} />
    </div>
  );
}
