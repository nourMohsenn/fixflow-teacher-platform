import { Router } from 'express';
import { and, asc, desc, eq } from 'drizzle-orm';
import {
  activationCodes,
  attendanceRecords,
  attendanceSessions,
  courses,
  enrollments,
  examAttempts,
  examQuestions,
  exams,
  lessons,
  payments,
  tenants,
  users,
  type DatabaseInstance,
} from '@fixflow/db';
import {
  isValidUuid,
  mockPaymentSchema,
  redeemCodeSchema,
  submitExamSchema,
  type CourseSummaryDTO,
  type ExamQuestionClientDTO,
  type ExamSubmissionResultDTO,
  type ExamSummaryDTO,
  type LessonDTO,
} from '@fixflow/shared';
import { asyncHandler, paramStr, requireAuth, requireRoles } from '../auth.js';
import type { AppProviders } from '../providers.js';
import { toTenantDTO, toUserDTO } from './auth.js';

export function createStudentRouter(db: DatabaseInstance, providers: AppProviders): Router {
  const router = Router();
  router.use(requireAuth, requireRoles('student'));

  router.get(
    '/dashboard',
    asyncHandler(async (req, res) => {
      const { userId, tenantId } = req.auth!;

      const [[student], [tenant]] = await Promise.all([
        db
          .select()
          .from(users)
          .where(and(eq(users.id, userId), eq(users.tenantId, tenantId)))
          .limit(1),
        db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1),
      ]);

      if (!student || !tenant) {
        res.status(404).json({ error: 'بيانات الطالب غير موجودة' });
        return;
      }

      const [
        allCourses,
        allLessons,
        allExams,
        allQuestions,
        studentEnrolls,
        studentAttempts,
        studentAttendance,
        sessions,
      ] = await Promise.all([
        db
          .select()
          .from(courses)
          .where(and(eq(courses.tenantId, tenantId), eq(courses.published, true)))
          .orderBy(asc(courses.orderIndex)),
        db
          .select({ id: lessons.id, courseId: lessons.courseId })
          .from(lessons)
          .where(eq(lessons.tenantId, tenantId)),
        db
          .select()
          .from(exams)
          .where(eq(exams.tenantId, tenantId))
          .orderBy(desc(exams.createdAt)),
        db
          .select({ id: examQuestions.id, examId: examQuestions.examId })
          .from(examQuestions)
          .where(eq(examQuestions.tenantId, tenantId)),
        db
          .select()
          .from(enrollments)
          .where(
            and(
              eq(enrollments.tenantId, tenantId),
              eq(enrollments.studentId, userId),
              eq(enrollments.status, 'active'),
            ),
          ),
        db
          .select()
          .from(examAttempts)
          .where(and(eq(examAttempts.tenantId, tenantId), eq(examAttempts.studentId, userId)))
          .orderBy(desc(examAttempts.submittedAt)),
        db
          .select()
          .from(attendanceRecords)
          .where(
            and(eq(attendanceRecords.tenantId, tenantId), eq(attendanceRecords.studentId, userId)),
          )
          .orderBy(desc(attendanceRecords.scannedAt)),
        db
          .select()
          .from(attendanceSessions)
          .where(eq(attendanceSessions.tenantId, tenantId)),
      ]);

      const enrolledCourseIds = new Set(studentEnrolls.map((e) => e.courseId));
      const courseMap = new Map(allCourses.map((c) => [c.id, c]));
      const sessionMap = new Map(sessions.map((s) => [s.id, s]));

      const courseDtos: CourseSummaryDTO[] = allCourses.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        grade: c.grade,
        priceEgp: c.priceEgp,
        thumbnailUrl: c.thumbnailUrl ?? null,
        lessonsCount: allLessons.filter((l) => l.courseId === c.id).length,
        examsCount: allExams.filter((e) => e.courseId === c.id).length,
        enrolled: enrolledCourseIds.has(c.id),
      }));

      const examDtos: ExamSummaryDTO[] = allExams
        .filter((e) => enrolledCourseIds.has(e.courseId))
        .map((e) => {
          const latest = studentAttempts.find((a) => a.examId === e.id);
          return {
            id: e.id,
            courseId: e.courseId,
            courseTitle: courseMap.get(e.courseId)?.title ?? '',
            title: e.title,
            description: e.description,
            durationMinutes: e.durationMinutes,
            passingScore: e.passingScore,
            questionsCount: allQuestions.filter((q) => q.examId === e.id).length,
            latestAttempt: latest
              ? {
                  id: latest.id,
                  score: latest.score,
                  maxScore: latest.maxScore,
                  percentage: latest.percentage,
                  passed: latest.passed,
                  submittedAt: latest.submittedAt.toISOString(),
                }
              : null,
          };
        });

      const present = studentAttendance.filter((r) => r.status === 'present').length;
      const late = studentAttendance.filter((r) => r.status === 'late').length;
      const absent = studentAttendance.filter((r) => r.status === 'absent').length;
      const total = studentAttendance.length;
      const ratePct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;

      res.json({
        student: toUserDTO(student),
        tenant: toTenantDTO(tenant),
        courses: courseDtos,
        exams: examDtos,
        attendanceSummary: { present, late, absent, total, ratePct },
        recentAttendance: studentAttendance.slice(0, 6).map((r) => {
          const sess = sessionMap.get(r.sessionId);
          return {
            id: r.id,
            sessionTitle: sess?.title ?? 'حصة حضور',
            sessionDate: sess?.sessionDate ?? '',
            location: sess?.location ?? '',
            status: r.status,
            method: r.method,
            scannedAt: r.scannedAt.toISOString(),
          };
        }),
      });
    }),
  );

  router.get(
    '/courses/:courseId',
    asyncHandler(async (req, res) => {
      const { userId, tenantId } = req.auth!;
      const courseId = paramStr(req.params.courseId);
      if (!isValidUuid(courseId)) {
        res.status(400).json({ error: 'معرف الكورس غير صالح' });
        return;
      }

      const [course] = await db
        .select()
        .from(courses)
        .where(
          and(
            eq(courses.id, courseId),
            eq(courses.tenantId, tenantId),
            eq(courses.published, true),
          ),
        )
        .limit(1);

      if (!course) {
        res.status(404).json({ error: 'الكورس غير موجود' });
        return;
      }

      const [[student], [enrollment], courseLessons, courseExams, courseQuestions, attempts] =
        await Promise.all([
          db
            .select()
            .from(users)
            .where(and(eq(users.id, userId), eq(users.tenantId, tenantId)))
            .limit(1),
          db
            .select()
            .from(enrollments)
            .where(
              and(
                eq(enrollments.tenantId, tenantId),
                eq(enrollments.studentId, userId),
                eq(enrollments.courseId, course.id),
                eq(enrollments.status, 'active'),
              ),
            )
            .limit(1),
          db
            .select()
            .from(lessons)
            .where(and(eq(lessons.tenantId, tenantId), eq(lessons.courseId, course.id)))
            .orderBy(asc(lessons.orderIndex)),
          db
            .select()
            .from(exams)
            .where(and(eq(exams.tenantId, tenantId), eq(exams.courseId, course.id)))
            .orderBy(desc(exams.createdAt)),
          db
            .select({ id: examQuestions.id, examId: examQuestions.examId })
            .from(examQuestions)
            .where(eq(examQuestions.tenantId, tenantId)),
          db
            .select()
            .from(examAttempts)
            .where(and(eq(examAttempts.tenantId, tenantId), eq(examAttempts.studentId, userId)))
            .orderBy(desc(examAttempts.submittedAt)),
        ]);

      const enrolled = Boolean(enrollment);

      const lessonDtos: LessonDTO[] = courseLessons.map((l) => {
        const unlocked = enrolled || l.isFreePreview;
        if (!unlocked) {
          return {
            id: l.id,
            courseId: l.courseId,
            title: l.title,
            description: l.description,
            durationMinutes: l.durationMinutes,
            orderIndex: l.orderIndex,
            isFreePreview: l.isFreePreview,
            locked: true,
            videoUrl: null,
            watermark: null,
          };
        }

        const playback = providers.video.getPlayback({
          videoUrl: l.videoUrl,
          studentName: student?.name ?? req.auth!.name,
          studentPhone: student?.phone ?? req.auth!.phone,
          studentCode: student?.studentCode ?? 'DEMO',
        });

        return {
          id: l.id,
          courseId: l.courseId,
          title: l.title,
          description: l.description,
          durationMinutes: l.durationMinutes,
          orderIndex: l.orderIndex,
          isFreePreview: l.isFreePreview,
          locked: false,
          videoUrl: playback.streamUrl,
          watermark: playback.watermark,
        };
      });

      const examDtos: ExamSummaryDTO[] = courseExams.map((e) => {
        const latest = attempts.find((a) => a.examId === e.id);
        return {
          id: e.id,
          courseId: e.courseId,
          courseTitle: course.title,
          title: e.title,
          description: e.description,
          durationMinutes: e.durationMinutes,
          passingScore: e.passingScore,
          questionsCount: courseQuestions.filter((q) => q.examId === e.id).length,
          latestAttempt: latest
            ? {
                id: latest.id,
                score: latest.score,
                maxScore: latest.maxScore,
                percentage: latest.percentage,
                passed: latest.passed,
                submittedAt: latest.submittedAt.toISOString(),
              }
            : null,
        };
      });

      res.json({
        course: {
          id: course.id,
          title: course.title,
          description: course.description,
          grade: course.grade,
          priceEgp: course.priceEgp,
          thumbnailUrl: course.thumbnailUrl ?? null,
          lessonsCount: lessonDtos.length,
          examsCount: examDtos.length,
          enrolled,
        } satisfies CourseSummaryDTO,
        lessons: lessonDtos,
        exams: examDtos,
      });
    }),
  );

  router.post(
    '/redeem-code',
    asyncHandler(async (req, res) => {
      const { userId, tenantId } = req.auth!;
      const parsed = redeemCodeSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'كود غير صالح' });
        return;
      }

      const codeText = parsed.data.code;
      const [codeRow] = await db
        .select()
        .from(activationCodes)
        .where(and(eq(activationCodes.tenantId, tenantId), eq(activationCodes.code, codeText)))
        .limit(1);

      if (!codeRow) {
        res.status(404).json({ error: 'كود التفعيل غير صحيح أو لا يتبع هذه المنصة' });
        return;
      }

      if (codeRow.status !== 'unused') {
        res.status(409).json({ error: 'تم استخدام هذا الكود مسبقاً أو تم إلغاؤه' });
        return;
      }

      const [existingEnroll] = await db
        .select()
        .from(enrollments)
        .where(
          and(
            eq(enrollments.tenantId, tenantId),
            eq(enrollments.studentId, userId),
            eq(enrollments.courseId, codeRow.courseId),
            eq(enrollments.status, 'active'),
          ),
        )
        .limit(1);

      if (existingEnroll) {
        res.status(409).json({ error: 'أنت مشترك بالفعل في هذا الكورس' });
        return;
      }

      const [course] = await db
        .select()
        .from(courses)
        .where(
          and(
            eq(courses.id, codeRow.courseId),
            eq(courses.tenantId, tenantId),
            eq(courses.published, true),
          ),
        )
        .limit(1);

      if (!course) {
        res.status(404).json({ error: 'الكورس المرتبط بالكود غير موجود أو غير متاح' });
        return;
      }

      // Atomic transaction: mark unused -> used + upsert enrollment (handles revoked reactivation) + record payment
      const txResult = await db.transaction(async (tx) => {
        const updatedCodes = await tx
          .update(activationCodes)
          .set({
            status: 'used',
            redeemedByStudentId: userId,
            redeemedAt: new Date(),
          })
          .where(
            and(
              eq(activationCodes.id, codeRow.id),
              eq(activationCodes.tenantId, tenantId),
              eq(activationCodes.status, 'unused'),
            ),
          )
          .returning();

        if (updatedCodes.length === 0) {
          return null;
        }

        const [enrollment] = await tx
          .insert(enrollments)
          .values({
            tenantId,
            studentId: userId,
            courseId: course.id,
            source: 'activation_code',
            status: 'active',
          })
          .onConflictDoUpdate({
            target: [enrollments.tenantId, enrollments.studentId, enrollments.courseId],
            set: {
              status: 'active',
              source: 'activation_code',
              enrolledAt: new Date(),
            },
          })
          .returning();

        await tx.insert(payments).values({
          tenantId,
          studentId: userId,
          courseId: course.id,
          amountEgp: course.priceEgp,
          method: 'activation_code',
          reference: codeRow.code,
          status: 'paid',
        });

        return enrollment;
      });

      if (!txResult) {
        res.status(409).json({ error: 'تم استخدام هذا الكود مسبقاً' });
        return;
      }

      res.status(201).json({
        message: `تم تفعيل كورس "${course.title}" بنجاح!`,
        enrollment: txResult,
        course: {
          id: course.id,
          title: course.title,
          priceEgp: course.priceEgp,
        },
      });
    }),
  );

  router.post(
    '/payments/mock',
    asyncHandler(async (req, res) => {
      const { userId, tenantId, phone } = req.auth!;
      const parsed = mockPaymentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'بيانات الدفع غير صالحة' });
        return;
      }

      const { courseId, method, walletPhone } = parsed.data;
      const [course] = await db
        .select()
        .from(courses)
        .where(
          and(
            eq(courses.id, courseId),
            eq(courses.tenantId, tenantId),
            eq(courses.published, true),
          ),
        )
        .limit(1);

      if (!course) {
        res.status(404).json({ error: 'الكورس غير موجود أو غير متاح' });
        return;
      }

      const [existingEnroll] = await db
        .select()
        .from(enrollments)
        .where(
          and(
            eq(enrollments.tenantId, tenantId),
            eq(enrollments.studentId, userId),
            eq(enrollments.courseId, course.id),
            eq(enrollments.status, 'active'),
          ),
        )
        .limit(1);

      if (existingEnroll) {
        res.status(409).json({ error: 'أنت مشترك بالفعل في هذا الكورس' });
        return;
      }

      const charge = await providers.payment.charge({
        amountEgp: course.priceEgp,
        method,
        studentPhone: phone,
        courseTitle: course.title,
        walletPhone,
      });

      if (charge.status !== 'paid') {
        res.status(402).json({ error: 'فشلت عملية الدفع، يرجى المحاولة مجدداً' });
        return;
      }

      const txPay = await db.transaction(async (tx) => {
        const [alreadyActive] = await tx
          .select()
          .from(enrollments)
          .where(
            and(
              eq(enrollments.tenantId, tenantId),
              eq(enrollments.studentId, userId),
              eq(enrollments.courseId, course.id),
              eq(enrollments.status, 'active'),
            ),
          )
          .limit(1);

        if (alreadyActive) {
          return null;
        }

        const [enrollment] = await tx
          .insert(enrollments)
          .values({
            tenantId,
            studentId: userId,
            courseId: course.id,
            source: 'payment',
            status: 'active',
          })
          .onConflictDoUpdate({
            target: [enrollments.tenantId, enrollments.studentId, enrollments.courseId],
            set: {
              status: 'active',
              source: 'payment',
              enrolledAt: new Date(),
            },
          })
          .returning();

        const [payment] = await tx
          .insert(payments)
          .values({
            tenantId,
            studentId: userId,
            courseId: course.id,
            amountEgp: course.priceEgp,
            method,
            reference: charge.reference,
            status: 'paid',
          })
          .returning();

        return { payment, enrollment };
      });

      if (!txPay) {
        res.status(409).json({ error: 'أنت مشترك بالفعل في هذا الكورس' });
        return;
      }

      res.status(201).json({
        message: `تم الدفع وتفعيل كورس "${course.title}" بنجاح!`,
        payment: txPay.payment,
        enrollment: txPay.enrollment,
        course: { id: course.id, title: course.title, priceEgp: course.priceEgp },
      });
    }),
  );

  router.get(
    '/exams/:examId',
    asyncHandler(async (req, res) => {
      const { userId, tenantId } = req.auth!;
      const examId = paramStr(req.params.examId);
      if (!isValidUuid(examId)) {
        res.status(400).json({ error: 'معرف الامتحان غير صالح' });
        return;
      }

      const [exam] = await db
        .select()
        .from(exams)
        .where(and(eq(exams.id, examId), eq(exams.tenantId, tenantId)))
        .limit(1);

      if (!exam) {
        res.status(404).json({ error: 'الامتحان غير موجود' });
        return;
      }

      const [enrollment] = await db
        .select()
        .from(enrollments)
        .where(
          and(
            eq(enrollments.tenantId, tenantId),
            eq(enrollments.studentId, userId),
            eq(enrollments.courseId, exam.courseId),
            eq(enrollments.status, 'active'),
          ),
        )
        .limit(1);

      if (!enrollment) {
        res.status(403).json({ error: 'يجب تفعيل الكورس أولاً لدخول هذا الامتحان' });
        return;
      }

      const [questions, attempts] = await Promise.all([
        db
          .select()
          .from(examQuestions)
          .where(and(eq(examQuestions.tenantId, tenantId), eq(examQuestions.examId, exam.id)))
          .orderBy(asc(examQuestions.orderIndex)),
        db
          .select()
          .from(examAttempts)
          .where(
            and(
              eq(examAttempts.tenantId, tenantId),
              eq(examAttempts.examId, exam.id),
              eq(examAttempts.studentId, userId),
            ),
          )
          .orderBy(desc(examAttempts.submittedAt))
          .limit(1),
      ]);

      const clientQuestions: ExamQuestionClientDTO[] = questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        options: q.options,
        points: q.points,
        orderIndex: q.orderIndex,
      }));

      res.json({
        exam: {
          id: exam.id,
          courseId: exam.courseId,
          title: exam.title,
          description: exam.description,
          durationMinutes: exam.durationMinutes,
          passingScore: exam.passingScore,
        },
        questions: clientQuestions,
        latestAttempt: attempts[0]
          ? {
              id: attempts[0].id,
              score: attempts[0].score,
              maxScore: attempts[0].maxScore,
              percentage: attempts[0].percentage,
              passed: attempts[0].passed,
              submittedAt: attempts[0].submittedAt.toISOString(),
            }
          : null,
      });
    }),
  );

  router.post(
    '/exams/:examId/submit',
    asyncHandler(async (req, res) => {
      const { userId, tenantId } = req.auth!;
      const examId = paramStr(req.params.examId);
      if (!isValidUuid(examId)) {
        res.status(400).json({ error: 'معرف الامتحان غير صالح' });
        return;
      }

      const parsed = submitExamSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'تنسيق الإجابات غير صالح' });
        return;
      }

      const [exam] = await db
        .select()
        .from(exams)
        .where(and(eq(exams.id, examId), eq(exams.tenantId, tenantId)))
        .limit(1);

      if (!exam) {
        res.status(404).json({ error: 'الامتحان غير موجود' });
        return;
      }

      const [enrollment] = await db
        .select()
        .from(enrollments)
        .where(
          and(
            eq(enrollments.tenantId, tenantId),
            eq(enrollments.studentId, userId),
            eq(enrollments.courseId, exam.courseId),
            eq(enrollments.status, 'active'),
          ),
        )
        .limit(1);

      if (!enrollment) {
        res.status(403).json({ error: 'يجب تفعيل الكورس أولاً لتسليم الامتحان' });
        return;
      }

      const questions = await db
        .select()
        .from(examQuestions)
        .where(and(eq(examQuestions.tenantId, tenantId), eq(examQuestions.examId, exam.id)))
        .orderBy(asc(examQuestions.orderIndex));

      const answers = parsed.data.answers;
      let score = 0;
      let maxScore = 0;

      const breakdown = questions.map((q) => {
        maxScore += q.points;
        const selected = typeof answers[q.id] === 'number' ? answers[q.id] : null;
        const isCorrect = selected === q.correctOptionIndex;
        if (isCorrect) {
          score += q.points;
        }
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

      const [attempt] = await db
        .insert(examAttempts)
        .values({
          tenantId,
          examId: exam.id,
          studentId: userId,
          answers,
          score,
          maxScore,
          percentage,
          passed,
        })
        .returning();

      const result: ExamSubmissionResultDTO = {
        attemptId: attempt.id,
        examId: exam.id,
        score,
        maxScore,
        percentage,
        passed,
        passingScore: exam.passingScore,
        submittedAt: attempt.submittedAt.toISOString(),
        breakdown,
      };

      res.status(201).json(result);
    }),
  );

  return router;
}
