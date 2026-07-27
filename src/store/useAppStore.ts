import { create } from 'zustand';
import {
  Attempt,
  buildQA,
  Exam,
  fetchAttemptData,
  fetchAttempts,
  fetchExams,
  login,
  QuestionQA,
} from '../services/api';

export type FilterType = 'ALL' | 'CORRECT' | 'INCORRECT' | 'SKIPPED';
export type TabType = 'HOME' | 'RESULTS' | 'SETTINGS';

interface AppState {
  // Theme & Navigation
  isDarkMode: boolean;
  activeTab: TabType;

  // Auth state
  userName: string;
  isLoggedIn: boolean;
  authError: string | null;
  isAuthenticating: boolean;

  // Exams & Search
  exams: Exam[];
  examSearchQuery: string;
  isLoadingExams: boolean;
  selectedExam: Exam | null;

  // Attempts
  attempts: Attempt[];
  isLoadingAttempts: boolean;
  selectedAttempt: Attempt | null;

  // QA Report Data
  qaList: QuestionQA[];
  scoreInfo: any;
  isLoadingQA: boolean;
  filter: FilterType;
  questionSearchQuery: string;

  // Actions
  toggleTheme: () => void;
  setActiveTab: (tab: TabType) => void;
  loginUser: (username?: string, password?: string) => Promise<boolean>;
  loadExams: () => Promise<void>;
  setExamSearchQuery: (query: string) => void;
  selectExam: (exam: Exam) => Promise<void>;
  selectAttempt: (attempt: Attempt) => Promise<void>;
  setFilter: (filter: FilterType) => void;
  setQuestionSearchQuery: (query: string) => void;
  logout: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  isDarkMode: true,
  activeTab: 'RESULTS', // Defaults to Results tab

  userName: '',
  isLoggedIn: false,
  authError: null,
  isAuthenticating: false,

  exams: [],
  examSearchQuery: '',
  isLoadingExams: false,
  selectedExam: null,

  attempts: [],
  isLoadingAttempts: false,
  selectedAttempt: null,

  qaList: [],
  scoreInfo: null,
  isLoadingQA: false,
  filter: 'ALL',
  questionSearchQuery: '',

  toggleTheme: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
  setActiveTab: (tab: TabType) => set({ activeTab: tab }),

  loginUser: async (username = '9743900114', password = 'SameerPun123') => {
    set({ isAuthenticating: true, authError: null });
    try {
      const { name } = await login(username, password);
      set({ userName: name, isLoggedIn: true, isAuthenticating: false });
      await get().loadExams();
      return true;
    } catch (err: any) {
      set({
        authError: err?.message || 'Authentication failed',
        isAuthenticating: false,
        isLoggedIn: false,
      });
      return false;
    }
  },

  loadExams: async () => {
    set({ isLoadingExams: true });
    try {
      const exams = await fetchExams();
      set({ exams, isLoadingExams: false });
    } catch (err) {
      set({ isLoadingExams: false, exams: [] });
    }
  },

  setExamSearchQuery: (query: string) => {
    set({ examSearchQuery: query });
  },

  selectExam: async (exam: Exam) => {
    set({
      selectedExam: exam,
      selectedAttempt: null,
      attempts: [],
      isLoadingAttempts: true,
      qaList: [],
    });
    try {
      const attempts = await fetchAttempts(exam);
      set({ attempts, isLoadingAttempts: false });
    } catch (err) {
      set({ attempts: [], isLoadingAttempts: false });
    }
  },

  selectAttempt: async (attempt: Attempt) => {
    set({ selectedAttempt: attempt, isLoadingQA: true, qaList: [] });
    try {
      const { questions, answersRaw, scoreInfo } = await fetchAttemptData(attempt.id);
      const qaList = buildQA(questions, answersRaw, scoreInfo);

      // Merge selectedAttempt stats into scoreInfo
      const mergedScoreInfo = {
        user_score: attempt.user_score ?? scoreInfo.user_score ?? scoreInfo.score ?? 0,
        total_score: attempt.total_score ?? scoreInfo.total_score ?? 200,
        correct: attempt.correct ?? scoreInfo.correct ?? 0,
        incorrect: attempt.incorrect ?? scoreInfo.incorrect ?? 0,
        skipped: attempt.skipped ?? scoreInfo.skipped ?? 0,
        rank: attempt.rank ?? scoreInfo.rank ?? null,
        total_students: attempt.total_students ?? scoreInfo.total_students ?? null,
        end_datetime: attempt.end_datetime ?? scoreInfo.end_datetime ?? '',
        ...scoreInfo,
      };

      set({ qaList, scoreInfo: mergedScoreInfo, isLoadingQA: false });
    } catch (err) {
      set({ qaList: [], scoreInfo: attempt, isLoadingQA: false });
    }
  },

  setFilter: (filter: FilterType) => {
    set({ filter });
  },

  setQuestionSearchQuery: (query: string) => {
    set({ questionSearchQuery: query });
  },

  logout: () => {
    set({
      isLoggedIn: false,
      userName: '',
      selectedExam: null,
      selectedAttempt: null,
      exams: [],
      attempts: [],
      qaList: [],
      examSearchQuery: '',
      questionSearchQuery: '',
      activeTab: 'RESULTS',
    });
  },
}));
