import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function createDecisionsClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function requireKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({
      error:
        'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

function safeParseJson<T>(raw: string | undefined): T {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    throw new Error('Model returned an empty response.');
  }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const objMatch = candidate.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (!objMatch) {
      throw new Error('Could not parse JSON from Gemini response.');
    }
    return JSON.parse(objMatch[1]) as T;
  }
}

function normalizeStem(stem: string): string {
  return stem
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function formatErrorResponse(err: unknown): { status: number; message: string } {
  const message =
    err instanceof Error ? err.message : 'Unexpected error calling Gemini API.';
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    return {
      status: 403,
      message:
        'Gemini API key permission denied or invalid. Please check your key in Settings > Secrets.',
    };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota reached. Please wait a moment and retry.',
    };
  }
  return { status: 500, message };
}

interface RawQuestion {
  subject: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

interface CalibrationMeta {
  difficultyLabel: string;
  difficultyScore: number;
  syllabusAlignedProbability?: number;
  topicGroup?: string;
}

interface ValidatedQuestion {
  id: string;
  subject: 'English' | 'Hindi' | 'Mathematics' | 'Science' | 'Social Science';
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  hint: string;
  explanation: string;
  calibration?: CalibrationMeta;
}

const VALID_SUBJECTS = new Set([
  'English',
  'Hindi',
  'Mathematics',
  'Science',
  'Social Science',
]);

function mapSubjectFallback(key: string): ValidatedQuestion['subject'] {
  switch (key) {
    case 'english':
      return 'English';
    case 'hindi':
      return 'Hindi';
    case 'maths':
      return 'Mathematics';
    case 'science':
      return 'Science';
    case 'sst':
      return 'Social Science';
    default:
      return 'Science';
  }
}

function validateQuestion(
  q: RawQuestion,
  idx: number,
  requestedSubjectKey: string
): ValidatedQuestion | null {
  if (!q || typeof q.question !== 'string' || !q.question.trim()) return null;
  if (!Array.isArray(q.options) || q.options.length !== 4) return null;
  const cleanedOptions = q.options.map((opt) => String(opt ?? '').trim());
  if (cleanedOptions.some((o) => !o)) return null;
  const correctIndex = Number(q.correctIndex);
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) return null;
  if (typeof q.hint !== 'string' || !q.hint.trim()) return null;
  if (typeof q.explanation !== 'string' || !q.explanation.trim()) return null;

  const subject = VALID_SUBJECTS.has(q.subject)
    ? (q.subject as ValidatedQuestion['subject'])
    : mapSubjectFallback(requestedSubjectKey);

