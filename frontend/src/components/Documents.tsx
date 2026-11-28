"use client";

import { ChangeEvent, DragEvent, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Download, ExternalLink, FileSearch, FileText, LoaderCircle, LockKeyhole, RotateCcw, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import PageHero from "@/components/PageHero";
import { API_URL, apiPost } from "@/lib/api";
import { Language, translations } from "@/lib/translations";

type Extraction = {
  extraction_id: string;
  filename: string;
  page_count: number;
  pages: { page_number: number; text: string; extraction_method: string; confidence_note?: string | null }[];
  extracted_text: string;
  ocr_used: boolean;
  warnings: string[];
  expires_in_seconds: number;
};
type Analysis = {
  document_type: string;
  plain_language_summary: string;
  main_purpose: string;
  parties_involved: string[];
  important_clauses: { clause?: string; excerpt?: string; page_number?: number | null; interpretation?: string }[];
  rights_and_obligations: string[];
  financial_amounts: string[];
  dates_and_deadlines: string[];
  concerns_for_human_review: string[];
  questions_for_a_lawyer: string[];
  disclaimer: string;
};

export default function Documents({ language }: { language: Language }) {
  const t = translations[language];
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState("");
  const [dragging, setDragging] = useState(false);
  const [extraction, setExtraction] = useState<Extraction | null>(null);
  const [reviewedText, setReviewedText] = useState("");
  const [consent, setConsent] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [redacted, setRedacted] = useState(false);

  useEffect(() => () => { if (fileUrl) URL.revokeObjectURL(fileUrl); }, [fileUrl]);

  const chooseFile = (selected: File | null) => {
    setError("");
    setAnalysis(null);
    setExtraction(null);
    setReviewedText("");
    setConsent(false);
    setRedacted(false);
    if (!selected) return;
    const allowed = /\.(pdf|jpg|jpeg|png)$/i.test(selected.name);
    if (!allowed) { setError("Choose a PDF, JPG, JPEG or PNG file."); return; }
    if (selected.size > 10 * 1024 * 1024) { setError("The upload limit is 10 MB."); return; }
    setFile(selected);
    setFileUrl(URL.createObjectURL(selected));
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => chooseFile(event.target.files?.[0] || null);
  const onDrop = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files?.[0] || null); };

  const extract = async () => {
    if (!file) return;
    setBusy(true);
    setStatus("Uploading and extracting document text…");
    setError("");
    const body = new FormData();
    body.append("file", file);
    try {
      const response = await fetch(API_URL + "/api/v1/documents/extract", { method: "POST", body, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "The document could not be extracted.");
      const data = result as Extraction;
      setExtraction(data);
      setReviewedText(data.extracted_text);
      setStatus(data.warnings.length ? "Text extraction finished with warnings. Review the output before continuing." : "Text extraction finished. Review the output before continuing.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The document could not be extracted.");
      setStatus("");
    } finally { setBusy(false); }
  };

  const redactCommon = () => {
    const next = reviewedText
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[REDACTED EMAIL]")
      .replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, "[REDACTED PHONE]")
      .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, "[REDACTED ID]")
      .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, "[REDACTED ID]");
    setReviewedText(next);
    setRedacted(true);
  };

  const analyze = async () => {
    if (!extraction || !consent || reviewedText.trim().length < 40) return;
    setBusy(true);
    setError("");
    setStatus("Sending reviewed text for AI analysis…");
    try {
      const result = await apiPost<{ analysis: Analysis }>("/api/v1/documents/analyze", {
        extraction_id: extraction.extraction_id,
        text: reviewedText,
        consent,
        language
      });
      setAnalysis(result.analysis);
      setStatus("Analysis returned. Review the original wording and all uncertainty notes.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Document analysis failed.");
      setStatus("");
    } finally { setBusy(false); }
  };

  const clearSession = async () => {
    if (extraction?.extraction_id) {
      try { await fetch(API_URL + "/api/v1/documents/session?extraction_id=" + encodeURIComponent(extraction.extraction_id), { method: "DELETE", cache: "no-store" }); } catch { /* memory state is cleared regardless */ }
    }
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFile(null); setFileUrl(""); setExtraction(null); setReviewedText(""); setAnalysis(null); setConsent(false); setStatus(""); setError(""); setRedacted(false);
  };

  const copySummary = async () => {
    if (!analysis) return;
    try { await navigator.clipboard.writeText(analysis.plain_language_summary); setStatus("Summary copied."); }
    catch { setError("Clipboard access is unavailable in this browser."); }
  };
  const downloadReport = () => {
    if (!analysis) return;
    const text = [
      "Law At Ease — document analysis",
      "Document type: " + analysis.document_type,
      "",
      "Summary",
      analysis.plain_language_summary,
      "",
      "Main purpose",
      analysis.main_purpose,
      "",
      "Important clauses",
      ...analysis.important_clauses.map(item => [item.clause, item.excerpt, item.interpretation, item.page_number ? "Page " + item.page_number : ""].filter(Boolean).join("\n")),
      "",
      "Rights and obligations",
      ...analysis.rights_and_obligations,
      "",
      "Dates and deadlines",
      ...analysis.dates_and_deadlines,
      "",
      "Concerns for human review",
      ...analysis.concerns_for_human_review,
      "",
      analysis.disclaimer
    ].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "law-at-ease-document-analysis.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  return <>
    <PageHero title="Understand a legal document" description="Extract text, review and redact it, then choose whether to send the reviewed text to an external AI provider. Your document is processed in temporary memory." section="Document analyzer" />
    <div className="content-wrap">
      <div className="disclosure"><LockKeyhole size={15} /> Your uploaded file is not stored in the application database. The selected hosting provider processes the upload, and AI analysis sends the reviewed text to the provider configured by the site operator. Avoid submitting details you do not want sent externally.</div>
      {!analysis ? <div className="document-layout">
        <section className="panel">
          <h2>1. Upload a document</h2><p className="panel-intro">PDF, JPG, JPEG or PNG · maximum 10 MB · up to 20 PDF pages</p>
          <div className={dragging ? "drop-zone dragging" : "drop-zone"} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
            <Upload size={25} /><h3>{t.chooseFile}</h3><p>Drop a file here, or choose a file from your device.</p>
            <label className="button button-outline-light" style={{ background: "var(--navy)", marginTop: 14 }}>
              Browse files<input className="sr-only" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={onFileChange} />
            </label>
          </div>
          {file && <div className="file-info"><FileText size={20} /><div><b>{file.name}</b><small>{(file.size / (1024 * 1024)).toFixed(2)} MB · {file.type || "file type checked on upload"}</small></div><button className="icon-button" type="button" onClick={() => void clearSession()} aria-label="Remove file"><X size={16} /></button></div>}
          {file && fileUrl && <div className="card-actions"><a className="small-link" href={fileUrl} target="_blank" rel="noreferrer"><ExternalLink size={13} /> Open local preview</a></div>}
          <button className="button button-gold" type="button" disabled={!file || busy} onClick={() => void extract()} style={{ marginTop: 15 }}><FileSearch size={16} /> {busy && !extraction ? <><LoaderCircle size={15} className="spin" /> Extracting…</> : "Extract document text"}</button>
          <div className="status-note">Extraction uses PyMuPDF for text PDFs and Tesseract OCR for scanned pages/images. OCR language packs can affect the result.</div>
          {error && <div className="notice error" role="alert">{error}</div>}
          {status && <div className="notice" role="status">{status}</div>}
          {extraction && <>
            <div className="analysis-section"><h3>Extraction details</h3><p>{extraction.page_count} page(s) · OCR {extraction.ocr_used ? "used" : "not needed"} · session expires in {Math.round(extraction.expires_in_seconds / 60)} minutes</p>
              {extraction.warnings.map(item => <p key={item} className="status-note"><AlertTriangle size={13} /> {item}</p>)}
              {extraction.pages.map(page => <p key={page.page_number} className="status-note">Page {page.page_number}: {page.extraction_method}{page.confidence_note ? " — " + page.confidence_note : ""}</p>)}
            </div>
            <div className="analysis-section"><h3>2. Review and correct extracted text</h3><p>Text is separated by page. Compare it with the original because OCR may make mistakes.</p>
              <textarea className="text-area" value={reviewedText} maxLength={60000} onChange={event => setReviewedText(event.target.value)} aria-label="Review and edit extracted document text" />
              <div className="report-actions"><button className="small-button" type="button" onClick={redactCommon}>Redact common identifiers</button>{redacted && <span className="badge"><Check size={12} /> Redactions applied; review manually</span>}</div>
            </div>
            <label className="consent-box"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /><span>{t.consent} Redaction is optional and may not catch every identifier.</span></label>
            <button className="button button-gold" type="button" disabled={!consent || busy || reviewedText.trim().length < 40} onClick={() => void analyze()}>{busy && extraction ? <><LoaderCircle size={15} className="spin" /> Analyzing…</> : t.analyze}</button>
          </>}
        </section>
        <aside className="panel">
          <h2>How the review works</h2><p className="panel-intro">Each stage is tied to actual document processing.</p>
          <ol className="extract-stage">
            <li>Validate file signature, size and page limit.</li>
            <li>Extract embedded PDF text, or OCR scanned pages and images.</li>
            <li>Review the text, correct OCR errors and redact common identifiers.</li>
            <li>Give explicit consent before external AI analysis.</li>
            <li>Read the result alongside the original document.</li>
          </ol>
          <div className="disclosure"><b>Not a legal review:</b> AI can miss context or misread a clause. It cannot decide whether a document is valid, enforceable or complete. Ask a qualified lawyer about important documents or any stated deadline.</div>
          <div className="card-actions"><Link className="small-link" href="/disclaimer">Read legal disclaimer</Link><Link className="small-link" href="/privacy">Privacy details</Link></div>
        </aside>
      </div> : <DocumentResult analysis={analysis} extraction={extraction} onClear={() => void clearSession()} onCopy={() => void copySummary()} onDownload={downloadReport} />}
    </div>
  </>;
}

