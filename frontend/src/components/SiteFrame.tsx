"use client";

import Link from "next/link";
import { useState } from "react";
import { Scale, Menu, X, Sun, Moon, ShieldAlert } from "lucide-react";
import { Language, translations } from "@/lib/translations";

export default function SiteFrame({ children, language, setLanguage }: {
  children: React.ReactNode;
  language: Language;
  setLanguage: (value: Language) => void;
}) {
  const [dark, setDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const t = translations[language];
  const nav = [
    ["/", t.home],
    ["/services", t.services],
    ["/assistant", t.assistant],
    ["/rights", t.rights],
    ["/about", t.about]
  ];
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className={dark ? "site-shell dark" : "site-shell"}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link className="brand" href="/" aria-label="Law At Ease home" onClick={closeMenu}>
            <span className="brand-mark"><Scale size={21} strokeWidth={1.8} /></span>
            <span className="brand-name">law<span>at</span>ease</span>
          </Link>
          <nav className={menuOpen ? "main-nav open" : "main-nav"} aria-label="Main navigation">
            {nav.map(([href, label]) => <Link key={href} href={href} onClick={closeMenu}>{label}</Link>)}
            <Link className="mobile-emergency" href="/emergency" onClick={closeMenu}><ShieldAlert size={16} /> {t.emergency}</Link>
          </nav>
          <div className="header-actions">
            <label className="sr-only" htmlFor="language-select">{t.language}</label>
            <select id="language-select" className="language-select" value={language} onChange={(event) => setLanguage(event.target.value as Language)} aria-label={t.language}>
              <option value="en">EN</option>
              <option value="hi">हिंदी</option>
              <option value="bn">বাংলা</option>
            </select>
            <button className="icon-button theme-button" type="button" onClick={() => setDark(!dark)} aria-label={dark ? "Use light theme" : "Use dark theme"}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link className="emergency-button" href="/emergency"><ShieldAlert size={16} /> <span>{t.emergency}</span></Link>
            <button className="icon-button menu-button" type="button" aria-expanded={menuOpen} aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
      <main id="main-content">{children}</main>
      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <Link className="brand footer-brand" href="/"><span className="brand-mark"><Scale size={20} /></span><span className="brand-name">law<span>at</span>ease</span></Link>
            <p className="footer-about">Clear legal information for everyday decisions. Explore verified public resources and learn where to seek qualified help.</p>
            <p className="footer-note">{t.legalInfo}</p>
          </div>
          <div>
            <h3>Explore</h3>
            <Link href="/emergency">Emergency support</Link>
            <Link href="/helplines">Helpline directory</Link>
            <Link href="/agencies">Find an agency</Link>
            <Link href="/legal-aid">Free legal aid</Link>
          </div>
          <div>
            <h3>Learn</h3>
            <Link href="/rights">Rights & duties</Link>
            <Link href="/document-analyzer">Document analyzer</Link>
            <Link href="/resources">Official resources</Link>
            <Link href="/about">About this project</Link>
          </div>
          <div>
            <h3>Information</h3>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms of use</Link>
            <Link href="/disclaimer">Legal disclaimer</Link>
            <span>Asansol Engineering College</span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>Academic project · Department of Information Technology</span>
          <span>© 2026 Law At Ease</span>
        </div>
      </footer>
    </div>
  );
}
