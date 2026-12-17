# 02 — "PRO" Auto-Reply & Qualification Flow (Messenger & WhatsApp)

> **Owner:** Social Media Specialist · **Goal:** Reply in < 10 seconds when a teacher comments or sends **"PRO"**, qualify them in 3 fast questions, deliver `{DEMO_URL}`, and book a 15-minute call before the lead goes cold.
> **Placeholders to fill before launch:** `{DEMO_URL}`, `{BOOKING_LINK}`, `{WHATSAPP_NUMBER}`, `{SALES_REP_NAME}`.

---

## 1. Trigger Keywords

Configure the automation to trigger on **exact or contains** match for:
- `PRO` · `pro` · `Pro` · `برو`
- `مهتم` · `السعر` · `بكام` · `بكام؟` · `التفاصيل` · `تفاصيل`

*(Tip: Also set up a Facebook **Comment-to-DM** rule on teacher posts for `PRO` / `برو` / `مهتم` / `بكام`: public reply = `"بعتنالك كل التفاصيل ولينك الديمو على الخاص يا مستر 👇"` + instant DM starting at Step 1 below.)*

---

## 2. Flow Overview

```text
Lead sends "PRO" (or keyword)
   │
   ▼
[Message 1: Welcome + Q1 (Subject & Grade)]
   │
   ▼
[Message 2: Q2 (Student Count)]
   │
   ▼
[Message 3: Q3 (Online / Center / Both)]
   │
   ▼
[Message 4: Live Demo Link ({DEMO_URL}) + 4 things to test]
   │
   ├── Replies / Shows Interest ──► [Message 5: 15-Min Call Booking] ──► [Human Handoff]
   │
   └── Goes Silent ───────────────► [Follow-up 1h] ──► [Follow-up 24h] ──► [Follow-up 3 Days]
```

---

## 3. Exact Copy-Paste Flow Messages

### Step 1 — Welcome + Question 1 (Subject & Grade)
```text
أهلاً بحضرتك يا مستر في FixFlow Tech 👋
مبسوطين إنك مهتم بـ «منصتك التعليمية.. باسمك»!

قبل ما أبعتلك لينك الديمو التجريبي والباقة المناسبة ليك، اسمحلي أسألك 3 أسئلة سريعة (هياخدوا 30 ثانية بس) عشان أرشحلك الأنسب لشغلك:

1️⃣ حضرتك بتدرّس مادة إيه ولأي مرحلة؟
(مثلاً: فيزياء 3 ثانوي / عربي ثانوي / إعدادي / مدير سنتر)
```

*(Quick Reply buttons if using Messenger/ManyChat: `ثانوية عامة` · `أولى وتانية ثانوي` · `إعدادي` · `صاحب سنتر`)*

---

### Step 2 — Question 2 (Student Count)
```text
جميل جداً يا مستر، بالتوفيق دايماً 👏

2️⃣ عدد طلابك حالياً تقريباً كام طالب؟
اختار الرقم الأقرب:
1) أقل من 100 طالب
2) من 100 لـ 500 طالب
3) من 500 لـ 2,000 طالب
4) أكتر من 2,000 طالب
```

*(Quick Reply buttons: `أقل من 100` · `100 – 500` · `500 – 2000` · `أكتر من 2000`)*

---

### Step 3 — Question 3 (Work Model: Online / Center / Both)
```text
ممتاز ✅ آخر سؤال:

3️⃣ نظام شغلك حالياً إيه؟
1) أونلاين بس
2) سنتر بس (وعايز تبدأ أونلاين أو تنظم السنتر)
3) سنتر + أونلاين مع بعض
```

*(Quick Reply buttons: `أونلاين بس` · `سنتر بس` · `سنتر + أونلاين`)*

---

