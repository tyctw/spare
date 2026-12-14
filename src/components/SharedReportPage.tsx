import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle, ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, BarChart3, CalendarDays,
  CheckCircle2, Clock3, ClipboardList, Copy, Eye, GraduationCap, LayoutList, Loader2,
  MapPin, MessageCircle, Plus, RotateCw, Search, Send, Table2, Trash2, Users, X,
} from "lucide-react";
import { callBackend, isBackendError } from "../lib/api";
import { withBasePath } from "../lib/routes";
import type { VolunteerVersion } from "../lib/volunteerVersions";
import PageTopbar from "./PageTopbar";
import RelatedReading from "./RelatedReading";
import VolunteerVersionHistory from "./VolunteerVersionHistory";
import campus from "./shared-campus.svg";
import "./shared-report-page.css";

type Choice = {
  name?: string;
  deptName?: string;
  shift?: string;
  levelInfo?: string;
  groupName?: string;
  county?: string;
  preferenceScore?: number | null;
  preferenceRank?: number | null;
  sharesPreferenceRank?: boolean;
  score?: number;
  points?: number;
  minScore?: number;
};
type AnalysisSchool = {
  name?: string;
  type?: string;
  group?: string;
  ownership?: string;
  points?: number;
  zone?: string;
};
type SharedReport = {
  kind: "analysis" | "volunteer";
  payload: {
    createdAt?: string;
    region?: string;
    regionName?: string;
    choices?: Choice[];
    results?: {
      eligibleSchools?: AnalysisSchool[];
      analysisReport?: { analysisSummary?: string };
      totalPoints?: number;
    };
  };
  expiresAt: string | null;
  collaborationEnabled?: boolean;
  collaborationVersion?: number;
  collaborationConfirmedAt?: string | null;
  collaborationConfirmedBy?: string | null;
};

function label(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

const dateTime = new Intl.DateTimeFormat("zh-TW", {
  timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function formatDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateTime.format(date);
}

function ReportPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="shared-report">
      <div className="report-shell">
        <PageTopbar title={title} />
        {children}
      </div>
    </main>
  );
}

export default function SharedReportPage({ token }: { token: string }) {
  const [report, setReport] = useState<SharedReport | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setReport(null);
    callBackend<SharedReport>({ action: "getSharedReport", token }, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!data?.payload || !["volunteer", "analysis"].includes(data.kind)) {
          setError("這份分享的內容不完整，請向分享者索取新連結。");
          return;
        }
        setReport(data);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (isBackendError(err) && err.status === 429) {
          setError("短時間內開啟次數過多，請稍後再試。");
        } else if (isBackendError(err) && (err.status === 404 || /shared report|連結/.test(err.message))) {
          setError("連結可能已過期、被撤銷或不完整，請向分享者確認網址。");
        } else if (isBackendError(err) && (err.code === "NETWORK_ERROR" || err.code === "REQUEST_TIMEOUT")) {
          setError("請檢查網路連線，或稍後再試。");
        } else {
          setError("請稍後再試。若仍無法開啟，請向分享者確認連結是否已過期或撤銷。");
        }
      });
    return () => controller.abort();
  }, [token, attempt]);

  if (!report) {
    return (
      <ReportPage title="分享連結">
        <section className="report-state" role={error ? "alert" : "status"}>
          {error ? <AlertCircle size={36} /> : <Loader2 className="animate-spin" size={30} />}
          <h1>{error ? "無法開啟分享連結" : "正在讀取分享內容…"}</h1>
          {error && <>
            <p>{error}</p>
            <button className="report-button" onClick={() => setAttempt(attempt + 1)}>
              <RotateCw size={17} />重新載入
            </button>
          </>}
        </section>
      </ReportPage>
    );
  }

  if (report.kind === "analysis") return <AnalysisReport report={report} />;
  return (
    <VolunteerReport
      key={token}
      token={token}
      report={report}
      onChoicesUpdated={(choices, version, confirmation) => setReport((current) => current && ({
        ...current,
        payload: { ...current.payload, choices },
        collaborationVersion: version,
        collaborationConfirmedAt: confirmation?.confirmedAt ?? null,
        collaborationConfirmedBy: confirmation?.confirmedBy ?? null,
      }))}
    />
  );
}

