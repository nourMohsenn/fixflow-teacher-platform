import type {
  AttendanceStatus,
  AuthSessionResponse,
  AuthUserDTO,
  CourseSummaryDTO,
  ExamQuestionClientDTO,
  ExamSubmissionResultDTO,
  ExamSummaryDTO,
  LessonDTO,
  OnlinePaymentMethod,
  ParentDashboardDTO,
  PaymentMethod,
  PaymentRecordDTO,
  RevenueSeriesPointDTO,
  TeacherKpisDTO,
  TenantDTO,
  UserRole,
} from '@fixflow/shared';
import {
  attendanceCheckInSchema,
  createActivationCodesBatchSchema,
  createAttendanceSessionSchema,
  createExamSchema,
  isValidUuid,
  mockPaymentSchema,
  redeemCodeSchema,
  submitExamSchema,
} from '@fixflow/shared';

const STORE_KEY = 'fixflow_vercel_beta_db_v1';
const DEMO_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

interface StoredLesson {
  id: string;
  courseId: string;
  title: string;
  description: string;
  durationMinutes: number;
  orderIndex: number;
  isFreePreview: boolean;
  videoUrl: string;
}

interface StoredQuestion {
  id: string;
  examId: string;
  questionText: string;
  options: string[];
  correctOptionIndex: number;
  points: number;
  orderIndex: number;
}

interface StoredExam {
  id: string;
  courseId: string;
  title: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  createdAt: string;
}

interface StoredAttempt {
  id: string;
  examId: string;
  studentId: string;
  answers: Record<string, number>;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  submittedAt: string;
}

interface StoredCode {
  id: string;
  code: string;
  courseId: string;
  batchLabel: string;
  status: 'unused' | 'used';
  redeemedByStudentId: string | null;
  redeemedAt: string | null;
  createdAt: string;
}

interface StoredEnrollment {
  id: string;
  studentId: string;
  courseId: string;
  source: string;
  status: 'active' | 'revoked';
  enrolledAt: string;
}

interface StoredPayment {
  id: string;
  studentId: string;
  courseId: string;
  amountEgp: number;
  method: PaymentMethod;
  reference: string;
  status: string;
  paidAt: string;
}

interface StoredSession {
  id: string;
  title: string;
  grade: string;
  sessionDate: string;
  location: string;
  createdAt: string;
}

interface StoredAttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  method: 'qr' | 'manual';
  scannedAt: string;
}

interface StoredCourse {
  id: string;
  title: string;
  description: string;
  grade: string;
  priceEgp: number;
  thumbnailUrl: string | null;
  orderIndex: number;
  published: boolean;
}

interface BetaDb {
  tenant: TenantDTO;
  users: AuthUserDTO[];
  courses: StoredCourse[];
  lessons: StoredLesson[];
  exams: StoredExam[];
  questions: StoredQuestion[];
  attempts: StoredAttempt[];
  codes: StoredCode[];
  enrollments: StoredEnrollment[];
  payments: StoredPayment[];
  sessions: StoredSession[];
  attendance: StoredAttendanceRecord[];
}

function makeUuid(seedNum: number): string {
  const hex = seedNum.toString(16).padStart(12, '0');
  return `10000000-0000-4000-8000-${hex}`;
}

function randomUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `90000000-0000-4000-8000-${Math.floor(Math.random() * 1e12)
    .toString(16)
    .padStart(12, '0')}`;
}

function daysAgoIso(days: number): string {
  const d = new Date(Date.now() - days * 86400 * 1000);
  return d.toISOString();
}

function daysAgoDate(days: number): string {
  return daysAgoIso(days).slice(0, 10);
}

