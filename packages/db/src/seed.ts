import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { createDatabase, type DatabaseInstance } from './client.js';
import { initDatabaseSchema } from './init.js';
import {
  tenants,
  users,
  courses,
  lessons,
  enrollments,
  activationCodes,
  payments,
  exams,
  examQuestions,
  examAttempts,
  attendanceSessions,
  attendanceRecords,
} from './schema.js';

const SAMPLE_VIDEO_URL =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

const EXTRA_STUDENTS = [
  { name: 'مريم أحمد حسن', phone: '01011111112', code: 'STU-1002' },
  { name: 'عمر خالد محمود', phone: '01011111113', code: 'STU-1003' },
  { name: 'سلمى محمود سعيد', phone: '01011111114', code: 'STU-1004' },
  { name: 'زياد حسام الدين', phone: '01011111115', code: 'STU-1005' },
  { name: 'نورهان طارق نبيل', phone: '01011111116', code: 'STU-1006' },
  { name: 'عبد الرحمن وليد', phone: '01011111117', code: 'STU-1007' },
  { name: 'هنا إيهاب فؤاد', phone: '01011111118', code: 'STU-1008' },
  { name: 'مازن شريف عادل', phone: '01011111119', code: 'STU-1009' },
  { name: 'ملك سامح فتحي', phone: '01011111120', code: 'STU-1010' },
  { name: 'أدهم مصطفى كمال', phone: '01011111121', code: 'STU-1011' },
  { name: 'جنى كريم إبراهيم', phone: '01011111122', code: 'STU-1012' },
  { name: 'بلال أشرف زكي', phone: '01011111123', code: 'STU-1013' },
  { name: 'روان ياسر منصور', phone: '01011111124', code: 'STU-1014' },
  { name: 'سيف الدين عماد', phone: '01011111125', code: 'STU-1015' },
  { name: 'حبيبة تامر شوقي', phone: '01011111126', code: 'STU-1016' },
];

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function isoDateDaysAgo(days: number): string {
  return daysAgo(days).toISOString().slice(0, 10);
}

