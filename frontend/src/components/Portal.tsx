"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpenCheck, Building2, FileSearch, HeartHandshake, ShieldAlert } from "lucide-react";
import SiteFrame from "@/components/SiteFrame";
import Home from "@/components/Home";
import PageHero from "@/components/PageHero";
import { EmergencyPage, AgenciesPage, HelplinesPage, LawyersPage, LegalAidPage, ResourcesPage } from "@/components/Directories";
import Assistant from "@/components/Assistant";
import Documents from "@/components/Documents";
import Rights from "@/components/Rights";
import AdminPanel from "@/components/AdminPanel";
import { Language } from "@/lib/translations";

const allServices = [
  ["Emergency SOS", "Immediate verified contacts and safe first steps.", "/emergency", ShieldAlert],
  ["AI legal assistant", "Ask general Indian legal information questions.", "/assistant", BookOpenCheck],
  ["Helpline directory", "Find public support numbers and official sources.", "/helplines", ShieldAlert],
  ["Government agencies", "Find curated complaint and service portals.", "/agencies", Building2],
  ["Lawyer directory", "See verified listings when available; find legal aid.", "/lawyers", HeartHandshake],
  ["Legal document analyzer", "Extract text and review a document with consent.", "/document-analyzer", FileSearch],
  ["Anonymous assistance", "Ask a sensitive question without an account.", "/anonymous", HeartHandshake],
  ["Rights & duties", "Explore constitutional education topics.", "/rights", BookOpenCheck]
] as const;

function ServicesPage() {
  return <>
    <PageHero title="Legal services" description="Choose a starting point. Every route stays available without registration; AI and document analysis require configuration and consent." section="Legal services" />
    <div className="content-wrap"><div className="article-grid">{allServices.map(([title, summary, href, Icon]) => <Link href={href} className="info-card" key={href}><Icon size={22} className="article-icon" /><h3>{title}</h3><p>{summary}</p><span className="small-link">Open service</span></Link>)}</div></div>
  </>;
}

function AboutPage() {
  return <>
    <PageHero title="About Law At Ease" description="An academic project exploring how technology can make public legal information easier to find and understand." section="About" />
    <div className="text-page">
      <p className="lead">Law At Ease is developed as a B.Tech Information Technology project at Asansol Engineering College.</p>
      <h2>Purpose</h2><p>The project brings together emergency resources, official directories, plain-language legal education, AI-assisted information and document text extraction. It aims to reduce the time and confusion involved in finding a credible starting point.</p>
      <h2>What this platform does</h2><p>It points to official resources and offers general educational explanations. It is not a law firm, does not provide representation, and cannot determine how a law applies to a person’s complete facts.</p>
      <h2>Academic project</h2><p>Department of Information Technology · Asansol Engineering College · Academic year 2024–2028.</p>
      <h2>Sources and updates</h2><p>Public resource records include an official source and a review date. Government contact information can change; check the source before relying on a number or submitting information.</p>
      <div className="card-actions"><Link className="small-link" href="/resources">Browse official resources</Link><Link className="small-link" href="/disclaimer">Read the legal disclaimer</Link></div>
    </div>
  </>;
}

