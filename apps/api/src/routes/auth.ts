import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { tenants, users, type DatabaseInstance } from '@fixflow/db';
import {
  demoLoginSchema,
  loginSchema,
  type AuthSessionResponse,
  type AuthUserDTO,
  type TenantDTO,
  type UserRole,
} from '@fixflow/shared';
import {
  asyncHandler,
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../auth.js';

const registerStudentSchema = z.object({
  name: z.string().trim().min(3, 'اكتب الاسم الثلاثي').max(100),
  phone: z.string().trim().min(8, 'رقم الهاتف غير صحيح').max(20),
  password: z.string().min(6, 'كلمة المرور 6 أحرف على الأقل').max(100),
  grade: z.string().trim().min(2).max(60).optional().default('الصف الثالث الثانوي'),
  tenantSlug: z.string().trim().min(2).max(80).optional().default('ahmed-samir'),
});

export function toTenantDTO(t: typeof tenants.$inferSelect): TenantDTO {
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    title: t.title,
    bio: t.bio,
    phone: t.phone,
    whatsapp: t.whatsapp,
    brandColor: t.brandColor,
    accentColor: t.accentColor,
    logoText: t.logoText,
    statsStudentsCount: t.statsStudentsCount,
  };
}

export function toUserDTO(u: typeof users.$inferSelect): AuthUserDTO {
  return {
    id: u.id,
    tenantId: u.tenantId,
    role: u.role as UserRole,
    name: u.name,
    phone: u.phone,
    studentCode: u.studentCode ?? null,
    grade: u.grade ?? null,
    linkedStudentId: u.linkedStudentId ?? null,
  };
}

const DEMO_PHONES: Record<UserRole, string> = {
  teacher: '01000000001',
  assistant: '01000000002',
  student: '01011111111',
  parent: '01022222222',
};

export function createAuthRouter(db: DatabaseInstance): Router {
  const router = Router();

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'بيانات غير صالحة' });
        return;
      }

      const { phone, password, tenantSlug } = parsed.data;
      const slug = tenantSlug ?? 'ahmed-samir';

      const [tenant] = await db
        .select()
        .from(tenants)
        .where(eq(tenants.slug, slug))
        .limit(1);

      if (!tenant) {
        res.status(404).json({ error: 'المنصة غير موجودة' });
        return;
      }

      const [user] = await db
        .select()
        .from(users)
        .where(and(eq(users.tenantId, tenant.id), eq(users.phone, phone)))
        .limit(1);

      if (!user) {
        res.status(401).json({ error: 'رقم الهاتف أو كلمة المرور غير صحيحة' });
        return;
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'رقم الهاتف أو كلمة المرور غير صحيحة' });
        return;
      }

      const token = signAuthToken({
        userId: user.id,
        tenantId: tenant.id,
        role: user.role as UserRole,
        name: user.name,
        phone: user.phone,
      });

      setAuthCookie(res, token);
      const payload: AuthSessionResponse = {
        token,
        user: toUserDTO(user),
        tenant: toTenantDTO(tenant),
      };
      res.json(payload);
    }),
  );

  router.post(
    '/demo-login',
    asyncHandler(async (req, res) => {
      if (process.env.ENABLE_DEMO_LOGIN === 'false') {
        res.status(403).json({ error: 'الدخول التجريبي معطّل في وضع الإنتاج' });
        return;
      }
      const parsed = demoLoginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'نوع الحساب التجريبي غير صالح' });
        return;
      }

      const { role, tenantSlug } = parsed.data;
      const [tenant] = await db
        .select()
        .from(tenants)
        .where(eq(tenants.slug, tenantSlug))
        .limit(1);

      if (!tenant) {
        res.status(404).json({ error: 'المنصة التجريبية غير موجودة — يرجى تشغيل db:seed' });
        return;
      }

      const demoPhone = DEMO_PHONES[role];
      const [user] = await db
        .select()
        .from(users)
        .where(and(eq(users.tenantId, tenant.id), eq(users.phone, demoPhone)))
        .limit(1);

      if (!user) {
        res.status(404).json({ error: 'الحساب التجريبي غير موجود' });
        return;
      }

      const token = signAuthToken({
        userId: user.id,
        tenantId: tenant.id,
        role: user.role as UserRole,
        name: user.name,
        phone: user.phone,
      });

      setAuthCookie(res, token);
      const payload: AuthSessionResponse = {
        token,
        user: toUserDTO(user),
        tenant: toTenantDTO(tenant),
      };
      res.json(payload);
    }),
  );

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const parsed = registerStudentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'بيانات غير صالحة' });
        return;
      }

      const { name, phone, password, grade, tenantSlug } = parsed.data;
      const [tenant] = await db
        .select()
        .from(tenants)
        .where(eq(tenants.slug, tenantSlug))
        .limit(1);

      if (!tenant) {
        res.status(404).json({ error: 'المنصة غير موجودة' });
        return;
      }

      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.tenantId, tenant.id), eq(users.phone, phone)))
        .limit(1);

      if (existing.length > 0) {
        res.status(409).json({ error: 'رقم الهاتف مسجل بالفعل على هذه المنصة' });
        return;
      }

      const passwordHash = await bcrypt.hash(password, 10);
      let created: typeof users.$inferSelect | null = null;
      for (let attempt = 0; attempt < 6; attempt++) {
        const studentCode = `STU-${Math.floor(2000 + Math.random() * 89999)}`;
        try {
          const [row] = await db
            .insert(users)
            .values({
              tenantId: tenant.id,
              role: 'student',
              name,
              phone,
              passwordHash,
              studentCode,
              grade,
            })
            .returning();
          created = row;
          break;
        } catch (err) {
          const pgErr = err as { code?: string };
          if (pgErr.code === '23505' && attempt < 5) continue;
          throw err;
        }
      }

      if (!created) {
        res.status(500).json({ error: 'تعذر إنشاء كود الطالب، يرجى المحاولة مرة أخرى' });
        return;
      }

      const token = signAuthToken({
        userId: created.id,
        tenantId: tenant.id,
        role: 'student',
        name: created.name,
        phone: created.phone,
      });

      setAuthCookie(res, token);
      const payload: AuthSessionResponse = {
        token,
        user: toUserDTO(created),
        tenant: toTenantDTO(tenant),
      };
      res.status(201).json(payload);
    }),
  );

  router.post('/logout', (_req, res) => {
    clearAuthCookie(res);
    res.json({ ok: true });
  });

  router.get(
    '/me',
    requireAuth,
    asyncHandler(async (req, res) => {
      const auth = req.auth!;
      const [user] = await db
        .select()
        .from(users)
        .where(and(eq(users.id, auth.userId), eq(users.tenantId, auth.tenantId)))
        .limit(1);

      const [tenant] = await db
        .select()
        .from(tenants)
        .where(eq(tenants.id, auth.tenantId))
        .limit(1);

      if (!user || !tenant) {
        res.status(401).json({ error: 'الحساب غير موجود' });
        return;
      }

      res.json({
        user: toUserDTO(user),
        tenant: toTenantDTO(tenant),
      });
    }),
  );

  return router;
}