### Step 4 — Demo Link Delivery (`{DEMO_URL}`)
```text
تسلم يا مستر! بناءً على إجاباتك، المنصة هتفرق جداً في تنظيم شغلك وتوفير وقتك 🙌

اتفضل لينك الديمو التجريبي شغّال لايف تقدر تجرّبه دلوقتي من موبايلك أو الكمبيوتر 👇
🔗 {DEMO_URL}

جرّب فيه الـ 4 حاجات دول في دقيقتين:
🔒 افتح أي حصة وشوف العلامة المائية المتحركة لحماية الفيديو من التسريب
🎟️ جرّب تفعيل حصة بكود أو دفع إلكتروني (فودافون كاش / فوري / Paymob)
📝 حل امتحان تجريبي وشوف التصحيح التلقائي
📲 شوف لوحة المدرس، حضور الـ QR، وتقرير ولي الأمر على واتساب

🎁 ملحوظة سريعة: حالياً عندنا عرض لأول 5 مدرسين (خصم 40% على التأسيس + شهر دعم فني مجاني).

أول ما تشوف الديمو، قولي إيه رأيك — أو لو حابب نشرحهولك لايف في مكالمة 15 دقيقة قولي «مكالمة» 👍
```

---

### Step 5 — 15-Minute Call Booking
*(Send once the teacher replies after the demo, asks about pricing, or writes "مكالمة")*

```text
ممتاز يا مستر! عشان نجاوب على كل أسئلتك ونورّيك إزاي المنصة هتشتغل باسمك ولوجوك بالظبط، نقدر نعمل مكالمة سريعة مدتها 15 دقيقة (فون أو زووم/جوجل ميت حسب راحتك).

تقدر تحجز الميعاد المناسب ليك مباشرة من هنا:
📅 {BOOKING_LINK}

أو ابعتلي هنا رقم الواتساب بتاعك وقولي يناسبك إمتى:
• بكرة الصبح (11 ص – 2 م)
• بكرة بالليل (6 م – 9 م)

وهنكلمك في الميعاد بالظبط ✅
```

---

### Step 6 — Human Handoff Protocol

**Message sent to the lead when switching from bot/template to a human:**
```text
تمام جداً يا مستر 🙌 معاك {SALES_REP_NAME} من فريق FixFlow Tech.
شفت إجاباتك ومجهزلك التفاصيل والباقة الأنسب لعدد طلابك.
{رد مخصص سريع على سؤاله أو تأكيد ميعاد المكالمة}
```

**Internal Lead Card (copy into your tracking sheet / CRM immediately):**
```text
Name:
Phone / WhatsApp:
Channel: (Messenger / WhatsApp)
Subject & Grade:
Student Count:
Model: (Online / Center / Both)
Demo Sent?: (Yes/No)
Call Booked?: (Date & Time)
Hot/Warm/Cold:
Next Action:
```

**Response SLA:**
- During working hours (Sat–Thu, 10 AM – 8 PM): human takes over within **15 minutes** after Step 3 or any pricing/technical question.
- Label the chat in Meta Inbox / WhatsApp Business: `New PRO` → `Qualified` → `Demo Sent` → `Call Booked` → `Proposal Sent` → `Won / Lost`.

---

## 4. Follow-Up Sequence (No-Reply Recovery)

### Follow-up 1 — After 1 Hour (If stuck at Q1–Q3 OR didn't reply after Demo)

**Case A — Didn't finish the 3 questions:**
```text
يا مستر، لو مشغول دلوقتي ومش فاضي ترد على الأسئلة، ولا يهمك خالص 😊
اتفضل لينك الديمو التجريبي مباشرة تشوفه وقت ما تفضى:
🔗 {DEMO_URL}

وأول ما تجربه ابعتلي أي سؤال وأنا معاك ✅
```

**Case B — Received demo link, didn't reply:**
```text
إزيك يا مستر 👋 لحقت تبص على لينك الديمو؟
لو في أي حاجة وقفت معاك أو محتاج تعرف التكلفة لعدد طلابك بالظبط، ابعتلي بس وهرد عليك في دقيقة 👍
```

---

