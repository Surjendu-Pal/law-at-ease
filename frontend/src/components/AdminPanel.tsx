"use client";

import { FormEvent, useEffect, useState } from "react";
import { LogOut, RefreshCw, Save, ShieldCheck, Upload } from "lucide-react";
import PageHero from "@/components/PageHero";
import { API_URL } from "@/lib/api";

type Dashboard = { admin: { email: string; role: string }; counts: Record<string, number>; recent_activity: { action: string; resource_type: string; created_at: string }[]; privacy: string };
type ResourcePage = { items: Record<string, unknown>[]; count: number };
type RagDocument = { id: number; title: string; source_url: string; ingestion_status: string; created_at: string };
const resourceTypes = [
  ["helplines", "Helplines"], ["agencies", "Government agencies"], ["lawyers", "Lawyer profiles"],
  ["legal-aid", "Legal aid centers"], ["rights", "Education articles"], ["sources", "Official sources"]
];

async function adminRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(API_URL + path, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json", "X-Requested-With": "LAW-AT-EASE", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || "Administrator request failed.");
  return data as T;
}

export default function AdminPanel() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [resourceType, setResourceType] = useState("helplines");
  const [resources, setResources] = useState<Record<string, unknown>[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editor, setEditor] = useState("{\n  \n}");
  const [documents, setDocuments] = useState<RagDocument[]>([]);
  const [ragTitle, setRagTitle] = useState("");
  const [ragUrl, setRagUrl] = useState("");
  const [ragText, setRagText] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadDashboard = async () => {
    const data = await adminRequest<Dashboard>("/api/v1/admin/dashboard");
    setDashboard(data);
    const page = await adminRequest<ResourcePage>("/api/v1/admin/resources/" + resourceType);
    setResources(page.items);
    const rag = await adminRequest<{ items: RagDocument[] }>("/api/v1/admin/documents");
    setDocuments(rag.items);
  };

  useEffect(() => {
    let active = true;
    adminRequest<Dashboard>("/api/v1/admin/dashboard")
      .then(data => { if (active) setDashboard(data); })
      .catch(() => { if (active) setDashboard(null); });
    adminRequest<{ items: RagDocument[] }>("/api/v1/admin/documents")
      .then(data => { if (active) setDocuments(data.items); })
      .catch(() => { if (active) setDocuments([]); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!dashboard) return;
    adminRequest<ResourcePage>("/api/v1/admin/resources/" + resourceType)
      .then(page => { setResources(page.items); setSelectedId(null); setEditor("{\n  \n}"); })
      .catch(caught => setError(caught instanceof Error ? caught.message : "Could not load resource records."));
  }, [resourceType, dashboard]);

  const setSelected = (item: Record<string, unknown>) => {
    setSelectedId(Number(item.id));
    setEditor(JSON.stringify(item, null, 2));
    setMessage("");
    setError("");
  };

  const login = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      await adminRequest("/api/v1/admin/login", { method: "POST", body: JSON.stringify({ email, password }) });
      setPassword("");
      await loadDashboard();
      setMessage("Signed in. Use the review queue to manage public information.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-in failed.");
    } finally { setBusy(false); }
  };

  const saveRecord = async () => {
    setBusy(true); setError(""); setMessage("");
    try {
      const payload = JSON.parse(editor);
      const path = "/api/v1/admin/resources/" + resourceType + (selectedId ? "/" + selectedId : "");
      const saved = await adminRequest<Record<string, unknown>>(path, { method: selectedId ? "PATCH" : "POST", body: JSON.stringify(payload) });
      await loadDashboard();
      setSelectedId(Number(saved.id));
      setEditor(JSON.stringify(saved, null, 2));
      setMessage("Resource saved. Review its source and publication status before making it public.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Save failed. Check the JSON and required fields.");
    } finally { setBusy(false); }
  };

  const archiveRecord = async () => {
    if (!selectedId) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await adminRequest("/api/v1/admin/resources/" + resourceType + "/" + selectedId, { method: "DELETE" });
      await loadDashboard();
      setSelectedId(null);
      setEditor("{\n  \n}");
      setMessage("Resource archived or deleted.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not archive the resource.");
    } finally { setBusy(false); }
  };

  const logout = async () => {
    try { await adminRequest("/api/v1/admin/logout", { method: "POST" }); } catch { /* the server session may already have expired */ }
    setDashboard(null); setResources([]); setDocuments([]); setMessage("Signed out.");
  };

  const ingest = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const result = await adminRequest<{ status: string; chunks: number }>("/api/v1/admin/documents/ingest", {
        method: "POST",
        body: JSON.stringify({ title: ragTitle, source_url: ragUrl, content: ragText })
      });
      setMessage("Document ingested into " + result.chunks + " temporary text chunks for review. Status: " + result.status + ".");
      setRagTitle(""); setRagUrl(""); setRagText("");
      await loadDashboard();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Ingestion failed.");
    } finally { setBusy(false); }
  };

  const publish = async (id: number) => {
    setBusy(true); setError(""); setMessage("");
    try {
      await adminRequest("/api/v1/admin/documents/" + id + "/publish", { method: "POST" });
      await loadDashboard();
      setMessage("Reviewed legal document published to the retrieval library.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not publish the legal document.");
    } finally { setBusy(false); }
  };

  return <>
    <PageHero title="Resource administration" description="Protected workspace for maintaining public resource data. Anonymous chats and private uploaded documents are not available here." section="Administration" showDisclaimer={false} />
    <div className="content-wrap">
      {error && <div className="notice error" role="alert">{error}</div>}
      {message && <div className="notice" role="status">{message}</div>}
      {!dashboard ? <form className="login-card" onSubmit={login}>
        <span className="brand-mark"><ShieldCheck size={20} /></span><h1>Administrator sign in</h1>
        <p>There are no default credentials. Create the first administrator from the backend command line.</p>
        <label htmlFor="admin-email">Email</label><input id="admin-email" className="field" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
        <label htmlFor="admin-password">Password</label><input id="admin-password" className="field" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
        <button className="button button-gold" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form> : <>
        <div className="content-title-row"><div><div className="section-kicker">SIGNED IN AS {dashboard.admin.role.toUpperCase()}</div><h2>Resource dashboard</h2><p>{dashboard.admin.email}</p></div><button className="small-button" onClick={() => void logout()}><LogOut size={14} /> Sign out</button></div>
        <div className="card-grid admin-counts">{Object.entries(dashboard.counts).map(([key, value]) => <article className="result-card" key={key}><div className="section-kicker">{key.replaceAll("_", " ")}</div><h3 style={{ fontSize: 26, margin: "5px 0 0" }}>{value}</h3></article>)}</div>
        <div className="notice" style={{ marginTop: 14 }}><ShieldCheck size={15} /> {dashboard.privacy}</div>
        <div className="panel" style={{ marginTop: 18 }}>
          <div className="content-title-row"><div><h2>Public resource review</h2><p>Select a resource to edit its structured fields. Publishing requires a verified source and status.</p></div><button className="small-button" onClick={() => void loadDashboard()}><RefreshCw size={14} /> Refresh</button></div>
          <div className="filter-panel">
            <div className="filter-group"><label htmlFor="resource-type">Resource collection</label><select id="resource-type" className="select-field" value={resourceType} onChange={event => setResourceType(event.target.value)}>{resourceTypes.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></div>
            <button className="small-button" onClick={() => { setSelectedId(null); setEditor("{\n  \n}"); }}>Create new record</button>
          </div>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ID</th><th>Name / title</th><th>Category / status</th><th>Action</th></tr></thead><tbody>
            {resources.map(item => <tr key={String(item.id)}><td>{String(item.id)}</td><td>{String(item.name || item.title || item.key || item.slug || "Record")}</td><td>{String(item.category || item.verification_status || item.publication_status || "—")}</td><td><button className="small-button" onClick={() => setSelected(item)}>Edit</button></td></tr>)}
            {!resources.length && <tr><td colSpan={4}>No records in this collection.</td></tr>}
          </tbody></table></div>
          <div className="analysis-section"><label htmlFor="resource-editor"><b>JSON record editor</b></label><textarea id="resource-editor" className="text-area" value={editor} onChange={event => setEditor(event.target.value)} aria-label="JSON resource editor" /><div className="report-actions"><button className="button button-gold" disabled={busy} onClick={() => void saveRecord()}><Save size={15} /> {selectedId ? "Save record" : "Create record"}</button>{selectedId && <button className="small-button" disabled={busy} onClick={() => void archiveRecord()}>Archive or delete</button>}</div></div>
        </div>
        <div className="panel" style={{ marginTop: 18 }}>
          <div className="section-kicker">LEGAL KNOWLEDGE RETRIEVAL</div><h2>Ingest reviewed legal source text</h2>
          <p className="panel-intro">Add a verified official source before ingestion. Text is chunked, optionally embedded, and stays pending review until you publish it.</p>
          <form onSubmit={ingest}>
            <label className="sr-only" htmlFor="rag-title">Document title</label><input id="rag-title" className="field" placeholder="Document title" required value={ragTitle} onChange={event => setRagTitle(event.target.value)} />
            <label className="sr-only" htmlFor="rag-url">Verified official source URL</label><input id="rag-url" className="field" placeholder="https://official.gov.in/source" required value={ragUrl} onChange={event => setRagUrl(event.target.value)} style={{ marginTop: 8 }} />
            <label className="sr-only" htmlFor="rag-text">Reviewed legal text</label><textarea id="rag-text" className="text-area" placeholder="Paste source text that has been reviewed against the official source. Do not paste personal or confidential records." required minLength={100} maxLength={200000} value={ragText} onChange={event => setRagText(event.target.value)} style={{ marginTop: 8 }} />
            <button className="button button-gold" type="submit" disabled={busy} style={{ marginTop: 9 }}><Upload size={15} /> Ingest for review</button>
          </form>
          <div className="analysis-section"><h3>Ingested documents</h3><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Title</th><th>Status</th><th>Source</th><th>Action</th></tr></thead><tbody>{documents.map(item => <tr key={item.id}><td>{item.title}</td><td>{item.ingestion_status}</td><td><a className="resource-anchor" target="_blank" rel="noreferrer" href={item.source_url}>Official source</a></td><td>{item.ingestion_status === "pending_review" ? <button className="small-button" disabled={busy} onClick={() => void publish(item.id)}>Publish reviewed</button> : "Published"}</td></tr>)}{!documents.length && <tr><td colSpan={4}>No ingested documents yet.</td></tr>}</tbody></table></div></div>
        </div>
        <div className="panel" style={{ marginTop: 18 }}><h2>Recent administration history</h2>{dashboard.recent_activity.length ? <ul>{dashboard.recent_activity.map((item, index) => <li key={index}>{item.action} · {item.resource_type} · {new Date(item.created_at).toLocaleString()}</li>)}</ul> : <p className="panel-intro">No administrative changes recorded yet.</p>}</div>
      </>}
    </div>
  </>;
}
