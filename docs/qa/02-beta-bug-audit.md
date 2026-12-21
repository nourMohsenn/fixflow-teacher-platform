# 02 — Pre-Beta Bug Audit & Vercel Deployment Readiness Report

> **Auditor:** Senior QA & Software Tester  
> **Project:** FixFlow Tech Teacher Platform Monorepo (`packages/shared`, `packages/db`, `apps/api`, `apps/web`)  
> **Goal:** Identify every runtime bug, UX defect, edge case, security flaw, and Vercel deployment blocker before shipping a clean live Beta.

---

## 1. Executive Verdict & Baseline Gate Results

**Verdict: ❌ NOT READY FOR VERCEL BETA DEPLOYMENT (Blocking Defects Found)**

While local static checks and the 5 existing happy-path API tests pass, deep source inspection across 100% of files and live empirical verification uncovered **29 distinct defects & deployment blockers**:

- **3 CRITICAL** (Vercel deployment blockers & complete app breakage when deployed)
- **10 HIGH** (Inescapable UI loops, broken exam timer, wrong answer key saving, silent attendance data truncation, non-transactional code burning, unhandled promise rejections causing infinite spinners, 500 crashes on bad UUIDs, payment modal mismatches, QR scanner stale closures, search race conditions)
- **11 MEDIUM** (Cross-origin cookie/CORS failures, print CSS white-on-white unreadable output, CSV formula injection, video player reset/fullscreen/mobile watermark clipping, misleading 100% attendance for 0-session students, unguarded production demo-login & hardcoded JWT secret, unpublished course access, WhatsApp parent-to-self URL, missing empty states & error boundaries)
- **5 LOW** (Arabic pluralization/RTL polish, missing favicon/404/error pages, UTC date drift on session creation, Express 4 vs `@types/express` 5 mismatch)

### Baseline Verification Commands

| Gate | Command | Result | Notes |
|---|---|---|---|
| Typecheck | `npm run typecheck` | ✅ PASS | 0 TS errors across all 4 workspaces (only passes locally because `dist/` exists after build) |
| API Tests | `npm run test` | ✅ PASS | `5/5` Vitest tests passed in `apps/api/src/api.test.ts` (narrow happy-path coverage) |
| Full Build | `npm run build` | ✅ PASS | Built `@fixflow/shared`, `@fixflow/db`, `@fixflow/api`, `@fixflow/web` (7 Next.js routes). Fails if `apps/web` is built directly without building `@fixflow/shared` first. |
| Seeded Video URL | `HEAD https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4` | ✅ 200 OK | Returns `video/mp4` (~1.13 MB, 5s CC0 clip). Loads reliably online, though duration mismatches lesson labels (48–62 min) and same URL across all 11 lessons triggers `BUG-M04`. |
| Live API Edge-Case Probes | 11 targeted Supertest probes against `createApp` + `seedDemoTenant` | ❌ 11/11 bugs reproduced | Every hypothesized backend bug reproduced cleanly (evidence logged in findings below). |

---

## 2. CRITICAL — Vercel Beta Deployment Blockers

### `BUG-C01` [CRITICAL / VERCEL BLOCKER] — `@fixflow/web` Fails to Build on Vercel Clean Checkout Because `@fixflow/shared` Exports Unbuilt `./dist/*`

- **Files:**
  - `packages/shared/package.json:5-12`
  - `apps/web/package.json:7,12`
  - `apps/web/next.config.ts:3-5`
  - `.gitignore:6` (ignores `dist/`)
  - Missing `vercel.json` at repo root or `apps/web/`
- **Root Cause:**
  1. `packages/shared/package.json` points `"main"`, `"types"`, and `"exports['.']"` to `./dist/index.js` and `./dist/index.d.ts`.
  2. `dist/` is gitignored. On a clean Vercel build, `packages/shared/dist/` does not exist.
  3. Even though `apps/web/next.config.ts` sets `transpilePackages: ['@fixflow/shared']`, Next.js still resolves the package entry point from `exports["."]` -> `./dist/index.js`.
  4. When Vercel is configured with **Root Directory = `apps/web`** (standard monorepo setup), Vercel runs `npm run build` (`next build`) inside `apps/web` without first running `npm --workspace=@fixflow/shared run build`. Build immediately crashes with `Module not found: Can't resolve '@fixflow/shared'` and TypeScript fails to find `@fixflow/shared` types.
  5. If Vercel is configured with **Root Directory = `.` (repo root)**, there is no `vercel.json` and `next` is not in root `package.json`, so Vercel cannot detect Next.js or locate `apps/web/.next`.
- **Repro Steps:**
  1. Clone the repo fresh (or delete `packages/shared/dist`).
  2. Run `npm --workspace=@fixflow/web run build` (simulating Vercel with Root Directory `apps/web`).
  3. Observe immediate module/type resolution failure for `@fixflow/shared`.