function ReportHeader({ report, title, context, canEdit = false, children }: {
  report: SharedReport;
  title: string;
  context: ReactNode;
  canEdit?: boolean;
  children?: ReactNode;
}) {
  const created = formatDate(report.payload.createdAt);
  const expires = formatDate(report.expiresAt);
  return (
    <header className="report-header">
      <img className="report-campus" src={campus} width="520" height="220" alt="" />
      <div className="report-heading">
        <div className="report-context">
          <span className="report-access">
            {canEdit ? <><Users size={15} />共同編輯</> : <><Eye size={16} />僅供檢視</>}
          </span>
          {context}
        </div>
        <h1>{title}</h1>
      </div>
      <div className="report-dates">
        {created && <span><CalendarDays size={15} />建立於 {created}</span>}
        <span><Clock3 size={15} />{expires ? "有效至 " + expires : report.expiresAt ? "期限未提供" : "長期分享連結"}</span>
      </div>
      {children}
    </header>
  );
}

function VolunteerReport({ token, report, onChoicesUpdated }: {
  token: string;
  report: SharedReport;
  onChoicesUpdated: (choices: Choice[], version: number, confirmation?: {
    confirmedAt: string | null; confirmedBy: string | null;
  }) => void;
}) {
  const [copyFailed, setCopyFailed] = useState(false);
  const editorKey = new URLSearchParams(window.location.search).get("collab") || "";
  const canEdit = report.collaborationEnabled === true && Boolean(editorKey);
  const region = label(report.payload.region);
  const regionName = label(report.payload.regionName) || region;
  const choices = Array.isArray(report.payload.choices) ? report.payload.choices : [];

  function createCopy() {
    try {
      window.localStorage.setItem("mock-volunteer-import", JSON.stringify({ region, regionName, choices }));
    } catch {
      setCopyFailed(true);
      return;
    }
    window.location.href = withBasePath("/mock-volunteer?import=shared");
  }

  return (
    <ReportPage title={canEdit ? "共同編輯連結" : "唯讀分享連結"}>
      <ReportHeader
        report={report}
        title="模擬志願清單"
        canEdit={canEdit}
        context={regionName && <span><MapPin size={16} />{regionName}</span>}
      >
        {(canEdit || choices.length > 0) && (
          <div className="report-actions">
            {canEdit && <a className="report-button" href="#collaboration">前往共同編輯<ArrowDown size={16} /></a>}
            {choices.length > 0 && (
              <button className={canEdit ? "report-button is-secondary" : "report-button"} onClick={createCopy}>
                <Copy size={16} />建立我的副本
              </button>
            )}
            {!canEdit && <span>複製整份清單，原清單不受影響</span>}
          </div>
        )}
        {copyFailed && <p className="report-copy-error" role="alert">無法儲存副本，請允許瀏覽器儲存網站資料後再試。</p>}
      </ReportHeader>

      <div className={choices.length ? "report-grid" : undefined}>
        <ChoiceList choices={choices} />
        {choices.length > 0 && <ChoiceSummary choices={choices} />}
      </div>

      {canEdit && <VolunteerCollaborationPanel
        token={token}
        editorKey={editorKey}
        choices={choices}
        initialVersion={report.collaborationVersion || 1}
        initialConfirmedAt={report.collaborationConfirmedAt || null}
        initialConfirmedBy={report.collaborationConfirmedBy || null}
        onChoicesUpdated={onChoicesUpdated}
      />}
      <footer className="report-footer">
        <nav aria-label="志願規劃工具">
          <a href={withBasePath("/mock-volunteer")}>模擬志願序<ArrowRight size={15} /></a>
          <a href={withBasePath("/strategy")}>志願選填策略<ArrowRight size={15} /></a>
          <a href={withBasePath("/school-types")}>學校類型解析<ArrowRight size={15} /></a>
          <a href={withBasePath("/departments")}>科別總覽<ArrowRight size={15} /></a>
        </nav>
        <p>模擬清單僅供規劃，正式選填請以官方系統及當年度簡章為準。</p>
      </footer>
    </ReportPage>
  );
}

function groupLink(group: string) {
  return group === "學術群"
    ? withBasePath("/general-comprehensive-high-school")
    : withBasePath("/vocational-encyclopedia") + "?group=" + encodeURIComponent(group);
}