  return {
    id: `q_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
    subject,
    topic: String(q.topic ?? 'NCERT Core').trim() || 'NCERT Core',
    question: q.question.trim(),
    options: [
      cleanedOptions[0],
      cleanedOptions[1],
      cleanedOptions[2],
      cleanedOptions[3],
    ],
    correctIndex: correctIndex as 0 | 1 | 2 | 3,
    hint: q.hint.trim(),
    explanation: q.explanation.trim(),
  };
}

function buildQuizSystemInstruction(subjectKey: string, count: number): string {
  const subjectRules: Record<string, string> = {
    mix: `Generate a balanced BHU CHS Class 9th SET mock set covering ALL FIVE subjects evenly: English, Hindi, Mathematics, Science, and Social Science. Distribute roughly equal counts across all 5 subjects (for ${count} questions, cycle cleanly across English, Hindi, Mathematics, Science, Social Science).`,
    english: `Generate ALL ${count} questions strictly for the "English" subject only.`,
    hindi: `Generate ALL ${count} questions strictly for the "Hindi" subject only.`,
    maths: `Generate ALL ${count} questions strictly for the "Mathematics" subject only.`,
    science: `Generate ALL ${count} questions strictly for the "Science" subject only (balanced across Physics, Chemistry, and Biology).`,
    sst: `Generate ALL ${count} questions strictly for the "Social Science" subject only (balanced across Indian History, Geography, and Civics).`,
  };

  return `You are an expert paper-setter for Banaras Hindu University Central Hindu School (BHU CHS) Class 9th School Entrance Test (SET).
Standard: Strictly NCERT Class 6 to Class 8 level (authentic competitive MCQ quality, clear single unambiguous correct answer, plausible distractors).

SUBJECT MIX:
${subjectRules[subjectKey] ?? subjectRules.mix}

STRICT LANGUAGE RULES (NON-NEGOTIABLE):
1. English subject questions ("subject": "English"):
   - PURE ENGLISH ONLY. The question, all 4 options, hint, and explanation MUST be 100% in English.
   - NEVER include any Hindi/Devanagari words or translations of grammar terms (antonym, synonym, voice, tense, narration, etc.).
2. Hindi subject questions ("subject": "Hindi"):
   - PURE HINDI (Devanagari script) ONLY. The question, all 4 options, hint, and explanation MUST be 100% in Hindi.
   - NEVER include any English words or English translations of Hindi grammar terms (विलोम, पर्यायवाची, संधि, समास, कारक, वाच्य, आदि).
3. Mathematics, Science, and Social Science questions:
   - BILINGUAL format: Write clear English text followed by concise Hindi translation (separated by " / " or a newline) for the question stem, and concise bilingual options where helpful (numeric math options stay plain numbers/units). Hint and explanation should be clear bilingual (English + concise Hindi).

STRICT TOPIC DIVERSITY (NO ANTONYM/SYNONYM SPAM):
- Allow AT MOST 1 antonym/synonym question (or विलोम/पर्यायवाची) per 10-question batch (max 1 in a 10-Q round, max 2 in a 15-20 Q round).
- Cover the FULL NCERT syllabus across these mandatory domains:
  * English: tenses, prepositions, articles, active/passive voice, direct/indirect speech, subject-verb agreement, error spotting, idioms, one-word substitution, spellings, parts of speech.
  * Hindi: संधि, समास, कारक, वाच्य, काल, उपसर्ग-प्रत्यय, मुहावरे-लोकोक्तियाँ, शुद्ध वर्तनी, तत्सम-तद्भव, संज्ञा-सर्वनाम-विशेषण-क्रिया.
  * Mathematics: linear equations, mensuration, squares/square roots, cubes/cube roots, algebraic identities, factorisation, profit & loss, percentage, ratio, SI/CI, geometry, probability, exponents.
  * Science: Physics (force, friction, light, sound, electricity, pressure), Chemistry (metals/non-metals, combustion, synthetic fibres, coal & petroleum), Biology (cell, microorganisms, reproduction, crop production, hormones, conservation).
  * Social Science: Indian History (1857 revolt, freedom movement, social reformers, British policies), Geography (soil, crops, resources, industries, rivers), Civics (Constitution, Fundamental Rights, Parliament, Judiciary).

ANTI-REPETITION:
- Never repeat or closely paraphrase any question from the previously asked list provided by the user.
- Every question must test a distinct concept.
- Vary the correctIndex evenly across 0, 1, 2, and 3.`;
}

const QUIZ_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          subject: {
            type: 'string',
            enum: ['English', 'Hindi', 'Mathematics', 'Science', 'Social Science'],
          },
          topic: {
            type: 'string',
            description: 'Concise topic name matching NCERT Class 6-8 syllabus.',
          },
          question: {
            type: 'string',
            description:
              'Full MCQ stem respecting strict language rule (pure English, pure Hindi Devanagari, or bilingual).',
          },
          options: {
            type: 'array',
            items: { type: 'string' },
            description: 'Exactly 4 distinct options.',
          },
          correctIndex: {
            type: 'integer',
            description: '0-based index (0, 1, 2, or 3) of the single correct option.',
          },
          hint: {
            type: 'string',
            description:
              'Short non-spoiling clue respecting the exact language rule of the question.',
          },
          explanation: {
            type: 'string',
            description:
              'Clear step-by-step NCERT Class 6-8 explanation respecting the exact language rule.',
          },
        },
        required: [
          'subject',
          'topic',
          'question',
          'options',
          'correctIndex',
          'hint',
          'explanation',
        ],
      },
    },
  },
  required: ['questions'],
};

async function calibrateQuestionsWithDecisions(
  questions: ValidatedQuestion[]
): Promise<{ questions: ValidatedQuestion[]; calibrated: boolean }> {
  const decisionsAi = createDecisionsClient();
  if (!decisionsAi || questions.length === 0) {
    return { questions, calibrated: false };
  }

  // Score up to 22 questions in a single compact batched Decisions API call
  const payload = questions.map((q, i) => ({
    index: i,
    subject: q.subject,
    topic: q.topic,
    question: q.question.slice(0, 220),
    options: q.options.map((o) => o.slice(0, 70)),
  }));

  const difficultyCriteria = [
    'Class 6 Basic: direct recall or simple single-step concept.',
    'Class 7 Standard: straightforward application of a rule or formula.',
    'Class 8 Core: multi-step reasoning or careful grammar/concept distinction.',
    'CHS Competitive: challenging Class 8 entrance-test level question.',
  ];

  const questionsMap: Record<
    string,
    | {
        type: 'noul';
        instructions: string;
        criteria: { true_description: string; false_description: string };
      }
    | {
        type: 'score';
        instructions: string;
        criteria: string[];
      }
  > = {};

  for (let i = 0; i < payload.length; i++) {
    questionsMap[`aligned_${i}`] = {
      type: 'noul',
      instructions: `For item index ${i} in the JSON array, is this MCQ accurately aligned with NCERT Class 6-8 syllabus for BHU CHS Class 9th SET?`,
      criteria: {
        true_description: 'Appropriate Class 6-8 level concept with valid question structure.',
        false_description: 'Too advanced (Class 11+), too trivial, or unrelated to BHU CHS syllabus.',
      },
    };
    questionsMap[`difficulty_${i}`] = {
      type: 'score',
      instructions: `Rate the academic difficulty of item index ${i} in the JSON array for a Class 8 student preparing for BHU CHS Class 9th SET.`,
      criteria: difficultyCriteria,
    };
  }

  try {
    const decisionRes = await decisionsAi.decisions.create({
      model: 'gemini-decision-2',
      input: JSON.stringify(payload),
      questions: questionsMap,
    });

    const answers = decisionRes.answers ?? {};
    const labels = ['Basic (Cl. 6)', 'Standard (Cl. 7)', 'Core (Cl. 8)', 'CHS Competitive'];

    const updated = questions.map((q, i) => {
      const diffAns = answers[`difficulty_${i}`];
      const alignAns = answers[`aligned_${i}`];
      if (!diffAns || diffAns.type !== 'score') return q;

      const clampedScore = Math.max(0, Math.min(3, diffAns.score));
      const labelIdx = Math.round(clampedScore);
      const calibration: CalibrationMeta = {
        difficultyLabel: labels[labelIdx],
        difficultyScore: clampedScore / 3,
        syllabusAlignedProbability:
          alignAns && alignAns.type === 'noul' ? alignAns.noul : undefined,
      };
      return { ...q, calibration };
    });

    return { questions: updated, calibrated: true };
  } catch (err) {
    console.warn('Decisions API calibration skipped:', err instanceof Error ? err.message : err);
    return { questions, calibrated: false };
  }
}

async function semanticDeduplicate(
  generated: ValidatedQuestion[],
  recentStems: string[]
): Promise<{ unique: ValidatedQuestion[]; removedCount: number }> {
  const normalizedRecent = new Set(recentStems.map(normalizeStem));
  const hashFiltered: ValidatedQuestion[] = [];
  const seenBatch = new Set<string>();
  let removedCount = 0;

  for (const q of generated) {
    const norm = normalizeStem(q.question);
    if (normalizedRecent.has(norm) || seenBatch.has(norm)) {
      removedCount++;
      continue;
    }
    seenBatch.add(norm);
    hashFiltered.push(q);
  }

  // Run semantic cosine similarity check with gemini-embedding-2 if history exists
  const ai = createAiClient();
  const sampleHistory = recentStems.slice(0, 30).filter((s) => s.trim().length > 8);
  if (!ai || sampleHistory.length === 0 || hashFiltered.length === 0) {
    return { unique: hashFiltered, removedCount };
  }

  try {
    const texts = [
      ...hashFiltered.map((q) => q.question.slice(0, 300)),
      ...sampleHistory.map((s) => s.slice(0, 300)),
    ];
    const embedRes = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: texts,
    });
    const embeddings = embedRes.embeddings ?? [];
    if (embeddings.length !== texts.length) {
      return { unique: hashFiltered, removedCount };
    }

    const genVecs = embeddings.slice(0, hashFiltered.length).map((e) => e.values ?? []);
    const histVecs = embeddings.slice(hashFiltered.length).map((e) => e.values ?? []);

    const semanticUnique: ValidatedQuestion[] = [];
    for (let i = 0; i < hashFiltered.length; i++) {
      let isDuplicate = false;
      for (const hv of histVecs) {
        if (cosineSimilarity(genVecs[i], hv) >= 0.9) {
          isDuplicate = true;
          break;
        }
      }
      if (isDuplicate) {
        removedCount++;
      } else {
        semanticUnique.push(hashFiltered[i]);
      }
    }

    // Never strip below what's needed if history was huge and overly strict
    if (semanticUnique.length >= Math.max(1, hashFiltered.length - 3)) {
      return { unique: semanticUnique, removedCount };
    }
    return { unique: hashFiltered, removedCount };
  } catch (err) {
    console.warn('Embedding dedup skipped:', err instanceof Error ? err.message : err);
    return { unique: hashFiltered, removedCount };
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/quiz/generate', async (req, res) => {
  if (!requireKey(res)) return;

  const subject = String(req.body?.subject ?? 'mix');
  const rawCount = Number(req.body?.count ?? 10);
  const count = [10, 15, 20].includes(rawCount) ? rawCount : 10;
  const recentQuestions: string[] = Array.isArray(req.body?.recentQuestions)
    ? req.body.recentQuestions
        .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
        .slice(0, 80)
    : [];

  // Always request count + 1 extra question so Flip Q lifeline replaces with a live AI question
  const requestCount = count + 1;
  const ai = createAiClient();
  if (!ai) {
    res.status(500).json({ error: 'Gemini client could not be initialized.' });
    return;
  }

  try {
    const historyBlock =
      recentQuestions.length > 0
        ? `\n\nPREVIOUSLY ASKED QUESTIONS (DO NOT REPEAT OR CLOSELY PARAPHRASE ANY OF THESE):\n${recentQuestions
            .map((stem, i) => `${i + 1}. ${stem.slice(0, 160)}`)
            .join('\n')}`
        : '';

    const prompt = `Generate EXACTLY ${requestCount} brand-new, diverse, high-quality BHU CHS Class 9th SET MCQs for subject mode "${subject}". Return JSON matching the schema with a "questions" array of length ${requestCount}.${historyBlock}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: buildQuizSystemInstruction(subject, requestCount),
      store: false,
      generation_config: {
        seed: Math.floor(Math.random() * 1_000_000),
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: QUIZ_RESPONSE_SCHEMA,
      },
    });

    const parsed = safeParseJson<{ questions?: RawQuestion[] }>(interaction.output_text);
    const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];
    const validated = rawList
      .map((q, idx) => validateQuestion(q, idx, subject))
      .filter((q): q is ValidatedQuestion => q !== null);

    if (validated.length === 0) {
      res.status(502).json({
        error: 'Gemini returned an incomplete question set. Please retry.',
      });
      return;
    }

    const { unique, removedCount } = await semanticDeduplicate(validated, recentQuestions);
    const workingPool = unique.length >= Math.min(count, validated.length) ? unique : validated;
    const { questions: calibratedPool, calibrated } =
      await calibrateQuestionsWithDecisions(workingPool);

    const questions = calibratedPool.slice(0, count);
    const reserveQuestion = calibratedPool.length > count ? calibratedPool[count] : null;

    res.json({
      questions,
      reserveQuestion,
      meta: {
        requestedCount: count,
        receivedCount: calibratedPool.length,
        deduplicatedCount: removedCount,
        calibrated,
      },
    });
  } catch (err) {
    const formatted = formatErrorResponse(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/quiz/flip', async (req, res) => {
  if (!requireKey(res)) return;

  const subject = String(req.body?.subject ?? 'mix');
  const excludeStems: string[] = Array.isArray(req.body?.excludeStems)
    ? req.body.excludeStems
        .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
        .slice(0, 60)
    : [];

  const ai = createAiClient();
  if (!ai) {
    res.status(500).json({ error: 'Gemini client could not be initialized.' });
    return;
  }

  try {
    const avoid = excludeStems.length
      ? `\nDO NOT repeat or closely paraphrase any of:\n${excludeStems
          .map((s, i) => `${i + 1}. ${s.slice(0, 140)}`)
          .join('\n')}`
      : '';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Generate EXACTLY 1 brand-new BHU CHS Class 9th SET MCQ for subject "${subject}". Make it conceptually distinct from the avoided list (do NOT ask an antonym/synonym or विलोम/पर्यायवाची question).${avoid}`,
      system_instruction: buildQuizSystemInstruction(subject, 1),
      store: false,
      generation_config: {
        seed: Math.floor(Math.random() * 1_000_000),
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: QUIZ_RESPONSE_SCHEMA,
      },
    });

    const parsed = safeParseJson<{ questions?: RawQuestion[] }>(interaction.output_text);
    const first = Array.isArray(parsed.questions) ? parsed.questions[0] : undefined;
    const validated = first ? validateQuestion(first, 0, subject) : null;

    if (!validated) {
      res.status(502).json({ error: 'Could not generate a replacement question. Please retry.' });
      return;
    }

    const { questions } = await calibrateQuestionsWithDecisions([validated]);
    res.json({ question: questions[0] });
  } catch (err) {
    const formatted = formatErrorResponse(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

interface IncomingChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

app.post('/api/doubt/chat', async (req, res) => {
  if (!requireKey(res)) return;

  const question = req.body?.question as ValidatedQuestion | undefined;
  const userAnswerIndex = req.body?.userAnswerIndex as number | null | undefined;
  const enableSearch = Boolean(req.body?.enableSearch);
  const messages: IncomingChatMessage[] = Array.isArray(req.body?.messages)
    ? req.body.messages
        .filter(
          (m: unknown): m is IncomingChatMessage =>
            Boolean(m) &&
            typeof (m as IncomingChatMessage).text === 'string' &&
            ((m as IncomingChatMessage).role === 'user' ||
              (m as IncomingChatMessage).role === 'assistant')
        )
        .slice(-20)
    : [];

  if (!question || messages.length === 0) {
    res.status(400).json({ error: 'Question context and chat message are required.' });
    return;
  }

  const ai = createAiClient();
  if (!ai) {
    res.status(500).json({ error: 'Gemini client could not be initialized.' });
    return;
  }

  const letters = ['A', 'B', 'C', 'D'];
  const correctLetter = letters[question.correctIndex] ?? 'A';
  const studentChoice =
    typeof userAnswerIndex === 'number' && userAnswerIndex >= 0 && userAnswerIndex <= 3
      ? `${letters[userAnswerIndex]}: ${question.options[userAnswerIndex]}`
      : 'Not answered / Timed out';

  const systemInstruction = `You are a warm, crystal-clear BHU CHS Class 9th SET mentor helping a Class 8 student clear doubts in the KBC Quiz app (branded for GAURAV BIND).

ACTIVE QUIZ QUESTION CONTEXT:
- Subject: ${question.subject}
- Topic: ${question.topic}
- Question: ${question.question}
- Options:
  A) ${question.options[0]}
  B) ${question.options[1]}
  C) ${question.options[2]}
  D) ${question.options[3]}