- **Fix Recommendation:**
  - Add a `vercel.json` or update `apps/web/package.json` `"build"` script to `"npm --workspace=@fixflow/shared run build && next build"` (or `"cd ../.. && npm run build:packages && npm --workspace=@fixflow/web run build"` in `vercel.json` `buildCommand`), **OR** configure `packages/shared/package.json` to also expose TypeScript source / build via `"prebuild"` before `next build`.
  - Document the exact Vercel Project Settings (Root Directory, Install Command, Build Command, Output Directory) or commit a clean `vercel.json`.

---

### `BUG-C02` [CRITICAL / VERCEL BLOCKER] — Frontend Defaults to `http://localhost:4000` With No Built-In Vercel API / Standalone Beta Mode

- **Files:**
  - `apps/web/src/lib/api.ts:1` (`const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';`)
  - `apps/web/src/app/` (0 Next.js Route Handlers; 100% dependent on external Express API)
  - `packages/db/src/client.ts:71-78` (PGlite writes to `./data/pglite` on local filesystem)
- **Root Cause:**
  - Deploying the Next.js app (`apps/web`) to Vercel without a separately hosted HTTPS backend AND `NEXT_PUBLIC_API_URL` configured causes every browser request to hit `http://localhost:4000/api/...`.
  - On `https://*.vercel.app`, requests to `http://localhost:4000` fail immediately with Mixed Content / Private Network Access / `TypeError: Failed to fetch`.
  - Combined with `BUG-H03` (missing `.catch()` on `demoLogin()` in `/student`, `/teacher`, `/parent`, `/student/courses/[id]`), visiting ANY portal on Vercel hangs forever on a loading spinner.
  - Additionally, `apps/api` cannot simply be deployed as-is to Vercel Serverless Functions because it uses `app.listen()` and defaults to disk-based PGlite (`./data/pglite`), which crashes with `EROFS: read-only file system` on Vercel's read-only deployment filesystem and loses state across cold starts.
- **Fix Recommendation (Pick one clear Beta architecture):**
  - **Option A (Recommended for Zero-Cost Standalone Vercel Beta Preview):** Add Next.js App Router API routes (`apps/web/src/app/api/[...path]/route.ts`) OR a client-side/in-memory Beta Demo Store fallback when `NEXT_PUBLIC_API_URL` is unset (or mount the Express/Hono handlers in Next.js Route Handlers backed by Neon/Supabase `DATABASE_URL` or in-memory seeded PGlite for single-instance demo, with clear reset notice).
  - **Option B (Split Deployment — Production-like Beta):** Deploy `apps/api` to Railway/Render/Fly.io with managed PostgreSQL (`DATABASE_URL` on Neon/Supabase), set `NEXT_PUBLIC_API_URL=https://your-api-domain.com` in Vercel, and fix `BUG-C03` (multi-origin CORS + cross-site cookies + trailing slash normalization).

---

### `BUG-C03` [CRITICAL / VERCEL BLOCKER] — Split Vercel + API Deployment Fails on Multi-Origin CORS, Trailing Slashes, and Cross-Site Cookies

- **Files:**
  - `apps/api/src/app.ts:21-28`
  - `apps/api/src/auth.ts:95-107`
  - `apps/web/src/lib/api.ts:1,39`
- **Root Cause:**
  1. **Single-string CORS (`apps/api/src/app.ts:21`):** `cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000', credentials: true })` does not parse comma-separated origins or `*.vercel.app` preview URLs. Verified live (`TEST9`): setting `CORS_ORIGIN="https://app.vercel.app,http://localhost:3000"` emits the invalid literal header `Access-Control-Allow-Origin: https://app.vercel.app,http://localhost:3000`, causing browsers to block every API call.
  2. **Trailing slash 404 (`apps/web/src/lib/api.ts:1,39`):** If `NEXT_PUBLIC_API_URL` ends with `/` (e.g. `https://api.example.com/`), `${API_BASE}${path}` produces `//api/...`. Verified live (`TEST6`): `GET //api/health` returns **404 Not Found**.
  3. **Cross-site cookie blocked (`apps/api/src/auth.ts:96-107`):** `setAuthCookie` hardcodes `sameSite: 'lax'`, which browsers reject on cross-origin `fetch(..., { credentials: 'include' })` between `*.vercel.app` and an external API domain. Also `clearAuthCookie` omits `httpOnly`, `sameSite`, and `secure`, preventing proper cookie clearing in HTTPS production.
- **Fix Recommendation:**
  - Parse `CORS_ORIGIN` as a comma-separated allowlist (supporting wildcard/preview regex if desired) in `cors({ origin(origin, cb) { ... }, credentials: true })`.
  - Strip trailing slashes in `apps/web/src/lib/api.ts`: `const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/+$/, '');`.
  - Use `sameSite: isProd ? 'none' : 'lax'` and `secure: isProd` in both `setAuthCookie` and `clearAuthCookie`.

---

## 3. HIGH Severity Bugs

### `BUG-H01` [HIGH] — Inescapable Exam Trap When Opening Exam via `/student/courses/[id]?exam=<id>`

