import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import {
  activationCodes,
  courses,
  createDatabase,
  seedDemoTenant,
  tenants,
  users,
  type DatabaseConnection,
} from '@fixflow/db';
import { createApp } from './app.js';

describe('FixFlow Teacher Platform API', () => {
  let conn: DatabaseConnection;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    conn = createDatabase({ memory: true });
    await seedDemoTenant(conn.db);
    app = createApp({ db: conn.db, driver: 'pglite' });
  });

  afterAll(async () => {
    await conn.close();
  });

  async function demoLogin(role: 'teacher' | 'student' | 'parent' | 'assistant') {
    const res = await request(app).post('/api/auth/demo-login').send({ role });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    return res.body.token as string;
  }

  it('returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('redeems an unused activation code once and rejects double-redemption', async () => {
    const studentToken = await demoLogin('student');

    // First redemption succeeds for Course 2 (Youssef starts enrolled only in Course 1)
    const first = await request(app)
      .post('/api/student/redeem-code')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ code: 'phy-2026-a101' }); // lowercase should normalize to uppercase

    expect(first.status).toBe(201);
    expect(first.body.enrollment.source).toBe('activation_code');

    // Second redemption of the exact same code fails with 409
    const second = await request(app)
      .post('/api/student/redeem-code')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ code: 'PHY-2026-A101' });

    expect(second.status).toBe(409);

    // Another student trying the already-used code also gets 409
    const otherLogin = await request(app).post('/api/auth/login').send({
      phone: '01011111112',
      password: 'Demo@1234',
      tenantSlug: 'ahmed-samir',
    });
    expect(otherLogin.status).toBe(200);
    const otherTry = await request(app)
      .post('/api/student/redeem-code')
      .set('Authorization', `Bearer ${otherLogin.body.token}`)
      .send({ code: 'PHY-2026-A101' });
    expect(otherTry.status).toBe(409);
  });

  it('auto-grades student exam submission and hides correct answers before submission', async () => {
    const studentToken = await demoLogin('student');

    const dash = await request(app)
      .get('/api/student/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.exams.length).toBeGreaterThanOrEqual(2);

    // Pick exam 2 (unattempted by Youssef)
    const exam2 = dash.body.exams.find(
      (e: { latestAttempt: unknown }) => e.latestAttempt === null,
    );
    expect(exam2).toBeTruthy();

    const examRes = await request(app)
      .get(`/api/student/exams/${exam2.id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(examRes.status).toBe(200);
    expect(examRes.body.questions.length).toBe(4);
    // Ensure answer key is not leaked to client
    expect(examRes.body.questions[0].correctOptionIndex).toBeUndefined();

    // Known correct answers for seeded exam2: [1, 0, 2, 0]
    const expectedCorrect = [1, 0, 2, 0];
    const answers: Record<string, number> = {};
    examRes.body.questions.forEach((q: { id: string }, i: number) => {
      // Answer 3 out of 4 correctly (75% -> pass since passingScore = 60)
      answers[q.id] = i === 3 ? 3 : expectedCorrect[i];
    });

    const submitRes = await request(app)
      .post(`/api/student/exams/${exam2.id}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.score).toBe(6);
    expect(submitRes.body.maxScore).toBe(8);
    expect(submitRes.body.percentage).toBe(75);
    expect(submitRes.body.passed).toBe(true);
    expect(submitRes.body.breakdown).toHaveLength(4);
  });

  it('enforces strict multi-tenant isolation across tenants', async () => {
    // Create a second isolated tenant B
    const passwordHash = await bcrypt.hash('Other@1234', 10);
    const [tenantB] = await conn.db
      .insert(tenants)
      .values({
        slug: 'other-teacher',
        name: 'أ. سارة محمود',
        title: 'كيمياء ثانوية عامة',
        phone: '01099999901',
        whatsapp: '201099999901',
      })
      .returning();

    await conn.db.insert(users).values([
      {
        tenantId: tenantB.id,
        role: 'teacher',
        name: 'أ. سارة محمود',
        phone: '01099999901',
        passwordHash,
      },
      {
        tenantId: tenantB.id,
        role: 'student',
        name: 'طالب منصة أخرى',
        phone: '01099999902',
        passwordHash,
        studentCode: 'CHM-9001',
      },
    ]);

    const [courseB] = await conn.db
      .insert(courses)
      .values({
        tenantId: tenantB.id,
        title: 'كيمياء عضوية',
        priceEgp: 300,
      })
      .returning();

    await conn.db.insert(activationCodes).values({
      tenantId: tenantB.id,
      courseId: courseB.id,
      code: 'CHM-TENANTB-001',
      status: 'unused',
    });

    // Login as tenant B student
    const studentBLogin = await request(app).post('/api/auth/login').send({
      phone: '01099999902',
      password: 'Other@1234',
      tenantSlug: 'other-teacher',
    });
    expect(studentBLogin.status).toBe(200);
    const tokenB = studentBLogin.body.token as string;

    // Tenant B student CANNOT redeem Tenant A's unused activation code
    const crossRedeem = await request(app)
      .post('/api/student/redeem-code')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ code: 'PHY-2026-A102' });
    expect(crossRedeem.status).toBe(404);

    // Tenant B teacher CANNOT see Tenant A's students or codes
    const teacherBLogin = await request(app).post('/api/auth/login').send({
      phone: '01099999901',
      password: 'Other@1234',
      tenantSlug: 'other-teacher',
    });
    expect(teacherBLogin.status).toBe(200);
    const teacherBStudents = await request(app)
      .get('/api/teacher/students')
      .set('Authorization', `Bearer ${teacherBLogin.body.token}`);
    expect(teacherBStudents.status).toBe(200);
    expect(teacherBStudents.body.students).toHaveLength(1);
    expect(teacherBStudents.body.students[0].studentCode).toBe('CHM-9001');
  });

  it('unlocks course via mock payment, checks in attendance, and builds parent WhatsApp report', async () => {
    const studentToken = await demoLogin('student');
    const teacherToken = await demoLogin('teacher');
    const parentToken = await demoLogin('parent');

    // Unlock Course 3 via Vodafone Cash mock payment
    const dash = await request(app)
      .get('/api/student/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    const lockedCourse = dash.body.courses.find((c: { enrolled: boolean }) => !c.enrolled);
    expect(lockedCourse).toBeTruthy();

    const payRes = await request(app)
      .post('/api/student/payments/mock')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        courseId: lockedCourse.id,
        method: 'vodafone_cash',
        walletPhone: '01011111111',
      });
    expect(payRes.status).toBe(201);
    expect(payRes.body.payment.reference).toMatch(/^VFC-/);

    // Teacher checks in Youssef (STU-1001) on newest attendance session
    const attRes = await request(app)
      .get('/api/teacher/attendance')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(attRes.status).toBe(200);
    const latestSession = attRes.body.sessions[0];

    const checkIn = await request(app)
      .post('/api/teacher/attendance/check-in')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        sessionId: latestSession.id,
        studentCode: 'STU-1001',
        method: 'qr',
        status: 'present',
      });
    expect(checkIn.status).toBe(201);
    expect(checkIn.body.record.studentCode).toBe('STU-1001');

    // Parent dashboard shows WhatsApp wa.me report URL
    const parentDash = await request(app)
      .get('/api/parent/dashboard')
      .set('Authorization', `Bearer ${parentToken}`);
    expect(parentDash.status).toBe(200);
    expect(parentDash.body.student.studentCode).toBe('STU-1001');
    expect(parentDash.body.whatsappReportUrl).toMatch(/^https:\/\/wa\.me\/201022222222\?text=/);
  });

  it('rejects malformed UUIDs, bad JSON, invalid payment phones/cards, and does not truncate attendance', async () => {
    const studentToken = await demoLogin('student');
    const teacherToken = await demoLogin('teacher');

    // Invalid UUIDs return 400 instead of 500
    const badCourse = await request(app)
      .get('/api/student/courses/not-a-uuid')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(badCourse.status).toBe(400);

    const badExam = await request(app)
      .get('/api/student/exams/not-a-uuid')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(badExam.status).toBe(400);

    // Malformed JSON returns 400 instead of 500
    const badJson = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{broken-json');
    expect(badJson.status).toBe(400);

    // Payment modal validation rejects empty/invalid cardLast4 & walletPhone
    const dash = await request(app)
      .get('/api/student/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    const anyCourseId = dash.body.courses[0].id as string;

    const badCard = await request(app)
      .post('/api/student/payments/mock')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId: anyCourseId, method: 'card', cardLast4: '12' });
    expect(badCard.status).toBe(400);

    const badWallet = await request(app)
      .post('/api/student/payments/mock')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ courseId: anyCourseId, method: 'vodafone_cash', walletPhone: 'abc' });
    expect(badWallet.status).toBe(400);

    // Teacher attendance returns ALL seeded records (not truncated at 60)
    const att = await request(app)
      .get('/api/teacher/attendance')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(att.status).toBe(200);
    expect(att.body.records.length).toBeGreaterThan(60);
  });
});
