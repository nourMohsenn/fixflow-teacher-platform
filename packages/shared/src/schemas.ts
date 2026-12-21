import { z } from 'zod';

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export const EGYPT_PHONE_REGEX = /^01[0125]\d{8}$/;

export const userRoleSchema = z.enum(['teacher', 'assistant', 'student', 'parent']);
export type UserRole = z.infer<typeof userRoleSchema>;

export const paymentMethodSchema = z.enum(['vodafone_cash', 'fawry', 'card', 'activation_code']);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const onlinePaymentMethodSchema = z.enum(['vodafone_cash', 'fawry', 'card']);
export type OnlinePaymentMethod = z.infer<typeof onlinePaymentMethodSchema>;

export const attendanceStatusSchema = z.enum(['present', 'late', 'absent']);
export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;

export const loginSchema = z.object({
  phone: z.string().trim().min(8, 'رقم الهاتف غير صحيح').max(20),
  password: z.string().min(4, 'كلمة المرور قصيرة جداً').max(100),
  tenantSlug: z.string().trim().min(2).max(80).optional(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const demoLoginSchema = z.object({
  role: userRoleSchema,
  tenantSlug: z.string().trim().min(2).max(80).default('ahmed-samir'),
});
export type DemoLoginInput = z.infer<typeof demoLoginSchema>;

export const redeemCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(4, 'أدخل كود تفعيل صحيح')
    .max(64)
    .transform((v) => v.toUpperCase()),
});
export type RedeemCodeInput = z.infer<typeof redeemCodeSchema>;

export const mockPaymentSchema = z
  .object({
    courseId: z.string().uuid('معرف الكورس غير صالح'),
    method: onlinePaymentMethodSchema,
    walletPhone: z.string().trim().optional(),
    cardLast4: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.method === 'card') {
      const digits = (data.cardLast4 ?? '').replace(/\D/g, '');
      if (digits.length !== 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cardLast4'],
          message: 'أدخل آخر 4 أرقام صحيحة للبطاقة البنكية',
        });
      }
    } else {
      const phone = (data.walletPhone ?? '').replace(/\s+/g, '');
      if (!EGYPT_PHONE_REGEX.test(phone)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['walletPhone'],
          message: 'أدخل رقم موبايل مصري صحيح (11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015)',
        });
      }
    }
  });
export type MockPaymentInput = z.infer<typeof mockPaymentSchema>;

export const submitExamSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(10)),
});
export type SubmitExamInput = z.infer<typeof submitExamSchema>;

export const createActivationCodesBatchSchema = z.object({
  courseId: z.string().uuid('اختر الكورس'),
  count: z.number().int().min(1, 'الحد الأدنى كود واحد').max(100, 'الحد الأقصى 100 كود في الدفعة'),
  batchLabel: z.string().trim().min(1).max(80).optional(),
  prefix: z
    .string()
    .trim()
    .min(2)
    .max(12)
    .regex(/^[A-Za-z0-9-]+$/, 'البادئة يجب أن تحتوي على أحرف إنجليزية وأرقام فقط')
    .optional(),
});
export type CreateActivationCodesBatchInput = z.infer<typeof createActivationCodesBatchSchema>;

export const createExamQuestionSchema = z
  .object({
    questionText: z.string().trim().min(3, 'اكتب نص السؤال'),
    options: z.array(z.string().trim().min(1, 'لا تترك اختياراً فارغاً')).min(2, 'أضف اختيارين على الأقل').max(6),
    correctOptionIndex: z.number().int().min(0).max(5),
    points: z.number().int().min(1).max(20).default(1),
  })
  .superRefine((q, ctx) => {
    if (q.correctOptionIndex >= q.options.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctOptionIndex'],
        message: 'رقم الإجابة الصحيحة يتجاوز عدد الاختيارات',
      });
    }
  });

export const createExamSchema = z.object({
  courseId: z.string().uuid('اختر الكورس'),
  title: z.string().trim().min(3, 'اكتب عنوان الامتحان'),
  description: z.string().trim().max(500).optional().default(''),
  durationMinutes: z.number().int().min(2).max(180).default(15),
  passingScore: z.number().int().min(1).max(100).default(60),
  questions: z.array(createExamQuestionSchema).min(1, 'أضف سؤالاً واحداً على الأقل'),
});
export type CreateExamInput = z.infer<typeof createExamSchema>;

function isValidCalendarDate(dateStr: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export const createAttendanceSessionSchema = z.object({
  title: z.string().trim().min(2, 'اكتب عنوان الحصة'),
  grade: z.string().trim().min(2).default('الصف الثالث الثانوي'),
  sessionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'تاريخ غير صالح')
    .refine(isValidCalendarDate, 'تاريخ الحصة غير صحيح'),
  location: z.string().trim().min(2).default('سنتر المعادي — القاعة الرئيسية'),
});
export type CreateAttendanceSessionInput = z.infer<typeof createAttendanceSessionSchema>;

export const attendanceCheckInSchema = z.object({
  sessionId: z.string().uuid('اختر حصة الحضور'),
  studentCode: z
    .string()
    .trim()
    .min(3, 'أدخل كود الطالب')
    .max(40)
    .transform((v) => v.toUpperCase()),
  method: z.enum(['qr', 'manual']).default('manual'),
  status: z.enum(['present', 'late']).default('present'),
});
export type AttendanceCheckInInput = z.infer<typeof attendanceCheckInSchema>;
