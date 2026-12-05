import type { Timestamp } from 'firebase/firestore';

export type TimestampLike = Timestamp | string | Date | null | undefined;

export type SourceType = 'text' | 'pdf' | 'docx' | 'image';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type ModuleStatus = 'not_started' | 'in_progress' | 'mastered';
export type LessonCategory = 'HTML' | 'CSS' | 'JS' | 'Integration';
export type LessonStatus = 'locked' | 'active' | 'completed';
export type CompetencyWeight = 'fundamental' | 'important' | 'standard';
export type HintLevel = 1 | 2 | 3;

export type TargetFocusOption =
  | 'fundamental_lengkap'
  | 'html_css_layout'
  | 'js_dom_state'
  | 'canvas_storage_api';

export interface UserStats {
  totalModules: number;
  completedLessons: number;
}

export interface UserProfile {
  displayName: string;
  email: string;
  createdAt?: TimestampLike;
  stats: UserStats;
}

export interface AcceptanceCriterion {
  id: string;
  label: string;
  checked: boolean;
}

export interface FinalChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface AiGeneratedCodeSnippet {
  label: string;
  language: 'html' | 'css' | 'js';
  code: string;
}

export interface SavedHint {
  level: HintLevel;
  content: string;
  generatedCode?: AiGeneratedCodeSnippet[];
  createdAt: string;
}

export interface SubmittedCodeFile {
  name: string;
  language: 'html' | 'css' | 'js';
  content: string;
}

export interface CriterionEvaluation {
  criterion: string;
  met: boolean;
  note: string;
}

export interface SubmissionGradeResult {
  score: number;
  summary: string;
  criteriaEvaluation: CriterionEvaluation[];
  strengths: string[];
  improvements: string[];
}

export interface LessonSubmissionDoc extends SubmissionGradeResult {
  id: string;
  kkm: number;
  passed: boolean;
  files: SubmittedCodeFile[];
  model: string;
  createdAt?: TimestampLike;
}

export interface ModuleDoc {
  id: string;
  title: string;
  sourceType: SourceType;
  rawSummary: string;
  techFocus: string[];
  difficulty: DifficultyLevel;
  totalLessons: number;
  completedLessons: number;
  status: ModuleStatus;
  finalChecklist: FinalChecklistItem[];
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface LessonDoc {
  id: string;
  order: number;
  title: string;
  category: LessonCategory;
  estimatedMinutes: number;
  status: LessonStatus;
  competencyWeight?: CompetencyWeight;
  passingScore?: number;
  latestScore?: number;
  passedSubmission?: boolean;
  submissionCount?: number;
  conceptOverview: string;
  keyKeywords: string[];
  miniChallenge: string;
  acceptanceCriteria: AcceptanceCriterion[];
  userNotes: string;
  savedHints: SavedHint[];
}

export interface CodeReviewResult {
  summary: string;
  strengths: string[];
  improvements: string[];
  guidingQuestion: string;
  generatedCode: AiGeneratedCodeSnippet[];
}
