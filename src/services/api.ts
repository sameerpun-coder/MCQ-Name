import Constants from 'expo-constants';

// Resolve host IP dynamically from Expo configuration, defaulting to Tailscale IP
const HOST_IP = Constants.expoConfig?.hostUri
  ? Constants.expoConfig.hostUri.split(':')[0]
  : '100.102.197.96';

const BASE_URL = `http://${HOST_IP}:8085/api/v1`;
const COMPANY_ID = '1';

export interface Exam {
  id: number | string;
  name: string;
  questions?: number | string;
  survey_id?: number | string;
  [key: string]: any;
}

export interface Attempt {
  id: number | string;
  user_score?: number;
  total_score?: number;
  correct?: number;
  incorrect?: number;
  skipped?: number;
  rank?: number | string;
  total_students?: number | string;
  end_datetime?: string;
  survey_id?: number | string;
  [key: string]: any;
}

export interface Option {
  text: string;
  is_correct: boolean;
}

export interface QuestionQA {
  id: number | string;
  number: number;
  question: string;
  options: Option[];
  correct_answer: string | null;
  user_answer: string | null;
  status: 'Correct' | 'Incorrect' | 'Skipped';
  feedback: string;
}

let sessionToken: string | null = null;
let savedCredentials: { username?: string; password?: string } = {};

export function setSessionToken(token: string | null) {
  sessionToken = token;
}

export function setCredentials(username?: string, password?: string) {
  savedCredentials = { username, password };
}

export function stripHtml(text: string | null | undefined): string {
  if (!text) return '';
  let cleaned = String(text).replace(/<[^>]+>/g, '');
  const htmlEntities: [string, string][] = [
    ['&lt;', '<'],
    ['&gt;', '>'],
    ['&amp;', '&'],
    ['&nbsp;', ' '],
    ['&#39;', "'"],
    ['&quot;', '"'],
    ['&#10;', '\n'],
    ['&#8203;', ''],
  ];
  for (const [entity, char] of htmlEntities) {
    cleaned = cleaned.split(entity).join(char);
  }
  return cleaned.replace(/[ \t]+/g, ' ').trim();
}

/**
 * Direct client authentication against NAME backend via local proxy
 */
export async function login(username?: string, password?: string): Promise<{ token: string; name: string }> {
  const user = username || savedCredentials.username || '9743900114';
  const pass = password || savedCredentials.password || 'SameerPun123';

  setCredentials(user, pass);

  const params = new URLSearchParams();
  params.append('username', user);
  params.append('password', pass);

  console.log('[API] Authenticating user:', user, 'via proxy', BASE_URL);
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'Dart/3.3 (dart:io)',
      'Accept': 'application/json',
      'X-Company-Id': COMPANY_ID,
    },
    body: params.toString(),
  });

  if (!response.ok) {
    console.error('[API] Login HTTP Error:', response.status);
    throw new Error(`Login failed (HTTP ${response.status})`);
  }

  const json = await response.json();
  const token = json?.data?.token;
  const name = json?.data?.user?.name || 'User';

  if (!token) {
    throw new Error('Invalid authentication response');
  }

  sessionToken = token;
  console.log('[API] Login successful. User:', name);
  return { token, name };
}

/**
 * Authenticated API requester using local proxy transport
 */
export async function apiRequest<T = any>(
  method: 'GET' | 'POST',
  path: string,
  params?: Record<string, any>,
  isRetry = false
): Promise<T> {
  const url = `${BASE_URL}${path}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'Dart/3.3 (dart:io)',
    'Accept': 'application/json',
    'X-Company-Id': COMPANY_ID,
  };

  if (sessionToken) {
    headers['Authorization'] = `Bearer ${sessionToken}`;
  }

  const reqMethod = params ? 'POST' : method;

  const options: RequestInit = {
    method: reqMethod,
    headers,
  };

  if (params) {
    options.body = JSON.stringify(params);
  }

  try {
    const response = await fetch(url, options);

    if (response.status === 401 && !isRetry) {
      console.log('[API] 401 received. Re-authenticating token...');
      await login();
      return apiRequest<T>(method, path, params, true);
    }

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[API HTTP Error ${response.status} on ${path}]`, errText);
      throw new Error(`API Request Error ${response.status}: ${errText}`);
    }

    return await response.json();
  } catch (err: any) {
    console.error(`[API] Error on ${path}:`, err?.message || err);
    throw err;
  }
}

/**
 * Fetch available paid test exams
 */
export async function fetchExams(): Promise<Exam[]> {
  console.log('[API] Fetching paid tests...');
  const json = await apiRequest('GET', '/paid-tests');
  const rawExams = json?.data || [];

  // Deduplicate exams by ID
  const seenExams = new Set<string | number>();
  const exams: Exam[] = [];
  for (const e of rawExams) {
    if (e && e.id !== undefined && e.id !== null && !seenExams.has(e.id)) {
      seenExams.add(e.id);
      exams.push(e);
    }
  }
  console.log('[API] Fetched unique exams count:', exams.length);
  return exams;
}

/**
 * Fetch user attempt history for a specific exam
 */