- Correct Answer: ${correctLetter}) ${question.options[question.correctIndex]}
- Student Selected: ${studentChoice}
- Official Short Explanation: ${question.explanation}

TEACHING RULES:
1. Match the student's language naturally: reply in Hindi (Devanagari) if asked in Hindi, Hinglish if asked in Hinglish, or English if asked in English.
2. For English-subject grammar rules, keep technical grammar terms in English. For Hindi-subject grammar rules, keep grammar terms in Hindi.
3. Explain step by step using simple NCERT Class 6–8 examples, formulas, or short memory tricks.
4. Keep responses focused, well-formatted with concise bullet points or numbered steps, and encouraging. Never invent fake exam dates.`;

  try {
    const historySteps = messages.map((m) =>
      m.role === 'user'
        ? {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: m.text }],
          }
        : {
            type: 'model_output' as const,
            content: [{ type: 'text' as const, text: m.text }],
          }
    );

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: historySteps,
      system_instruction: systemInstruction,
      tools: enableSearch ? [{ type: 'google_search' }] : undefined,
      store: false,
    });

    const citations: Array<{ url: string; title?: string }> = [];
    const seenUrls = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                seenUrls.add(ann.url);
                citations.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    const reply = (interaction.output_text ?? '').trim();
    if (!reply) {
      res.status(502).json({ error: 'Gemini returned an empty reply. Please try again.' });
      return;
    }

    res.json({ reply, citations });
  } catch (err) {
    const formatted = formatErrorResponse(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/syllabus/search', async (req, res) => {
  if (!requireKey(res)) return;

  const query = String(req.body?.query ?? '').trim();
  if (!query) {
    res.status(400).json({ error: 'Please enter a BHU CHS query to search.' });
    return;
  }

  const ai = createAiClient();
  if (!ai) {
    res.status(500).json({ error: 'Gemini client could not be initialized.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Answer this question accurately for a student preparing for Banaras Hindu University Central Hindu School (BHU CHS) Class 9th School Entrance Test (SET): ${query}`,
      system_instruction:
        'You are a knowledgeable BHU CHS Class 9th SET exam advisor. Give accurate, concise, up-to-date facts grounded in web search results (citing official BHU portal info where available). Match the language of the user query (Hindi, Hinglish, or English).',
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const citations: Array<{ url: string; title?: string }> = [];
    const seenUrls = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                seenUrls.add(ann.url);
                citations.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    res.json({
      answer: (interaction.output_text ?? '').trim(),
      citations,
    });
  } catch (err) {
    const formatted = formatErrorResponse(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

interface MatchTopicPayload {
  id: string;
  subject: string;
  subjectLabel: string;
  title: string;
  summary: string;
  keywords: string[];
}

app.post('/api/syllabus/match', async (req, res) => {
  if (!requireKey(res)) return;

  const query = String(req.body?.query ?? '').trim();
  const topics: MatchTopicPayload[] = Array.isArray(req.body?.topics)
    ? req.body.topics.slice(0, 30)
    : [];

  if (!query || topics.length === 0) {
    res.status(400).json({ error: 'Query and syllabus topics are required.' });
    return;
  }

  const ai = createAiClient();
  if (!ai) {
    res.status(500).json({ error: 'Gemini client could not be initialized.' });
    return;
  }

  try {
    const contents = [
      query,
      ...topics.map(
        (t) => `${t.subjectLabel}: ${t.title}. ${t.summary}. Keywords: ${(t.keywords ?? []).join(', ')}`
      ),
    ];

    const embedRes = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents,
    });

    const vectors = embedRes.embeddings ?? [];
    if (vectors.length !== contents.length) {
      res.status(502).json({ error: 'Incomplete embedding response from Gemini.' });
      return;
    }

    const queryVec = vectors[0].values ?? [];
    const ranked = topics
      .map((topic, idx) => ({
        ...topic,
        similarity: Math.max(0, cosineSimilarity(queryVec, vectors[idx + 1].values ?? [])),
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 6);

    res.json({ matches: ranked });
  } catch (err) {
    const formatted = formatErrorResponse(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BHU CHS AI KBC Quiz server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
