"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpenCheck, ExternalLink, GraduationCap, Search } from "lucide-react";
import PageHero from "@/components/PageHero";
import { apiGet } from "@/lib/api";
import { Article } from "@/lib/types";

const fallbackArticles: Article[] = [
  { id: 1, title: "Right to Equality", slug: "right-to-equality", category: "Fundamental Rights", summary: "Articles 14–18 concern equality before the law and related protections. Read the constitutional text and its limits.", legal_reference: "Articles 14–18", source_url: "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf", reviewed_at: "2026-11-28" },
  { id: 2, title: "Right to Freedom", slug: "right-to-freedom", category: "Fundamental Rights", summary: "Articles 19–22 protect specified freedoms and safeguards, subject to constitutional provisions and applicable laws.", legal_reference: "Articles 19–22", source_url: "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf", reviewed_at: "2026-11-28" },
  { id: 3, title: "Right Against Exploitation", slug: "right-against-exploitation", category: "Fundamental Rights", summary: "Articles 23–24 address trafficking, forced labour and specified forms of child labour.", legal_reference: "Articles 23–24", source_url: "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf", reviewed_at: "2026-11-28" },
  { id: 4, title: "Freedom of Religion", slug: "freedom-of-religion", category: "Fundamental Rights", summary: "Articles 25–28 protect specified freedoms of conscience and religion, subject to the limits stated in the Constitution.", legal_reference: "Articles 25–28", source_url: "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf", reviewed_at: "2026-11-28" },
  { id: 5, title: "Cultural and Educational Rights", slug: "cultural-educational-rights", category: "Fundamental Rights", summary: "Articles 29–30 include protections relating to language, script, culture and certain minority educational institutions.", legal_reference: "Articles 29–30", source_url: "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf", reviewed_at: "2026-11-28" },
  { id: 6, title: "Right to Constitutional Remedies", slug: "constitutional-remedies", category: "Fundamental Rights", summary: "Article 32 provides a route to the Supreme Court for enforcement of Fundamental Rights, subject to the Constitution and court procedure.", legal_reference: "Article 32", source_url: "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf", reviewed_at: "2026-11-28" },
  { id: 7, title: "Fundamental Duties", slug: "fundamental-duties", category: "Fundamental Duties", summary: "Part IV-A, Article 51A sets out Fundamental Duties of citizens. Consult the full official text for each duty.", legal_reference: "Article 51A", source_url: "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf", reviewed_at: "2026-11-28" },
  { id: 8, title: "Free Legal Aid", slug: "free-legal-aid", category: "Everyday legal awareness", summary: "NALSA explains legal aid categories and routes to seek assistance. Income criteria vary by State and court level.", legal_reference: "Legal Services Authorities Act, 1987, sections 12–13", source_url: "https://nalsa.gov.in/faqs/", reviewed_at: "2026-11-28" },
  { id: 9, title: "Consumer Grievances", slug: "consumer-grievances", category: "Everyday legal awareness", summary: "The Department of Consumer Affairs lists official National Consumer Helpline channels for consumer grievances.", legal_reference: "National Consumer Helpline", source_url: "https://consumerhelpline.gov.in/public/contact", reviewed_at: "2026-11-28" },
  { id: 10, title: "Cyber Financial Fraud", slug: "cyber-financial-fraud", category: "Everyday legal awareness", summary: "MHA resources identify 1930 for assistance with reporting financial cyber fraud and link to the national reporting portal.", legal_reference: "MHA cybercrime resources", source_url: "https://www.cybercrime.gov.in/", reviewed_at: "2026-11-28" },
  { id: 11, title: "Public Service Grievances", slug: "public-service-grievances", category: "Everyday legal awareness", summary: "CPGRAMS is an official online system for public grievances related to service delivery.", legal_reference: "CPGRAMS", source_url: "https://www.pgportal.gov.in/", reviewed_at: "2026-11-28" }
];