- **File:** `apps/web/src/app/student/courses/[id]/page.tsx:51,115-119,261-265,451-455`
- **Root Cause:**
  ```tsx
  useEffect(() => {
    if (initialExamId && data?.course.enrolled && !activeExam) {
      void startExam(initialExamId);
    }
  }, [initialExamId, data?.course.enrolled, activeExam, startExam]);
  ```
  When a student clicks "ابدأ الامتحان" on `/student`, they navigate to `/student/courses/<courseId>?exam=<examId>`. The `?exam=` query parameter is never removed from the URL. When the student clicks **"العودة للفيديو"** (`setActiveExam(null)`) or clicks any lesson in the sidebar (`setActiveExam(null); setSelectedLessonId(lesson.id)`), `activeExam` becomes `null`, immediately re-triggering the `useEffect` and forcefully re-opening the exam!
- **Repro Steps:**
  1. Log in as Student (`/student`).
  2. Click "ابدأ الامتحان" on either exam card.
  3. Click "العودة للفيديو" OR click "الحصة 1" in the sidebar.
  4. **Actual:** Exam immediately re-opens; student is trapped and cannot watch any lesson video.
- **Fix Recommendation:** Track initial auto-open with a `useRef<string | null>(null)` (`handledExamParamRef`) so `?exam=` only triggers once, and strip `?exam=` via `router.replace(\`/student/courses/\${courseId}\`)` when closing the exam.

---

### `BUG-H02` [HIGH] — Exam Countdown Timer Does Nothing at `00:00` & Recreates `setInterval` Every Second

- **File:** `apps/web/src/app/student/courses/[id]/page.tsx:121-129`
- **Root Cause:**
  1. `secondsLeft` is included in the `useEffect` dependency array (`[activeExam, examResult, secondsLeft]`), causing React to tear down and recreate `window.setInterval(..., 1000)` on every single tick (causing cumulative drift).
  2. When `secondsLeft` reaches `0`, the effect simply returns early. It does **not** auto-submit the exam and does **not** disable option buttons. A student can continue answering indefinitely at `00:00`.
- **Repro Steps:**
  1. Start any exam (or create a 2-minute exam from `/teacher`) and wait until timer reaches `00:00`.
  2. **Actual:** Timer freezes at `00:00`, options remain clickable, exam is never auto-submitted.
- **Fix Recommendation:** Use a single interval per exam (depend only on `activeExam?.exam.id` and `Boolean(examResult)`), compute remaining seconds from a `deadlineMs` timestamp (drift-free even when tab is backgrounded), and trigger a single guarded `submitExam()` automatically when remaining seconds hit `0` (with an `autoSubmittedRef` guard to prevent double-submit).

---

### `BUG-H03` [HIGH] — Systemic Auth `useEffect` Causes Double API Fetching on Load & Infinite Loading Spinner on Error

- **Files:**
  - `apps/web/src/app/student/page.tsx:81-88`
  - `apps/web/src/app/teacher/page.tsx:188-195`
  - `apps/web/src/app/parent/page.tsx:36-43`
  - `apps/web/src/app/student/courses/[id]/page.tsx:88-95`
- **Root Cause:**
  All 4 protected pages use:
  ```tsx
  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'student') {
      void demoLogin('student').then(() => loadDashboard());
      return;
    }
    void loadDashboard();
  }, [authLoading, user, demoLogin, loadDashboard]);
  ```
  1. **Double fetch:** When `demoLogin()` succeeds, it calls `setUser(data.user)`, which re-runs the `useEffect` and calls `loadX()`, **while** `.then(() => loadX())` ALSO calls `loadX()` a second time! On `/teacher`, every cold load fires **10 simultaneous requests instead of 5**.
  2. **Infinite spinner + unhandled promise rejection:** There is NO `.catch(...)` on `demoLogin(...)`. If the API is unreachable or returns an error, `setLoading(false)` and `setError(...)` are never called — the page hangs forever on `"جاري تحميل..."` with an unhandled rejection in console.
- **Fix Recommendation:** Remove `.then(() => loadX())` (let the `user` state transition trigger `loadX()` exactly once), wrap `demoLogin()` in `try/catch`, set `error` + `setLoading(false)` on failure, and guard against concurrent `demoLogin` calls with a ref.

---

### `BUG-H04` [HIGH] — Teacher Attendance Table Silently Truncates Older Sessions (`0 Records` Shown Even Though Session Has 16 Students)

- **Files:**
  - `apps/api/src/routes/teacher.ts:492` (`records: records.slice(0, 60)`)
  - `apps/web/src/app/teacher/page.tsx:359-360,932-978`
- **Root Cause:**
  The API returns ALL attendance sessions with accurate counts (`presentCount`, `lateCount`, `absentCount`), but hard-slices `records` to the latest **60 rows across all sessions combined**. Seeded demo data has 6 sessions × 16 students − 1 = **95 records**.
- **Live Reproduction Evidence (`TEST4_ATTENDANCE_TRUNCATION`):**
  - Session 4 (`حل مسائل الدائرة المغلقة`, `2026-12-07`): expected **16** records, API returned **13** (3 students missing).
  - Session 5 (`تطبيقات توصيل المقاومات`, `2026-12-03`): expected **16** records, API returned **0**.
  - Session 6 (`مراجعة التيار الكهربي وقانون أوم`, `2026-11-30`): expected **16** records, API returned **0**.
  - In the UI, the dropdown says `(15/16)` while the table right below says `كشف حضور الحصة المختارة (0 سجل)`!
