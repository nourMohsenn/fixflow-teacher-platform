import { Router } from 'express';
import { and, desc, eq } from 'drizzle-orm';
import {
  attendanceRecords,
  attendanceSessions,
  courses,
  enrollments,
  examAttempts,
  exams,
  tenants,
  users,
  type DatabaseInstance,
} from '@fixflow/db';
import type { AttendanceStatus, ParentDashboardDTO } from '@fixflow/shared';
import { asyncHandler, requireAuth, requireRoles } from '../auth.js';
import type { AppProviders } from '../providers.js';
import { toTenantDTO, toUserDTO } from './auth.js';

export function createParentRouter(db: DatabaseInstance, providers: AppProviders): Router {
  const router = Router();
  router.use(requireAuth, requireRoles('parent'));

  router.get(
    '/dashboard',
    asyncHandler(async (req, res) => {
      const { userId, tenantId } = req.auth!;

      const [[parent], [tenant]] = await Promise.all([
        db
          .select()
          .from(users)
          .where(and(eq(users.id, userId), eq(users.tenantId, tenantId)))
          .limit(1),
        db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1),
      ]);

      if (!parent || !tenant || !parent.linkedStudentId) {
        res.status(404).json({ error: 'لا يوجد طالب مرتبط بحساب ولي الأمر' });
        return;
      }

      const [student] = await db
        .select()
        .from(users)
        .where(and(eq(users.id, parent.linkedStudentId), eq(users.tenantId, tenantId)))
        .limit(1);

      if (!student) {
        res.status(404).json({ error: 'بيانات الطالب المرتبط غير موجودة' });
        return;
      }

      const [studentEnrolls, allCourses, allExams, attempts, records, sessions] =
        await Promise.all([
          db
            .select()
            .from(enrollments)
            .where(
              and(
                eq(enrollments.tenantId, tenantId),
                eq(enrollments.studentId, student.id),
                eq(enrollments.status, 'active'),
              ),
            )
            .orderBy(desc(enrollments.enrolledAt)),
          db.select().from(courses).where(eq(courses.tenantId, tenantId)),
          db.select().from(exams).where(eq(exams.tenantId, tenantId)),
          db
            .select()
            .from(examAttempts)
            .where(and(eq(examAttempts.tenantId, tenantId), eq(examAttempts.studentId, student.id)))
            .orderBy(desc(examAttempts.submittedAt)),
          db
            .select()
            .from(attendanceRecords)
            .where(
              and(
                eq(attendanceRecords.tenantId, tenantId),
                eq(attendanceRecords.studentId, student.id),
              ),
            )
            .orderBy(desc(attendanceRecords.scannedAt)),
          db
            .select()
            .from(attendanceSessions)
            .where(eq(attendanceSessions.tenantId, tenantId)),
        ]);

      const courseMap = new Map(allCourses.map((c) => [c.id, c]));
      const examMap = new Map(allExams.map((e) => [e.id, e]));
      const sessionMap = new Map(sessions.map((s) => [s.id, s]));

      const activeCourses = studentEnrolls.map((e) => {
        const crs = courseMap.get(e.courseId);
        return {
          id: e.courseId,
          title: crs?.title ?? 'كورس',
          grade: crs?.grade ?? '',
          enrolledAt: e.enrolledAt.toISOString(),
          source: e.source,
        };
      });

      const examAttemptDtos = attempts.map((a) => {
        const ex = examMap.get(a.examId);
        const crs = ex ? courseMap.get(ex.courseId) : null;
        return {
          id: a.id,
          examTitle: ex?.title ?? 'امتحان',
          courseTitle: crs?.title ?? 'كورس',
          score: a.score,
          maxScore: a.maxScore,
          percentage: a.percentage,
          passed: a.passed,
          submittedAt: a.submittedAt.toISOString(),
        };
      });

      const attendanceHistory = records.map((r) => {
        const sess = sessionMap.get(r.sessionId);
        return {
          id: r.id,
          sessionTitle: sess?.title ?? 'حصة حضور',
          sessionDate: sess?.sessionDate ?? '',
          location: sess?.location ?? '',
          status: r.status as AttendanceStatus,
          method: r.method,
          scannedAt: r.scannedAt.toISOString(),
        };
      });

      const avgExamPct =
        examAttemptDtos.length > 0
          ? Math.round(
              examAttemptDtos.reduce((sum, a) => sum + a.percentage, 0) / examAttemptDtos.length,
            )
          : 0;
      const presentSessions = attendanceHistory.filter(
        (r) => r.status === 'present' || r.status === 'late',
      ).length;
      const totalSessions = attendanceHistory.length;
      const attendanceRatePct =
        totalSessions > 0 ? Math.round((presentSessions / totalSessions) * 100) : 100;

      const latestExam = examAttemptDtos[0];
      const report = providers.whatsapp.buildParentReport({
        teacherName: `${tenant.name} — ${tenant.title}`,
        parentPhone: parent.phone,
        studentName: student.name,
        studentCode: student.studentCode ?? 'STU',
        activeCoursesCount: activeCourses.length,
        avgExamPct,
        attendanceRatePct,
        latestExamLine: latestExam
          ? `${latestExam.examTitle} (${latestExam.score}/${latestExam.maxScore} — ${latestExam.percentage}%)`
          : undefined,
      });

      const payload: ParentDashboardDTO = {
        parent: toUserDTO(parent),
        tenant: toTenantDTO(tenant),
        student: {
          id: student.id,
          name: student.name,
          phone: student.phone,
          studentCode: student.studentCode ?? null,
          grade: student.grade ?? null,
        },
        kpis: {
          activeCoursesCount: activeCourses.length,
          avgExamPct,
          attendanceRatePct,
          presentSessions,
          totalSessions,
        },
        activeCourses,
        examAttempts: examAttemptDtos,
        attendanceHistory,
        whatsappReportText: report.text,
        whatsappReportUrl: report.url,
      };

      res.json(payload);
    }),
  );

  return router;
}