function ChoiceDetails({ choice, position }: { choice: Choice; position: number }) {
  const level = label(choice.levelInfo);
  const group = label(choice.groupName);
  const county = label(choice.county);
  return (
    <div className="choice-details">
      {Number.isInteger(choice.preferenceRank) && choice.preferenceRank > 0 && choice.preferenceRank !== position && (
        <span>第 {choice.preferenceRank} 志願{choice.sharesPreferenceRank === true && "（同序）"}</span>
      )}
      {level && <a href={withBasePath("/school-types")}>{level}<ArrowUpRight size={13} /></a>}
      {group && <a href={groupLink(group)}>{group}<ArrowUpRight size={13} /></a>}
      {county && <span><MapPin size={13} />{county}</span>}
    </div>
  );
}

function ChoiceScore({ choice }: { choice: Choice }) {
  const score = choice.preferenceScore === null ? null
    : label(choice.preferenceScore ?? choice.score ?? choice.points ?? choice.minScore);
  if (!score) return <span className="choice-unscored">{score === null ? "不計分" : "未提供"}</span>;
  return <strong>{score}<small> 分</small></strong>;
}

function choiceDepartment(choice: Choice) {
  return [label(choice.deptName) || "未提供科別", label(choice.shift)].filter(Boolean).join(" · ");
}

function searchKey(value: string) {
  return value.replace(/臺/g, "台").replace(/\s+/g, "").toLowerCase();
}