export async function seedDemoTenant(db: DatabaseInstance): Promise<void> {
  await initDatabaseSchema(db);

  // Idempotent reset for demo tenant 'ahmed-samir'
  const existing = await db
    .select()
    .from(tenants)
    .where(eq(tenants.slug, 'ahmed-samir'))
    .limit(1);

  if (existing.length > 0) {
    await db.delete(tenants).where(eq(tenants.id, existing[0].id));
  }

  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  // 1. Tenant
  const [tenant] = await db
    .insert(tenants)
    .values({
      slug: 'ahmed-samir',
      name: 'أ. أحمد سمير',
      title: 'فيزياء ثانوية عامة',
      bio: 'خبرة أكثر من 14 عاماً في تدريس الفيزياء للثانوية العامة بأسلوب مبسّط يعتمد على الفهم العميق، وحل أفكار الامتحانات الحديثة، والمتابعة الدورية مع ولي الأمر.',
      phone: '01000000001',
      whatsapp: '201000000001',
      brandColor: '#22D3EE',
      accentColor: '#3B82F6',
      logoText: 'أس',
      statsStudentsCount: 2450,
    })
    .returning();

  // 2. Teacher & Assistant
  await db.insert(users).values([
    {
      tenantId: tenant.id,
      role: 'teacher',
      name: 'أ. أحمد سمير',
      phone: '01000000001',
      passwordHash,
      grade: 'مدرس فيزياء أول',
    },
    {
      tenantId: tenant.id,
      role: 'assistant',
      name: 'أ. كريم طارق',
      phone: '01000000002',
      passwordHash,
      grade: 'مساعد تعليمي',
    },
  ]);

  // 3. Demo Student + 15 Students
  const [youssef] = await db
    .insert(users)
    .values({
      tenantId: tenant.id,
      role: 'student',
      name: 'يوسف محمد',
      phone: '01011111111',
      passwordHash,
      studentCode: 'STU-1001',
      grade: 'الصف الثالث الثانوي',
    })
    .returning();

  const extraStudentsInserted = await db
    .insert(users)
    .values(
      EXTRA_STUDENTS.map((s) => ({
        tenantId: tenant.id,
        role: 'student',
        name: s.name,
        phone: s.phone,
        passwordHash,
        studentCode: s.code,
        grade: 'الصف الثالث الثانوي',
      })),
    )
    .returning();

  const allStudents = [youssef, ...extraStudentsInserted];

  // 4. Parent linked to Youssef
  await db.insert(users).values({
    tenantId: tenant.id,
    role: 'parent',
    name: 'م. محمد علي',
    phone: '01022222222',
    passwordHash,
    linkedStudentId: youssef.id,
  });

  // 5. Three Physics Courses
  const [course1, course2, course3] = await db
    .insert(courses)
    .values([
      {
        tenantId: tenant.id,
        title: 'الفصل الأول: التيار الكهربي وقانون أوم وكيرشوف',
        description:
          'شرح تفصيلي لشدة التيار وفرق الجهد والمقاومة الكهربية، وتوصيل المقاومات توالي وتوازي، وقانون أوم للدائرة المغلقة، وتطبيقات كيرشوف مع حل 120 مسألة.',
        grade: 'الصف الثالث الثانوي',
        priceEgp: 350,
        orderIndex: 1,
      },
      {
        tenantId: tenant.id,
        title: 'الفصل الثاني: التأثير المغناطيسي للتيار الكهربي',
        description:
          'الفيض المغناطيسي للسلك والملف الدائري واللولبي، والقوة المغناطيسية وعزم الازدواج، وأجهزة القياس الكهربي (الجلفانومتر والأميتر والفولتميتر والأوميتر).',
        grade: 'الصف الثالث الثانوي',
        priceEgp: 400,
        orderIndex: 2,
      },
      {
        tenantId: tenant.id,
        title: 'الفصل الثالث: الحث الكهرومغناطيسي والمحول الكهربي',
        description:
          'قانون فاراداي وقاعدة لينز، الحث المتبادل والذاتي، الدينامو والمحول والمحرك الكهربي مع تدريبات مكثفة على أسئلة النظام الجديد.',
        grade: 'الصف الثالث الثانوي',
        priceEgp: 450,
        orderIndex: 3,
      },
    ])
    .returning();

  // 6. Lessons (4 + 4 + 3 = 11 lessons)
  await db.insert(lessons).values([
    // Course 1
    {
      tenantId: tenant.id,
      courseId: course1.id,
      title: 'الحصة 1: شدة التيار وفرق الجهد والمقاومة الكهربية',
      description: 'مراجعة الأساسيات وبداية منهج الكهربية وفهم العلاقة بين المقاومة النوعية والتوصيلية.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 48,
      orderIndex: 1,
      isFreePreview: true,
    },
    {
      tenantId: tenant.id,
      courseId: course1.id,
      title: 'الحصة 2: توصيل المقاومات وطريقة النقاط',
      description: 'إتقان حساب المقاومة المكافئة في الدوائر المركبة باستخدام طريقة النقاط والتماثل.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 55,
      orderIndex: 2,
    },
    {
      tenantId: tenant.id,
      courseId: course1.id,
      title: 'الحصة 3: قانون أوم للدائرة المغلقة وقراءة الأجهزة',
      description: 'حساب قراءة الأميتر والفولتميتر وتغير الإضاءة عند فتح وغلق المفاتيح.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 52,
      orderIndex: 3,
    },
    {
      tenantId: tenant.id,
      courseId: course1.id,
      title: 'الحصة 4: قانونا كيرشوف وحل الدوائر المعقدة',
      description: 'تطبيق القانون الأول والثاني لكيرشوف بأسرع طريقة للحل بدون أخطاء إشارات.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 60,
      orderIndex: 4,
    },
    // Course 2
    {
      tenantId: tenant.id,
      courseId: course2.id,
      title: 'الحصة 1: الفيض المغناطيسي والسلك المستقيم',
      description: 'قاعدة أمبير لليد اليمنى وحساب نقطة التعادل بين سلكين متوازيين.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 46,
      orderIndex: 1,
      isFreePreview: true,
    },
    {
      tenantId: tenant.id,
      courseId: course2.id,
      title: 'الحصة 2: الملف الدائري والملف اللولبي',
      description: 'إعادة تشكيل الملفات وحساب محصلة كثافة الفيض في المحاور المتعامدة.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 50,
      orderIndex: 2,
    },
    {
      tenantId: tenant.id,
      courseId: course2.id,
      title: 'الحصة 3: القوة المغناطيسية وعزم الازدواج',
      description: 'قاعدة فلمنج لليد اليسرى وحساب القوة المتبادلة بين الأسلاك.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 44,
      orderIndex: 3,
    },
    {
      tenantId: tenant.id,
      courseId: course2.id,
      title: 'الحصة 4: أجهزة القياس (الأميتر والفولتميتر والأوميتر)',
      description: 'تعديل الجلفانومتر وحل مسائل تدريج الأوميتر والمقاومة المجهولة.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 58,
      orderIndex: 4,
    },
    // Course 3
    {
      tenantId: tenant.id,
      courseId: course3.id,
      title: 'الحصة 1: قانون فاراداي وقاعدة لينز',
      description: 'تحديد اتجاه التيار المستحث وحساب القوة الدافعة الكهربية المستحثة.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 49,
      orderIndex: 1,
      isFreePreview: true,
    },
    {
      tenantId: tenant.id,
      courseId: course3.id,
      title: 'الحصة 2: الحث المتبادل والحث الذاتي',
      description: 'تطبيقات التيارات الدوامية وحساب معامل الحث الذاتي والمتبادل.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 53,
      orderIndex: 2,
    },
    {
      tenantId: tenant.id,
      courseId: course3.id,
      title: 'الحصة 3: الدينامو والمحول الكهربي',
      description: 'القيمة الفعالة والمتوسطة للتيار المتردد وكفاءة المحول ونقل الطاقة.',
      videoUrl: SAMPLE_VIDEO_URL,
      durationMinutes: 62,
      orderIndex: 3,
    },
  ]);

  // 7. Enrollments & Payments across last 3 weeks
  // Youssef is enrolled ONLY in course 1 so he can demo unlocking course 2 (activation code) & course 3 (online payment)!
  const enrollmentRows: Array<{
    tenantId: string;
    studentId: string;
    courseId: string;
    source: string;
    status: string;
    enrolledAt: Date;
  }> = [];

  const paymentRows: Array<{
    tenantId: string;
    studentId: string;
    courseId: string;
    amountEgp: number;
    method: string;
    reference: string;
    status: string;
    paidAt: Date;
  }> = [];

  // Youssef enrolled in course 1 via Vodafone Cash 18 days ago
  enrollmentRows.push({
    tenantId: tenant.id,
    studentId: youssef.id,
    courseId: course1.id,
    source: 'payment',
    status: 'active',
    enrolledAt: daysAgo(18),
  });
  paymentRows.push({
    tenantId: tenant.id,
    studentId: youssef.id,
    courseId: course1.id,
    amountEgp: course1.priceEgp,
    method: 'vodafone_cash',
    reference: 'VFC-882410',
    status: 'paid',
    paidAt: daysAgo(18),
  });

  const methods = ['vodafone_cash', 'fawry', 'card', 'activation_code'] as const;

  extraStudentsInserted.forEach((student, idx) => {
    const dayOffset1 = 20 - (idx % 18);
    const method1 = idx < 5 ? 'activation_code' : methods[idx % 3];
    enrollmentRows.push({
      tenantId: tenant.id,
      studentId: student.id,
      courseId: course1.id,
      source: method1 === 'activation_code' ? 'activation_code' : 'payment',
      status: 'active',
      enrolledAt: daysAgo(dayOffset1),
    });
    paymentRows.push({
      tenantId: tenant.id,
      studentId: student.id,
      courseId: course1.id,
      amountEgp: course1.priceEgp,
      method: method1,
      reference:
        method1 === 'activation_code'
          ? `PHY-USED-00${idx + 1}`
          : `${method1 === 'vodafone_cash' ? 'VFC' : method1 === 'fawry' ? 'FWR' : 'CRD'}-${710000 + idx}`,
      status: 'paid',
      paidAt: daysAgo(dayOffset1),
    });

    // Half of the students also bought Course 2
    if (idx % 2 === 0) {
      const dayOffset2 = Math.max(1, 12 - (idx % 10));
      const method2 = methods[(idx + 1) % 3];
      enrollmentRows.push({
        tenantId: tenant.id,
        studentId: student.id,
        courseId: course2.id,
        source: 'payment',
        status: 'active',
        enrolledAt: daysAgo(dayOffset2),
      });
      paymentRows.push({
        tenantId: tenant.id,
        studentId: student.id,
        courseId: course2.id,
        amountEgp: course2.priceEgp,
        method: method2,
        reference: `${method2 === 'vodafone_cash' ? 'VFC' : method2 === 'fawry' ? 'FWR' : 'CRD'}-${820000 + idx}`,
        status: 'paid',
        paidAt: daysAgo(dayOffset2),
      });
    }

    // Some students also bought Course 3 recently
    if (idx % 3 === 0) {
      const dayOffset3 = Math.max(0, 6 - (idx % 6));
      const method3 = methods[(idx + 2) % 3];
      enrollmentRows.push({
        tenantId: tenant.id,
        studentId: student.id,
        courseId: course3.id,
        source: 'payment',
        status: 'active',
        enrolledAt: daysAgo(dayOffset3),
      });
      paymentRows.push({
        tenantId: tenant.id,
        studentId: student.id,
        courseId: course3.id,
        amountEgp: course3.priceEgp,
        method: method3,
        reference: `${method3 === 'vodafone_cash' ? 'VFC' : method3 === 'fawry' ? 'FWR' : 'CRD'}-${930000 + idx}`,
        status: 'paid',
        paidAt: daysAgo(dayOffset3),
      });
    }
  });

  await db.insert(enrollments).values(enrollmentRows);
  await db.insert(payments).values(paymentRows);

  // 8. Activation Codes (10 unused + 5 used)
  const unusedCodes = [
    { code: 'PHY-2026-A101', courseId: course2.id, batchLabel: 'دفعة سنتر المعادي — الفصل الثاني' },
    { code: 'PHY-2026-A102', courseId: course2.id, batchLabel: 'دفعة سنتر المعادي — الفصل الثاني' },
    { code: 'PHY-2026-A103', courseId: course2.id, batchLabel: 'دفعة سنتر المعادي — الفصل الثاني' },
    { code: 'PHY-2026-A104', courseId: course2.id, batchLabel: 'دفعة سنتر المعادي — الفصل الثاني' },
    { code: 'PHY-2026-A105', courseId: course2.id, batchLabel: 'دفعة سنتر المعادي — الفصل الثاني' },
    { code: 'PHY-2026-B201', courseId: course3.id, batchLabel: 'دفعة مكتبة النور — الفصل الثالث' },
    { code: 'PHY-2026-B202', courseId: course3.id, batchLabel: 'دفعة مكتبة النور — الفصل الثالث' },
    { code: 'PHY-2026-B203', courseId: course3.id, batchLabel: 'دفعة مكتبة النور — الفصل الثالث' },
    { code: 'PHY-2026-C301', courseId: course1.id, batchLabel: 'دفعة أونلاين — الفصل الأول' },
    { code: 'PHY-2026-C302', courseId: course1.id, batchLabel: 'دفعة أونلاين — الفصل الأول' },
  ];

  const usedCodes = extraStudentsInserted.slice(0, 5).map((st, i) => ({
    tenantId: tenant.id,
    code: `PHY-USED-00${i + 1}`,
    courseId: course1.id,
    batchLabel: 'دفعة سبتمبر — الفصل الأول',
    status: 'used',
    redeemedByStudentId: st.id,
    redeemedAt: daysAgo(19 - i),
  }));

  await db.insert(activationCodes).values([
    ...unusedCodes.map((c) => ({
      tenantId: tenant.id,
      code: c.code,
      courseId: c.courseId,
      batchLabel: c.batchLabel,
      status: 'unused',
    })),
    ...usedCodes,
  ]);

  // 9. Two MCQ Exams with real Physics questions
  const [exam1, exam2] = await db
    .insert(exams)
    .values([
      {
        tenantId: tenant.id,
        courseId: course1.id,
        title: 'امتحان شامل على قانون أوم وكيرشوف',
        description: 'اختبار تقييمي على مفاهيم الفصل الأول وتطبيقات المقاومة المكافئة وقوانين كيرشوف.',
        durationMinutes: 15,
        passingScore: 60,
      },
      {
        tenantId: tenant.id,
        courseId: course1.id,
        title: 'اختبار سريع على القدرة الكهربية وتوصيل المقاومات',
        description: 'تدريب سريع على أفكار امتحانات الثانوية العامة في القدرة الكهربية والدوائر المغلقة.',
        durationMinutes: 10,
        passingScore: 60,
      },
    ])
    .returning();

  const exam1Questions = await db
    .insert(examQuestions)
    .values([
      {
        tenantId: tenant.id,
        examId: exam1.id,
        questionText: 'إذا زاد طول سلك معدني منتظم المقطع إلى الضعف وقلت مساحة مقطعه إلى النصف، فإن مقاومته:',
        options: ['تظل ثابتة', 'تزداد إلى الضعف', 'تزداد إلى 4 أمثالها', 'تقل إلى النصف'],
        correctOptionIndex: 2,
        points: 2,
        orderIndex: 1,
      },
      {
        tenantId: tenant.id,
        examId: exam1.id,
        questionText: 'ثلاث مقاومات متساوية قيمة كل منها 6 أوم متصلة على التوازي، تكون المقاومة المكافئة لها:',
        options: ['18 أوم', '6 أوم', '3 أوم', '2 أوم'],
        correctOptionIndex: 3,
        points: 2,
        orderIndex: 2,
      },
      {
        tenantId: tenant.id,
        examId: exam1.id,
        questionText: 'القانون الأول لكيرشوف يُعد تطبيقاً مباشراً لقانون:',
        options: ['حفظ الطاقة', 'حفظ الشحنة الكهربية', 'حفظ كمية التحرك', 'قانون أوم'],
        correctOptionIndex: 1,
        points: 2,
        orderIndex: 3,
      },
      {
        tenantId: tenant.id,
        examId: exam1.id,
        questionText: 'بطارية قوتها الدافعة 12 فولت ومقاومتها الداخلية 1 أوم تتصل بمقاومة خارجية 5 أوم، فإن شدة التيار المار تساوي:',
        options: ['1 أمبير', '2 أمبير', '2.4 أمبير', '3 أمبير'],
        correctOptionIndex: 1,
        points: 2,
        orderIndex: 4,
      },
      {
        tenantId: tenant.id,
        examId: exam1.id,
        questionText: 'المقاومة النوعية لمادة موصل تعتمد على:',
        options: [
          'طول السلك فقط',
          'مساحة مقطع السلك',
          'نوع المادة ودرجة الحرارة',
          'شدة التيار المار فيه',
        ],
        correctOptionIndex: 2,
        points: 2,
        orderIndex: 5,
      },
    ])
    .returning();

  const exam2Questions = await db
    .insert(examQuestions)
    .values([
      {
        tenantId: tenant.id,
        examId: exam2.id,
        questionText: 'مصباح كهربي مكتوب عليه (200V - 100W)، فإن مقاومته أثناء التشغيل تساوي:',
        options: ['200 أوم', '400 أوم', '100 أوم', '50 أوم'],
        correctOptionIndex: 1,
        points: 2,
        orderIndex: 1,
      },
      {
        tenantId: tenant.id,
        examId: exam2.id,
        questionText: 'عند توصيل عدة مصابيح متماثلة على التوازي مع نفس المصدر، فإن القدرة الكلية المستهلكة:',
        options: ['تزداد', 'تقل', 'تظل ثابتة', 'تنعدم'],
        correctOptionIndex: 0,
        points: 2,
        orderIndex: 2,
      },
      {
        tenantId: tenant.id,
        examId: exam2.id,
        questionText: 'وحدة قياس القوة الدافعة الكهربية (emf) تكافئ:',
        options: ['أمبير × أوم', 'جول / كولوم', 'كلاهما صحيح', 'وات / كولوم'],
        correctOptionIndex: 2,
        points: 2,
        orderIndex: 3,
      },
      {
        tenantId: tenant.id,
        examId: exam2.id,
        questionText: 'إذا كانت قراءة الفولتميتر بين طرفي بطارية تساوي القوة الدافعة الكهربية لها، فهذا يعني أن:',
        options: [
          'الدائرة مفتوحة أو المقاومة الداخلية مهملة',
          'المقاومة الخارجية تساوي صفراً',
          'التيار في أقصى قيمة له',
          'البطارية تالفة',
        ],
        correctOptionIndex: 0,
        points: 2,
        orderIndex: 4,
      },
    ])
    .returning();

  // Seed exam attempts for Youssef (exam 1 only, leaving exam 2 fresh for live demo!) + other students
  const youssefAnswers: Record<string, number> = {};
  exam1Questions.forEach((q, idx) => {
    youssefAnswers[q.id] = idx === 3 ? 0 : q.correctOptionIndex; // 4/5 = 8/10 (80%)
  });

  const attemptRows = [
    {
      tenantId: tenant.id,
      examId: exam1.id,
      studentId: youssef.id,
      answers: youssefAnswers,
      score: 8,
      maxScore: 10,
      percentage: 80,
      passed: true,
      submittedAt: daysAgo(5),
    },
  ];

  extraStudentsInserted.slice(0, 10).forEach((st, idx) => {
    const correctCount = idx % 5 === 0 ? 3 : idx % 3 === 0 ? 4 : 5;
    const ans: Record<string, number> = {};
    exam1Questions.forEach((q, qIdx) => {
      ans[q.id] = qIdx < correctCount ? q.correctOptionIndex : (q.correctOptionIndex + 1) % 4;
    });
    const score = correctCount * 2;
    const pct = Math.round((score / 10) * 100);
    attemptRows.push({
      tenantId: tenant.id,
      examId: exam1.id,
      studentId: st.id,
      answers: ans,
      score,
      maxScore: 10,
      percentage: pct,
      passed: pct >= 60,
      submittedAt: daysAgo(4 + (idx % 6)),
    });

    if (idx < 6) {
      const c2 = idx % 2 === 0 ? 4 : 3;
      const ans2: Record<string, number> = {};
      exam2Questions.forEach((q, qIdx) => {
        ans2[q.id] = qIdx < c2 ? q.correctOptionIndex : (q.correctOptionIndex + 1) % 4;
      });
      const score2 = c2 * 2;
      const pct2 = Math.round((score2 / 8) * 100);
      attemptRows.push({
        tenantId: tenant.id,
        examId: exam2.id,
        studentId: st.id,
        answers: ans2,
        score: score2,
        maxScore: 8,
        percentage: pct2,
        passed: pct2 >= 60,
        submittedAt: daysAgo(2 + (idx % 3)),
      });
    }
  });

  await db.insert(examAttempts).values(attemptRows);

  // 10. Attendance Sessions & Records over last 3 weeks (6 sessions)
  const sessionsData = [
    { title: 'مراجعة التيار الكهربي وقانون أوم', days: 19, location: 'سنتر المعادي — القاعة الرئيسية' },
    { title: 'تطبيقات توصيل المقاومات', days: 16, location: 'سنتر المعادي — القاعة الرئيسية' },
    { title: 'حل مسائل الدائرة المغلقة', days: 12, location: 'سنتر مدينة نصر — قاعة A' },
    { title: 'ورشة قوانين كيرشوف', days: 9, location: 'سنتر المعادي — القاعة الرئيسية' },
    { title: 'مراجعة شاملة قبل الامتحان الشهري', days: 5, location: 'سنتر مدينة نصر — قاعة A' },
    { title: 'بداية الفصل الثاني: الفيض المغناطيسي', days: 1, location: 'سنتر المعادي — القاعة الرئيسية' },
  ];

  const insertedSessions = await db
    .insert(attendanceSessions)
    .values(
      sessionsData.map((s) => ({
        tenantId: tenant.id,
        title: s.title,
        grade: 'الصف الثالث الثانوي',
        sessionDate: isoDateDaysAgo(s.days),
        location: s.location,
      })),
    )
    .returning();

  const attendanceRows: Array<{
    tenantId: string;
    sessionId: string;
    studentId: string;
    status: string;
    method: string;
    scannedAt: Date;
  }> = [];

  insertedSessions.forEach((session, sIdx) => {
    allStudents.forEach((student, stIdx) => {
      // Leave Youssef NOT checked in for the newest session (sIdx === 5) so teacher can demo QR check-in for STU-1001!
      if (stIdx === 0 && sIdx === 5) {
        return;
      }
      let status: 'present' | 'late' | 'absent' = 'present';
      if (stIdx === 0) {
        status = sIdx === 2 ? 'late' : 'present'; // Youssef: 4 present, 1 late
      } else {
        const mod = (stIdx * 3 + sIdx * 5) % 10;
        if (mod === 0) status = 'absent';
        else if (mod === 1) status = 'late';
        else status = 'present';
      }
      attendanceRows.push({
        tenantId: tenant.id,
        sessionId: session.id,
        studentId: student.id,
        status,
        method: stIdx % 4 === 0 ? 'manual' : 'qr',
        scannedAt: daysAgo(sessionsData[sIdx].days),
      });
    });
  });

  await db.insert(attendanceRecords).values(attendanceRows);
}

// Execute when run directly as a script
const isDirectRun =
  process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');

if (isDirectRun) {
  const conn = createDatabase();
  console.log(`[db:seed] Using driver: ${conn.driver}`);
  seedDemoTenant(conn.db)
    .then(async () => {
      console.log('[db:seed] Demo tenant "ahmed-samir" seeded successfully!');
      await conn.close();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[db:seed] Seed failed:', err);
      await conn.close();
      process.exit(1);
    });
}
