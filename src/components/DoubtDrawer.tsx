import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { X, Send, Globe, ExternalLink, Loader2 } from 'lucide-react';
import type { DoubtMessage, QuizQuestion } from '../types';

interface DoubtDrawerProps {
  open: boolean;
  question: QuizQuestion | null;
  userAnswerIndex: number | null;
  messages: DoubtMessage[];
  onClose: () => void;
  onAppendMessages: (questionId: string, updated: DoubtMessage[]) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const DoubtDrawer: React.FC<DoubtDrawerProps> = ({
  open,
  question,
  userAnswerIndex,
  messages,
  onClose,
  onAppendMessages,
}) => {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enableSearch, setEnableSearch] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length, isSending]);

  useEffect(() => {
    setError(null);
  }, [question?.id, open]);

  if (!open || !question) return null;

  const isHindi = question.subject === 'Hindi';
  const starterPrompts = isHindi
    ? [
        'इसे सरल भाषा में चरण-दर-चरण समझाइए',
        'याद रखने की कोई आसान ट्रिक बताइए',
        'NCERT से एक और उदाहरण दीजिए',
      ]
    : [
        'Explain this step by step in simple terms',
        'Give me a quick shortcut or memory trick',
        'Show one more NCERT Class 6–8 example',
      ];

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isSending) return;

    setError(null);
    setInput('');

    const userMsg: DoubtMessage = {
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };
    const nextThread = [...messages, userMsg];
    onAppendMessages(question.id, nextThread);
    setIsSending(true);

    try {
      const response = await fetch('/api/doubt/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          userAnswerIndex,
          enableSearch,
          messages: nextThread.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not reach the doubt solver.');
      }

      const botMsg: DoubtMessage = {
        role: 'assistant',
        text: data.reply,
        citations: Array.isArray(data.citations) ? data.citations : [],
        timestamp: Date.now(),
      };
      onAppendMessages(question.id, [...nextThread, botMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please retry.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="AI Doubt Solver Chat"
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[#D4AF37]/30 bg-[#080F24] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#D4AF37]/20 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#FDE68A]">
              Ask Doubt · AI Mentor
            </h2>
            <p className="text-xs text-slate-400">
              {question.subject} · {question.topic} · Hindi / Hinglish / English
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close doubt solver"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4AF37]/30 text-slate-300 transition-colors hover:bg-[#13224A] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Active question context strip */}
        <div className="border-b border-[#D4AF37]/15 bg-[#0D1838]/90 px-5 py-3.5 text-xs">
          <p className={`line-clamp-2 font-medium text-slate-100 ${isHindi ? 'font-hindi' : ''}`}>
            {question.question}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
            <span className="text-emerald-300">
              Correct: {LETTERS[question.correctIndex]}) {question.options[question.correctIndex]}
            </span>
            <span className="text-slate-400">
              Your pick:{' '}
              {userAnswerIndex !== null
                ? `${LETTERS[userAnswerIndex]}) ${question.options[userAnswerIndex]}`
                : 'Not answered'}
            </span>
          </div>
        </div>

        {/* Scrollable chat thread */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.length === 0 && (
            <div className="space-y-4 pt-2">
              <p className="text-sm leading-relaxed text-slate-300">
                Ask anything about this question in English, Hindi, or Hinglish. Your mentor sees
                the full question, all four options, and your answer.
              </p>
              <div className="flex flex-col gap-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className={`rounded-xl border border-[#D4AF37]/25 bg-[#0E1B3E] px-4 py-2.5 text-left text-xs font-medium text-[#FDE68A] transition-colors hover:border-[#F0CB5A] hover:bg-[#172B5E] ${
                      isHindi ? 'font-hindi' : ''
                    }`}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={`${msg.timestamp}-${idx}`}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#D4AF37] text-[#090F22] font-medium'
                    : 'border border-[#D4AF37]/20 bg-[#0E1B3E] text-slate-100 ai-prose'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  <>
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 border-t border-[#D4AF37]/15 pt-2.5">
                        <p className="mb-1.5 text-[11px] font-semibold text-[#D4AF37]">
                          Web Sources
                        </p>
                        <ul className="space-y-1 !m-0 !list-none">
                          {msg.citations.map((c) => (
                            <li key={c.url} className="!m-0">
                              <a
                                href={c.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline break-all"
                              >
                                <ExternalLink className="h-3 w-3 shrink-0" />
                                <span>{c.title || c.url}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-[#D4AF37]/20 bg-[#0E1B3E] px-4 py-3 text-xs text-[#FDE68A]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Thinking through the concept...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-[#D4AF37]/20 bg-[#070E22] p-4"
        >
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => setEnableSearch((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                enableSearch
                  ? 'border-[#F0CB5A] bg-[#D4AF37]/20 text-[#FDE68A]'
                  : 'border-slate-700 bg-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Globe className="h-3 w-3" />
              <span>{enableSearch ? 'Google Search On' : 'Google Search Off'}</span>
            </button>
            <span className="text-[11px] text-slate-500">Multi-turn follow-ups supported</span>
          </div>

          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              rows={2}
              placeholder={
                isHindi
                  ? 'अपना प्रश्न पूछें (उदा. यह नियम कैसे लगा?)...'
                  : 'Ask a follow-up question in English, Hindi, or Hinglish...'
              }
              className="flex-1 resize-none rounded-xl border border-[#D4AF37]/25 bg-[#0C1736] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-[#F0CB5A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send doubt question"
              className="kbc-gold-btn flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
