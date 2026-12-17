import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

export const tenants = pgTable('tenants', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  title: text('title').notNull(),
  bio: text('bio').notNull().default(''),
  phone: text('phone').notNull(),
  whatsapp: text('whatsapp').notNull(),
  brandColor: text('brand_color').notNull().default('#22D3EE'),
  accentColor: text('accent_color').notNull().default('#3B82F6'),
  logoText: text('logo_text').notNull().default('FF'),
  statsStudentsCount: integer('stats_students_count').notNull().default(1200),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // 'teacher' | 'assistant' | 'student' | 'parent'
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    passwordHash: text('password_hash').notNull(),
    studentCode: text('student_code'),
    grade: text('grade'),
    linkedStudentId: uuid('linked_student_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('users_tenant_phone_idx').on(table.tenantId, table.phone),
    uniqueIndex('users_tenant_student_code_idx').on(table.tenantId, table.studentCode),
    index('users_tenant_role_idx').on(table.tenantId, table.role),
  ],
);

export const courses = pgTable(
  'courses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    grade: text('grade').notNull().default('الصف الثالث الثانوي'),
    priceEgp: integer('price_egp').notNull().default(350),
    thumbnailUrl: text('thumbnail_url'),
    published: boolean('published').notNull().default(true),
    orderIndex: integer('order_index').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('courses_tenant_idx').on(table.tenantId)],
);

export const lessons = pgTable(
  'lessons',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    videoUrl: text('video_url').notNull(),
    durationMinutes: integer('duration_minutes').notNull().default(30),
    orderIndex: integer('order_index').notNull().default(0),
    isFreePreview: boolean('is_free_preview').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('lessons_tenant_course_idx').on(table.tenantId, table.courseId)],
);

export const enrollments = pgTable(
  'enrollments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    source: text('source').notNull().default('activation_code'), // 'activation_code' | 'payment' | 'manual'
    status: text('status').notNull().default('active'), // 'active' | 'revoked'
    enrolledAt: timestamp('enrolled_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('enrollments_tenant_student_course_idx').on(
      table.tenantId,
      table.studentId,
      table.courseId,
    ),
    index('enrollments_tenant_idx').on(table.tenantId),
  ],
);

export const activationCodes = pgTable(
  'activation_codes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    code: text('code').notNull().unique(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    batchLabel: text('batch_label').notNull().default('دفعة عامة'),
    status: text('status').notNull().default('unused'), // 'unused' | 'used' | 'revoked'
    redeemedByStudentId: uuid('redeemed_by_student_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    redeemedAt: timestamp('redeemed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('activation_codes_tenant_idx').on(table.tenantId),
    index('activation_codes_tenant_status_idx').on(table.tenantId, table.status),
  ],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    amountEgp: integer('amount_egp').notNull(),
    method: text('method').notNull(), // 'vodafone_cash' | 'fawry' | 'card' | 'activation_code'
    reference: text('reference').notNull(),
    status: text('status').notNull().default('paid'), // 'paid' | 'pending' | 'failed'
    paidAt: timestamp('paid_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('payments_tenant_paid_idx').on(table.tenantId, table.paidAt)],
);

export const exams = pgTable(
  'exams',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    durationMinutes: integer('duration_minutes').notNull().default(15),
    passingScore: integer('passing_score').notNull().default(60),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('exams_tenant_course_idx').on(table.tenantId, table.courseId)],
);

export const examQuestions = pgTable(
  'exam_questions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    examId: uuid('exam_id')
      .notNull()
      .references(() => exams.id, { onDelete: 'cascade' }),
    questionText: text('question_text').notNull(),
    options: jsonb('options').$type<string[]>().notNull(),
    correctOptionIndex: integer('correct_option_index').notNull(),
    points: integer('points').notNull().default(1),
    orderIndex: integer('order_index').notNull().default(0),
  },
  (table) => [index('exam_questions_tenant_exam_idx').on(table.tenantId, table.examId)],
);

export const examAttempts = pgTable(
  'exam_attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    examId: uuid('exam_id')
      .notNull()
      .references(() => exams.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    answers: jsonb('answers').$type<Record<string, number>>().notNull(),
    score: integer('score').notNull(),
    maxScore: integer('max_score').notNull(),
    percentage: integer('percentage').notNull(),
    passed: boolean('passed').notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('exam_attempts_tenant_student_idx').on(table.tenantId, table.studentId)],
);

export const attendanceSessions = pgTable(
  'attendance_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    grade: text('grade').notNull().default('الصف الثالث الثانوي'),
    sessionDate: text('session_date').notNull(), // YYYY-MM-DD
    location: text('location').notNull().default('سنتر المعادي — القاعة الرئيسية'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('attendance_sessions_tenant_idx').on(table.tenantId)],
);

export const attendanceRecords = pgTable(
  'attendance_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => attendanceSessions.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('present'), // 'present' | 'late' | 'absent'
    method: text('method').notNull().default('qr'), // 'qr' | 'manual'
    scannedAt: timestamp('scanned_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('attendance_records_tenant_session_student_idx').on(
      table.tenantId,
      table.sessionId,
      table.studentId,
    ),
    index('attendance_records_tenant_student_idx').on(table.tenantId, table.studentId),
  ],
);
