import { Router } from 'express';
import { and, asc, eq } from 'drizzle-orm';
import { courses, enrollments, exams, lessons, tenants, type DatabaseInstance } from '@fixflow/db';
import type { CourseSummaryDTO } from '@fixflow/shared';
import { asyncHandler, optionalAuth, paramStr } from '../auth.js';
import { toTenantDTO } from './auth.js';

export function createPublicRouter(db: DatabaseInstance): Router {
  const router = Router();

  router.get(
    '/tenants/:slug',
    optionalAuth,
    asyncHandler(async (req, res) => {
      const slug = paramStr(req.params.slug);
      const [tenant] = await db
        .select()
        .from(tenants)
        .where(eq(tenants.slug, slug))
        .limit(1);

      if (!tenant) {
        res.status(404).json({ error: 'صفحة المدرس غير موجودة' });
        return;
      }

      const tenantCourses = await db
        .select()
        .from(courses)
        .where(and(eq(courses.tenantId, tenant.id), eq(courses.published, true)))
        .orderBy(asc(courses.orderIndex));

      const tenantLessons = await db
        .select({ id: lessons.id, courseId: lessons.courseId })
        .from(lessons)
        .where(eq(lessons.tenantId, tenant.id));

      const tenantExams = await db
        .select({ id: exams.id, courseId: exams.courseId })
        .from(exams)
        .where(eq(exams.tenantId, tenant.id));

      const enrolledIds = new Set<string>();
      if (req.auth && req.auth.tenantId === tenant.id && req.auth.role === 'student') {
        const studentEnrolls = await db
          .select({ courseId: enrollments.courseId })
          .from(enrollments)
          .where(
            and(
              eq(enrollments.tenantId, tenant.id),
              eq(enrollments.studentId, req.auth.userId),
              eq(enrollments.status, 'active'),
            ),
          );
        studentEnrolls.forEach((e) => enrolledIds.add(e.courseId));
      }

      const courseSummaries: CourseSummaryDTO[] = tenantCourses.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        grade: c.grade,
        priceEgp: c.priceEgp,
        thumbnailUrl: c.thumbnailUrl ?? null,
        lessonsCount: tenantLessons.filter((l) => l.courseId === c.id).length,
        examsCount: tenantExams.filter((e) => e.courseId === c.id).length,
        enrolled: enrolledIds.has(c.id),
      }));

      res.json({
        tenant: toTenantDTO(tenant),
        courses: courseSummaries,
      });
    }),
  );

  return router;
}