function DocumentResult({ analysis, extraction, onClear, onCopy, onDownload }: {
  analysis: Analysis; extraction: Extraction | null; onClear: () => void; onCopy: () => void; onDownload: () => void;
}) {
  return <div className="document-layout">
    <section className="panel">
      <div className="card-meta"><span className="badge"><Check size={12} /> Analysis complete</span><span>{analysis.document_type}</span></div>
      <h2 style={{ marginTop: 13 }}>Plain-language summary</h2><p>{analysis.plain_language_summary}</p>
      <div className="analysis-section"><h3>Main purpose</h3><p>{analysis.main_purpose}</p></div>
      {!!analysis.parties_involved.length && <div className="analysis-section"><h3>Parties named in the text</h3><ul>{analysis.parties_involved.map(item => <li key={item}>{item}</li>)}</ul></div>}
      {!!analysis.important_clauses.length && <div className="analysis-section"><h3>Important clauses</h3>{analysis.important_clauses.map((item, index) => <article className="result-card" key={index} style={{ marginTop: 8 }}><h4>{item.clause || "Clause summary"}{item.page_number ? " · page " + item.page_number : ""}</h4>{item.excerpt && <p><b>Text:</b> “{item.excerpt}”</p>}{item.interpretation && <p><b>Plain-language explanation:</b> {item.interpretation}</p>}</article>)}</div>}
      {!!analysis.rights_and_obligations.length && <div className="analysis-section"><h3>Rights and obligations mentioned</h3><ul>{analysis.rights_and_obligations.map(item => <li key={item}>{item}</li>)}</ul></div>}
      {!!analysis.financial_amounts.length && <div className="analysis-section"><h3>Financial amounts stated</h3><ul>{analysis.financial_amounts.map(item => <li key={item}>{item}</li>)}</ul></div>}
      {!!analysis.dates_and_deadlines.length && <div className="analysis-section"><h3>Dates and deadlines stated</h3><ul>{analysis.dates_and_deadlines.map(item => <li key={item}>{item}</li>)}</ul><p>These are extracted mentions, not a legal calculation or confirmation of a valid deadline.</p></div>}
      {!!analysis.concerns_for_human_review.length && <div className="analysis-section"><h3>Items to review with a lawyer</h3><ul>{analysis.concerns_for_human_review.map(item => <li key={item}>{item}</li>)}</ul></div>}
      {!!analysis.questions_for_a_lawyer.length && <div className="analysis-section"><h3>Questions you may ask a lawyer</h3><ul>{analysis.questions_for_a_lawyer.map(item => <li key={item}>{item}</li>)}</ul></div>}
      <div className="disclosure">{analysis.disclaimer || "Automated information only. A qualified lawyer should review important documents."}</div>
      <div className="report-actions"><button className="small-button" onClick={onCopy}>Copy summary</button><button className="small-button" onClick={onDownload}><Download size={14} /> Download analysis report</button><button className="small-button" onClick={onClear}><RotateCcw size={14} /> Analyze another document</button></div>
    </section>
    <aside className="panel">
      <h2>Extraction review</h2><p className="panel-intro">{extraction?.filename || "Temporary document"} · {extraction?.page_count || 0} page(s)</p>
      <div className="disclosure"><ShieldCheck size={15} /> This report describes what the model identified. It is not a determination of legal validity, enforceability, liability or a guaranteed deadline.</div>
      {extraction?.warnings.map(warning => <p className="status-note" key={warning}><AlertTriangle size={13} /> {warning}</p>)}
      {extraction?.pages.map(page => <article className="result-card" key={page.page_number} style={{ marginTop: 9 }}><h3>Page {page.page_number}</h3><div className="card-meta">{page.extraction_method}</div><p>{page.confidence_note || "Review against the original page."}</p></article>)}
      <h3 style={{ marginTop: 19 }}>Original extracted text</h3>
      <details><summary>Review extracted text</summary><pre className="text-area" style={{ marginTop: 8, whiteSpace: "pre-wrap" }}>{extraction?.extracted_text || "Reviewed text is held only in this page session."}</pre></details>
      <div className="card-actions"><Link className="small-link" href="/assistant">Ask the assistant a separate question</Link><button className="small-button" onClick={onClear}><Trash2 size={14} /> Delete session</button></div>
    </aside>
  </div>;
}
