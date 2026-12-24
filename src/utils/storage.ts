import type { AppStats, AskedQuestionEntry } from '../types';

const KEYS = {
  history: 'bhuchs_kbc_asked_history_v1',
  stats: 'bhuchs_kbc_stats_v1',
  sound: 'bhuchs_kbc_sound_enabled_v1',
};

const DEFAULT_STATS: AppStats = {
  bestScore: 0,
  bestAccuracy: 0,
  maxStreak: 0,
  totalQuestionsAsked: 0,
  totalRoundsPlayed: 0,
};

/**
 * Deterministic lightweight hash for normalized question stems so repeated
 * or lightly punctuated duplicates are caught immediately.
 */
export function normalizeStem(stem: string): string {
  return stem
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hashStem(stem: string): string {
  const normalized = normalizeStem(stem);
  let hash = 5381;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 33) ^ normalized.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

export function loadAskedHistory(): AskedQuestionEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordAskedQuestions(
  items: Array<{ stem: string; subject: string }>
): AskedQuestionEntry[] {
  const existing = loadAskedHistory();
  const seen = new Set(existing.map((e) => e.hash));
  const now = Date.now();
  const additions: AskedQuestionEntry[] = [];

  for (const item of items) {
    const trimmed = item.stem.trim();
    if (!trimmed) continue;
    const hash = hashStem(trimmed);
    if (!seen.has(hash)) {
      seen.add(hash);
      additions.push({
        hash,
        stem: trimmed.slice(0, 220),
        subject: item.subject,
        askedAt: now,
      });
    }
  }

  // Keep up to 350 most recent unique stems in localStorage
  const updated = [...additions, ...existing].slice(0, 350);
  try {
    localStorage.setItem(KEYS.history, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return updated;
}

export function clearAskedHistory(): void {
  try {
    localStorage.removeItem(KEYS.history);
  } catch {
    // ignore
  }
}

export function loadStats(): AppStats {
  try {
    const raw = localStorage.getItem(KEYS.stats);
    if (!raw) return DEFAULT_STATS;
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATS;
  }
}

export function updateStatsAfterRound(round: {
  score: number;
  accuracy: number;
  maxStreak: number;
  questionsCount: number;
}): AppStats {
  const current = loadStats();
  const next: AppStats = {
    bestScore: Math.max(current.bestScore, round.score),
    bestAccuracy: Math.max(current.bestAccuracy, Math.round(round.accuracy)),
    maxStreak: Math.max(current.maxStreak, round.maxStreak),
    totalQuestionsAsked: current.totalQuestionsAsked + round.questionsCount,
    totalRoundsPlayed: current.totalRoundsPlayed + 1,
  };
  try {
    localStorage.setItem(KEYS.stats, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function incrementAskedCount(delta: number): AppStats {
  const current = loadStats();
  const next: AppStats = {
    ...current,
    totalQuestionsAsked: current.totalQuestionsAsked + delta,
  };
  try {
    localStorage.setItem(KEYS.stats, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadSoundPreference(): boolean {
  try {
    const raw = localStorage.getItem(KEYS.sound);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundPreference(enabled: boolean): void {
  try {
    localStorage.setItem(KEYS.sound, String(enabled));
  } catch {
    // ignore
  }
}