export default function Rights({ detailSlug }: { detailSlug?: string }) {
  const [items, setItems] = useState<Article[]>(fallbackArticles);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [progress, setProgress] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState("");
  const [detail, setDetail] = useState<Article | null>(null);

  useEffect(() => {
    apiGet<{ items: Article[] }>("/api/v1/rights?limit=100").then(result => setItems(result.items)).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!detailSlug) return;
    apiGet<Article>("/api/v1/rights/" + detailSlug).then(setDetail).catch(() => setDetail(null));
  }, [detailSlug]);
  useEffect(() => {
    const update = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(height > 0 ? Math.min(100, Math.round(window.scrollY / height * 100)) : 100);
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
  }, []);

  const categories = useMemo(() => Array.from(new Set(items.map(item => item.category))), [items]);
  const filtered = items.filter(item => (!query || (item.title + item.summary + item.legal_reference).toLowerCase().includes(query.toLowerCase())) && (!category || item.category === category));
  const article = detail || items.find(item => item.slug === detailSlug) || null;

  return <>
    <div className="reading-progress" style={{ width: progress + "%" }} aria-hidden="true" />
    <PageHero title={article ? String(article.title) : "Know your rights and duties"} description={article ? String(article.summary || article.content || "") : "Explore beginner-friendly constitutional topics and practical public resources. Summaries are educational; the official source controls."} section="Rights & duties" />
    <div className="content-wrap">
      {article ? <>
        <div className="panel">
          <div className="card-meta"><span className="badge"><BookOpenCheck size={12} /> Educational overview</span><span>{String(article.legal_reference || "")}</span></div>
          <h2 style={{ marginTop: 15 }}>{String(article.title)}</h2>
          <p>{String(article.content || article.summary || "")}</p>
          {article.practical_example && <div className="analysis-section"><h3>Example</h3><p>{String(article.practical_example)}</p></div>}
          {Array.isArray(article.common_misunderstandings) && <div className="analysis-section"><h3>Keep in mind</h3><ul>{article.common_misunderstandings.map((item, index) => <li key={index}>{String(item)}</li>)}</ul></div>}
          <div className="disclosure">This is an educational summary, not legal advice. Constitutional text and other current laws should be read together with the facts and applicable procedure. Translation may not be professionally reviewed.</div>
          <div className="card-actions"><a className="small-link" href={String(article.source_url)} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open official source</a><Link className="small-link" href="/rights">Back to rights library</Link></div>
        </div>
        <div className="quiz-box"><h3>Quick check</h3><p>Where should you confirm the full current wording of a constitutional article?</p><div className="quiz-options">{["A social media summary", "The official Constitution text", "An AI answer alone"].map(option => <button className={quizAnswer === option ? "selected" : ""} key={option} onClick={() => setQuizAnswer(option)}>{option}</button>)}</div>{quizAnswer && <p>{quizAnswer === "The official Constitution text" ? "Correct. The official source controls." : "Check the official Constitution text directly."}</p>}</div>
      </> : <>
        <div className="section-heading"><div><div className="section-kicker">LEARN AT YOUR OWN PACE</div><h2>Explore the library</h2></div><span className="card-meta">Summaries reviewed 28 Nov 2026 · English</span></div>
        <div className="disclosure">These summaries are maintained as English educational content. Hindi and Bengali interface controls are available, but not every article translation has been professionally reviewed. Use the linked official text for authoritative wording.</div>
        <div className="filter-panel">
          <div className="filter-group"><label htmlFor="rights-search">Search topics</label><div className="search-field"><Search size={16} /><input className="field" id="rights-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by right, article or topic" /></div></div>
          <div className="filter-group"><label htmlFor="rights-category">Category</label><select className="select-field" id="rights-category" value={category} onChange={event => setCategory(event.target.value)}><option value="">All topics</option>{categories.map(item => <option key={item}>{item}</option>)}</select></div>
          <button className="filter-clear" onClick={() => { setQuery(""); setCategory(""); }}>Clear</button>
        </div>
        <div className="article-grid">
          {filtered.map(item => <article className="info-card" key={item.slug}>
            <GraduationCap size={20} className="article-icon" /><div className="card-meta" style={{ marginTop: 8 }}>{item.category}</div>
            <h3>{item.title}</h3><p>{item.summary}</p><div className="article-ref">{item.legal_reference}</div>
            <div className="card-actions"><Link className="small-link" href={"/rights/" + item.slug}>Read overview</Link><a className="small-link" href={item.source_url} target="_blank" rel="noreferrer"><ExternalLink size={13} /> Official text</a></div>
          </article>)}
          {!filtered.length && <div className="empty-state"><Search /><h3>No topics match</h3><p>Try a broader search or clear the category filter.</p></div>}
        </div>
        <div className="quiz-box"><h3>Quick check</h3><p>Where should you confirm the full current wording of a constitutional article?</p><div className="quiz-options">{["A social media summary", "The official Constitution text", "An AI answer alone"].map(option => <button className={quizAnswer === option ? "selected" : ""} key={option} onClick={() => setQuizAnswer(option)}>{option}</button>)}</div>{quizAnswer && <p>{quizAnswer === "The official Constitution text" ? "Correct. The official source controls." : "Check the official Constitution text directly."}</p>}</div>
      </>}
    </div>
  </>;
}
