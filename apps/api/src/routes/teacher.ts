import { Router } from 'express';
import crypto from 'node:crypto';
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
  payments,
  tenants,
  users,
  type DatabaseInstance,
} from '@fixflow/db';
import {
  attendanceCheckInSchema,
  createActivationCodesBatchSchema,
  createAttendanceSessionSchema,
  createExamSchema,
  isValidUuid,
  type PaymentMethod,
  type PaymentRecordDTO,
  type RevenueSeriesPointDTO,
  type TeacherKpisDTO,
} from '@fixflow/shared';
import { asyncHandler, queryStr, requireAuth, requireRoles } from '../auth.js';
import { toTenantDTO } from './auth.js';

function randomCodeSegment(len = 4): string {
  return crypto.randomBytes(len).toString('hex').slice(0, len).toUpperCase();
}

export function createTeacherRouter(db: DatabaseInstance): Router {
  const router = Router();
  router.use(requireAuth, requireRoles('teacher', 'assistant'));

  router.get(
    '/overview',
    asyncHandler(async (req, res) => {
      const { tenantId } = req.auth!;

      const [
        [tenant],
        allStudents,
        allCourses,
        allEnrollments,
        allPayments,
        allCodes,
        allAttendance,
      ] = await Promise.all([
        db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1),
        db
          .select()
          .from(users)
          .where(and(eq(users.tenantId, tenantId), eq(users.role, 'student'))),
        db
          .select()
          .from(courses)
          .where(eq(courses.tenantId, tenantId))
          .orderBy(asc(courses.orderIndex)),
        db
          .select()
          .from(enrollments)
          .where(and(eq(enrollments.tenantId, tenantId), eq(enrollments.status, 'active'))),
        db
          .select()
          .from(payments)
          .where(and(eq(payments.tenantId, tenantId), eq(payments.status, 'paid')))
          .orderBy(desc(payments.paidAt)),
        db
          .select()
          .from(activationCodes)
          .where(eq(activationCodes.tenantId, tenantId)),
        db
          .select()
          .from(attendanceRecords)
          .where(eq(attendanceRecords.tenantId, tenantId)),
      ]);

      if (!tenant) {
        res.status(404).json({ error: 'المنصة غير موجودة' });
        return;
      }

      const studentMap = new Map(allStudents.map((s) => [s.id, s]));
      const courseMap = new Map(allCourses.map((c) => [c.id, c]));

      const totalRevenueEgp = allPayments.reduce((sum, p) => sum + p.amountEgp, 0);
      const attendedCount = allAttendance.filter(
        (r) => r.status === 'present' || r.status === 'late',
      ).length;
      const attendanceRatePct =
        allAttendance.length > 0 ? Math.round((attendedCount / allAttendance.length) * 100) : 0;
      const unusedCodesCount = allCodes.filter((c) => c.status === 'unused').length;

      const kpis: TeacherKpisDTO = {
        totalStudents: allStudents.length,
        activeEnrollments: allEnrollments.length,
        totalRevenueEgp,
        attendanceRatePct,
        unusedCodesCount,
      };

      // Build 14-day revenue & enrollments time series (consistent UTC calendar buckets)
      const buckets = new Map<string, RevenueSeriesPointDTO>();
      const today = new Date();
      for (let i = 13; i >= 0; i--) {
        const d = new Date(
          Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i),
        );
        const iso = d.toISOString().slice(0, 10);
        const label = `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
        buckets.set(iso, { label, date: iso, revenueEgp: 0, enrollments: 0 });
      }

      allPayments.forEach((p) => {
        const iso = p.paidAt.toISOString().slice(0, 10);
        const pt = buckets.get(iso);
        if (pt) {
          pt.revenueEgp += p.amountEgp;
          pt.enrollments += 1;
        }
      });

      const recentPayments: PaymentRecordDTO[] = allPayments.slice(0, 12).map((p) => {
        const st = studentMap.get(p.studentId);
        const crs = courseMap.get(p.courseId);
        return {
          id: p.id,
          studentName: st?.name ?? 'طالب',
          studentCode: st?.studentCode ?? null,
          courseTitle: crs?.title ?? 'كورس',
          amountEgp: p.amountEgp,
          method: p.method as PaymentMethod,
          reference: p.reference,
          status: p.status,
          paidAt: p.paidAt.toISOString(),
        };
      });

      res.json({
        tenant: toTenantDTO(tenant),
        kpis,
        revenueSeries: Array.from(buckets.values()),
        recentPayments,
        courses: allCourses.map((c) => ({
          id: c.id,
          title: c.title,
          grade: c.grade,
          priceEgp: c.priceEgp,
          enrollmentsCount: allEnrollments.filter((e) => e.courseId === c.id).length,
        })),
      });
    }),
  );

  router.get(
    '/students',
    asyncHandler(async (req, res) => {
      const { tenantId } = req.auth!;
      const search = (queryStr(req.query.search) ?? '').trim().toLowerCase();

      const [allStudents, allEnrollments, allAttempts, allAttendance] = await Promise.all([
        db
          .select()
          .from(users)
          .where(and(eq(users.tenantId, tenantId), eq(users.role, 'student')))
          .orderBy(asc(users.studentCode)),
        db
          .select()
          .from(enrollments)
          .where(and(eq(enrollments.tenantId, tenantId), eq(enrollments.status, 'active'))),
        db.select().from(examAttempts).where(eq(examAttempts.tenantId, tenantId)),
        db.select().from(attendanceRecords).where(eq(attendanceRecords.tenantId, tenantId)),
      ]);

      const filtered = search
        ? allStudents.filter(
            (s) =>
              s.name.toLowerCase().includes(search) ||
              s.phone.toLowerCase().includes(search) ||
              (s.studentCode ?? '').toLowerCase().includes(search),
          )
        : allStudents;

      const list = filtered.map((s) => {
        const stEnrolls = allEnrollments.filter((e) => e.studentId === s.id);
        const stAttempts = allAttempts.filter((a) => a.studentId === s.id);
        const stAtt = allAttendance.filter((r) => r.studentId === s.id);
        const avgExamPct =
          stAttempts.length > 0
            ? Math.round(stAttempts.reduce((sum, a) => sum + a.percentage, 0) / stAttempts.length)
            : null;
        const attended = stAtt.filter((r) => r.status === 'present' || r.status === 'late').length;
        const attendanceRatePct =
          stAtt.length > 0 ? Math.round((attended / stAtt.length) * 100) : null;

        return {
          id: s.id,
          name: s.name,
          phone: s.phone,
          studentCode: s.studentCode,
          grade: s.grade,
          enrollmentsCount: stEnrolls.length,
          avgExamPct,
          attendanceRatePct,
          createdAt: s.createdAt.toISOString(),
        };
      });

      res.json({ students: list });
    }),
  );

  router.get(
    '/codes',
    asyncHandler(async (req, res) => {
      const { tenantId } = req.auth!;
      const courseFilter = queryStr(req.query.courseId);
      const statusFilter = queryStr(req.query.status);

      const [allCodes, allCourses, allStudents] = await Promise.all([
        db
          .select()
          .from(activationCodes)
          .where(eq(activationCodes.tenantId, tenantId))
          .orderBy(desc(activationCodes.createdAt)),
        db.select().from(courses).where(eq(courses.tenantId, tenantId)),
        db
          .select({ id: users.id, name: users.name, studentCode: users.studentCode })
          .from(users)
          .where(and(eq(users.tenantId, tenantId), eq(users.role, 'student'))),
      ]);

      const courseMap = new Map(allCourses.map((c) => [c.id, c]));
      const studentMap = new Map(allStudents.map((s) => [s.id, s]));

      const filtered = allCodes.filter((c) => {
        if (courseFilter && c.courseId !== courseFilter) return false;
        if (statusFilter && c.status !== statusFilter) return false;
        return true;
      });

      res.json({
        codes: filtered.map((c) => {
          const st = c.redeemedByStudentId ? studentMap.get(c.redeemedByStudentId) : null;
          return {
            id: c.id,
            code: c.code,
            courseId: c.courseId,
            courseTitle: courseMap.get(c.courseId)?.title ?? 'كورس',
            batchLabel: c.batchLabel,
            status: c.status,
            redeemedByName: st ? `${st.name} (${st.studentCode ?? ''})` : null,
            redeemedAt: c.redeemedAt ? c.redeemedAt.toISOString() : null,
            createdAt: c.createdAt.toISOString(),
          };
        }),
      });
    }),
  );

  router.post(
    '/codes/batch',
    asyncHandler(async (req, res) => {
      const { tenantId } = req.auth!;
      const parsed = createActivationCodesBatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'بيانات غير صالحة' });
        return;
      }

      const { courseId, count, batchLabel, prefix } = parsed.data;
      const [course] = await db
        .select()
        .from(courses)
        .where(and(eq(courses.id, courseId), eq(courses.tenantId, tenantId)))
        .limit(1);

      if (!course) {
        res.status(404).json({ error: 'الكورس غير موجود' });
        return;
      }

      const codePrefix = (prefix ?? 'PHY').toUpperCase();
      const label = batchLabel ?? `دفعة ${new Date().toISOString().slice(0, 10)}`;

      let inserted: Array<typeof activationCodes.$inferSelect> = [];
      for (let attempt = 0; attempt < 5; attempt++) {
        const values = Array.from({ length: count }, () => ({
          tenantId,
          courseId: course.id,
          code: `${codePrefix}-${randomCodeSegment(4)}-${randomCodeSegment(4)}`,
          batchLabel: label,
          status: 'unused',
        }));
        try {
          inserted = await db.insert(activationCodes).values(values).returning();
          break;
        } catch (err) {
          const pgErr = err as { code?: string };
          if (pgErr.code === '23505' && attempt < 4) continue;
          throw err;
        }
      }

      res.status(201).json({
        codes: inserted.map((c) => ({
          id: c.id,
          code: c.code,
          courseId: c.courseId,
          courseTitle: course.title,
          batchLabel: c.batchLabel,
          status: c.status,
          redeemedByName: null,
          redeemedAt: null,
          createdAt: c.createdAt.toISOString(),
        })),
      });
    }),
  );

  router.get(
    '/exams',
    asyncHandler(async (req, res) => {
      const { tenantId } = req.auth!;

      const [allExams, allQuestions, allAttempts, allCourses, allStudents] = await Promise.all([
        db
          .select()
          .from(exams)
          .where(eq(exams.tenantId, tenantId))
          .orderBy(desc(exams.createdAt)),
        db.select().from(examQuestions).where(eq(examQuestions.tenantId, tenantId)),
        db
          .select()
          .from(examAttempts)
          .where(eq(examAttempts.tenantId, tenantId))
          .orderBy(desc(examAttempts.submittedAt)),
        db.select().from(courses).where(eq(courses.tenantId, tenantId)),
        db
          .select({ id: users.id, name: users.name, studentCode: users.studentCode })
          .from(users)
          .where(and(eq(users.tenantId, tenantId), eq(users.role, 'student'))),
      ]);

      const courseMap = new Map(allCourses.map((c) => [c.id, c]));
      const studentMap = new Map(allStudents.map((s) => [s.id, s]));
      const examMap = new Map(allExams.map((e) => [e.id, e]));

      res.json({
        exams: allExams.map((e) => {
          const qs = allQuestions.filter((q) => q.examId === e.id);
          const atts = allAttempts.filter((a) => a.examId === e.id);
          const avgPercentage =
            atts.length > 0
              ? Math.round(atts.reduce((s, a) => s + a.percentage, 0) / atts.length)
              : 0;
          const passRatePct =
            atts.length > 0
              ? Math.round((atts.filter((a) => a.passed).length / atts.length) * 100)
              : 0;

          return {
            id: e.id,
            courseId: e.courseId,
            courseTitle: courseMap.get(e.courseId)?.title ?? 'كورس',
            title: e.title,
            description: e.description,
            durationMinutes: e.durationMinutes,
            passingScore: e.passingScore,
            questionsCount: qs.length,
            attemptsCount: atts.length,
            avgPercentage,
            passRatePct,
          };
        }),
        recentAttempts: allAttempts.slice(0, 20).map((a) => {
          const st = studentMap.get(a.studentId);
          return {
            id: a.id,
            examTitle: examMap.get(a.examId)?.title ?? 'امتحان',
            studentName: st?.name ?? 'طالب',
            studentCode: st?.studentCode ?? null,
            score: a.score,
            maxScore: a.maxScore,
            percentage: a.percentage,
            passed: a.passed,
            submittedAt: a.submittedAt.toISOString(),
          };
        }),
      });
    }),
  );

  router.post(
    '/exams',
    asyncHandler(async (req, res) => {
      const { tenantId } = req.auth!;
      const parsed = createExamSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'بيانات الامتحان غير صالحة' });
        return;
      }

      const { courseId, title, description, durationMinutes, passingScore, questions } =
        parsed.data;

      const [course] = await db
        .select()
        .from(courses)
        .where(and(eq(courses.id, courseId), eq(courses.tenantId, tenantId)))
        .limit(1);

      if (!course) {
        res.status(404).json({ error: 'الكورس غير موجود' });
        return;
      }

      for (const q of questions) {
        if (q.correctOptionIndex >= q.options.length) {
          res.status(400).json({ error: 'رقم الإجابة الصحيحة يتجاوز عدد الاختيارات' });
          return;
        }
      }

      const [exam] = await db
        .insert(exams)
        .values({
          tenantId,
          courseId: course.id,
          title,
          description: description ?? '',
          durationMinutes,
          passingScore,
        })
        .returning();

      await db.insert(examQuestions).values(
        questions.map((q, idx) => ({
          tenantId,
          examId: exam.id,
          questionText: q.questionText,
          options: q.options,
          correctOptionIndex: q.correctOptionIndex,
          points: q.points,
          orderIndex: idx + 1,
        })),
      );

      res.status(201).json({
        exam: {
          ...exam,
          courseTitle: course.title,
          questionsCount: questions.length,
        },
      });
    }),
  );

  router.get(
    '/attendance',
    asyncHandler(async (req, res) => {
      const { tenantId } = req.auth!;
      const sessionIdFilter = queryStr(req.query.sessionId);
      if (sessionIdFilter && !isValidUuid(sessionIdFilter)) {
        res.status(400).json({ error: 'معرف الحصة غير صالح' });
        return;
      }

      const [sessions, records, allStudents] = await Promise.all([
        db
          .select()
          .from(attendanceSessions)
          .where(eq(attendanceSessions.tenantId, tenantId))
          .orderBy(desc(attendanceSessions.sessionDate), desc(attendanceSessions.createdAt)),
        db
          .select()
          .from(attendanceRecords)
          .where(eq(attendanceRecords.tenantId, tenantId))
          .orderBy(desc(attendanceRecords.scannedAt)),
        db
          .select({ id: users.id, name: users.name, studentCode: users.studentCode })
          .from(users)
          .where(and(eq(users.tenantId, tenantId), eq(users.role, 'student'))),
      ]);

      const studentMap = new Map(allStudents.map((s) => [s.id, s]));
      const visibleRecords = sessionIdFilter
        ? records.filter((r) => r.sessionId === sessionIdFilter)
        : records.slice(0, 500);

      res.json({
        sessions: sessions.map((s) => {
          const sRecs = records.filter((r) => r.sessionId === s.id);
          return {
            id: s.id,
            title: s.title,
            grade: s.grade,
            sessionDate: s.sessionDate,
            location: s.location,
            presentCount: sRecs.filter((r) => r.status === 'present').length,
            lateCount: sRecs.filter((r) => r.status === 'late').length,
            absentCount: sRecs.filter((r) => r.status === 'absent').length,
            totalStudents: allStudents.length,
          };
        }),
        records: visibleRecords.map((r) => {
          const st = studentMap.get(r.studentId);
          return {
            id: r.id,
            sessionId: r.sessionId,
            studentId: r.studentId,
            studentName: st?.name ?? 'طالب',
            studentCode: st?.studentCode ?? null,
            status: r.status,
            method: r.method,
            scannedAt: r.scannedAt.toISOString(),
          };
        }),
      });
    }),
  );

  router.post(
    '/attendance/sessions',
    asyncHandler(async (req, res) => {
      const { tenantId } = req.auth!;
      const parsed = createAttendanceSessionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'بيانات الحصة غير صالحة' });
        return;
      }

      const [session] = await db
        .insert(attendanceSessions)
        .values({
          tenantId,
          ...parsed.data,
        })
        .returning();

      res.status(201).json({ session });
    }),
  );

  router.post(
    '/attendance/check-in',
    asyncHandler(async (req, res) => {
      const { tenantId } = req.auth!;
      const parsed = attendanceCheckInSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'بيانات التسجيل غير صالحة' });
        return;
      }

      const { sessionId, studentCode, method, status } = parsed.data;

      const [session] = await db
        .select()
        .from(attendanceSessions)
        .where(and(eq(attendanceSessions.id, sessionId), eq(attendanceSessions.tenantId, tenantId)))
        .limit(1);

      if (!session) {
        res.status(404).json({ error: 'حصة الحضور غير موجودة' });
        return;
      }

      const [student] = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.tenantId, tenantId),
            eq(users.role, 'student'),
            eq(users.studentCode, studentCode),
          ),
        )
        .limit(1);

      if (!student) {
        res.status(404).json({ error: `لم يتم العثور على طالب بالكود ${studentCode}` });
        return;
      }

      const [existing] = await db
        .select()
        .from(attendanceRecords)
        .where(
          and(
            eq(attendanceRecords.tenantId, tenantId),
            eq(attendanceRecords.sessionId, session.id),
            eq(attendanceRecords.studentId, student.id),
          ),
        )
        .limit(1);

      let record: typeof attendanceRecords.$inferSelect;
      let isUpdate = false;
      if (existing) {
        isUpdate = true;
        const [updated] = await db
          .update(attendanceRecords)
          .set({ status, method, scannedAt: new Date() })
          .where(and(eq(attendanceRecords.id, existing.id), eq(attendanceRecords.tenantId, tenantId)))
          .returning();
        record = updated;
      } else {
        const [inserted] = await db
          .insert(attendanceRecords)
          .values({
            tenantId,
            sessionId: session.id,
            studentId: student.id,
            status,
            method,
          })
          .returning();
        record = inserted;
      }

      res.status(isUpdate ? 200 : 201).json({
        updated: isUpdate,
        message: isUpdate
          ? `تم تحديث حضور ${student.name} (${student.studentCode}) — مسجّل مسبقاً`
          : `تم تسجيل حضور ${student.name} (${student.studentCode}) بنجاح`,
        record: {
          id: record.id,
          sessionId: record.sessionId,
          studentId: record.studentId,
          studentName: student.name,
          studentCode: student.studentCode,
          status: record.status,
          method: record.method,
          scannedAt: record.scannedAt.toISOString(),
        },
      });
    }),
  );

  return router;
}