export async function fetchAttempts(examOrSurveyId: number | string | any): Promise<Attempt[]> {
  let surveyId: any = null;
  if (typeof examOrSurveyId === 'object' && examOrSurveyId !== null) {
    surveyId = examOrSurveyId.survey_id ?? examOrSurveyId.id;
  } else {
    surveyId = examOrSurveyId;
  }

  const numId = Number(surveyId);
  const targetId = !isNaN(numId) && numId > 0 ? numId : surveyId;

  console.log('[API] Fetching attempts for survey_id:', targetId);
  const json = await apiRequest('GET', '/user-test-history', { survey_id: targetId });

  if (!json?.data) return [];

  const rawData = json.data;
  const rawAttempts: Attempt[] = [];

  const extractFromObject = (obj: any) => {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj.attempts_no)) rawAttempts.push(...obj.attempts_no);
    if (Array.isArray(obj.attempts)) rawAttempts.push(...obj.attempts);
    if (Array.isArray(obj.attempts_list)) rawAttempts.push(...obj.attempts_list);
    if (obj.user_score !== undefined || obj.total_score !== undefined || obj.correct !== undefined) {
      rawAttempts.push(obj);
    }
  };

  if (Array.isArray(rawData)) {
    for (const item of rawData) {
      extractFromObject(item);
    }
  } else if (typeof rawData === 'object') {
    extractFromObject(rawData);
  }

  // Deduplicate attempt items strictly by attempt ID
  const seenIds = new Set<string | number>();
  const uniqueAttempts: Attempt[] = [];
  for (const a of rawAttempts) {
    if (a && a.id !== undefined && a.id !== null && !seenIds.has(a.id)) {
      seenIds.add(a.id);
      uniqueAttempts.push(a);
    }
  }

  console.log('[API] Final unique extracted attempts count:', uniqueAttempts.length);
  return uniqueAttempts;
}

/**
 * Fetch complete question and answer data for a specific attempt
 */
export async function fetchAttemptData(attemptId: number | string) {
  const numId = Number(attemptId);
  const inputId = !isNaN(numId) && numId > 0 ? numId : attemptId;

  console.log('[API] Fetching attempt questions & answers for input_id:', inputId);
  const [qData, aData] = await Promise.all([
    apiRequest('GET', '/retake-test-data', { input_id: inputId }),
    apiRequest('GET', '/test-answers', { input_id: inputId }),
  ]);

  let questions: any[] = [];
  if (Array.isArray(qData?.data?.questions)) {
    questions = qData.data.questions;
  } else if (Array.isArray(qData?.data)) {
    questions = qData.data;
  } else if (Array.isArray(qData)) {
    questions = qData;
  }

  let scoreInfo: any = {};
  let answersRaw: any[] = [];

  if (aData?.data && Array.isArray(aData.data) && aData.data.length > 0) {
    scoreInfo = aData.data[0];
    answersRaw = aData.data[0]?.answers || [];
  } else if (aData?.answers && Array.isArray(aData.answers)) {
    answersRaw = aData.answers;
    scoreInfo = aData;
  }

  console.log('[API] Fetched questions:', questions.length, 'answers:', answersRaw.length);
  return { questions, answersRaw, scoreInfo };
}

/**
 * Normalize raw questions and user answers into complete QA report items
 */
export function buildQA(questions: any[], answersRaw: any[], scoreInfo?: any): QuestionQA[] {
  const result: QuestionQA[] = [];

  // Build answer lookup map by question_id or survey_question_id for 100% accurate matching
  const answerMap = new Map<string, any>();
  for (let idx = 0; idx < answersRaw.length; idx++) {
    const a = answersRaw[idx];
    if (!a) continue;
    const qId = a.question_id ?? a.survey_question_id ?? a.id;
    if (qId !== undefined && qId !== null) {
      answerMap.set(String(qId), a);
    }
  }

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q) continue;

    const qId = q.id ?? q.question_id ?? i;
    let a = answerMap.get(String(qId)) || answersRaw[i] || null;

    const qText = stripHtml(q.name || q.question || q.title || q.text || '');
    const rawOptions = q.options || q.answer_options || [];
    let feedback = stripHtml(q.answer_feedback || q.explanation || '');
    let correctOpt: string | null = null;
    let userChosen: string | null = null;

    for (const opt of rawOptions) {
      if (opt?.is_correct) {
        correctOpt = stripHtml(opt?.name || opt?.title || opt?.text || '');
      }
    }

    if (a) {
      if (a.skipped) {
        userChosen = null;
      } else if (a.user_answer && typeof a.user_answer === 'string') {
        userChosen = stripHtml(a.user_answer);
      } else if (Array.isArray(a.answer_options)) {
        for (const aopt of a.answer_options) {
          if (aopt.user_answer || aopt.is_user_answer) {
            userChosen = stripHtml(aopt.name || aopt.title || aopt.text || '');
          }
        }
      } else if (a.selected_option_id) {
        for (const opt of rawOptions) {
          if (String(opt.id) === String(a.selected_option_id)) {
            userChosen = stripHtml(opt.name || opt.title || opt.text || '');
          }
        }
      }
      if (a.answer_feedback) {
        feedback = stripHtml(a.answer_feedback);
      }
    }

    let status: 'Correct' | 'Incorrect' | 'Skipped';
    if (!userChosen) {
      status = 'Skipped';
    } else if (correctOpt && userChosen === correctOpt) {
      status = 'Correct';
    } else {
      status = 'Incorrect';
    }

    result.push({
      id: qId,
      number: i + 1,
      question: qText,
      options: rawOptions.map((o: any) => ({
        text: stripHtml(o?.name || o?.title || o?.text || ''),
        is_correct: Boolean(o?.is_correct),
      })),
      correct_answer: correctOpt,
      user_answer: userChosen,
      status,
      feedback,
    });
  }

  return result;
}