function buildSeedDb(): BetaDb {
  const tenantId = makeUuid(1);
  const teacherId = makeUuid(10);
  const assistantId = makeUuid(11);
  const student1Id = makeUuid(101);
  const student2Id = makeUuid(102);
  const student3Id = makeUuid(103);
  const student4Id = makeUuid(104);
  const student5Id = makeUuid(105);
  const parentId = makeUuid(201);

  const c1 = makeUuid(301);
  const c2 = makeUuid(302);
  const c3 = makeUuid(303);

  const e1 = makeUuid(401);
  const e2 = makeUuid(402);

  const s1 = makeUuid(501);
  const s2 = makeUuid(502);
  const s3 = makeUuid(503);

  const tenant: TenantDTO = {
    id: tenantId,
    slug: 'ahmed-samir',
    name: 'أ. أحمد سمير',
    title: 'خبير الفيزياء للثانوية العامة والأزهرية',
    bio: 'أكثر من ١٢ عاماً في تدريس فيزياء الثانوية العامة بأسلوب مبسّط يربط الفهم العميق بتدريبات النظام الجديد وامتحانات التابلت الأسبوعية.',
    phone: '01000000001',
    whatsapp: '201000000001',
    brandColor: '#818CF8',
    accentColor: '#34D399',
    logoText: 'أ س',
    statsStudentsCount: 1250,
  };

  const users: AuthUserDTO[] = [
    { id: teacherId, tenantId, role: 'teacher', name: 'أ. أحمد سمير', phone: '01000000001', studentCode: null, grade: null, linkedStudentId: null },
    { id: assistantId, tenantId, role: 'assistant', name: 'أ. كريم طارق', phone: '01000000002', studentCode: null, grade: null, linkedStudentId: null },
    { id: student1Id, tenantId, role: 'student', name: 'يوسف محمد علي', phone: '01011111111', studentCode: 'STU-1001', grade: 'الصف الثالث الثانوي', linkedStudentId: null },
    { id: student2Id, tenantId, role: 'student', name: 'مريم طارق حسن', phone: '01011111112', studentCode: 'STU-1002', grade: 'الصف الثالث الثانوي', linkedStudentId: null },
    { id: student3Id, tenantId, role: 'student', name: 'عمر خالد محمود', phone: '01011111113', studentCode: 'STU-1003', grade: 'الصف الثالث الثانوي', linkedStudentId: null },
    { id: student4Id, tenantId, role: 'student', name: 'سلمى أحمد إبراهيم', phone: '01011111114', studentCode: 'STU-1004', grade: 'الصف الثالث الثانوي', linkedStudentId: null },
    { id: student5Id, tenantId, role: 'student', name: 'زياد وليد سمير', phone: '01011111115', studentCode: 'STU-1005', grade: 'الصف الثالث الثانوي', linkedStudentId: null },
    { id: parentId, tenantId, role: 'parent', name: 'م. محمد علي', phone: '01022222222', studentCode: null, grade: null, linkedStudentId: student1Id },
  ];

  const courses: StoredCourse[] = [
    {
      id: c1,
      title: 'الباب الأول: التيار الكهربي وقانون أوم وكيرشوف',
      description: 'تأسيس كامل للدوائر الكهربية وتوصيل المقاومات على التوالي والتوازي وقانون أوم للدائرة المغلقة وقانوني كيرشوف مع حل أسئلة النظام الجديد.',
      grade: 'الصف الثالث الثانوي',
      priceEgp: 220,
      thumbnailUrl: null,
      orderIndex: 1,
      published: true,
    },
    {
      id: c2,
      title: 'الباب الثاني: التأثير المغناطيسي للتيار وأجهزة القياس',
      description: 'شرح تفصيلي للفيض المغناطيسي للسلك والملف الدائري واللولبي والقوة المغناطيسية وعزم الازدواج والجلفانومتر والأميتر والفولتميتر.',
      grade: 'الصف الثالث الثانوي',
      priceEgp: 250,
      thumbnailUrl: null,
      orderIndex: 2,
      published: true,
    },
    {
      id: c3,
      title: 'الباب الثالث: الحث الكهرومغناطيسي والدينامو والمحول',
      description: 'قانون فاراداي وقاعدة لنز والحث المتبادل والذاتي والمولد الكهربي (الدينامو) والمحول الكهربي والموتور بأقوى بنك أفكار.',
      grade: 'الصف الثالث الثانوي',
      priceEgp: 300,
      thumbnailUrl: null,
      orderIndex: 3,
      published: true,
    },
  ];

  const lessons: StoredLesson[] = [
    { id: makeUuid(601), courseId: c1, title: 'المحاضرة ١: شدة التيار وفرق الجهد وقانون أوم', description: 'شرح المفاهيم الأساسية للتيار الكهربي والمقاومة النوعية والتوصيلية.', durationMinutes: 42, orderIndex: 1, isFreePreview: true, videoUrl: DEMO_VIDEO },
    { id: makeUuid(602), courseId: c1, title: 'المحاضرة ٢: توصيل المقاومات على التوالي والتوازي', description: 'طرق حساب المقاومة المكافئة وحذف المقاومات في الدوائر المعقدة.', durationMinutes: 51, orderIndex: 2, isFreePreview: false, videoUrl: DEMO_VIDEO },
    { id: makeUuid(603), courseId: c1, title: 'المحاضرة ٣: قانون أوم للدائرة المغلقة وتوزيع الجهد', description: 'تطبيقات قراءة الأميتر والفولتميتر عند تغيير المقاومة المتغيرة.', durationMinutes: 48, orderIndex: 3, isFreePreview: false, videoUrl: DEMO_VIDEO },
    { id: makeUuid(604), courseId: c1, title: 'المحاضرة ٤: قانونا كيرشوف وحل أصعب مسائل كتاب الامتحان', description: 'منهجية سريعة لحل معادلات كيرشوف بدون أخطاء إشارات.', durationMinutes: 55, orderIndex: 4, isFreePreview: false, videoUrl: DEMO_VIDEO },
    { id: makeUuid(605), courseId: c2, title: 'المحاضرة ١: الفيض المغناطيسي والسلك المستقيم (معاينة مجانية)', description: 'مقدمة المغناطيسية وقاعدة أمبير لليد اليمنى وحساب كثافة الفيض.', durationMinutes: 39, orderIndex: 1, isFreePreview: true, videoUrl: DEMO_VIDEO },
    { id: makeUuid(606), courseId: c2, title: 'المحاضرة ٢: الملف الدائري والملف اللولبي ونقاط التعادل', description: 'أفكار جمع وطرح المجالات المغناطيسية وتحديد نقطة التعادل.', durationMinutes: 46, orderIndex: 2, isFreePreview: false, videoUrl: DEMO_VIDEO },
    { id: makeUuid(607), courseId: c2, title: 'المحاضرة ٣: أجهزة القياس (الجلفانومتر — الأميتر — الأوميتر)', description: 'تعديلات الجلفانومتر ومسائل حساسية الأميتر ومعايرة الأوميتر.', durationMinutes: 58, orderIndex: 3, isFreePreview: false, videoUrl: DEMO_VIDEO },
    { id: makeUuid(608), courseId: c3, title: 'المحاضرة ١: قانون فاراداي وقاعدة لنز (معاينة مجانية)', description: 'فهم القوة الدافعة المستحثة وتحديد اتجاه التيار المستحث.', durationMinutes: 44, orderIndex: 1, isFreePreview: true, videoUrl: DEMO_VIDEO },
    { id: makeUuid(609), courseId: c3, title: 'المحاضرة ٢: الحث المتبادل والحث الذاتي لملف', description: 'تطبيقات الحث الذاتي ومصباح الفلورسنت وتجربة المصباح النيون.', durationMinutes: 49, orderIndex: 2, isFreePreview: false, videoUrl: DEMO_VIDEO },
    { id: makeUuid(610), courseId: c3, title: 'المحاضرة ٣: الدينامو والمحول الكهربي', description: 'القيمة الفعالة والمتوسطة خلال ربع ونصف دورة وكفاءة المحول.', durationMinutes: 60, orderIndex: 3, isFreePreview: false, videoUrl: DEMO_VIDEO },
  ];

  const exams: StoredExam[] = [
    {
      id: e1,
      courseId: c1,
      title: 'اختبار شامل على قانون أوم وتوصيل المقاومات',
      description: '٤ أسئلة اختيار من متعدد بمؤقت وتصحيح تلقائي على نظام التابلت.',
      durationMinutes: 15,
      passingScore: 60,
      createdAt: daysAgoIso(6),
    },
    {
      id: e2,
      courseId: c1,
      title: 'امتحان سريع على الدائرة المغلقة وكيرشوف',
      description: 'تدريب مكثف على قراءة الفولتميتر وقانوني كيرشوف.',
      durationMinutes: 12,
      passingScore: 60,
      createdAt: daysAgoIso(2),
    },
  ];

  const questions: StoredQuestion[] = [
    {
      id: makeUuid(701),
      examId: e1,
      questionText: 'عند زيادة طول موصل معدني للضعف مع ثبوت مساحة مقطعه ودرجة حرارته، فإن مقاومته الكهربية (R):',
      options: ['تقل إلى النصف', 'تزداد إلى الضعف', 'تزداد لأربعة أمثالها', 'تظل ثابتة لا تتغير'],
      correctOptionIndex: 1,
      points: 2,
      orderIndex: 1,
    },
    {
      id: makeUuid(702),
      examId: e1,
      questionText: 'وحدة قياس التوصيلية الكهربية لمادة موصل هي:',
      options: ['أوم⁻¹ . متر⁻¹', 'أوم . متر', 'فولت . أمبير', 'كولوم / ثانية'],
      correctOptionIndex: 0,
      points: 2,
      orderIndex: 2,
    },
    {
      id: makeUuid(703),
      examId: e1,
      questionText: 'ثلاث مقاومات متماثلة قيمة كل منها 6 أوم متصلة على التوازي، تكون المقاومة المكافئة:',
      options: ['18 أوم', '3 أوم', '2 أوم', '6 أوم'],
      correctOptionIndex: 2,
      points: 2,
      orderIndex: 3,
    },
    {
      id: makeUuid(704),
      examId: e1,
      questionText: 'إذا سُحب سلك معدني بانتظام حتى زاد طوله للضعف، فإن مقاومته تصبح:',
      options: ['أربعة أمثال قيمتها الأصلية', 'ضعف قيمتها الأصلية', 'نصف قيمتها الأصلية', 'لا تتغير'],
      correctOptionIndex: 0,
      points: 2,
      orderIndex: 4,
    },
    {
      id: makeUuid(705),
      examId: e2,
      questionText: 'القانون الأول لكيرشوف يُعد تطبيقاً لمبدأ حفظ:',
      options: ['الطاقة', 'الشحنة الكهربية', 'كمية التحرك', 'القدرة الكهربية'],
      correctOptionIndex: 1,
      points: 2,
      orderIndex: 1,
    },
    {
      id: makeUuid(706),
      examId: e2,
      questionText: 'عند فتح المفتاح في دائرة كهربية تحتوي على بطارية لها مقاومة داخلية r، فإن قراءة الفولتميتر بين طرفي البطارية تساوي:',
      options: ['القوة الدافعة الكهربية (VB)', 'صفر', 'VB - Ir', 'VB / 2'],
      correctOptionIndex: 0,
      points: 2,
      orderIndex: 2,
    },
    {
      id: makeUuid(707),
      examId: e2,
      questionText: 'القانون الثاني لكيرشوف يُعد تطبيقاً لمبدأ حفظ:',
      options: ['الشحنة', 'الكتلة', 'الطاقة', 'شدة التيار'],
      correctOptionIndex: 2,
      points: 2,
      orderIndex: 3,
    },
    {
      id: makeUuid(708),
      examId: e2,
      questionText: 'بزيادة المقاومة الخارجية في دائرة مغلقة، فإن فرق الجهد بين قطبي البطارية (V = VB - Ir):',
      options: ['يزداد', 'يقل', 'ينعدم', 'يبقى ثابتاً'],
      correctOptionIndex: 0,
      points: 2,
      orderIndex: 4,
    },
  ];

  const attempts: StoredAttempt[] = [
    {
      id: makeUuid(801),
      examId: e1,
      studentId: student1Id,
      answers: { [makeUuid(701)]: 1, [makeUuid(702)]: 0, [makeUuid(703)]: 2, [makeUuid(704)]: 0 },
      score: 8,
      maxScore: 8,
      percentage: 100,
      passed: true,
      submittedAt: daysAgoIso(4),
    },
    {
      id: makeUuid(802),
      examId: e1,
      studentId: student2Id,
      answers: {},
      score: 6,
      maxScore: 8,
      percentage: 75,
      passed: true,
      submittedAt: daysAgoIso(3),
    },
    {
      id: makeUuid(803),
      examId: e1,
      studentId: student3Id,
      answers: {},
      score: 4,
      maxScore: 8,
      percentage: 50,
      passed: false,
      submittedAt: daysAgoIso(2),
    },
  ];

  const codes: StoredCode[] = [
    { id: makeUuid(901), code: 'PHY-2026-A101', courseId: c2, batchLabel: 'دفعة سنتر المعادي', status: 'unused', redeemedByStudentId: null, redeemedAt: null, createdAt: daysAgoIso(5) },
    { id: makeUuid(902), code: 'PHY-2026-A102', courseId: c2, batchLabel: 'دفعة سنتر المعادي', status: 'unused', redeemedByStudentId: null, redeemedAt: null, createdAt: daysAgoIso(5) },
    { id: makeUuid(903), code: 'PHY-2026-A103', courseId: c2, batchLabel: 'دفعة سنتر المعادي', status: 'unused', redeemedByStudentId: null, redeemedAt: null, createdAt: daysAgoIso(5) },
    { id: makeUuid(904), code: 'PHY-2026-B201', courseId: c3, batchLabel: 'دفعة مكتبة النور', status: 'unused', redeemedByStudentId: null, redeemedAt: null, createdAt: daysAgoIso(3) },
    { id: makeUuid(905), code: 'PHY-2026-B202', courseId: c3, batchLabel: 'دفعة مكتبة النور', status: 'unused', redeemedByStudentId: null, redeemedAt: null, createdAt: daysAgoIso(3) },
    { id: makeUuid(906), code: 'PHY-2026-U001', courseId: c1, batchLabel: 'دفعة الافتتاح', status: 'used', redeemedByStudentId: student1Id, redeemedAt: daysAgoIso(10), createdAt: daysAgoIso(12) },
    { id: makeUuid(907), code: 'PHY-2026-U002', courseId: c2, batchLabel: 'دفعة سنتر المعادي', status: 'used', redeemedByStudentId: student2Id, redeemedAt: daysAgoIso(4), createdAt: daysAgoIso(6) },
  ];

  const enrollments: StoredEnrollment[] = [
    { id: makeUuid(1001), studentId: student1Id, courseId: c1, source: 'activation_code', status: 'active', enrolledAt: daysAgoIso(10) },
    { id: makeUuid(1002), studentId: student2Id, courseId: c1, source: 'vodafone_cash', status: 'active', enrolledAt: daysAgoIso(9) },
    { id: makeUuid(1003), studentId: student2Id, courseId: c2, source: 'activation_code', status: 'active', enrolledAt: daysAgoIso(4) },
    { id: makeUuid(1004), studentId: student3Id, courseId: c1, source: 'fawry', status: 'active', enrolledAt: daysAgoIso(7) },
    { id: makeUuid(1005), studentId: student4Id, courseId: c1, source: 'card', status: 'active', enrolledAt: daysAgoIso(5) },
    { id: makeUuid(1006), studentId: student5Id, courseId: c1, source: 'vodafone_cash', status: 'active', enrolledAt: daysAgoIso(1) },
  ];

  const payments: StoredPayment[] = [
    { id: makeUuid(1101), studentId: student1Id, courseId: c1, amountEgp: 220, method: 'activation_code', reference: 'PHY-2026-U001', status: 'paid', paidAt: daysAgoIso(10) },
    { id: makeUuid(1102), studentId: student2Id, courseId: c1, amountEgp: 220, method: 'vodafone_cash', reference: 'VFC-482190', status: 'paid', paidAt: daysAgoIso(9) },
    { id: makeUuid(1103), studentId: student3Id, courseId: c1, amountEgp: 220, method: 'fawry', reference: 'FWR-791032', status: 'paid', paidAt: daysAgoIso(7) },
    { id: makeUuid(1104), studentId: student4Id, courseId: c1, amountEgp: 220, method: 'card', reference: 'CRD-318842', status: 'paid', paidAt: daysAgoIso(5) },
    { id: makeUuid(1105), studentId: student2Id, courseId: c2, amountEgp: 250, method: 'activation_code', reference: 'PHY-2026-U002', status: 'paid', paidAt: daysAgoIso(4) },
    { id: makeUuid(1106), studentId: student5Id, courseId: c1, amountEgp: 220, method: 'vodafone_cash', reference: 'VFC-912044', status: 'paid', paidAt: daysAgoIso(1) },
    { id: makeUuid(1107), studentId: student4Id, courseId: c2, amountEgp: 250, method: 'fawry', reference: 'FWR-662011', status: 'paid', paidAt: daysAgoIso(0) },
  ];

  const sessions: StoredSession[] = [
    { id: s1, title: 'حصة مراجعة قانون أوم للدائرة المغلقة', grade: 'الصف الثالث الثانوي', sessionDate: daysAgoDate(0), location: 'سنتر المعادي — القاعة الكبرى', createdAt: daysAgoIso(0) },
    { id: s2, title: 'حصة حل مسائل كيرشوف المتقدمة', grade: 'الصف الثالث الثانوي', sessionDate: daysAgoDate(3), location: 'سنتر المعادي — القاعة الكبرى', createdAt: daysAgoIso(3) },
    { id: s3, title: 'حصة توصيل المقاومات على التوالي والتوازي', grade: 'الصف الثالث الثانوي', sessionDate: daysAgoDate(7), location: 'سنتر مدينة نصر — قاعة ٢', createdAt: daysAgoIso(7) },
  ];

  const attendance: StoredAttendanceRecord[] = [
    { id: makeUuid(1201), sessionId: s1, studentId: student1Id, status: 'present', method: 'qr', scannedAt: daysAgoIso(0) },
    { id: makeUuid(1202), sessionId: s1, studentId: student2Id, status: 'present', method: 'qr', scannedAt: daysAgoIso(0) },
    { id: makeUuid(1203), sessionId: s1, studentId: student3Id, status: 'late', method: 'manual', scannedAt: daysAgoIso(0) },
    { id: makeUuid(1204), sessionId: s1, studentId: student4Id, status: 'present', method: 'qr', scannedAt: daysAgoIso(0) },
    { id: makeUuid(1205), sessionId: s2, studentId: student1Id, status: 'present', method: 'qr', scannedAt: daysAgoIso(3) },
    { id: makeUuid(1206), sessionId: s2, studentId: student2Id, status: 'present', method: 'qr', scannedAt: daysAgoIso(3) },
    { id: makeUuid(1207), sessionId: s2, studentId: student3Id, status: 'absent', method: 'manual', scannedAt: daysAgoIso(3) },
    { id: makeUuid(1208), sessionId: s3, studentId: student1Id, status: 'late', method: 'qr', scannedAt: daysAgoIso(7) },
    { id: makeUuid(1209), sessionId: s3, studentId: student2Id, status: 'present', method: 'qr', scannedAt: daysAgoIso(7) },
  ];

  return {
    tenant,
    users,
    courses,
    lessons,
    exams,
    questions,
    attempts,
    codes,
    enrollments,
    payments,
    sessions,
    attendance,
  };
}