function LegalInfoPage({ kind }: { kind: string }) {
  const content: Record<string, { title: string; lead: string; sections: [string, string][] }> = {
    "/privacy": {
      title: "Privacy notice",
      lead: "Law At Ease is designed to collect as little information as practical for an academic information service.",
      sections: [
        ["Anonymous sessions", "Anonymous messages are held in temporary application memory and are not written to PostgreSQL. They expire automatically and can be cleared by the user. No anonymous chat history is placed in browser localStorage."],
        ["Document processing", "Uploaded files are processed in memory for extraction. Extracted text remains in temporary session memory while you review it. You choose whether to send reviewed text to the configured external AI provider. Temporary sessions expire, and the application does not store private documents in its database."],
        ["External services", "A hosting provider and an AI provider may process technical data or submitted content according to their own policies. This application cannot promise that third parties retain nothing. Do not submit information you do not want processed."],
        ["No tracking", "This project does not include third-party analytics or advertising trackers. Necessary security and service logs should avoid request bodies and sensitive prompts."],
        ["Contact", "For an academic project question, use the college's official contact channels. Do not send sensitive legal documents through an informal channel."]
      ]
    },
    "/terms": {
      title: "Terms of use",
      lead: "By using Law At Ease, you understand that the platform provides general information and links to public resources.",
      sections: [
        ["Not professional advice", "The platform is not a law firm and does not create a lawyer-client relationship. AI output may be incomplete or wrong. Seek a qualified lawyer for advice about your facts."],
        ["Official resources", "Government agencies control their own portals, eligibility rules, service availability and decisions. Verify details directly before relying on them."],
        ["Acceptable use", "Do not use the service to commit fraud, harm others, evade law enforcement or upload content you are not entitled to share."],
        ["Availability", "AI functions require external provider credentials and network service. Public educational resources are intended to remain available if AI is unavailable."]
      ]
    },
    "/disclaimer": {
      title: "Legal disclaimer",
      lead: "Law At Ease is an informational and educational academic project. It is not a law firm and does not provide legal representation.",
      sections: [
        ["General information only", "The content is a starting point for understanding legal topics. It is not a legal opinion or advice tailored to your circumstances."],
        ["AI and document analysis", "AI may hallucinate, omit important context, misread OCR text or return outdated information. Document analysis identifies possible text and questions for review; it does not decide validity, enforceability, liability or deadlines."],
        ["Verify before acting", "Check current legislation and contact details on the cited official website. Laws, procedures, forms, office hours and eligibility can change."],
        ["Emergency help", "The site does not call police or dispatch an emergency response. In immediate danger, place a call yourself to an official emergency service such as 112."],
        ["Qualified assistance", "For a significant legal matter, consult a qualified lawyer or contact a Legal Services Authority."]
      ]
    }
  };
  const page = content[kind] || content["/disclaimer"];
  return <div className="text-page"><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Information</span></div><h1>{page.title}</h1><p className="lead">{page.lead}</p>{page.sections.map(([title, body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}</div>;
}

function ResultRoute() {
  return <>
    <PageHero title="Your analysis stays in the open session" description="The document analysis screen keeps the extracted text and report in temporary page state. Reloading or leaving that page clears the view." section="Document analyzer" />
    <div className="content-wrap"><div className="empty-state"><FileSearch /><h3>No temporary report is attached to this route</h3><p>Return to the document analyzer and process a file in the current page session.</p><Link className="small-link" href="/document-analyzer">Open document analyzer</Link></div></div>
  </>;
}

export default function Portal({ route }: { route: string }) {
  const [language, setLanguage] = useState<Language>("en");
  const normalized = route === "" ? "/" : route.replace(/\/+$/, "") || "/";
  let content;

  if (normalized === "/") content = <Home language={language} />;
  else if (normalized === "/services") content = <ServicesPage />;
  else if (normalized === "/emergency") content = <EmergencyPage />;
  else if (normalized === "/helplines") content = <HelplinesPage />;
  else if (normalized === "/agencies") content = <AgenciesPage />;
  else if (normalized.startsWith("/agencies/")) content = <AgenciesPage detailSlug={normalized.split("/").pop()} />;
  else if (normalized === "/lawyers") content = <LawyersPage />;
  else if (normalized === "/legal-aid") content = <LegalAidPage />;
  else if (normalized === "/assistant") content = <Assistant language={language} />;
  else if (normalized === "/anonymous") content = <Assistant language={language} anonymous />;
  else if (normalized === "/document-analyzer") content = <Documents language={language} />;
  else if (normalized === "/document-analyzer/result") content = <ResultRoute />;
  else if (normalized === "/rights") content = <Rights />;
  else if (normalized.startsWith("/rights/")) content = <Rights detailSlug={normalized.split("/").pop()} />;
  else if (normalized === "/about") content = <AboutPage />;
  else if (normalized === "/resources") content = <ResourcesPage />;
  else if (["/privacy", "/terms", "/disclaimer"].includes(normalized)) content = <LegalInfoPage kind={normalized} />;
  else if (normalized === "/admin" || normalized === "/admin/login" || normalized === "/admin/dashboard") content = <AdminPanel />;
  else content = <div className="content-wrap"><div className="empty-state"><h3>Page not found</h3><p>The page may have moved or may not be part of this project.</p><Link className="small-link" href="/">Return home</Link></div></div>;

  return <SiteFrame language={language} setLanguage={setLanguage}><div className="page-main">{content}</div></SiteFrame>;
}