function ChoiceList({ choices }: { choices: Choice[] }) {
  const [table, setTable] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const term = searchKey(query);
  // Keep the original list position even when only a few schools match.
  const rows = choices.map((item, index) => ({ choice: item ?? {}, rank: index + 1 }))
    .filter(({ choice }) => !term || [
      choice.name, choice.deptName, choice.shift, choice.groupName, choice.levelInfo, choice.county,
    ].some((field) => searchKey(label(field)).includes(term)));

  function clearSearch() {
    setQuery("");
    input.current?.focus();
  }

  if (!choices.length) return (
    <section className="report-empty">
      <ClipboardList size={30} />
      <h2>這份清單還沒有志願</h2>
      <a className="report-button" href={withBasePath("/mock-volunteer")}>前往模擬志願序<ArrowRight size={16} /></a>
    </section>
  );

  return (
    <section id="shared-choices" aria-labelledby="shared-choices-title">
      <div className="choice-toolbar">
        <h2 id="shared-choices-title">志願順序<span aria-live="polite">{term ? rows.length + " / " : ""}{choices.length} 筆</span></h2>
        <div className="choice-modes" role="group" aria-label="清單顯示方式">
          <button aria-pressed={!table} onClick={() => setTable(false)}><LayoutList size={16} />卡片</button>
          <button aria-pressed={table} onClick={() => setTable(true)}><Table2 size={16} />表格</button>
        </div>
      </div>
      <div className="choice-tools">
        <div className="choice-search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={input}
            autoComplete="off"
            aria-label="搜尋志願"
            placeholder="搜尋校名、科別或群科"
            value={query}
            enterKeyHint="search"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape" && !e.nativeEvent.isComposing) clearSearch(); }}
          />
          {query && <button onClick={clearSearch} aria-label="清除搜尋"><X size={18} /></button>}
        </div>
        <a href="#shared-insights" className="choice-summary-link"><BarChart3 size={17} />分布</a>
      </div>
      {!rows.length ? (
        <div className="report-empty" role="status">
          <Search size={26} /><h3>找不到符合的志願</h3>
          <button className="report-button is-secondary" onClick={clearSearch}>顯示全部志願</button>
        </div>
      ) : table ? (
        <div className="choice-table">
          <table aria-label="志願順序">
            <thead><tr><th scope="col">順序</th><th scope="col">學校與科別</th><th scope="col">類型與地區</th><th scope="col">志願序分數</th></tr></thead>
            <tbody>
              {rows.map(({ choice, rank }) => (
                <tr key={rank}>
                  <td>{rank}</td>
                  <th scope="row">
                    {label(choice.name) || "未提供校名"}
                    <span>{choiceDepartment(choice)}</span>
                    <div className="choice-mobile-details"><ChoiceDetails choice={choice} position={rank} /></div>
                  </th>
                  <td><ChoiceDetails choice={choice} position={rank} /></td>
                  <td><ChoiceScore choice={choice} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ol className="choice-cards" role="list">
          {rows.map(({ choice, rank }) => (
            <li key={rank} value={rank}>
              <span className="choice-rank"><span className="sr-only">第</span>{String(rank).padStart(2, "0")}<span className="sr-only">筆</span></span>
              <div className="choice-school">
                <h3>{label(choice.name) || "未提供校名"}</h3>
                <p>{choiceDepartment(choice)}</p>
              </div>
              <div className="choice-score"><span>志願序分數</span><ChoiceScore choice={choice} /></div>
              <ChoiceDetails choice={choice} position={rank} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function schoolCategory(choice: Choice) {
  const group = label(choice?.groupName);
  if (choice?.levelInfo === "普通科" || group === "學術群") return "普通高中";
  if (group || ["專業群科", "實用技能學程"].includes(choice?.levelInfo)) return "技術型高中";
  return "其他類型";
}

function Distribution({ title, values, linkFor }: {
  title: string;
  values: string[];
  linkFor: (name: string) => string;
}) {
  const counts = new Map<string, number>();
  for (const key of values) counts.set(key, (counts.get(key) || 0) + 1);
  return (
    <section className="choice-distribution">
      <h3>{title}</h3>
      {[...counts].sort((a, b) => b[1] - a[1]).map(([name, count]) => (
        <div key={name}>
          <div className="distribution-label">
            {name === "其他" ? <span>{name}</span> : <a href={linkFor(name)}>{name}<ArrowUpRight size={14} /></a>}
            <span>{count} 筆 <b>{Math.round(count / values.length * 100)}%</b></span>
          </div>
          <div className="distribution-track" aria-hidden="true">
            <div style={{ width: count / values.length * 100 + "%" }} />
          </div>
        </div>
      ))}
    </section>
  );
}

function ChoiceSummary({ choices }: { choices: Choice[] }) {
  const first = choices.slice(0, 10);
  return (
    <aside id="shared-insights" className="choice-summary" aria-labelledby="shared-insights-title">
      <h2 id="shared-insights-title"><BarChart3 size={21} />志願分布</h2>
      <p>依清單前 {first.length} 個志願統計</p>
      <Distribution title="群科分布" values={first.map(choice => label(choice?.groupName) || "其他")} linkFor={groupLink} />
      <Distribution title="學校類型" values={first.map(schoolCategory)} linkFor={() => withBasePath("/school-types")} />
      <a className="choice-summary-link" href="#shared-choices">回到志願清單<ArrowUp size={16} /></a>
    </aside>
  );
}

function AnalysisReport({ report }: { report: SharedReport }) {
  const results = report.payload.results;
  const schools = Array.isArray(results?.eligibleSchools) ? results.eligibleSchools : [];
  const zones = new Map([["reach", "夢幻區"], ["target", "實際區"], ["safe", "保守區"]]);
  return (
    <ReportPage title="唯讀分享連結">
      <ReportHeader
        report={report}
        title="落點分析結果"
        context={<span><GraduationCap size={18} />總積分 {label(results?.totalPoints) || "未提供"}</span>}
      />
      <div className="analysis-content">
        <section className="analysis-summary">
          <h2>分析摘要</h2>
          <p>{label(results?.analysisReport?.analysisSummary) || "此報告沒有可顯示的摘要。"}</p>
        </section>
        <h2>符合條件的校科（{schools.length}）</h2>
        {schools.map((school, index) => (
          <article className="analysis-school" key={index}>
            <div>
              <h3>{label(school?.name) || "未提供校名"}</h3>
              <p>{[school?.type, school?.group, school?.ownership].map(label).filter(Boolean).join(" · ")}</p>
            </div>
            <div>
              <strong>{zones.get(school?.zone) || label(school?.zone) || "推薦"}</strong>
              <p>參考門檻 {label(school?.points) || "未提供"}</p>
            </div>
          </article>
        ))}
        <p className="report-footer">分析結果僅供參考，正式選填請以官方系統及當年度簡章為準。</p>
        <RelatedReading path="/strategy" />
      </div>
    </ReportPage>
  );
}

type CollaborationEvent = { id: string; event_type: 'comment' | 'revision' | 'confirmed'; actor_name: string; message: string | null; version: number | null; created_at: string };

function VolunteerCollaborationPanel({ token, editorKey, choices, initialVersion, initialConfirmedAt, initialConfirmedBy, onChoicesUpdated }: {
  token: string;
  editorKey: string;
  choices: any[];
  initialVersion: number;
  initialConfirmedAt: string | null;
  initialConfirmedBy: string | null;
  onChoicesUpdated: (choices: any[], version: number, confirmation?: { confirmedAt: string | null; confirmedBy: string | null }) => void;
}) {
  const [versions, setVersions] = useState<VolunteerVersion[]>([]);
  const [revisionNote, setRevisionNote] = useState('');
  const [actorName, setActorName] = useState(() => {
    try { return window.localStorage.getItem('volunteer-collaboration-name') || ''; } catch { return ''; }
  });
  const [message, setMessage] = useState('');
  const [events, setEvents] = useState<CollaborationEvent[]>([]);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [version, setVersion] = useState(initialVersion);
  const [confirmedAt, setConfirmedAt] = useState(initialConfirmedAt);
  const [confirmedBy, setConfirmedBy] = useState(initialConfirmedBy);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [showConfirmationNotice, setShowConfirmationNotice] = useState(Boolean(initialConfirmedAt));
  const [schoolSearch, setSchoolSearch] = useState('');
  const [availableSchools, setAvailableSchools] = useState<any[]>([]);
  const [schoolsLoading, setSchoolsLoading] = useState(false);
  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(''), 3000);
    return () => window.clearTimeout(timer);
  }, [error]);
  useEffect(() => {
    if (!confirmedAt) return;
    setShowConfirmationNotice(true);
    const timer = window.setTimeout(() => setShowConfirmationNotice(false), 3000);
    return () => window.clearTimeout(timer);
  }, [confirmedAt]);
  const load = async () => {
    setLoading(true); setReady(false); setError('');
    try {
      const data = await callBackend<{ versions: VolunteerVersion[]; choices: any[]; events: CollaborationEvent[]; version: number; confirmedAt: string | null; confirmedBy: string | null }>({ action: 'getVolunteerVersions', token, editorKey });
      if (!Array.isArray(data.choices) || !Number.isInteger(data.version) || !Array.isArray(data.versions)) {
        throw new Error('共編服務版本不相容，請重新整理；若仍失敗，請聯絡管理員確認前後端已同步更新。');
      }
      onChoicesUpdated(data.choices, data.version, data);
      setReady(true);
      setVersions(data.versions || []);
      setEvents(data.events || []); setVersion(data.version || 1); setConfirmedAt(data.confirmedAt); setConfirmedBy(data.confirmedBy);
      return true;
    } catch (err) { setError(err instanceof Error ? err.message : '無法讀取協作紀錄。'); return false; }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [token, editorKey]);
  useEffect(() => {
    let cancelled = false;
    setSchoolsLoading(true);
    fetch(withBasePath('/data/volunteer_schools.json'))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('無法載入校科資料。')))
      .then((data) => { if (!cancelled) setAvailableSchools(Array.isArray(data) ? data : []); })
      .catch(() => { if (!cancelled) setError('校科資料載入失敗，請稍後再試。'); })
      .finally(() => { if (!cancelled) setSchoolsLoading(false); });
    return () => { cancelled = true; };
  }, []);
  const rememberName = () => {
    const value = actorName.trim();
    try { if (value) window.localStorage.setItem('volunteer-collaboration-name', value); } catch { /* Remembering a name is optional; collaboration must still work. */ }
    return value;
  };
  const sendComment = async () => {
    if (!ready || loading || saving) return;
    const name = rememberName();
    if (!name || !message.trim()) { setError('請先填寫你的稱呼與留言內容。'); return; }
    setSaving(true); setError('');
    try { await callBackend({ action: 'addVolunteerShareComment', token, editorKey, actorName: name, message }); setMessage(''); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : '留言送出失敗。'); }
    finally { setSaving(false); }
  };
  const saveChoices = async (nextChoices: any[], restoreVersion?: number, note = revisionNote) => {
    if (!ready || loading || saving) return;
    const name = rememberName();
    if (!name) { setError('請先填寫你的稱呼，再調整志願。'); return; }
    setSaving(true); setError('');
    try {
      const result = await callBackend<{ conflict?: boolean } | null>({ action: restoreVersion ? 'restoreVolunteerVersion' : 'updateVolunteerShareChoices', token, editorKey, actorName: name, choices: nextChoices, expectedVersion: version, restoreVersion, note });
      if (result?.conflict) { const refreshed = await load(); if (refreshed) setError('清單已由其他人更新，已重新讀取。請比較後再操作。'); return; }
      setRevisionNote('');
      // Mutation responses may only acknowledge the write. Publish choices,
      // version and confirmation together from the validated history read.
      // If it fails, retain the last displayed list and block further edits.
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : '儲存志願變更失敗。'); }
    finally { setSaving(false); }
  };
  const moveChoice = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= choices.length) return;
    const next = [...choices]; [next[index], next[target]] = [next[target], next[index]]; saveChoices(next);
  };
  const removeChoice = (index: number) => saveChoices(choices.filter((_, itemIndex) => itemIndex !== index));
  const matchingSchools = schoolSearch.trim()
    ? availableSchools.filter((school) => [school.name, school.deptName, school.county, school.groupName, school.levelInfo].join(' ').toLowerCase().includes(schoolSearch.trim().toLowerCase()))
      .filter((school) => !choices.some((choice) => choice.code === school.code && choice.deptCode === school.deptCode && String(choice.shift || '').trim() === String(school.shift || '').trim())).slice(0, 12)
    : [];
  const addChoice = (school: any) => {
    setSchoolSearch('');
    saveChoices([...choices, { ...school, id: `${school.code}-${school.deptCode}-${Date.now()}` }]);
  };
  const confirmVersion = async (confirmed = false) => {
    if (!ready || loading || saving) return;
    const name = rememberName();
    if (!name) { setError('請先填寫你的稱呼，再確認版本。'); return; }
    if (!confirmed) { setShowConfirmDialog(true); return; }
    setShowConfirmDialog(false);
    setSaving(true); setError('');
    try {
      const result = await callBackend<{ conflict?: boolean } | null>({ action: 'confirmVolunteerShareVersion', token, editorKey, actorName: name, expectedVersion: version });
      if (result?.conflict) { const refreshed = await load(); if (refreshed) setError('清單已變更，請閱讀新版後再確認。'); return; }
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : '確認版本失敗。'); }
    finally { setSaving(false); }
  };
  return <section id="collaboration" className="shared-volunteer-collaboration">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><p className="flex items-center gap-2 text-xs font-black tracking-[.16em] text-indigo-700"><MessageCircle className="h-4 w-4" />家庭協作</p><h2 className="mt-1 text-2xl font-black text-slate-950">一起調整，也留下討論紀錄</h2><p className="mt-2 max-w-2xl text-sm font-bold leading-6 text-slate-600">這是一份可編輯連結。調整志願、留言與確認都會記錄時間與版本；請只轉傳給願意一起討論的人。</p></div><span className="shrink-0 rounded-xl border-2 border-slate-900 bg-indigo-100 px-3 py-2 text-sm font-black text-indigo-950">第 {version} 版</span></div>
    <label className="mt-4 block text-sm font-bold">這次修改的原因（選填）<input maxLength={120} value={revisionNote} onChange={e => setRevisionNote(e.target.value)} placeholder="例如：考量交通，調整優先順序" className="mt-2 w-full rounded-xl border-2 p-2" /></label>
    <VolunteerVersionHistory versions={versions} choices={choices} busy={!ready || saving || loading} onSave={note => saveChoices(choices, undefined, note)} onRestore={v => saveChoices(v.choices, v.version)} />
    <p className="text-xs text-slate-500">顯示最近 100 版；功能啟用前的舊內容無法回溯。每次修改自動保存，還原會清除原確認狀態。</p>
    <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(280px,340px)_minmax(0,1fr)]"><div className="rounded-2xl border-2 border-slate-900 bg-slate-50 p-4"><label className="text-sm font-black text-slate-900">我的稱呼<input value={actorName} onChange={(event) => setActorName(event.target.value.slice(0, 24))} placeholder="例如：媽媽、爸爸、小明" className="mt-2 w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-2.5 font-bold outline-none focus:border-indigo-600" /></label><label className="mt-4 block text-sm font-black text-slate-900">留言<textarea value={message} onChange={(event) => setMessage(event.target.value.slice(0, 800))} placeholder="例如：這個科別的通勤時間要再確認。" className="mt-2 min-h-28 w-full resize-y rounded-xl border-2 border-slate-300 bg-white px-3 py-2.5 font-bold leading-6 outline-none focus:border-indigo-600" /></label><button type="button" onClick={sendComment} disabled={!ready || saving || loading} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-indigo-600 px-4 py-3 text-sm font-black text-white shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] disabled:opacity-50"><Send className="h-4 w-4" />送出留言</button><button type="button" onClick={()=>void confirmVersion()} disabled={!ready || saving || loading} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-emerald-400 px-4 py-3 text-sm font-black text-slate-950 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] disabled:opacity-50"><CheckCircle2 className="h-4 w-4" />確認目前版本</button>{showConfirmDialog && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4" role="presentation"><div role="dialog" aria-modal="true" aria-labelledby="confirm-version-title" className="w-full max-w-md rounded-2xl border-2 border-slate-900 bg-white p-5 shadow-[4px_4px_0_#0f172a]"><h3 id="confirm-version-title" className="text-lg font-black text-slate-950">確認目前版本？</h3><p className="mt-2 text-sm font-bold leading-6 text-slate-600">將以目前第 {version} 版留下確認紀錄，之後其他協作者會看到這份確認狀態。</p><div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={()=>setShowConfirmDialog(false)} className="rounded-xl border-2 border-slate-300 px-4 py-2.5 text-sm font-black text-slate-700">取消</button><button type="button" disabled={saving} onClick={()=>void confirmVersion(true)} className="rounded-xl border-2 border-slate-900 bg-emerald-400 px-4 py-2.5 text-sm font-black text-slate-950 disabled:opacity-50">確認版本</button></div></div></div>}{showConfirmationNotice && confirmedAt && <p className="fixed bottom-20 left-1/2 z-[69] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3 text-center text-xs font-bold leading-5 text-emerald-900 shadow-[0_8px_24px_rgba(15,23,42,0.14)] sm:bottom-6 sm:px-5">已由「{confirmedBy}」於 {new Date(confirmedAt).toLocaleString('zh-TW')} 確認第 {version} 版。</p>}</div>
      <div className="rounded-2xl border-2 border-slate-900 bg-white p-4"><h3 className="font-black text-slate-950">共同調整志願</h3><p className="mt-1 text-xs font-bold leading-5 text-slate-500">可新增校科、調整優先順序或移除不考慮的選項；每次變更會新增版本。</p><div className="relative z-20 mt-3 rounded-xl border-2 border-indigo-200 bg-indigo-50 p-3"><label className="relative block"><span className="sr-only">搜尋要加入的校科</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500" /><input value={schoolSearch} onChange={(event) => setSchoolSearch(event.target.value)} placeholder="搜尋學校、科別或地區後加入" className="w-full rounded-xl border-2 border-indigo-200 bg-white py-2.5 pl-9 pr-3 text-sm font-bold outline-none focus:border-indigo-600" /></label>{schoolsLoading && schoolSearch.trim() && <p className="absolute left-3 right-3 top-[calc(100%-0.75rem)] z-30 rounded-xl border-2 border-indigo-200 bg-white p-3 text-xs font-bold text-slate-500 shadow-[3px_4px_10px_rgba(15,23,42,0.14)]">正在載入校科資料…</p>}{matchingSchools.length > 0 && <ul className="absolute left-3 right-3 top-[calc(100%-0.75rem)] z-30 max-h-64 space-y-1 overflow-y-auto rounded-xl border-2 border-indigo-200 bg-white p-2 shadow-[3px_4px_10px_rgba(15,23,42,0.14)]">{matchingSchools.map((school) => <li key={`${school.code}-${school.deptCode}-${school.shift}`} className="flex items-center gap-2 rounded-lg p-2 hover:bg-indigo-50"><span className="min-w-0 flex-1"><strong className="block truncate text-xs text-slate-900">{school.name}</strong><small className="block truncate font-bold text-slate-500">{school.deptName} · {school.county}</small></span><button type="button" disabled={!ready || saving || loading || choices.length >= 30} onClick={() => addChoice(school)} className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-slate-900 bg-amber-300 px-2 py-1.5 text-xs font-black disabled:opacity-40"><Plus className="h-3.5 w-3.5" />加入</button></li>)}</ul>}{schoolSearch.trim() && !schoolsLoading && matchingSchools.length === 0 && <p className="absolute left-3 right-3 top-[calc(100%-0.75rem)] z-30 rounded-xl border-2 border-indigo-200 bg-white p-3 text-xs font-bold text-slate-500 shadow-[3px_4px_10px_rgba(15,23,42,0.14)]">找不到可加入的校科，或它已在目前志願中。</p>}</div><div className="relative z-10 mt-3"><ol className="max-h-[22rem] space-y-2 overflow-y-auto pr-1">{choices.map((choice, index) => <li key={`${choice.code}-${choice.deptCode}-${index}`} className="flex items-center gap-2 rounded-xl border-2 border-slate-200 bg-slate-50 p-2"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-300 text-sm font-black">{index + 1}</span><span className="min-w-0 flex-1"><strong className="block break-words text-sm">{choice.name}</strong><small className="block break-words font-bold text-slate-500">{choice.deptName}</small></span><div className="flex shrink-0 gap-1"><button type="button" aria-label="上移志願" disabled={!ready || saving || loading || index === 0} onClick={() => moveChoice(index, -1)} className="rounded-lg border border-slate-300 bg-white p-2 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button><button type="button" aria-label="下移志願" disabled={!ready || saving || loading || index === choices.length - 1} onClick={() => moveChoice(index, 1)} className="rounded-lg border border-slate-300 bg-white p-2 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button><button type="button" aria-label="移除志願" disabled={!ready || saving || loading} onClick={() => removeChoice(index)} className="rounded-lg border border-rose-300 bg-rose-50 p-2 text-rose-700 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button></div></li>)}</ol>{choices.length > 5 && <p className="mt-2 flex items-center justify-center gap-1 text-xs font-black text-slate-500"><ArrowDown className="h-3.5 w-3.5 animate-bounce" />可向下滑動查看更多志願</p>}</div></div></div>
    <div className="mt-4 rounded-2xl border-2 border-slate-900 bg-amber-50 p-4"><h3 className="font-black text-slate-950">討論與版本紀錄</h3>{loading ? <p className="mt-3 text-sm font-bold text-slate-500">正在讀取紀錄…</p> : events.length ? <><ol className="mt-3 space-y-3">{events.slice(0, showAllEvents ? events.length : 5).map((event) => <li key={event.id} className="border-l-4 border-indigo-300 pl-3 text-sm"><p className="font-black text-slate-950">{event.actor_name} <span className="font-bold text-slate-500">· {event.event_type === 'comment' ? '留言' : event.event_type === 'confirmed' ? '確認版本' : '更新志願'}</span></p><p className="mt-1 font-bold leading-6 text-slate-700">{event.message}</p><p className="mt-1 text-xs font-bold text-slate-400">{new Date(event.created_at).toLocaleString('zh-TW')}{event.version ? ` · 第 ${event.version} 版` : ''}</p></li>)}</ol>{events.length > 5 && <button type="button" onClick={() => setShowAllEvents((value) => !value)} className="mt-4 w-full rounded-xl border-2 border-slate-900 bg-white px-4 py-2.5 text-sm font-black text-slate-800 transition hover:bg-amber-100">{showAllEvents ? '收合紀錄' : `查看全部紀錄（${events.length} 筆）`}</button>}</> : <p className="mt-3 text-sm font-bold text-slate-500">還沒有討論紀錄；從一則留言開始吧。</p>}</div>
    {error && <p role="alert" className="fixed bottom-4 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-3 text-center text-sm font-bold leading-6 text-rose-700 shadow-[0_8px_24px_rgba(15,23,42,0.16)] sm:bottom-6 sm:px-5">{error}</p>}
  </section>;
}