- **Fix Recommendation:** Accept an optional `?sessionId=<uuid>` query parameter on `GET /api/teacher/attendance` (returning all records for the selected session) or remove the global `slice(0, 60)` limit and paginate/filter by `sessionId`.

---

### `BUG-H05` [HIGH] — Non-Transactional Activation Code Redemption & Mock Payment Permanently Burn Codes / Duplicate Payments on Failure or Revoked Enrollment

- **Files:**
  - `apps/api/src/routes/student.ts:347-418` (`POST /api/student/redeem-code`)
  - `apps/api/src/routes/student.ts:453-507` (`POST /api/student/payments/mock`)
- **Root Cause:**
  1. Both endpoints check `enrollments` with `eq(enrollments.status, 'active')`, ignoring `status = 'revoked'`. Because `enrollments_tenant_student_course_idx` is unique on `(tenant_id, student_id, course_id)` regardless of status, inserting a new enrollment for a previously revoked student throws Postgres error `23505` (HTTP 500).
  2. Neither endpoint uses `db.transaction(...)`. In `redeem-code`, the activation code is updated to `status = 'used'` **before** `enrollments` is inserted. When `enrollments` insert fails, the code is **permanently burned** without enrolling the student!
  3. In `payments/mock`, `payments` is inserted before `enrollments`. Two rapid clicks can both pass the check, insert **two payment rows** (double-counting teacher revenue), and fail the second enrollment with 500.
- **Live Reproduction Evidence (`TEST7`):**
  - Inserting a `revoked` enrollment for Youssef on Course 3 and redeeming `PHY-2026-B201` returned **HTTP 500** (`duplicate key value violates unique constraint "enrollments_tenant_student_course_idx"`), AND `GET /api/teacher/codes` confirmed `PHY-2026-B201` was permanently changed to `status: "used"`, `redeemedByName: "يوسف محمد (STU-1001)"` while Youssef remained unenrolled!
- **Fix Recommendation:** Wrap code update + enrollment upsert (`onConflictDoUpdate` to reactivate revoked enrollment, or fail cleanly inside tx) + payment insert inside `await db.transaction(async (tx) => { ... })`.

---

### `BUG-H06` [HIGH] — Teacher Create Exam Form Silently Saves WRONG Answer Key When Any Earlier Option Is Left Blank & Does Not Reset `qCorrect`

- **File:** `apps/web/src/app/teacher/page.tsx:254-286,848-869`
- **Root Cause:**
  ```tsx
  const cleanedOpts = qOpts.map((o) => o.trim()).filter(Boolean);
  ...
  correctOptionIndex: Math.min(qCorrect, cleanedOpts.length - 1),
  ```
  1. Filtering out empty strings shifts the indices of subsequent options, while `qCorrect` still holds the original unfiltered index (`0..3`). Example: Teacher fills Option 1 (`0`), leaves Option 2 (`1`) blank, fills Option 3 (`2`) and Option 4 (`3`), and selects Option 3 (`qCorrect = 2`). `cleanedOpts` becomes `[opt1, opt3, opt4]`. `Math.min(2, 2)` saves index `2` = **`opt4` (WRONG ANSWER)**!
  2. If the teacher selects a radio button whose text input is blank, it silently saves a different option as the correct answer without showing a validation error.
  3. Lines 281-283 reset `examTitle`, `qText`, `qOpts`, but **forget `setQCorrect(0)`**.
  4. Also note: The UI only supports creating a **1-question exam** (no "إضافة سؤال آخر" button even though the label says `"نص السؤال الأول"`).
- **Fix Recommendation:** Map non-empty options with their original indices, validate that `qOpts[qCorrect]?.trim()` is non-empty, compute the new index of the selected option in `cleanedOpts`, reset `qCorrect` to `0` on success, and consider allowing multiple questions in the builder.

---

### `BUG-H07` [HIGH] — Unvalidated UUID Route Params & Malformed JSON Crash API With HTTP 500

- **Files:**
  - `apps/api/src/routes/student.ts:185,521,608` (`:courseId`, `:examId`)
  - `apps/api/src/app.ts:51-54` (global error handler)
- **Root Cause:**
  Route params `:courseId` and `:examId` are passed directly into Drizzle `eq(table.id, id)` on UUID columns without `z.string().uuid()` validation. Additionally, `app.ts` global error handler treats `body-parser` `SyntaxError` (`status: 400`) as HTTP 500.
- **Live Reproduction Evidence (`TEST1`, `TEST2`, `TEST3`):**
  - `GET /api/student/courses/not-a-uuid` -> **HTTP 500** (`invalid input syntax for type uuid`)
  - `GET /api/student/exams/not-a-uuid` -> **HTTP 500** (`invalid input syntax for type uuid`)
  - `POST /api/auth/login` with body `{bad json` -> **HTTP 500** instead of **400**
