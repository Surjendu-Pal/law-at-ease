"use client";

import Link from "next/link";
import { BookOpenCheck, Building2, FileSearch, HeartHandshake, LifeBuoy, LockKeyhole, MessageCircleMore, Scale, ShieldAlert, Search, CircleHelp } from "lucide-react";
import { Language, translations } from "@/lib/translations";

const services = [
  { href: "/emergency", title: "Emergency SOS", text: "Find immediate, verified emergency contacts.", icon: ShieldAlert, tone: "rose" },
  { href: "/assistant", title: "AI legal assistant", text: "Ask a general legal question in plain language.", icon: MessageCircleMore, tone: "blue" },
  { href: "/helplines", title: "Helpline directory", text: "Search official national support services.", icon: LifeBuoy, tone: "green" },
  { href: "/agencies", title: "Government agencies", text: "Find the official department for an issue.", icon: Building2, tone: "gold" },
  { href: "/lawyers", title: "Lawyer directory", text: "Explore practice areas and verified legal aid.", icon: Scale, tone: "blue" },
  { href: "/document-analyzer", title: "Document analyzer", text: "Review extracted text and understand key points.", icon: FileSearch, tone: "violet" },
  { href: "/anonymous", title: "Anonymous assistance", text: "Explore sensitive topics without an account.", icon: LockKeyhole, tone: "green" },
  { href: "/rights", title: "Rights & duties", text: "Learn constitutional rights and civic duties.", icon: BookOpenCheck, tone: "gold" }
];

export default function Home({ language }: { language: Language }) {
  const t = translations[language];
  return (
    <>
      <section className="hero-section">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow"><span className="eyebrow-dot" />{t.heroEyebrow}</span>
            <h1>{t.heroTitle}</h1>
            <p>{t.heroText}</p>
            <div className="hero-actions">
              <Link className="button button-gold" href="/assistant">{t.askAssistant}</Link>
              <Link className="button button-outline-light" href="/services">{t.exploreServices}</Link>
            </div>
            <div className="hero-trust"><span><ShieldAlert size={17} /> Emergency resources available without login</span><span><Scale size={17} /> Information, not legal representation</span></div>
          </div>
          <div className="hero-visual" aria-label="Illustrative assistant preview">
            <div className="preview-top"><div className="preview-brand"><span className="preview-logo"><Scale size={16} /></span> Law At Ease <span className="preview-status"><i /> SAMPLE</span></div><span className="preview-menu">•••</span></div>
            <div className="preview-content">
              <div className="preview-label">ILLUSTRATIVE EXAMPLE</div>
              <div className="preview-question"><span className="avatar user-avatar">You</span><p>What should I do if I receive a legal notice?</p></div>
              <div className="preview-answer"><span className="avatar assistant-avatar"><Scale size={15} /></span><div><p>Start by noting the date you received it and any response deadline stated in the notice. Keep the original and related records safe.</p><div className="source-pill"><BookOpenCheck size={13} /> General steps · consult a qualified lawyer</div></div></div>
              <div className="preview-bottom"><span><span className="status-dot" /> Official resources linked</span><span>Not legal advice</span></div>
            </div>
            <div className="floating-document"><span className="doc-icon"><FileSearch size={20} /></span><div><b>Document review</b><small>Extract · review · understand</small></div><span className="doc-check">✓</span></div>
          </div>
        </div>
        <div className="hero-bottomline"><span>Designed for everyday questions</span><span>Built around official resources</span><span>Privacy-conscious by default</span></div>
      </section>

      <section className="quick-section section-wrap">
        <div className="section-kicker">START HERE</div>
        <div className="quick-grid">
          <Link href="/emergency" className="quick-card quick-emergency"><span className="quick-icon"><ShieldAlert /></span><span><b>Need urgent help?</b><small>Go to emergency contacts</small></span></Link>
          <Link href="/assistant" className="quick-card"><span className="quick-icon"><MessageCircleMore /></span><span><b>Ask a legal question</b><small>Get plain-language information</small></span></Link>
          <Link href="/document-analyzer" className="quick-card"><span className="quick-icon"><FileSearch /></span><span><b>Understand a document</b><small>Review a notice or agreement</small></span></Link>
          <Link href="/legal-aid" className="quick-card"><span className="quick-icon"><HeartHandshake /></span><span><b>Find legal aid</b><small>Reach official legal services</small></span></Link>
        </div>
      </section>

      <section className="services-section section-wrap" id="services">
        <div className="section-heading">
          <div><div className="section-kicker">LEGAL SUPPORT, MADE CLEAR</div><h2>Choose the help you need</h2></div>
          <Link className="text-link" href="/services">View all services</Link>
        </div>
        <div className="service-grid">
          {services.map(({ href, title, text, icon: Icon, tone }) => <Link className="service-card" href={href} key={href}>
            <span className={"service-icon " + tone}><Icon size={21} strokeWidth={1.7} /></span>
            <h3>{title}</h3><p>{text}</p>
          </Link>)}
        </div>
      </section>

      <section className="how-section">
        <div className="section-wrap">
          <div className="section-heading">
            <div><div className="section-kicker">A SIMPLE PLACE TO BEGIN</div><h2>From question to next step</h2></div>
            <p className="section-intro">The platform helps you understand options and find official channels. You stay in control of what to do next.</p>
          </div>
          <div className="steps-grid">
            <article className="step-card"><span className="step-number">01</span><span className="step-icon"><Search size={21} /></span><h3>Choose your concern</h3><p>Browse by issue, explore a right, or describe your question in everyday language.</p></article>
            <article className="step-card"><span className="step-number">02</span><span className="step-icon"><BookOpenCheck size={21} /></span><h3>Understand the information</h3><p>Read a clear overview and see which official sources support the information.</p></article>
            <article className="step-card"><span className="step-number">03</span><span className="step-icon"><HeartHandshake size={21} /></span><h3>Find the right help</h3><p>Use a government service or contact qualified legal aid for your situation.</p></article>
          </div>
        </div>
      </section>

      <section className="resource-band section-wrap">
        <div className="resource-band-copy"><div className="section-kicker">TRUSTED PUBLIC INFORMATION</div><h2>Start with an official source</h2><p>Open government portals directly for current laws, services and application requirements.</p></div>
        <div className="resource-links">
          <a href="https://www.indiacode.nic.in/" target="_blank" rel="noreferrer"><span>India Code</span><small>Central & state laws</small></a>
          <a href="https://nalsa.gov.in/" target="_blank" rel="noreferrer"><span>NALSA</span><small>Free legal services</small></a>
          <a href="https://legislative.gov.in/" target="_blank" rel="noreferrer"><span>Legislative Department</span><small>Constitution & legislation</small></a>
          <a href="https://services.india.gov.in/" target="_blank" rel="noreferrer"><span>National Services Portal</span><small>Government services</small></a>
        </div>
      </section>

      <section className="home-disclaimer section-wrap">
        <span className="disclaimer-icon"><CircleHelp size={20} /></span>
        <div><b>Use this as a starting point.</b><p>Law At Ease shares general legal information. It is not a law firm, does not provide representation, and does not guarantee outcomes. For advice about your facts, contact a qualified lawyer or legal aid authority.</p></div>
        <Link href="/disclaimer">Read our disclaimer</Link>
      </section>
    </>
  );
}
