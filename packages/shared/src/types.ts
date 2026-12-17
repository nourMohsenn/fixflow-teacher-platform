import type { AttendanceStatus, PaymentMethod, UserRole } from './schemas.js';

export interface AuthUserDTO {
  id: string;
  tenantId: string;
  role: UserRole;
  name: string;
  phone: string;
  studentCode: string | null;
  grade: string | null;
  linkedStudentId: string | null;
}

export interface TenantDTO {
  id: string;
  slug: string;
  name: string;
  title: string;
  bio: string;
  phone: string;
  whatsapp: string;
  brandColor: string;
  accentColor: string;
  logoText: string;
  statsStudentsCount: number;
}

export interface AuthSessionResponse {
  token: string;
  user: AuthUserDTO;
  tenant: TenantDTO;
}

export interface CourseSummaryDTO {
  id: string;
  title: string;
  description: string;
  grade: string;
  priceEgp: number;
  thumbnailUrl: string | null;
  lessonsCount: number;
  examsCount: number;
  enrolled: boolean;
}

export interface WatermarkConfigDTO {
  text: string;
  subtext: string;
  studentCode: string;
}

export interface LessonDTO {
  id: string;
  courseId: string;
  title: string;
  description: string;
  durationMinutes: number;
  orderIndex: number;
  isFreePreview: boolean;
  locked: boolean;
  videoUrl: string | null;
  watermark: WatermarkConfigDTO | null;
}

export interface ExamSummaryDTO {
  id: string;
  courseId: string;
  courseTitle?: string;
  title: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  questionsCount: number;
  latestAttempt?: {
    id: string;
    score: number;
    maxScore: number;
    percentage: number;
    passed: boolean;
    submittedAt: string;
  } | null;
}

export interface ExamQuestionClientDTO {
  id: string;
  questionText: string;
  options: string[];
  points: number;
  orderIndex: number;
}

export interface ExamSubmissionResultDTO {
  attemptId: string;
  examId: string;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  passingScore: number;
  submittedAt: string;
  breakdown: Array<{
    questionId: string;
    questionText: string;
    selectedOptionIndex: number | null;
    correctOptionIndex: number;
    isCorrect: boolean;
    points: number;
  }>;
}

export interface TeacherKpisDTO {
  totalStudents: number;
  activeEnrollments: number;
  totalRevenueEgp: number;
  attendanceRatePct: number;
  unusedCodesCount: number;
}

export interface RevenueSeriesPointDTO {
  label: string;
  date: string;
  revenueEgp: number;
  enrollments: number;
}

export interface PaymentRecordDTO {
  id: string;
  studentName: string;
  studentCode: string | null;
  courseTitle: string;
  amountEgp: number;
  method: PaymentMethod;
  reference: string;
  status: string;
  paidAt: string;
}

export interface ParentDashboardDTO {
  parent: AuthUserDTO;
  tenant: TenantDTO;
  student: {
    id: string;
    name: string;
    phone: string;
    studentCode: string | null;
    grade: string | null;
  };
  kpis: {
    activeCoursesCount: number;
    avgExamPct: number;
    attendanceRatePct: number;
    presentSessions: number;
    totalSessions: number;
  };
  activeCourses: Array<{
    id: string;
    title: string;
    grade: string;
    enrolledAt: string;
    source: string;
  }>;
  examAttempts: Array<{
    id: string;
    examTitle: string;
    courseTitle: string;
    score: number;
    maxScore: number;
    percentage: number;
    passed: boolean;
    submittedAt: string;
  }>;
  attendanceHistory: Array<{
    id: string;
    sessionTitle: string;
    sessionDate: string;
    location: string;
    status: AttendanceStatus;
    method: string;
    scannedAt: string;
  }>;
  whatsappReportText: string;
  whatsappReportUrl: string;
}