- **Fix Recommendation:** Validate `:courseId` and `:examId` with `z.string().uuid().safeParse(...)` (return `400` or `404`), and check `err instanceof SyntaxError && 'status' in err && err.status === 400` in the Express error middleware to return `400`.

---

### `BUG-H08` [HIGH] — Payment Modal Sends `walletPhone` Instead of `cardLast4`, Has Zero Validation, Hides Errors Behind Backdrop, and Leaks State Across Courses

- **Files:**
  - `apps/web/src/app/student/page.tsx:63-66,113-144,415-486`
  - `packages/shared/src/schemas.ts:38-44`
  - `apps/api/src/routes/student.ts:441`
- **Root Cause:**
  1. Switching method to `فيزا / ميزة` (`card`) changes the input label to `"آخر 4 أرقام للبطاقة"`, yet the input still shows pre-filled `'01011111111'` (`walletPhone`), and `handleMockPayment` sends `walletPhone` instead of `cardLast4`.
  2. Zero client or server validation: submitting an empty string `""` or `"xyz"` succeeds with **201 Created** (verified live in `TEST5`).
  3. On payment failure, `setBanner({ type: 'err', ... })` renders behind the `fixed inset-0 z-50` modal backdrop, invisible to the user while the modal remains open.
  4. Closing and opening the modal for another course does not reset `payMethod`, `walletPhone`, or errors; Cancel button isn't disabled while `payBusy` is true; Escape key / backdrop click doesn't close modal.
  5. Backend ignores `cardLast4` completely.
- **Fix Recommendation:** Maintain separate `walletPhone` and `cardLast4` states (reset when modal opens), validate Egyptian phone (`/^01[0125]\d{8}$/`) for `vodafone_cash`/`fawry` and `/^\d{4}$/` for `card` on both client & Zod `superRefine`, and render modal-specific errors inside the modal itself.

---

### `BUG-H09` [HIGH] — QR Scanner Stale Closure Checks Students Into OLD Session + Camera Hardware Leak on Early Unmount

- **Files:**
  - `apps/web/src/components/QrScanner.tsx:40-102`
  - `apps/web/src/app/teacher/page.tsx:322-349,901`
- **Root Cause:**
  1. **Stale closure:** `startCamera()` creates a `setInterval` calling `onScanCode(code, 'qr')`. Because `onScanCode` (`handleCheckIn`) closes over `selectedSessionId` from the render when the camera was opened, switching the session `<select>` while the camera is active causes QR scans to check students into the **previous session**!
  2. **Camera leak:** If the user switches tabs or unmounts `QrScanner` while `navigator.mediaDevices.getUserMedia(...)` is awaiting permission, the resolved `MediaStream` is never stopped — leaving the webcam LED active indefinitely.
  3. **Overlapping async scans:** `setInterval` fires every 500ms regardless of whether a previous `detector.detect` + `onScanCode` request is still running.
  4. **Unhandled rejection:** `handleManualSubmit` calls `await onScanCode(...)` without `try/catch`.
- **Fix Recommendation:** Store `onScanCode` in a ref (`onScanCodeRef.current = onScanCode`), track `mountedRef` to immediately stop `stream` tracks if unmounted during `getUserMedia`, guard interval ticks with an `inFlightRef`, and clear `manualCode` only on successful check-in.

---

### `BUG-H10` [HIGH] — Student Search Has No Debounce and Race Condition Overwrites Newer Results With Stale Responses

- **File:** `apps/web/src/app/teacher/page.tsx:197-207,548-555`
- **Root Cause:**
  `handleSearchStudents` triggers an immediate `apiFetch` on every `onChange` keystroke with no debounce and no `AbortController` or request-ID guard. If a slow response for `"ع"` resolves after a fast response for `"عمر"`, the table silently reverts to stale results. Also, calling `loadAll()` after generating codes/exams overwrites `students` with the full unfiltered list while `studentSearch` still contains text!
- **Fix Recommendation:** Debounce search (`250ms`) inside a `useEffect` on `studentSearch` using `AbortController` (or filter client-side when total students < 500, or pass `studentSearch` consistently).

---

## 4. MEDIUM Severity Bugs

### `BUG-M01` [MEDIUM] — Navbar Role Switcher & Storefront Quick Demo Button Swallow/Throw Unhandled Rejections and Overwrite Logged-In User

- **Files:**
  - `apps/web/src/components/Navbar.tsx:27-30,68`
  - `apps/web/src/app/t/[slug]/page.tsx:86-89,295-303`
- **Root Cause:**
  1. `Navbar.tsx`: `switchRole` calls `await demoLogin(role)` with no `try/catch` and no disabled/loading state. Network errors produce unhandled rejections with zero user feedback. Also, `assistant` role does not highlight the "المدرس" nav button (`user?.role === 'teacher'` only).
  2. `t/[slug]/page.tsx`: `handleQuickStudentDemo` has no `try/catch` and hardcodes `demoLogin('student')` (which always logs into `ahmed-samir`, breaking multi-tenant `/t/<other-slug>` pages!). Furthermore, clicking "اشترك الآن أو جرّب الحصة المجانية" on an unenrolled course when ALREADY logged in as a student overwrites their session with Youssef's demo account and redirects to `/student` instead of `/student/courses/${course.id}`!
