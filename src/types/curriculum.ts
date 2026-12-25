export type LanguageId =
  | 'Python'
  | 'JavaScript'
  | 'TypeScript'
  | 'HTML/CSS'
  | 'Lua'
  | 'Luau'
  | 'C#'
  | 'GDScript'
  | 'C++';

export type CourseId =
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'htmlcss'
  | 'lua'
  | 'luau'
  | 'csharp'
  | 'gdscript'
  | 'cpp';

export type SectionId = 1 | 2;

export type Difficulty = 'Başlangıç' | 'Orta' | 'İleri';

export interface UnitCheckRule {
  id: string;
  label: string;
  pattern?: string;
  flags?: string;
  outputIncludes?: string;
  forbidPattern?: string;
  errorMessage: string;
}

export interface LessonUnit {
  id: string;
  courseId: CourseId;
  /** Global sequence number 1..810 */
  unitNumber: number;
  /** Lesson number inside its course 1..90 */
  lessonNumber: number;
  section: SectionId;
  sectionTitle: string;
  language: LanguageId;
  fileName: string;
  title: string;
  topic: string;
  chapter: string;
  difficulty: Difficulty;
  xp: number;
  lesson: string;
  task: string;
  hint: string;
  starterCode: string;
  solutionCode: string;
  expectedOutput: string;
  checks: UnitCheckRule[];
  isHtmlPreview?: boolean;
}

export interface CourseMeta {
  id: CourseId;
  language: LanguageId;
  title: string;
  shortLabel: string;
  section: SectionId;
  accentHex: string;
  platformNote: string;
  description: string;
  topicsPreview: string;
}

export interface ProgressState {
  xp: number;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  completedIds: string[];
  savedCode: Record<string, string>;
  lastCourseId?: CourseId;
  lastLessonId?: string;
  weeklyXp?: number;
  weekId?: string;
}

export interface CheckCriterionResult {
  id: string;
  label: string;
  passed: boolean;
  errorMessage?: string;
}

export interface CheckResult {
  passed: boolean;
  output: string;
  outputError?: string;
  criteria: CheckCriterionResult[];
  summaryMessage: string;
}

export interface SectionMeta {
  id: SectionId;
  title: string;
  subtitle: string;
  courseIds: CourseId[];
}

export interface LanguageMeta {
  id: LanguageId;
  shortLabel: string;
  accentHex: string;
  trackLabel: string;
}
