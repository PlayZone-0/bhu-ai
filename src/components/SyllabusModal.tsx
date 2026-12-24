import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { X, Search, Globe, ExternalLink, ArrowRight, Loader2 } from 'lucide-react';
import {
  SYLLABUS_TOPICS,
  type SubjectKey,
  type SyllabusMatchResult,
  type WebCitation,
} from '../types';

interface SyllabusModalProps {
  open: boolean;
  onClose: () => void;
  onPracticeSubject: (subject: SubjectKey) => void;
}

export const SyllabusModal: React.FC<SyllabusModalProps> = ({
  open,
  onClose,
  onPracticeSubject,
}) => {
  const [tab, setTab] = useState<'match' | 'search'>('match');

  // Semantic topic matching (gemini-embedding-2)
  const [topicQuery, setTopicQuery] = useState('');
  const [isMatching, setIsMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matches, setMatches] = useState<SyllabusMatchResult[] | null>(null);

  // Live Google Search exam guide (gemini-helium + google_search)
  const [webQuery, setWebQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [webAnswer, setWebAnswer] = useState<string | null>(null);
  const [webCitations, setWebCitations] = useState<WebCitation[]>([]);

  if (!open) return null;

  const handleMatch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? topicQuery).trim();
    if (!q || isMatching) return;
    if (overrideQuery) setTopicQuery(overrideQuery);
    setMatchError(null);
    setIsMatching(true);
    try {
      const res = await fetch('/api/syllabus/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, topics: SYLLABUS_TOPICS }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not match syllabus topics.');
      setMatches(Array.isArray(data.matches) ? data.matches : []);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Semantic matching failed.');
    } finally {
      setIsMatching(false);
    }
  };

  const handleWebSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? webQuery).trim();
    if (!q || isSearching) return;
    if (overrideQuery) setWebQuery(overrideQuery);
    setSearchError(null);
    setIsSearching(true);
    try {
      const res = await fetch('/api/syllabus/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not run web search.');
      setWebAnswer(data.answer || '');
      setWebCitations(Array.isArray(data.citations) ? data.citations : []);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Web search failed.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="BHU CHS Syllabus and Live Exam Guide"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#081026] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#D4AF37]/20 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#FDE68A]">
              BHU CHS Syllabus &amp; Live Guide
            </h2>
            <p className="text-xs text-slate-400">
              Class 6–8 NCERT coverage · Semantic topic match &amp; web-grounded exam info
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close syllabus modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4AF37]/30 text-slate-300 transition-colors hover:bg-[#13224A] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="border-b border-[#D4AF37]/15 px-6 pt-4 pb-3">
          <div className="inline-flex gap-1 rounded-xl border border-[#D4AF37]/20 bg-[#060C1D] p-1">
            <button
              type="button"
              onClick={() => setTab('match')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'match'
                  ? 'bg-[#D4AF37] text-[#081026]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Smart Topic Search</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('search')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'search'
                  ? 'bg-[#D4AF37] text-[#081026]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Live Exam Guide</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'match' ? (
            <div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleMatch();
                }}
                className="flex flex-col gap-2.5 sm:flex-row"
              >
                <input
                  type="text"
                  value={topicQuery}
                  onChange={(e) => setTopicQuery(e.target.value)}
                  placeholder="Try: compound interest, 1857 revolt, active passive, संधि..."
                  className="flex-1 rounded-xl border border-[#D4AF37]/25 bg-[#0C1838] px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-[#F0CB5A] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!topicQuery.trim() || isMatching}
                  className="kbc-gold-btn inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-5 py-2 text-xs font-bold whitespace-nowrap disabled:opacity-45"
                >
                  {isMatching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  <span>Match Topics</span>
                </button>
              </form>

              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {['profit loss & SI', 'संधि और समास', 'force and light', 'Indian constitution'].map(
                  (sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => handleMatch(sample)}
                      className="rounded-lg border border-[#D4AF37]/25 bg-[#0D1A3B] px-3 py-1 text-slate-300 transition-colors hover:border-[#F0CB5A] hover:text-[#FDE68A]"
                    >
                      {sample}
                    </button>
                  )
                )}
              </div>

              {matchError && (
                <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
                  {matchError}
                </div>
              )}

              <div className="mt-5 space-y-3">
                {(matches ?? SYLLABUS_TOPICS).map((topic) => {
                  const hasScore = 'similarity' in topic;
                  const scorePct = hasScore
                    ? Math.round((topic as SyllabusMatchResult).similarity * 100)
                    : null;
                  return (
                    <div
                      key={topic.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#D4AF37]/20 bg-[#0D1838]/85 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="font-medium text-[#D4AF37]">{topic.subjectLabel}</span>
                          {scorePct !== null && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular text-emerald-300">
                                {scorePct}% semantic match
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 text-sm font-semibold text-slate-100">
                          {topic.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          {topic.summary}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onPracticeSubject(topic.subject);
                          onClose();
                        }}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#142552] px-3.5 py-1.5 text-xs font-semibold text-[#FDE68A] transition-colors hover:bg-[#1D3470] whitespace-nowrap"
                      >
                        <span>Practice</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleWebSearch();
                }}
                className="flex flex-col gap-2.5 sm:flex-row"
              >
                <input
                  type="text"
                  value={webQuery}
                  onChange={(e) => setWebQuery(e.target.value)}
                  placeholder="Ask about BHU CHS Class 9th SET pattern, dates, or cutoffs..."
                  className="flex-1 rounded-xl border border-[#D4AF37]/25 bg-[#0C1838] px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-[#F0CB5A] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!webQuery.trim() || isSearching}
                  className="kbc-gold-btn inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-5 py-2 text-xs font-bold whitespace-nowrap disabled:opacity-45"
                >
                  {isSearching ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Globe className="h-4 w-4" />
                  )}
                  <span>Search Web</span>
                </button>
              </form>

              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {[
                  'BHU CHS Class 9 SET exam pattern and marks',
                  'BHU CHS Class 9 SET qualifying percentage',
                  'Official BHU CHS school entrance portal',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => handleWebSearch(sample)}
                    className="rounded-lg border border-[#D4AF37]/25 bg-[#0D1A3B] px-3 py-1 text-slate-300 transition-colors hover:border-[#F0CB5A] hover:text-[#FDE68A]"
                  >
                    {sample}
                  </button>
                ))}
              </div>

              {searchError && (
                <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
                  {searchError}
                </div>
              )}

              {webAnswer && (
                <div className="mt-5 rounded-xl border border-[#D4AF37]/25 bg-[#0D1838] p-5 text-sm text-slate-100 ai-prose">
                  <ReactMarkdown>{webAnswer}</ReactMarkdown>
                  {webCitations.length > 0 && (
                    <div className="mt-4 border-t border-[#D4AF37]/15 pt-3">
                      <p className="mb-2 text-xs font-semibold text-[#D4AF37]">Grounded Sources</p>
                      <ul className="space-y-1.5 !m-0 !list-none">
                        {webCitations.map((c) => (
                          <li key={c.url} className="!m-0">
                            <a
                              href={c.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-sky-300 hover:underline break-all"
                            >
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                              <span>{c.title || c.url}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