- **Fix Recommendation:** Add `try/catch` + error banner + loading state; if `user?.role === 'student'`, navigate directly to `/student/courses/${course.id}` without calling `demoLogin`; pass `slug` into `demoLogin(role, slug)`.

---

### `BUG-M02` [MEDIUM] — Random `studentCode` Collision on Registration & Global `activation_codes.code` Collision Crash With HTTP 500

- **Files:**
  - `apps/api/src/routes/auth.ts:211-224`
  - `apps/api/src/routes/teacher.ts:289-297`
- **Root Cause:**
  1. `auth.ts:211` picks `STU-${Math.floor(2000 + Math.random() * 7999)}` (only 7,999 values -> 50% birthday collision at ~105 students) with a `UNIQUE(tenant_id, student_code)` constraint and **zero retry logic**.
  2. `teacher.ts:289-297` inserts up to 100 random codes into a table with a globally `UNIQUE(code)` constraint without checking collisions or retrying.
- **Fix Recommendation:** Use a retry loop on Postgres error `23505` (or use `crypto.randomBytes` with larger keyspace / DB sequence) for both `studentCode` and activation codes.

---

### `BUG-M03` [MEDIUM] — Print Activation Codes Produces Nearly Invisible White/Cyan Text on White Paper + CSV Formula Injection & Premature Blob Revoke

- **Files:**
  - `apps/web/src/app/globals.css:25-33`
  - `apps/web/src/app/teacher/page.tsx:237-252,663-722`
- **Root Cause:**
  1. `@media print` sets `body { background: #ffffff; color: #000000; }`, but the activation codes table uses hardcoded light utility classes (`text-cyan-300`, `text-slate-200`, `text-slate-400`, `text-emerald-300`) and `.glass-card` dark background (which browsers strip during print). Output is unreadable pale text on white paper!
  2. `exportCodesCsv`: Does not neutralize leading `=`, `+`, `-`, `@` characters (Excel CSV formula injection via `batchLabel` or `courseTitle`). Also calls `URL.revokeObjectURL(url)` synchronously immediately after `a.click()`, which can abort the download in Safari/Firefox.
- **Fix Recommendation:** Add explicit `@media print` rules overriding table/badge colors to black/dark-gray with crisp borders; prefix formula-leading CSV cells with `'`; delay `URL.revokeObjectURL(url)` with `setTimeout(..., 1000)`.

---

### `BUG-M04` [MEDIUM] — Video Player Does Not Reset When Switching Lessons, Watermark Clips Off-Screen on Mobile, and Watermark Disappears in Native Fullscreen

- **Files:**
  - `apps/web/src/components/WatermarkedVideo.tsx:13-20,40-63`
  - `apps/web/src/app/student/courses/[id]/page.tsx:421-425`
- **Root Cause:**
  1. `<video key={videoUrl} ...>` keys by `videoUrl`, NOT `lesson.id`. Because all 11 seeded lessons share the same `SAMPLE_VIDEO_URL`, clicking from Lesson 1 to Lesson 2/3/4 **never resets playback position or state**!
  2. `POSITIONS` includes `left: '62%'` and `left: '58%'`. On narrow mobile viewports (360–390px), a ~220px watermark badge overflows past the right edge and gets clipped by `overflow-hidden`.
  3. Native `<video controls>` fullscreen puts ONLY `<video>` in the browser Top Layer, hiding the DOM watermark overlay completely.
- **Fix Recommendation:** Pass `lessonId` (or `key={activeLesson.id}`) to `WatermarkedVideo`; constrain watermark `left` to `5%–45%` (or use `max-w-[70%]` + `translate-x` clamping); for Beta fullscreen protection, add a custom container fullscreen button (`containerRef.current.requestFullscreen()`) and `controlsList="nodownload noremoteplayback nofullscreen"` (with graceful fallback on iOS Safari).

---

### `BUG-M05` [MEDIUM] — Security: `JWT_SECRET` Hardcoded Fallback & `/api/auth/demo-login` Always Enabled Without Environment Guard

- **Files:**
  - `apps/api/src/auth.ts:17`
  - `apps/api/src/routes/auth.ts:127-176`
- **Root Cause:**
  1. `JWT_SECRET` silently falls back to `'fixflow-demo-secret-change-in-production'` even when `NODE_ENV === 'production'`. Anyone knowing this public string from git can forge valid Teacher/Admin JWTs.
  2. `/api/auth/demo-login` is unconditionally active — any anonymous caller can mint a 7-day Teacher JWT.