### Follow-up 2 — After 24 Hours (Demo check + Founding Offer reminder)
```text
صباح الخير يا مستر 👋
حبيت أطمن لو قدرت تجرب الديمو بتاع «منصتك التعليمية.. باسمك» وإيه أكتر ميزة عجبتك فيه (حماية الفيديوهات ولا أكواد التفعيل ولا تقارير ولي الأمر)؟

حبيت أفكرك كمان إن عرض أول 5 مدرسين (خصم 40% على التأسيس + شهر دعم فني مجاني) لسه متاح فيه أماكن محدودة.

تحب نعمل مكالمة سريعة 15 دقيقة النهاردة أو بكرة أورّيك فيها لوحة تحكم المدرس ونحسبلك التكلفة بالظبط؟
```

---

### Follow-up 3 — After 3 Days (Low-pressure, value-first close)
```text
أهلاً يا مستر 👋 عارف إن جدول الحصص والشرح بيكون زحمة جداً الأيام دي.

لو مش فاضي لمكالمة دلوقتي، أقدر أبعتلك فيديو قصير مدته 60 ثانية بيشرح المنصة كلها من أول ما الطالب يدخل لحد ما ولي الأمر يوصله التقرير على واتساب — تشوفه في دقيقة واحدة وتقرر براحتك.

أبعتلك الفيديو؟ 🎥
```

*(If no reply after Day 3: mark lead as `Nurture`, do NOT spam them. Let them see your regular page content and retargeting later.)*

---

## 5. Meta Business Suite Setup Steps (Quick Guide)

### A. Messenger Keyword Auto-Reply (Free — Built into Meta Business Suite)
1. Open **[Meta Business Suite](https://business.facebook.com/)** → Select the **FixFlow Tech** page.
2. Go to **Inbox (البريد الوارد)** → click **Automations (الردود التلقائية)** at the top right.
3. Click **Create Automation (إنشاء رد تلقائي)** → choose **Custom Keywords (كلمات مفتاحية مخصصة)**.
4. Select channel: **Messenger** *(and Instagram once linked)*.
5. Add keywords: `PRO`, `pro`, `برو`, `مهتم`, `السعر`, `بكام`.
6. Paste **Step 1 (Welcome + Q1)** into the message box.
7. *(Optional)* Add Quick Reply buttons under the message (`ثانوية عامة` / `أولى وتانية ثانوي` / `صاحب سنتر`) so teachers tap instead of typing.
8. Save and turn the toggle **ON**.

> **Important limitation of Meta's free tool:** Meta Business Suite's native Custom Keywords only sends **1 automated message** (Step 1).
> - **Day 1–14 (0 budget):** Let Meta send Step 1 automatically, then send Steps 2–5 manually using **Saved Replies** in Meta Inbox (takes 10 seconds per lead while volume is under 30 leads/day).
> - **When ads scale (>20–30 leads/day):** Connect **ManyChat** (free tier up to 1,000 contacts) to automate Steps 1 → 4 + Comment-to-DM + 1h/24h follow-ups automatically.

### B. WhatsApp Business App Setup (Free — No API Required Yet)
1. Open **WhatsApp Business** → Settings → **Business Tools (أدوات الأعمال)**.
2. Turn ON **Greeting Message** and paste the greeting from [01-page-setup.md](file:///D:/fix%20flow%20tech%20project/docs/marketing/01-page-setup.md).
3. Turn ON **Away Message** (Schedule: *Outside of business hours*).
4. Go to **Quick Replies** and save these shortcuts for fast manual flow execution:
   - `/pro1` → Step 1 (Welcome + Q1)
   - `/pro2` → Step 2 (Q2 Student Count)
   - `/pro3` → Step 3 (Q3 Online/Center)
   - `/demo` → Step 4 (Demo Link)
   - `/call` → Step 5 (15-min Call Booking)
   - `/fu1`, `/fu24`, `/fu3d` → The 3 follow-ups
5. Create WhatsApp **Labels**: 🔵 `PRO جديد` · 🟡 `بعتنا الديمو` · 🟠 `مكالمة محجوزة` · 🟢 `عميل` · ⚪ `متابعة لاحقة`.
6. Check labels every morning at 10 AM and evening at 6 PM to fire the 1h / 24h / 3-day follow-ups on time.
