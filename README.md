# GeoAssets

نظام لإدارة الأصول الجغرافية للجهات الحكومية: تسجيل الأصول على الخريطة، وتتبع حالتها، ولوحة متابعة. المشروع ده جزء من تكليف **AI-Assisted Software Development** في سياد، ومتنفذ بالـ AI (Claude Code + OpenAI Codex + Google Antigravity) على دورة حياة كاملة من 6 مراحل.

> **الحالة الحالية (2026-12-14):** Phase 01 — Business Analysis.
> ملف أسئلة الـ Business Owner جاهز للإرسال. **مفيش أي متطلب اتعمد لسه، ومفيش كود.**

## ابدأ من هنا

| عايز تشوف | الملف |
|---|---|
| **أسئلة الـ Business Owner (المطلوب الرد عليها)** | [`docs/01-business/BO_QUESTIONS_v1.md`](docs/01-business/BO_QUESTIONS_v1.md) |
| نص التكليف الرسمي | [`docs/00-assignment/ASSIGNMENT_AR.md`](docs/00-assignment/ASSIGNMENT_AR.md) |
| متطلبات الأعمال كما وصلت | [`docs/00-assignment/BUSINESS_REQUIREMENTS_AR.md`](docs/00-assignment/BUSINESS_REQUIREMENTS_AR.md) |
| التوجيهات اللي وصلت شفهيًا (الميتنج والـ voice notes) | [`docs/00-assignment/VERBAL_GUIDANCE.md`](docs/00-assignment/VERBAL_GUIDANCE.md) |
| بحث المنافسين والتحقق منه | [`docs/01-business/research/RESEARCH_NOTES.md`](docs/01-business/research/RESEARCH_NOTES.md) |
| دورة العمل والـ gates | [`methodology/lifecycle.md`](methodology/lifecycle.md) |
| اختيار الـ Skills وليه | [`methodology/skill-selection.md`](methodology/skill-selection.md) |
| قواعد الـ agents | [`AGENTS.md`](AGENTS.md) |
| سجل القرارات | [`docs/decisions-log.md`](docs/decisions-log.md) |
| سجل الوقت | [`docs/time-log.md`](docs/time-log.md) |
| سجل استخدام الـ AI | [`docs/ai-usage-log.md`](docs/ai-usage-log.md) |

## تقدم المراحل

| # | المرحلة | الحالة | الـ Gate |
|---|---|---|---|
| 00 | Methodology & Setup | ✅ كل الـ skills للـ 6 مراحل متسطبة للـ 3 agents ومتسجلة في `skills-lock.json` | — |
| 01 | Business Analysis | 🟡 الأسئلة جاهزة، مستنيين رد الـ BO | Approved Business |
| 02 | Product Design | ⏳ | Approved Design |
| 03 | Engineering Planning | ⏳ | ⛔ مراجعة الإدارة قبل التنفيذ |
| 04 | Implementation | ⏳ | — |
| 05 | Testing & QA | ⏳ | Exit criteria |
| 06 | Release & Delivery | ⏳ | نسخة شغالة |

## هيكل الـ Repository

```
AGENTS.md / CLAUDE.md     قواعد الشغل لكل الـ agents
skills-lock.json          مصدر كل skill + commit + hash
.claude/skills/           skills بتاعة Claude (منها spec-kit)
.agents/skills/           skills بتاعة Codex و Antigravity
.specify/                 spec-kit (templates + constitution)
methodology/              دورة العمل، اختيار الـ skills، الـ prompt الرئيسي
docs/00-assignment/       التكليف والمتطلبات كما وصلت
docs/01-business/         الأسئلة، البحث، وبعدين الـ Approved Business
docs/02-design/ ...       المراحل الجاية
```

## الأدوار

| الدور | المسؤولية |
|---|---|
| Business Owner | الإجابة على الأسئلة واعتماد المتطلبات (صاحب القرار الوحيد في البيزنس) |
| الإدارة | مراجعة الـ Technical Specification قبل التنفيذ |
| المشارك (Human Owner) | إدارة الدورة، التواصل مع الـ BO، مراجعة كل مخرجات الـ AI واعتمادها |
| Claude | Orchestrator: التحليل، التخطيط، المراجعة، توزيع المهام |
| Codex | تنفيذ ومراجعة تقنية مستقلة |
| Antigravity | بحث، تصميم، مراجعة GIS، اختبار من المتصفح |

## ملاحظات
- التسجيلات وتفريغها **مش موجودة هنا عمدًا** (فيها كلام داخلي). اللي يخص الشغل منها متلخص في `VERBAL_GUIDANCE.md`.
- أي مقترح في الملفات هو **مقترح** لحد ما الـ BO يعتمده كتابةً.