- **Fix Recommendation:** Refuse to start (or log loud error) in `NODE_ENV=production` if `JWT_SECRET` is unset/weak; gate `/api/auth/demo-login` behind `process.env.ENABLE_DEMO_LOGIN !== 'false'` (documented clearly in `.env.example` so it's `true` for public Beta demo and `false` for real client production).

---

### `BUG-M06` [MEDIUM] — Brand-New Students With 0 Attendance Sessions Show `100%` Attendance Rate

- **Files:**
  - `apps/api/src/routes/student.ts:157`
  - `apps/api/src/routes/parent.ts:143`
  - `apps/api/src/routes/teacher.ts:95`
- **Root Cause:** `total > 0 ? Math.round(...) : 100`. Verified live (`TEST8`): a newly registered student with `{ present: 0, late: 0, absent: 0, total: 0 }` is shown `ratePct: 100`, contradicting `GET /api/teacher/students` which returns `null` (`—`).
- **Fix Recommendation:** Return `0` or `null` when `total === 0` and display `"لا توجد حصص بعد"` / `"—"` in the UI.

---

### `BUG-M07` [MEDIUM] — Unpublished Courses (`published: false`) Remain Accessible & Purchasable via Direct Course ID

- **Files:** `apps/api/src/routes/student.ts:187-191,365-369,442-446`
- **Root Cause:** `GET /api/student/courses/:courseId`, `POST /api/student/redeem-code`, and `POST /api/student/payments/mock` do not filter `eq(courses.published, true)`. Verified live (`TEST11`): a draft course returned `200 OK` with full metadata.
- **Fix Recommendation:** Add `eq(courses.published, true)` to student course queries and purchase/redemption checks.

---

### `BUG-M08` [MEDIUM] — Parent Portal WhatsApp CTA Opens Chat With Parent's Own Phone Number

- **Files:**
  - `apps/api/src/routes/parent.ts:146-157`
  - `apps/web/src/app/parent/page.tsx:78-86,219-230`
- **Root Cause:** `parent.ts` passes `parentPhone: parent.phone` into `buildParentReport`, creating `https://wa.me/201022222222?text=...`. On the Parent Portal, the button says `"إرسال التقرير على واتساب"` — clicking it opens a WhatsApp chat with the parent's own number (which is awkward on mobile/web unless intended as a Teacher-side button).
- **Fix Recommendation:** Either clarify the label (`"مشاركة التقرير عبر واتساب"`) and use `https://wa.me/?text=...` (opens WhatsApp contact picker so the parent can share with family/self) or add a `"تواصل مع المدرس على واتساب"` link using `tenant.whatsapp`, and ALSO expose the per-student "إرسال تقرير لولي الأمر على واتساب" button inside the **Teacher** Students tab!

---

### `BUG-M09` [MEDIUM] — 14-Day Revenue Chart Bucketing Has Local-vs-UTC Timezone Misalignment Near Midnight

- **File:** `apps/api/src/routes/teacher.ts:106-124`
- **Root Cause:** `label` is built from local server date (`d.getDate()`, `d.getMonth() + 1`), while bucket key `iso` uses UTC (`d.toISOString().slice(0, 10)`). Between `00:00` and `02:00/03:00` Cairo time (`UTC+2`/`UTC+3`), `label` is 1 day ahead of `iso`, misaligning bars and tooltips. Same UTC-vs-local issue in `teacher/page.tsx:306` (`sessionDate: new Date().toISOString().slice(0, 10)`).
- **Fix Recommendation:** Format both `iso` and `label` in the same timezone (explicitly `Africa/Cairo` or consistent UTC) using `Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' })`.

---

### `BUG-M10` [MEDIUM] — Raw English `TypeError: Failed to fetch` Shown in Arabic UI & No Request Timeout

- **File:** `apps/web/src/lib/api.ts:26-51`
- **Root Cause:** When the API server is offline or blocked by CORS, `fetch()` rejects with a raw English `TypeError: Failed to fetch` (Chrome) or `Load failed` (Safari), which surfaces directly inside Arabic error boxes. Also no timeout is configured.
- **Fix Recommendation:** Wrap `fetch` in `try/catch` with `AbortSignal.timeout(15000)` and translate network/timeout errors into a clear Arabic `ApiError('تعذر الاتصال بالخادم — تأكد من اتصالك بالإنترنت وحاول مجدداً', 0)`.

---

### `BUG-M11` [MEDIUM] — Minor Functional & UX Gaps Across Student / Teacher / Parent Portals

- **`apps/web/src/app/student/courses/[id]/page.tsx:501-504`:** Failed exam attempt badge in sidebar renders in green (`text-emerald-300`) instead of rose/red when `!ex.latestAttempt.passed`.
- **`apps/web/src/app/student/courses/[id]/page.tsx:365-372,451-455`:** No confirmation dialog when clicking a lesson mid-exam (silently discards all selected answers) and no count/warning of unanswered questions before submitting (easy to accidentally submit 0 answers).
- **`apps/web/src/app/student/page.tsx:199-205`:** Quick demo code button hardcodes `PHY-2026-A101` even after Course 2 is already unlocked / code already used (returns 409 when clicked again).
- **`apps/web/src/app/teacher/page.tsx:296-320`:** `handleCreateSession` has no `busy`/`disabled` guard -> double-click creates duplicate sessions.
- **`apps/web/src/app/student/page.tsx:379` & `apps/web/src/app/parent/page.tsx:165,202`:** Missing empty states for `recentAttendance`, `attendanceHistory`, and `activeCourses`.
- **`apps/api/src/routes/student.ts:604-703`:** Unlimited exam retakes & no server-side timer enforcement (student sees `correctOptionIndex` in response breakdown and can immediately resubmit for 100%). Acceptable for demo practice mode, but should be explicitly labeled "وضع التدريب (إعادة متاحة)" or capped before real teacher exams.
- **`packages/shared/src/schemas.ts:65-70,85`:** `createExamQuestionSchema` doesn't enforce `correctOptionIndex < options.length` at the schema level (only in route handler), and `sessionDate` regex `/^\d{4}-\d{2}-\d{2}$/` accepts impossible dates like `2026-99-99`.

---

## 5. LOW Severity Bugs & Polish

### `BUG-L01` [LOW] — Missing `favicon.ico`, `error.tsx`, and Custom Arabic `not-found.tsx`
- **Location:** `apps/web/src/app/`
- **Impact:** Every page visit logs a `404 /favicon.ico`; unexpected client exceptions show Next.js's default English error screen instead of a branded Arabic recovery UI; unknown routes show English `"404: This page could not be found"`.

### `BUG-L02` [LOW] — `apps/api/package.json` Uses Express 4 Runtime With `@types/express` 5 Types
- **File:** `apps/api/package.json:20,28` (`"express": "^4.21.2"`, `"@types/express": "^5.0.1"`)
- **Impact:** Express 5 type signatures differ slightly from Express 4 (e.g., `req.params` array union forcing `paramStr()` workaround, async error handling semantics). Align to `@types/express@^4.17.21` or upgrade runtime to `express@^5`.

### `BUG-L03` [LOW] — Attendance Re-Check-In Returns `201 Created` With Identical Message & Omits `tenantId` in `UPDATE WHERE`
- **File:** `apps/api/src/routes/teacher.ts:584-606`
- **Impact:** Re-scanning an already checked-in student silently overwrites `scannedAt` and returns `201` with the same message instead of telling the assistant `"تم تحديث حالة الحضور (مسجل مسبقاً)"`. Also `UPDATE` should include `and(eq(attendanceRecords.id, existing.id), eq(attendanceRecords.tenantId, tenantId))` for defense-in-depth.

### `BUG-L04` [LOW] — Arabic Pluralization & RTL Polish
- **Files:**
  - `apps/web/src/app/student/courses/[id]/page.tsx:338` (`({q.points} درجات)` -> `"2 درجات"` instead of `"درجتان"` / `"1 درجة"`).
  - `apps/web/src/app/t/[slug]/page.tsx:170-172` (`+{count}` should wrap in `<span dir="ltr">+...</span>` so `+` renders consistently in RTL).
  - `apps/web/src/app/teacher/page.tsx:628-636,828-835` (clearing numeric inputs displays `0` due to `Number("") === 0`).

### `BUG-L05` [LOW] — `packages/db/src/schema.ts` Minor Schema Drift vs `init.ts`
- **Files:** `packages/db/src/schema.ts:41,46` vs `packages/db/src/init.ts:28,32`
- **Impact:** `linkedStudentId` lacks a foreign key reference (`ON DELETE SET NULL`), and `users_tenant_student_code_idx` is partial in `init.ts` (`WHERE student_code IS NOT NULL`) vs non-partial in `schema.ts`.

---

## 6. Recommended Fix Order for Clean Vercel Beta Release

1. **Vercel Architecture & Build (`BUG-C01`, `BUG-C02`, `BUG-C03`):**
   - Fix `@fixflow/shared` build/resolution + add `vercel.json`.
   - Decide & wire the Beta backend strategy (Next.js API routes / standalone demo mode OR hosted API + Neon Postgres + multi-origin CORS + trailing-slash strip + `sameSite: 'none'`).
2. **Core Interactive Flows (`BUG-H01` through `BUG-H10`):**
   - Fix `?exam=` re-open trap & exam timer `00:00` auto-submit.
   - Fix `useEffect` double-fetch & infinite-spinner error handling on all 4 portals.
   - Fix attendance `records.slice(0, 60)` truncation + QR scanner stale closure/camera leak.
   - Wrap code redemption & mock payment in DB transactions with revoked-enrollment handling.
   - Fix exam builder sparse-option `correctOptionIndex` bug + search debounce/AbortController + payment modal validation & `cardLast4` + UUID param validation + malformed JSON `400` handler.
3. **Beta Polish & Security Hardening (`BUG-M01`–`BUG-M11`, `BUG-L01`–`BUG-L05`):**
   - Fix `WatermarkedVideo` `key={lesson.id}` & mobile watermark bounds, print CSS, CSV injection, Arabic network errors, `ENABLE_DEMO_LOGIN` + `JWT_SECRET` production guards, empty states, and Arabic `not-found.tsx` / `error.tsx` / favicon.
4. **Re-verify:** Expand Vitest tests to cover every fixed regression, run `npm run typecheck && npm run test && npm run build`, and test a fresh clean Vercel build!