function loadDb(): BetaDb {
  if (typeof window === 'undefined') return buildSeedDb();
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BetaDb;
      if (parsed && parsed.tenant && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {
    // fallback to fresh seed
  }
  const fresh = buildSeedDb();
  saveDb(fresh);
  return fresh;
}

function saveDb(db: BetaDb): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

export function resetBetaStore(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORE_KEY);
  saveDb(buildSeedDb());
}

function tokenForUser(user: AuthUserDTO): string {
  return `beta.${user.role}.${user.id}`;
}

function userFromToken(db: BetaDb, token: string | null): AuthUserDTO | null {
  if (!token || !token.startsWith('beta.')) return null;
  const parts = token.split('.');
  const userId = parts[2];
  return db.users.find((u) => u.id === userId) ?? null;
}

function randomSeg(len = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export class BetaHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function handleBetaApiRequest<T>(
  path: string,
  options: RequestInit = {},
  token: string | null,
): Promise<T> {
  const db = loadDb();
  const method = (options.method ?? 'GET').toUpperCase();
  const url = new URL(path, 'https://beta.local');
  const pathname = url.pathname;
  let body: Record<string, unknown> = {};
  if (typeof options.body === 'string' && options.body.trim()) {
    try {
      body = JSON.parse(options.body) as Record<string, unknown>;
    } catch {
      throw new BetaHttpError('تنسيق البيانات المرسلة غير صالح', 400);
    }
  }

  // AUTH
  if (pathname === '/api/auth/demo-login' && method === 'POST') {
    const role = (body.role as UserRole) ?? 'student';
    const user = db.users.find((u) => u.role === role);
    if (!user) throw new BetaHttpError('الحساب التجريبي غير موجود', 404);
    const payload: AuthSessionResponse = {
      token: tokenForUser(user),
      user,
      tenant: db.tenant,
    };
    return payload as T;
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const phone = String(body.phone ?? '').trim();
    const password = String(body.password ?? '');
    const user = db.users.find((u) => u.phone === phone);
    if (!user || password !== 'Demo@1234') {
      throw new BetaHttpError('رقم الهاتف أو كلمة المرور غير صحيحة (كلمة مرور التجربة: Demo@1234)', 401);
    }
    const payload: AuthSessionResponse = {
      token: tokenForUser(user),
      user,
      tenant: db.tenant,
    };
    return payload as T;
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    return { ok: true } as T;
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = userFromToken(db, token);
    if (!user) throw new BetaHttpError('يرجى تسجيل الدخول أولاً', 401);
    return { user, tenant: db.tenant } as T;
  }

  // PUBLIC TENANT STOREFRONT
  const publicMatch = /^\/api\/public\/tenants\/([^/]+)$/.exec(pathname);
  if (publicMatch && method === 'GET') {
    const slug = decodeURIComponent(publicMatch[1]);
    if (slug !== db.tenant.slug) {
      throw new BetaHttpError('صفحة المدرس غير موجودة', 404);
    }
    const authed = userFromToken(db, token);
    const enrolledIds = new Set(
      authed
        ? db.enrollments
            .filter((e) => e.studentId === authed.id && e.status === 'active')
            .map((e) => e.courseId)
        : [],
    );
    const courses: CourseSummaryDTO[] = db.courses
      .filter((c) => c.published)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        grade: c.grade,
        priceEgp: c.priceEgp,
        thumbnailUrl: c.thumbnailUrl,
        lessonsCount: db.lessons.filter((l) => l.courseId === c.id).length,
        examsCount: db.exams.filter((e) => e.courseId === c.id).length,
        enrolled: enrolledIds.has(c.id),
      }));
    return { tenant: db.tenant, courses } as T;
  }

  const currentUser = userFromToken(db, token);
  if (!currentUser) {
    throw new BetaHttpError('يرجى تسجيل الدخول أولاً', 401);
  }

  // STUDENT ROUTES
  if (pathname === '/api/student/dashboard' && method === 'GET') {
    if (currentUser.role !== 'student') throw new BetaHttpError('غير مصرح', 403);
    const enrolledIds = new Set(
      db.enrollments
        .filter((e) => e.studentId === currentUser.id && e.status === 'active')
        .map((e) => e.courseId),
    );
    const courses: CourseSummaryDTO[] = db.courses
      .filter((c) => c.published)
      .map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        grade: c.grade,
        priceEgp: c.priceEgp,
        thumbnailUrl: c.thumbnailUrl,
        lessonsCount: db.lessons.filter((l) => l.courseId === c.id).length,
        examsCount: db.exams.filter((e) => e.courseId === c.id).length,
        enrolled: enrolledIds.has(c.id),
      }));
    const exams: ExamSummaryDTO[] = db.exams
      .filter((e) => enrolledIds.has(e.courseId))
      .map((e) => {
        const latest = db.attempts
          .filter((a) => a.examId === e.id && a.studentId === currentUser.id)
          .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
        return {
          id: e.id,
          courseId: e.courseId,
          courseTitle: db.courses.find((c) => c.id === e.courseId)?.title ?? '',
          title: e.title,
          description: e.description,
          durationMinutes: e.durationMinutes,
          passingScore: e.passingScore,
          questionsCount: db.questions.filter((q) => q.examId === e.id).length,
          latestAttempt: latest
            ? {
                id: latest.id,
                score: latest.score,
                maxScore: latest.maxScore,
                percentage: latest.percentage,
                passed: latest.passed,
                submittedAt: latest.submittedAt,
              }
            : null,
        };
      });

    const stAtt = db.attendance
      .filter((r) => r.studentId === currentUser.id)
      .sort((a, b) => b.scannedAt.localeCompare(a.scannedAt));
    const present = stAtt.filter((r) => r.status === 'present').length;
    const late = stAtt.filter((r) => r.status === 'late').length;
    const absent = stAtt.filter((r) => r.status === 'absent').length;
    const total = stAtt.length;
    const ratePct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;

    return {
      student: currentUser,
      tenant: db.tenant,
      courses,
      exams,
      attendanceSummary: { present, late, absent, total, ratePct },
      recentAttendance: stAtt.slice(0, 6).map((r) => {
        const s = db.sessions.find((x) => x.id === r.sessionId);
        return {
          id: r.id,
          sessionTitle: s?.title ?? 'حصة حضور',
          sessionDate: s?.sessionDate ?? '',
          location: s?.location ?? '',
          status: r.status,
          method: r.method,
          scannedAt: r.scannedAt,
        };
      }),
    } as T;
  }

  const courseMatch = /^\/api\/student\/courses\/([^/]+)$/.exec(pathname);
  if (courseMatch && method === 'GET') {
    if (currentUser.role !== 'student') throw new BetaHttpError('غير مصرح', 403);
    const courseId = decodeURIComponent(courseMatch[1]);
    if (!isValidUuid(courseId)) throw new BetaHttpError('معرف الكورس غير صالح', 400);
    const course = db.courses.find((c) => c.id === courseId && c.published);
    if (!course) throw new BetaHttpError('الكورس غير موجود', 404);
    const enrolled = db.enrollments.some(
      (e) => e.studentId === currentUser.id && e.courseId === course.id && e.status === 'active',
    );
    const lessons: LessonDTO[] = db.lessons
      .filter((l) => l.courseId === course.id)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((l) => {
        const unlocked = enrolled || l.isFreePreview;
        return {
          id: l.id,
          courseId: l.courseId,
          title: l.title,
          description: l.description,
          durationMinutes: l.durationMinutes,
          orderIndex: l.orderIndex,
          isFreePreview: l.isFreePreview,
          locked: !unlocked,
          videoUrl: unlocked ? l.videoUrl : null,
          watermark: unlocked
            ? {
                text: `${currentUser.name} • ${currentUser.phone}`,
                subtext: `FixFlow DRM • ${currentUser.studentCode ?? 'STU'}`,
                studentCode: currentUser.studentCode ?? 'STU',
              }
            : null,
        };
      });
    const exams: ExamSummaryDTO[] = db.exams
      .filter((e) => e.courseId === course.id)
      .map((e) => {
        const latest = db.attempts
          .filter((a) => a.examId === e.id && a.studentId === currentUser.id)
          .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
        return {
          id: e.id,
          courseId: e.courseId,
          courseTitle: course.title,
          title: e.title,
          description: e.description,
          durationMinutes: e.durationMinutes,
          passingScore: e.passingScore,
          questionsCount: db.questions.filter((q) => q.examId === e.id).length,
          latestAttempt: latest
            ? {
                id: latest.id,
                score: latest.score,
                maxScore: latest.maxScore,
                percentage: latest.percentage,
                passed: latest.passed,
                submittedAt: latest.submittedAt,
              }
            : null,
        };
      });
    return {
      course: {
        id: course.id,
        title: course.title,
        description: course.description,
        grade: course.grade,
        priceEgp: course.priceEgp,
        thumbnailUrl: course.thumbnailUrl,
        lessonsCount: lessons.length,
        examsCount: exams.length,
        enrolled,
      },
      lessons,
      exams,
    } as T;
  }

  if (pathname === '/api/student/redeem-code' && method === 'POST') {
    if (currentUser.role !== 'student') throw new BetaHttpError('غير مصرح', 403);
    const parsed = redeemCodeSchema.safeParse(body);
    if (!parsed.success) throw new BetaHttpError(parsed.error.issues[0]?.message ?? 'كود غير صالح', 400);
    const codeRow = db.codes.find((c) => c.code === parsed.data.code);
    if (!codeRow) throw new BetaHttpError('كود التفعيل غير صحيح أو لا يتبع هذه المنصة', 404);
    if (codeRow.status !== 'unused') throw new BetaHttpError('تم استخدام هذا الكود مسبقاً', 409);
    const already = db.enrollments.find(
      (e) => e.studentId === currentUser.id && e.courseId === codeRow.courseId && e.status === 'active',
    );
    if (already) throw new BetaHttpError('أنت مشترك بالفعل في هذا الكورس', 409);
    const course = db.courses.find((c) => c.id === codeRow.courseId && c.published);
    if (!course) throw new BetaHttpError('الكورس المرتبط بالكود غير موجود', 404);

    codeRow.status = 'used';
    codeRow.redeemedByStudentId = currentUser.id;
    codeRow.redeemedAt = new Date().toISOString();

    const enrollment: StoredEnrollment = {
      id: randomUuid(),
      studentId: currentUser.id,
      courseId: course.id,
      source: 'activation_code',
      status: 'active',
      enrolledAt: new Date().toISOString(),
    };
    db.enrollments.push(enrollment);
    db.payments.unshift({
      id: randomUuid(),
      studentId: currentUser.id,
      courseId: course.id,
      amountEgp: course.priceEgp,
      method: 'activation_code',
      reference: codeRow.code,
      status: 'paid',
      paidAt: new Date().toISOString(),
    });
    saveDb(db);
    return {
      message: `تم تفعيل كورس "${course.title}" بنجاح!`,
      enrollment,
      course: { id: course.id, title: course.title, priceEgp: course.priceEgp },
    } as T;
  }

  if (pathname === '/api/student/payments/mock' && method === 'POST') {
    if (currentUser.role !== 'student') throw new BetaHttpError('غير مصرح', 403);
    const parsed = mockPaymentSchema.safeParse(body);
    if (!parsed.success) throw new BetaHttpError(parsed.error.issues[0]?.message ?? 'بيانات الدفع غير صالحة', 400);
    const { courseId, method: payMethod } = parsed.data;
    const course = db.courses.find((c) => c.id === courseId && c.published);
    if (!course) throw new BetaHttpError('الكورس غير موجود', 404);
    const already = db.enrollments.find(
      (e) => e.studentId === currentUser.id && e.courseId === course.id && e.status === 'active',
    );
    if (already) throw new BetaHttpError('أنت مشترك بالفعل في هذا الكورس', 409);

    const prefix = payMethod === 'vodafone_cash' ? 'VFC' : payMethod === 'fawry' ? 'FWR' : 'CRD';
    const payment: StoredPayment = {
      id: randomUuid(),
      studentId: currentUser.id,
      courseId: course.id,
      amountEgp: course.priceEgp,
      method: payMethod as OnlinePaymentMethod,
      reference: `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`,
      status: 'paid',
      paidAt: new Date().toISOString(),
    };
    const enrollment: StoredEnrollment = {
      id: randomUuid(),
      studentId: currentUser.id,
      courseId: course.id,
      source: 'payment',
      status: 'active',
      enrolledAt: new Date().toISOString(),
    };
    db.payments.unshift(payment);
    db.enrollments.push(enrollment);
    saveDb(db);
    return {
      message: `تم الدفع وتفعيل كورس "${course.title}" بنجاح!`,
      payment,
      enrollment,
      course: { id: course.id, title: course.title, priceEgp: course.priceEgp },
    } as T;
  }

  const examGetMatch = /^\/api\/student\/exams\/([^/]+)$/.exec(pathname);
  if (examGetMatch && method === 'GET') {
    if (currentUser.role !== 'student') throw new BetaHttpError('غير مصرح', 403);
    const examId = decodeURIComponent(examGetMatch[1]);
    if (!isValidUuid(examId)) throw new BetaHttpError('معرف الامتحان غير صالح', 400);
    const exam = db.exams.find((e) => e.id === examId);
    if (!exam) throw new BetaHttpError('الامتحان غير موجود', 404);
    const enrolled = db.enrollments.some(
      (e) => e.studentId === currentUser.id && e.courseId === exam.courseId && e.status === 'active',
    );
    if (!enrolled) throw new BetaHttpError('يجب تفعيل الكورس أولاً لدخول هذا الامتحان', 403);
    const questions: ExamQuestionClientDTO[] = db.questions
      .filter((q) => q.examId === exam.id)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((q) => ({
        id: q.id,
        questionText: q.questionText,
        options: q.options,
        points: q.points,
        orderIndex: q.orderIndex,
      }));
    return { exam, questions, latestAttempt: null } as T;
  }

  const examSubMatch = /^\/api\/student\/exams\/([^/]+)\/submit$/.exec(pathname);
  if (examSubMatch && method === 'POST') {
    if (currentUser.role !== 'student') throw new BetaHttpError('غير مصرح', 403);
    const examId = decodeURIComponent(examSubMatch[1]);
    if (!isValidUuid(examId)) throw new BetaHttpError('معرف الامتحان غير صالح', 400);
    const parsed = submitExamSchema.safeParse(body);
    if (!parsed.success) throw new BetaHttpError('تنسيق الإجابات غير صالح', 400);
    const exam = db.exams.find((e) => e.id === examId);
    if (!exam) throw new BetaHttpError('الامتحان غير موجود', 404);
    const qs = db.questions.filter((q) => q.examId === exam.id).sort((a, b) => a.orderIndex - b.orderIndex);
    let score = 0;
    let maxScore = 0;
    const breakdown = qs.map((q) => {
      maxScore += q.points;
      const selected = typeof parsed.data.answers[q.id] === 'number' ? parsed.data.answers[q.id] : null;
      const isCorrect = selected === q.correctOptionIndex;
      if (isCorrect) score += q.points;
      return {
        questionId: q.id,
        questionText: q.questionText,
        selectedOptionIndex: selected,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        points: q.points,
      };
    });
    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const passed = percentage >= exam.passingScore;
    const attempt: StoredAttempt = {
      id: randomUuid(),
      examId: exam.id,
      studentId: currentUser.id,
      answers: parsed.data.answers,
      score,
      maxScore,
      percentage,
      passed,
      submittedAt: new Date().toISOString(),
    };
    db.attempts.unshift(attempt);
    saveDb(db);
    const result: ExamSubmissionResultDTO = {
      attemptId: attempt.id,
      examId: exam.id,
      score,
      maxScore,
      percentage,
      passed,
      passingScore: exam.passingScore,
      submittedAt: attempt.submittedAt,
      breakdown,
    };
    return result as T;
  }

  // TEACHER ROUTES
  if (pathname.startsWith('/api/teacher/')) {
    if (currentUser.role !== 'teacher' && currentUser.role !== 'assistant') {
      throw new BetaHttpError('ليس لديك صلاحية للوصول للوحة المدرس', 403);
    }

    if (pathname === '/api/teacher/overview' && method === 'GET') {
      const students = db.users.filter((u) => u.role === 'student');
      const activeEnrolls = db.enrollments.filter((e) => e.status === 'active');
      const totalRevenueEgp = db.payments.reduce((s, p) => s + p.amountEgp, 0);
      const attended = db.attendance.filter((r) => r.status === 'present' || r.status === 'late').length;
      const attendanceRatePct = db.attendance.length > 0 ? Math.round((attended / db.attendance.length) * 100) : 0;
      const unusedCodesCount = db.codes.filter((c) => c.status === 'unused').length;
      const kpis: TeacherKpisDTO = {
        totalStudents: students.length,
        activeEnrollments: activeEnrolls.length,
        totalRevenueEgp,
        attendanceRatePct,
        unusedCodesCount,
      };

      const buckets = new Map<string, RevenueSeriesPointDTO>();
      const today = new Date();
      for (let i = 13; i >= 0; i--) {
        const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
        const iso = d.toISOString().slice(0, 10);
        buckets.set(iso, { label: `${d.getUTCDate()}/${d.getUTCMonth() + 1}`, date: iso, revenueEgp: 0, enrollments: 0 });
      }
      db.payments.forEach((p) => {
        const pt = buckets.get(p.paidAt.slice(0, 10));
        if (pt) {
          pt.revenueEgp += p.amountEgp;
          pt.enrollments += 1;
        }
      });

      const recentPayments: PaymentRecordDTO[] = db.payments.slice(0, 12).map((p) => {
        const st = students.find((s) => s.id === p.studentId);
        const crs = db.courses.find((c) => c.id === p.courseId);
        return {
          id: p.id,
          studentName: st?.name ?? 'طالب',
          studentCode: st?.studentCode ?? null,
          courseTitle: crs?.title ?? 'كورس',
          amountEgp: p.amountEgp,
          method: p.method,
          reference: p.reference,
          status: p.status,
          paidAt: p.paidAt,
        };
      });

      return {
        tenant: db.tenant,
        kpis,
        revenueSeries: Array.from(buckets.values()),
        recentPayments,
        courses: db.courses.map((c) => ({
          id: c.id,
          title: c.title,
          grade: c.grade,
          priceEgp: c.priceEgp,
          enrollmentsCount: activeEnrolls.filter((e) => e.courseId === c.id).length,
        })),
      } as T;
    }

    if (pathname === '/api/teacher/students' && method === 'GET') {
      const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
      const students = db.users
        .filter((u) => u.role === 'student')
        .filter(
          (s) =>
            !search ||
            s.name.toLowerCase().includes(search) ||
            s.phone.toLowerCase().includes(search) ||
            (s.studentCode ?? '').toLowerCase().includes(search),
        )
        .map((s) => {
          const stAttempts = db.attempts.filter((a) => a.studentId === s.id);
          const stAtt = db.attendance.filter((r) => r.studentId === s.id);
          return {
            id: s.id,
            name: s.name,
            phone: s.phone,
            studentCode: s.studentCode,
            grade: s.grade,
            enrollmentsCount: db.enrollments.filter((e) => e.studentId === s.id && e.status === 'active').length,
            avgExamPct:
              stAttempts.length > 0
                ? Math.round(stAttempts.reduce((sum, a) => sum + a.percentage, 0) / stAttempts.length)
                : null,
            attendanceRatePct:
              stAtt.length > 0
                ? Math.round(
                    (stAtt.filter((r) => r.status === 'present' || r.status === 'late').length / stAtt.length) * 100,
                  )
                : null,
            createdAt: daysAgoIso(14),
          };
        });
      return { students } as T;
    }

    if (pathname === '/api/teacher/codes' && method === 'GET') {
      return {
        codes: db.codes.map((c) => {
          const st = c.redeemedByStudentId ? db.users.find((u) => u.id === c.redeemedByStudentId) : null;
          return {
            id: c.id,
            code: c.code,
            courseId: c.courseId,
            courseTitle: db.courses.find((x) => x.id === c.courseId)?.title ?? 'كورس',
            batchLabel: c.batchLabel,
            status: c.status,
            redeemedByName: st ? `${st.name} (${st.studentCode ?? ''})` : null,
            redeemedAt: c.redeemedAt,
            createdAt: c.createdAt,
          };
        }),
      } as T;
    }

    if (pathname === '/api/teacher/codes/batch' && method === 'POST') {
      const parsed = createActivationCodesBatchSchema.safeParse(body);
      if (!parsed.success) throw new BetaHttpError(parsed.error.issues[0]?.message ?? 'بيانات غير صالحة', 400);
      const { courseId, count, batchLabel, prefix } = parsed.data;
      const course = db.courses.find((c) => c.id === courseId);
      if (!course) throw new BetaHttpError('الكورس غير موجود', 404);
      const pfx = (prefix ?? 'PHY').toUpperCase();
      const label = batchLabel ?? `دفعة ${new Date().toISOString().slice(0, 10)}`;
      const created: StoredCode[] = Array.from({ length: count }, () => ({
        id: randomUuid(),
        code: `${pfx}-${randomSeg(4)}-${randomSeg(4)}`,
        courseId: course.id,
        batchLabel: label,
        status: 'unused',
        redeemedByStudentId: null,
        redeemedAt: null,
        createdAt: new Date().toISOString(),
      }));
      db.codes.unshift(...created);
      saveDb(db);
      return {
        codes: created.map((c) => ({
          id: c.id,
          code: c.code,
          courseId: c.courseId,
          courseTitle: course.title,
          batchLabel: c.batchLabel,
          status: c.status,
          redeemedByName: null,
          redeemedAt: null,
          createdAt: c.createdAt,
        })),
      } as T;
    }

    if (pathname === '/api/teacher/exams' && method === 'GET') {
      return {
        exams: db.exams.map((e) => {
          const qs = db.questions.filter((q) => q.examId === e.id);
          const atts = db.attempts.filter((a) => a.examId === e.id);
          return {
            id: e.id,
            courseId: e.courseId,
            courseTitle: db.courses.find((c) => c.id === e.courseId)?.title ?? 'كورس',
            title: e.title,
            description: e.description,
            durationMinutes: e.durationMinutes,
            passingScore: e.passingScore,
            questionsCount: qs.length,
            attemptsCount: atts.length,
            avgPercentage: atts.length ? Math.round(atts.reduce((s, a) => s + a.percentage, 0) / atts.length) : 0,
            passRatePct: atts.length ? Math.round((atts.filter((a) => a.passed).length / atts.length) * 100) : 0,
          };
        }),
        recentAttempts: db.attempts.slice(0, 20).map((a) => {
          const st = db.users.find((u) => u.id === a.studentId);
          return {
            id: a.id,
            examTitle: db.exams.find((e) => e.id === a.examId)?.title ?? 'امتحان',
            studentName: st?.name ?? 'طالب',
            studentCode: st?.studentCode ?? null,
            score: a.score,
            maxScore: a.maxScore,
            percentage: a.percentage,
            passed: a.passed,
            submittedAt: a.submittedAt,
          };
        }),
      } as T;
    }

    if (pathname === '/api/teacher/exams' && method === 'POST') {
      const parsed = createExamSchema.safeParse(body);
      if (!parsed.success) throw new BetaHttpError(parsed.error.issues[0]?.message ?? 'بيانات الامتحان غير صالحة', 400);
      const { courseId, title, description, durationMinutes, passingScore, questions } = parsed.data;
      const course = db.courses.find((c) => c.id === courseId);
      if (!course) throw new BetaHttpError('الكورس غير موجود', 404);
      const exam: StoredExam = {
        id: randomUuid(),
        courseId: course.id,
        title,
        description,
        durationMinutes,
        passingScore,
        createdAt: new Date().toISOString(),
      };
      db.exams.unshift(exam);
      questions.forEach((q, idx) => {
        db.questions.push({
          id: randomUuid(),
          examId: exam.id,
          questionText: q.questionText,
          options: q.options,
          correctOptionIndex: q.correctOptionIndex,
          points: q.points,
          orderIndex: idx + 1,
        });
      });
      saveDb(db);
      return { exam: { ...exam, courseTitle: course.title, questionsCount: questions.length } } as T;
    }

    if (pathname === '/api/teacher/attendance' && method === 'GET') {
      const students = db.users.filter((u) => u.role === 'student');
      return {
        sessions: db.sessions.map((s) => {
          const sRecs = db.attendance.filter((r) => r.sessionId === s.id);
          return {
            id: s.id,
            title: s.title,
            grade: s.grade,
            sessionDate: s.sessionDate,
            location: s.location,
            presentCount: sRecs.filter((r) => r.status === 'present').length,
            lateCount: sRecs.filter((r) => r.status === 'late').length,
            absentCount: sRecs.filter((r) => r.status === 'absent').length,
            totalStudents: students.length,
          };
        }),
        records: db.attendance.map((r) => {
          const st = students.find((u) => u.id === r.studentId);
          return {
            id: r.id,
            sessionId: r.sessionId,
            studentId: r.studentId,
            studentName: st?.name ?? 'طالب',
            studentCode: st?.studentCode ?? null,
            status: r.status,
            method: r.method,
            scannedAt: r.scannedAt,
          };
        }),
      } as T;
    }

    if (pathname === '/api/teacher/attendance/sessions' && method === 'POST') {
      const parsed = createAttendanceSessionSchema.safeParse(body);
      if (!parsed.success) throw new BetaHttpError(parsed.error.issues[0]?.message ?? 'بيانات الحصة غير صالحة', 400);
      const session: StoredSession = {
        id: randomUuid(),
        ...parsed.data,
        createdAt: new Date().toISOString(),
      };
      db.sessions.unshift(session);
      saveDb(db);
      return { session } as T;
    }

    if (pathname === '/api/teacher/attendance/check-in' && method === 'POST') {
      const parsed = attendanceCheckInSchema.safeParse(body);
      if (!parsed.success) throw new BetaHttpError(parsed.error.issues[0]?.message ?? 'بيانات التسجيل غير صالحة', 400);
      const { sessionId, studentCode, method: checkMethod, status } = parsed.data;
      const session = db.sessions.find((s) => s.id === sessionId);
      if (!session) throw new BetaHttpError('حصة الحضور غير موجودة', 404);
      const student = db.users.find((u) => u.role === 'student' && u.studentCode === studentCode);
      if (!student) throw new BetaHttpError(`لم يتم العثور على طالب بالكود ${studentCode}`, 404);

      const existing = db.attendance.find((r) => r.sessionId === session.id && r.studentId === student.id);
      let isUpdate = false;
      let record: StoredAttendanceRecord;
      if (existing) {
        isUpdate = true;
        existing.status = status;
        existing.method = checkMethod;
        existing.scannedAt = new Date().toISOString();
        record = existing;
      } else {
        record = {
          id: randomUuid(),
          sessionId: session.id,
          studentId: student.id,
          status,
          method: checkMethod,
          scannedAt: new Date().toISOString(),
        };
        db.attendance.unshift(record);
      }
      saveDb(db);
      return {
        updated: isUpdate,
        message: isUpdate
          ? `تم تحديث حضور ${student.name} (${student.studentCode}) — مسجّل مسبقاً`
          : `تم تسجيل حضور ${student.name} (${student.studentCode}) بنجاح`,
        record: {
          ...record,
          studentName: student.name,
          studentCode: student.studentCode,
        },
      } as T;
    }
  }

  // PARENT ROUTES
  if (pathname === '/api/parent/dashboard' && method === 'GET') {
    if (currentUser.role !== 'parent') throw new BetaHttpError('غير مصرح', 403);
    const student = db.users.find((u) => u.id === currentUser.linkedStudentId);
    if (!student) throw new BetaHttpError('لا يوجد طالب مرتبط بحساب ولي الأمر', 404);

    const activeCourses = db.enrollments
      .filter((e) => e.studentId === student.id && e.status === 'active')
      .map((e) => {
        const crs = db.courses.find((c) => c.id === e.courseId);
        return {
          id: e.courseId,
          title: crs?.title ?? 'كورس',
          grade: crs?.grade ?? '',
          enrolledAt: e.enrolledAt,
          source: e.source,
        };
      });

    const examAttempts = db.attempts
      .filter((a) => a.studentId === student.id)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .map((a) => {
        const ex = db.exams.find((e) => e.id === a.examId);
        const crs = ex ? db.courses.find((c) => c.id === ex.courseId) : null;
        return {
          id: a.id,
          examTitle: ex?.title ?? 'امتحان',
          courseTitle: crs?.title ?? 'كورس',
          score: a.score,
          maxScore: a.maxScore,
          percentage: a.percentage,
          passed: a.passed,
          submittedAt: a.submittedAt,
        };
      });

    const attendanceHistory = db.attendance
      .filter((r) => r.studentId === student.id)
      .sort((a, b) => b.scannedAt.localeCompare(a.scannedAt))
      .map((r) => {
        const s = db.sessions.find((x) => x.id === r.sessionId);
        return {
          id: r.id,
          sessionTitle: s?.title ?? 'حصة حضور',
          sessionDate: s?.sessionDate ?? '',
          location: s?.location ?? '',
          status: r.status,
          method: r.method,
          scannedAt: r.scannedAt,
        };
      });

    const avgExamPct =
      examAttempts.length > 0
        ? Math.round(examAttempts.reduce((s, a) => s + a.percentage, 0) / examAttempts.length)
        : 0;
    const presentSessions = attendanceHistory.filter((r) => r.status === 'present' || r.status === 'late').length;
    const totalSessions = attendanceHistory.length;
    const attendanceRatePct = totalSessions > 0 ? Math.round((presentSessions / totalSessions) * 100) : 0;

    const latestExam = examAttempts[0];
    const lines = [
      `السلام عليكم ورحمة الله وبركاته 👋`,
      `تقرير متابعة الطالب من منصة *${db.tenant.name} — ${db.tenant.title}*`,
      ``,
      `👤 الطالب: ${student.name} (${student.studentCode})`,
      `📚 الكورسات المفعّلة: ${activeCourses.length}`,
      `📝 متوسط درجات الامتحانات: ${avgExamPct}%`,
      `✅ نسبة الحضور في القاعة: ${attendanceRatePct}%`,
    ];
    if (latestExam) {
      lines.push(`🏆 آخر امتحان: ${latestExam.examTitle} (${latestExam.score}/${latestExam.maxScore} — ${latestExam.percentage}%)`);
    }
    lines.push(``, `تم إرسال التقرير تلقائياً عبر منصة FixFlow Tech.`);
    const text = lines.join('\n');

    const payload: ParentDashboardDTO = {
      parent: currentUser,
      tenant: db.tenant,
      student: {
        id: student.id,
        name: student.name,
        phone: student.phone,
        studentCode: student.studentCode,
        grade: student.grade,
      },
      kpis: {
        activeCoursesCount: activeCourses.length,
        avgExamPct,
        attendanceRatePct,
        presentSessions,
        totalSessions,
      },
      activeCourses,
      examAttempts,
      attendanceHistory,
      whatsappReportText: text,
      whatsappReportUrl: `https://wa.me/?text=${encodeURIComponent(text)}`,
    };
    return payload as T;
  }

  throw new BetaHttpError('المسار المطلوب غير موجود', 404);
}
