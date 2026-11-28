"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Building2, ExternalLink, HeartHandshake, MapPin, Search, ShieldAlert, Scale } from "lucide-react";
import PageHero from "@/components/PageHero";
import { apiGet } from "@/lib/api";
import { emergencyCategories, emergencyPhoneMap, verifiedFallback } from "@/lib/emergencyData";
import { Agency, Helpline } from "@/lib/types";

const stateOptions = [
  "All India", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
  "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands",
  "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh",
  "Lakshadweep", "Puducherry"
];

function VerifyBadge() {
  return <span className="badge"><BadgeCheck size={12} /> Source checked</span>;
}

export function EmergencyPage() {
  const [categoryId, setCategoryId] = useState("police");
  const [state, setState] = useState("All India");
  const [records, setRecords] = useState<Helpline[]>(verifiedFallback.filter(item => ["112", "181", "1098", "1930", "15100"].includes(item.phone_number)));
  const [copied, setCopied] = useState("");
  const [apiAvailable, setApiAvailable] = useState(false);
  const category = emergencyCategories.find(item => item.id === categoryId) || emergencyCategories[0];

  useEffect(() => {
    apiGet<{ items: Helpline[] }>("/api/v1/emergency")
      .then(result => { setRecords(result.items); setApiAvailable(true); })
      .catch(() => setApiAvailable(false));
  }, []);

  const numbers = emergencyPhoneMap[categoryId] || ["112"];
  const contacts = numbers.map(number => records.find(item => item.phone_number === number) || verifiedFallback.find(item => item.phone_number === number)).filter(Boolean) as Helpline[];
  const copy = async (number: string) => {
    try {
      await navigator.clipboard.writeText(number);
      setCopied(number);
      window.setTimeout(() => setCopied(""), 1500);
    } catch {
      setCopied("");
    }
  };

  return <>
    <PageHero title="Emergency support, without delay" description="Choose a situation to see relevant verified national contact options and practical first steps. Law At Ease does not call or dispatch help for you." section="Emergency SOS" showDisclaimer={false} />
    <div className="content-wrap">
      <div className="disclosure"><b>In immediate danger?</b> Call <a className="resource-anchor" href="tel:112">112</a> yourself. This page only displays information; selecting a category does not contact emergency services or share your location.</div>
      <div className="filter-panel">
        <div className="filter-group"><label htmlFor="emergency-category">What do you need help with?</label><select className="select-field" id="emergency-category" value={categoryId} onChange={event => setCategoryId(event.target.value)}>{emergencyCategories.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></div>
        <div className="filter-group"><label htmlFor="emergency-state">State or Union Territory</label><select className="select-field" id="emergency-state" value={state} onChange={event => setState(event.target.value)}>{stateOptions.map(item => <option key={item}>{item}</option>)}</select></div>
      </div>
      <div className="panel emergency-guidance">
        <div className="section-kicker">IMMEDIATE GUIDANCE</div><h2>{category.label}</h2><p>{category.help}</p>
        <p className="status-note"><MapPin size={13} /> {state === "All India" ? "Showing verified national resources." : "Showing national resources that apply to " + state + ". No state-specific number is currently verified in this catalog."}</p>
      </div>
      <div className="content-title-row" style={{ marginTop: 25 }}><div><h2>Contact options</h2><p>Use the call action only when you choose to place a call.</p></div><span className="card-meta">{apiAvailable ? "Live directory" : "Emergency fallback list"}</span></div>
      <div className="card-grid">
        {contacts.map(item => <article key={item.id} className="directory-card">
          <div className="card-meta"><VerifyBadge /><span>{item.coverage}</span></div>
          <h3 style={{ marginTop: 10 }}>{item.name}</h3><p>{item.department}</p>
          <div className="number-display">{item.phone_number}</div>
          {item.operating_hours && <p className="status-note">{item.operating_hours}</p>}
          <div className="card-actions">
            <a className="small-link" href={"tel:" + item.phone_number.replaceAll("-", "")}><ShieldAlert size={14} /> Call</a>
            <button className="small-button" onClick={() => copy(item.phone_number)}>{copied === item.phone_number ? "Copied" : "Copy number"}</button>
            <a className="small-link" href={item.official_url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Official source</a>
          </div>
          <div className="source-line"><span>Last checked 28 Nov 2026</span><a href={item.official_url} target="_blank" rel="noreferrer">Source details</a></div>
        </article>)}
      </div>
      <p className="status-note">State-specific contact details are added only after an official source has been reviewed. Call availability and response depend on the relevant authority.</p>
    </div>
  </>;
}

export function HelplinesPage() {
  const [items, setItems] = useState<Helpline[]>(verifiedFallback);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [state, setState] = useState("All India");
  const [coverage, setCoverage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ limit: "100" });
      if (query) params.set("q", query);
      if (category) params.set("category", category);
      if (state !== "All India") params.set("state", state);
      if (coverage) params.set("level", coverage);
      fetch((process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000") + "/api/v1/helplines?" + params, { cache: "no-store", signal: controller.signal })
        .then(response => { if (!response.ok) throw new Error(); return response.json(); })
        .then(result => { setItems(result.items); setError(""); })
        .catch(() => { if (!controller.signal.aborted) setError("The API is unavailable. The visible contacts are the reviewed national fallback list."); });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, category, state, coverage]);

  const categories = useMemo(() => Array.from(new Set(items.map(item => item.category))), [items]);
  const visible = items.filter(item =>
    (!query || (item.name + item.category + item.department + item.phone_number).toLowerCase().includes(query.toLowerCase())) &&
    (!category || item.category === category) &&
    (state === "All India" || item.state === state || item.state === "All India") &&
    (!coverage || item.coverage?.toLowerCase() === coverage.toLowerCase())
  );
  return <>
    <PageHero title="Helpline directory" description="Search official support numbers, check the agency and source, then contact the service directly." section="Helplines" />
    <div className="content-wrap">
      {error && <div className="notice">{error}</div>}
      <div className="filter-panel">
        <div className="filter-group"><label htmlFor="helpline-search">Search by name, topic or number</label><div className="search-field"><Search size={16} /><input id="helpline-search" className="field" value={query} onChange={event => setQuery(event.target.value)} placeholder="For example, child safety or 1930" /></div></div>
        <div className="filter-group"><label htmlFor="helpline-category">Category</label><select id="helpline-category" className="select-field" value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select></div>
        <div className="filter-group"><label htmlFor="helpline-state">State / UT</label><select id="helpline-state" className="select-field" value={state} onChange={event => setState(event.target.value)}>{stateOptions.map(item => <option key={item}>{item}</option>)}</select></div>
        <div className="filter-group"><label htmlFor="helpline-coverage">Coverage</label><select id="helpline-coverage" className="select-field" value={coverage} onChange={event => setCoverage(event.target.value)}><option value="">All</option><option value="National">National</option><option value="State">State</option></select></div>
        <button className="filter-clear" onClick={() => { setQuery(""); setCategory(""); setState("All India"); setCoverage(""); }}>Clear</button>
      </div>
      <div className="card-meta" style={{ marginBottom: 13 }}>{visible.length} results · Contact details are marked reviewed only when an official source is recorded.</div>
      <div className="card-grid">
        {visible.map(item => <article className="directory-card" key={item.id}>
          <div className="card-meta"><VerifyBadge /><span>{item.coverage}</span></div>
          <h3 style={{ marginTop: 10 }}>{item.name}</h3><p>{item.department} · {item.category}</p>
          <div className="number-display">{item.phone_number}</div>
          {item.operating_hours && <p className="status-note">{item.operating_hours}</p>}
          <div className="card-actions"><a className="small-link" href={"tel:" + item.phone_number.replaceAll("-", "")}>Call</a><a className="small-link" href={item.official_url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Official source</a></div>
          <div className="source-line"><span>Verified 28 Nov 2026</span><a href={item.official_url} target="_blank" rel="noreferrer">View source</a></div>
        </article>)}
        {!visible.length && <div className="empty-state"><Search /><h3>No matching contact</h3><p>Try another search. If you need immediate emergency support in India, call the verified national emergency number 112.</p><a className="resource-anchor" href="tel:112">Call 112</a></div>}
      </div>
    </div>
  </>;
}

export function AgenciesPage({ detailSlug }: { detailSlug?: string }) {
  const [items, setItems] = useState<Agency[]>([]);
  const [issue, setIssue] = useState("");
  const [query, setQuery] = useState("");
  const [submittedIssue, setSubmittedIssue] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const params = new URLSearchParams({ limit: "100" });
  if (query) params.set("q", query);
  if (submittedIssue) params.set("issue", submittedIssue);
  const requestKey = params.toString();
  const loading = loadedKey !== requestKey;
  useEffect(() => {
    let active = true;
    apiGet<{ items: Agency[] }>("/api/v1/agencies?" + requestKey)
      .then(result => { if (active) { setItems(result.items); setError(""); } })
      .catch(() => { if (active) setError("The government directory is unavailable right now. Please use the linked official portals."); })
      .finally(() => { if (active) setLoadedKey(requestKey); });
    return () => { active = false; };
  }, [requestKey]);
  const detail = detailSlug ? items.find(item => item.slug === detailSlug) : null;
  return <>
    <PageHero title={detail?.name || "Find the right government agency"} description={detail?.description || "Describe your issue or browse curated official channels. The finder offers starting points, not a decision about legal jurisdiction."} section="Government agencies" />
    <div className="content-wrap">
      {error && <div className="notice">{error}</div>}
      {detail && <div className="panel" style={{ marginBottom: 17 }}>
        <div className="card-meta"><VerifyBadge /><span>{detail.jurisdiction}</span></div>
        <h2 style={{ marginTop: 12 }}>{detail.category}</h2><p>{detail.description}</p>
        <h3>What this authority lists</h3><ul>{detail.responsibilities.map(item => <li key={item}>{item}</li>)}</ul>
        <div className="card-actions"><a className="small-link" href={detail.official_url} target="_blank" rel="noreferrer">Official website</a>{detail.complaint_portal && <a className="small-link" href={detail.complaint_portal} target="_blank" rel="noreferrer">Complaint portal</a>}</div>
      </div>}
      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="section-kicker">ISSUE-BASED FINDER</div><h2>Where should I start?</h2>
        <p className="panel-intro">Try a few words such as “online shopping refund,” “passport delay,” or “bank complaint.” Results are curated matches to official resources.</p>
        <form className="filter-panel" onSubmit={event => { event.preventDefault(); setSubmittedIssue(issue); setQuery(""); }}>
          <div className="filter-group"><label htmlFor="agency-issue">Describe the service or issue</label><input id="agency-issue" className="field" value={issue} onChange={event => setIssue(event.target.value)} placeholder="e.g. refund for an online order" /></div>
          <button className="button button-gold" type="submit"><Search size={16} /> Find a resource</button>
        </form>
        <div className="search-field"><Search size={16} /><input className="field" aria-label="Search agencies" value={query} onChange={event => { setQuery(event.target.value); setSubmittedIssue(""); }} placeholder="Or search agencies by name or category" /></div>
      </div>
      {loading ? <div className="notice">Loading official resource listings…</div> : <div className="card-grid">
        {items.map(item => <article className="directory-card" key={item.id}>
          <div className="card-meta"><VerifyBadge /><span>{item.category}</span></div>
          <h3 style={{ marginTop: 10 }}>{item.name}</h3><p>{item.description}</p>
          {!!item.match_score && item.match_score > 0 && <div className="badge" style={{ marginTop: 5 }}>Relevant issue match</div>}
          <div className="card-actions"><Link className="small-link" href={"/agencies/" + item.slug}>View details</Link><a className="small-link" href={item.official_url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Official website</a>{item.complaint_portal && <a className="small-link" href={item.complaint_portal} target="_blank" rel="noreferrer">Complaint portal</a>}</div>
          <div className="source-line"><span>Source checked 28 Nov 2026</span></div>
        </article>)}
        {!items.length && !loading && <div className="empty-state"><Building2 /><h3>No matching agency in the current catalog</h3><p>Try a broader issue description or check the official National Government Services Portal.</p><a className="resource-anchor" href="https://services.india.gov.in/" target="_blank" rel="noreferrer">Open National Services Portal</a></div>}
      </div>}
      <p className="status-note">A portal link is not a guarantee that a complaint is within that agency&apos;s jurisdiction. Read the official instructions before submitting.</p>
    </div>
  </>;
}

export function LawyersPage() {
  const [practice, setPractice] = useState("");
  const [state, setState] = useState("");
  const [items, setItems] = useState<{ id: number; name: string; specialization: string }[]>([]);
  useEffect(() => {
    const params = new URLSearchParams({ limit: "100" });
    if (practice) params.set("specialization", practice);
    if (state) params.set("state", state);
    apiGet<{ items: { id: number; name: string; specialization: string }[] }>("/api/v1/lawyers?" + params.toString()).then(data => setItems(data.items)).catch(() => setItems([]));
  }, [practice, state]);
  const practices = ["Criminal Law", "Civil Law", "Family Law", "Property Law", "Consumer Law", "Cyber Law", "Corporate Law", "Labour Law", "Constitutional Law"];
  return <>
    <PageHero title="Explore legal support" description="Browse only profiles with a public professional source and verification record. No private lawyer listings are included in this starter directory." section="Lawyer directory" />
    <div className="content-wrap">
      <div className="filter-panel">
        <div className="filter-group"><label htmlFor="practice">Practice area</label><select className="select-field" id="practice" value={practice} onChange={event => setPractice(event.target.value)}><option value="">All practice areas</option>{practices.map(item => <option key={item}>{item}</option>)}</select></div>
        <div className="filter-group"><label htmlFor="lawyer-state">State</label><select className="select-field" id="lawyer-state" value={state} onChange={event => setState(event.target.value)}><option value="">All States/UTs</option>{stateOptions.slice(1).map(item => <option key={item}>{item}</option>)}</select></div>
      </div>
      {items.length ? <div className="card-grid">{items.map(item => <article className="directory-card" key={item.id}><VerifyBadge /><h3>{item.name}</h3><p>{item.specialization}</p></article>)}</div> : <div className="empty-state"><Scale /><h3>No verified individual profiles are listed</h3><p>We do not invent lawyer names, credentials, ratings or experience. Contact NALSA or your State/District Legal Services Authority to ask about legal aid and available panel lawyers.</p><div className="card-actions" style={{ justifyContent: "center" }}><a className="small-link" href="https://nalsa.gov.in/" target="_blank" rel="noreferrer"><ExternalLink size={14} /> NALSA official website</a><a className="small-link" href="tel:15100">Call legal aid 15100</a></div></div>}
      <p className="status-note">Listing or contact with a lawyer is not an endorsement. Verify enrollment, fees, scope and terms directly before engaging a professional.</p>
    </div>
  </>;
}

export function LegalAidPage() {
  return <>
    <PageHero title="Find free legal aid" description="The Legal Services Authorities provide legal aid and advice for people who meet statutory categories or applicable income criteria. The relevant authority decides eligibility." section="Legal aid" />
    <div className="content-wrap">
      <div className="legal-aid-band">
        <div><div className="section-kicker">NATIONAL LEGAL SERVICES AUTHORITY</div><h2>Ask about your eligibility and next step</h2><p>Contact NALSA or approach the nearest State, District or Taluk legal services institution. Check the official application guidance before sharing personal information.</p></div>
        <div className="aid-contact"><div><small>Toll-free legal aid helpline</small><strong>15100</strong><small>Current details on the official NALSA site</small></div><a className="button button-gold" href="tel:15100">Call NALSA</a></div>
      </div>
      <div className="section-kicker" style={{ marginTop: 29 }}>CATEGORIES LISTED BY NALSA UNDER SECTION 12</div>
      <div className="eligibility-grid">
        {["Women and children", "Members of Scheduled Castes or Scheduled Tribes", "Victims of human trafficking or begar", "Persons with disabilities", "Industrial workmen", "Persons in custody", "People affected by specified disasters or atrocities", "People who meet applicable income criteria"].map(item => <div className="eligibility-item" key={item}><HeartHandshake size={17} />{item}</div>)}
      </div>
      <div className="disclosure" style={{ marginTop: 18 }}>The income criteria and other details depend on current law and State rules. NALSA states that the legal services authority must consider the application and relevant conditions. This summary is not an eligibility decision.</div>
      <div className="card-actions"><a className="small-link" href="https://nalsa.gov.in/legal-aid/" target="_blank" rel="noreferrer"><ExternalLink size={14} /> NALSA legal aid</a><a className="small-link" href="https://nalsa.gov.in/faqs/" target="_blank" rel="noreferrer">Eligibility FAQs</a><a className="small-link" href="https://nalsa.gov.in/promoting-inclusive-legal-system/" target="_blank" rel="noreferrer">Locate legal services</a></div>
    </div>
  </>;
}

export function ResourcesPage() {
  const [items, setItems] = useState<{ id: number; name: string; url: string; notes?: string }[]>([]);
  useEffect(() => { apiGet<{ items: typeof items }>("/api/v1/resources").then(result => setItems(result.items)).catch(() => setItems([])); }, []);
  const fallbacks = [
    ["India Code", "https://www.indiacode.nic.in/", "Government of India legislation repository"],
    ["NALSA", "https://nalsa.gov.in/", "Legal aid and legal services information"],
    ["Legislative Department", "https://legislative.gov.in/", "Constitution and legislative materials"],
    ["National Government Services Portal", "https://services.india.gov.in/", "Directory of government services"],
    ["National Cyber Crime Reporting Portal", "https://www.cybercrime.gov.in/", "Official cybercrime reporting"],
    ["CPGRAMS", "https://www.pgportal.gov.in/", "Public service grievance portal"],
    ["National Consumer Helpline", "https://consumerhelpline.gov.in/", "Consumer grievance assistance"]
  ];
  return <>
    <PageHero title="Official resources" description="Use these government and regulator sources directly for current law text, contact details and application instructions. This project is independent and is not endorsed by these institutions." section="Official resources" />
    <div className="content-wrap">
      <div className="card-grid">{items.length ? items.map(item => <article className="result-card" key={item.id}><h3>{item.name}</h3><p>{item.notes || "Official public information source."}</p><div className="card-actions"><a className="small-link" href={item.url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open official source</a></div></article>) : fallbacks.map(([name, url, note]) => <article className="result-card" key={name}><h3>{name}</h3><p>{note}</p><div className="card-actions"><a className="small-link" href={url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open official source</a></div></article>)}</div>
    </div>
  </>;
}
