"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpenCheck, Copy, ExternalLink, LoaderCircle, MessageCircleMore, Plus, Send, ShieldCheck, Square, Trash2 } from "lucide-react";
import PageHero from "@/components/PageHero";
import { API_URL, apiGet, apiPost } from "@/lib/api";
import { Language, translations } from "@/lib/translations";
import { Citation } from "@/lib/types";

type Message = { role: "user" | "assistant"; content: string; citations?: Citation[]; uncertainty?: string; disclaimer?: string };
type ChatResult = { answer: string; citations: Citation[]; uncertainty: string; disclaimer: string };
const suggestions = [
  "What are my fundamental rights?",
  "How can I report financial cyber fraud?",
  "How can I apply for free legal aid?",
  "What should I do after receiving a legal notice?",
  "Where can I raise an online shopping complaint?"
];

export default function Assistant({ language, anonymous = false }: { language: Language; anonymous?: boolean }) {
  const t = translations[language];
  const [messages, setMessages] = useState<Message[]>([]);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [aiReady, setAiReady] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const controller = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiGet<{ ai_configured: boolean }>("/api/v1/health").then(data => setAiReady(data.ai_configured)).catch(() => setAiReady(false));
    return () => controller.current?.abort();
  }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);

  const addResponse = (result: ChatResult) => {
    setMessages(current => {
      const copy = [...current];
      const index = copy.length - 1;
      copy[index] = { role: "assistant", content: result.answer, citations: result.citations, uncertainty: result.uncertainty, disclaimer: result.disclaimer };
      return copy;
    });
  };

  const sendMessage = async (raw: string, regenerate = false) => {
    const question = raw.trim();
    if (!question || busy) return;
    setError("");
    setValue("");
    const next = regenerate ? [...messages.slice(0, -1), { role: "assistant" as const, content: "" }] : [...messages, { role: "user" as const, content: question }, { role: "assistant" as const, content: "" }];
    setMessages(next);
    setBusy(true);
    const aborter = new AbortController();
    controller.current = aborter;
    try {
      if (anonymous) {
        let activeSession = sessionId;
        if (!activeSession) {
          const created = await apiPost<{ session_id: string }>("/api/v1/anonymous/session", {}, aborter.signal);
          activeSession = created.session_id;
          setSessionId(activeSession);
        }
        const result = await apiPost<ChatResult>("/api/v1/anonymous/chat", { session_id: activeSession, message: question, language }, aborter.signal);
        addResponse(result);
      } else {
        const history = next.slice(0, -1).map(item => ({ role: item.role, content: item.content }));
        const response = await fetch(API_URL + "/api/v1/ai/chat/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history, language }),
          signal: aborter.signal,
          cache: "no-store"
        });
        if (!response.ok) {
          const failure = await response.json().catch(() => ({}));
          throw new Error(failure.detail || "The assistant could not respond. Please try again.");
        }
        if (!response.body) throw new Error("Streaming is unavailable in this browser.");
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { value: chunk, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(chunk, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() || "";
          for (const eventBlock of events) {
            const eventName = eventBlock.split("\n").find(line => line.startsWith("event:"))?.slice(6).trim();
            const dataLine = eventBlock.split("\n").find(line => line.startsWith("data:"))?.slice(5).trim();
            if (!dataLine) continue;
            const data = JSON.parse(dataLine);
            if (eventName === "citations") {
              setMessages(current => current.map((item, index) => index === current.length - 1 ? { ...item, citations: data } : item));
            } else if (eventName === "delta") {
              setMessages(current => current.map((item, index) => index === current.length - 1 ? { ...item, content: item.content + data } : item));
            } else if (eventName === "error") {
              throw new Error(data.detail || "The assistant stream stopped.");
            }
          }
        }
        setMessages(current => current.map((item, index) => index === current.length - 1 && !item.disclaimer ? { ...item, disclaimer: t.legalInfo } : item));
      }
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      setError(caught instanceof Error ? caught.message : "The assistant could not respond.");
      setMessages(current => current.filter((item, index) => !(index === current.length - 1 && item.role === "assistant" && !item.content)));
    } finally {
      setBusy(false);
      controller.current = null;
    }
  };

  const onSubmit = (event: FormEvent) => { event.preventDefault(); void sendMessage(value); };
  const clearConversation = async () => {
    controller.current?.abort();
    if (anonymous && sessionId) {
      try { await fetch(API_URL + "/api/v1/anonymous/session?session_id=" + encodeURIComponent(sessionId), { method: "DELETE", cache: "no-store" }); } catch { /* page state is still cleared */ }
    }
    setSessionId("");
    setMessages([]);
    setError("");
  };
  const regenerate = () => {
    const previous = [...messages].reverse().find(item => item.role === "user");
    if (previous) void sendMessage(previous.content, true);
  };
  const copyText = async (content: string) => { try { await navigator.clipboard.writeText(content); } catch { setError("Clipboard access is unavailable in this browser."); } };

  return <>
    <PageHero title={anonymous ? "Anonymous assistance" : "AI legal assistant"} description={anonymous ? "Explore a sensitive legal question without creating an account. Messages stay in temporary memory for this session." : "Ask general questions in plain language. Source cards show where matching information was retrieved."} section={anonymous ? "Anonymous assistance" : "AI assistant"} />
    <div className="content-wrap">
      {anonymous && <div className="disclosure"><b>Privacy notice:</b> This application does not save anonymous messages in PostgreSQL or browser storage. Messages may be processed by the selected external AI provider and hosting providers under their policies. Do not share details you do not want to submit.</div>}
      <div className="assistant-layout">
        {!anonymous && <aside className="assistant-sidebar">
          <button className="button button-gold" type="button" onClick={() => void clearConversation()}><Plus size={15} /> {t.newConversation}</button>
          <div className="conversation-title">THIS SESSION</div><div className="conversation-list"><div className="active">{messages.find(item => item.role === "user")?.content || "New conversation"}</div></div>
          <button className="small-button" type="button" onClick={() => void clearConversation()}><Trash2 size={14} /> {t.clear} conversation</button>
          <p className="disclaimer-small">History is kept only in this page while it remains open.</p>
        </aside>}
        <section className="assistant-main" aria-label="Legal assistant conversation">
          <div className="chat-head"><div><h2>{anonymous ? "Anonymous session" : "Legal information assistant"}</h2><p>{aiReady ? "AI provider configured" : t.noAi}</p></div><span className="badge"><ShieldCheck size={13} /> No account required</span></div>
          <div className="chat-messages" aria-live="polite">
            {!messages.length && <div className="chat-welcome"><div className="chat-welcome-icon"><MessageCircleMore size={24} /></div><h3>How can I help you get started?</h3><p>Choose a suggested question or type your own. For urgent danger, open the emergency page first.</p><div className="suggestion-list">{suggestions.map(item => <button key={item} onClick={() => void sendMessage(item)}>{item}</button>)}</div></div>}
            {messages.map((message, index) => <div className={"chat-message " + message.role} key={index}>
              <div>{message.content || (busy && index === messages.length - 1 ? "Thinking…" : "")}</div>
              {!!message.citations?.length && <div className="chat-citations"><b>Verified sources</b>{message.citations.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer"><BookOpenCheck size={13} /> {source.title} <ExternalLink size={11} /></a>)}</div>}
              {message.uncertainty && <p className="disclaimer-small">{message.uncertainty}</p>}
              {message.disclaimer && <p className="disclaimer-small">{message.disclaimer}</p>}
              {message.role === "assistant" && message.content && <button className="small-button" type="button" onClick={() => void copyText(message.content)}><Copy size={13} /> Copy response</button>}
            </div>)}
            <div ref={bottomRef} />
          </div>
          {error && <div className="notice error" role="alert">{error}</div>}
          {busy && !anonymous && <div style={{ padding: "0 16px 8px" }}><button className="small-button" type="button" onClick={() => controller.current?.abort()}><Square size={12} /> Stop generating</button></div>}
          <div className="chat-composer">
            <form onSubmit={onSubmit}><textarea className="chat-input" value={value} onChange={event => setValue(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(value); } }} placeholder="Describe your legal information question…" aria-label="Your question" /><button className="send-button" type="submit" disabled={!value.trim() || busy} aria-label={t.send}>{busy ? <LoaderCircle size={17} className="spin" /> : <Send size={17} />}</button></form>
            <p>{t.legalInfo}</p>
            {!anonymous && messages.some(item => item.role === "assistant" && item.content) && <button className="small-button" style={{ marginTop: 7 }} type="button" onClick={regenerate}>Regenerate last response</button>}
          </div>
        </section>
      </div>
      {anonymous && <div className="card-actions" style={{ justifyContent: "space-between", marginTop: 12 }}><button className="small-button" type="button" onClick={() => void clearConversation()}><Trash2 size={13} /> Clear session</button><Link className="small-link" href="/assistant">Exit anonymous assistance</Link><span className="disclaimer-small">Session expires after {Math.round(30)} minutes of inactivity.</span></div>}
    </div>
  </>;
}
