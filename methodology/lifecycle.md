# دورة العمل — 6 مراحل

المرجع: نص التكليف + `docs/00-assignment/VERBAL_GUIDANCE.md`. كل مرحلة ليها مخرجات مكتوبة في `docs/` وموافقة قبل اللي بعدها.

| Phase | المخرجات | الـ Skills الأساسية | Gate | هيتقيّم على |
|---|---|---|---|---|
| **01 Business Analysis** | بحث المنافسين · أسئلة الـ BO (options + pros/cons + توصية) · سجل إجابات الـ BO · Features `F-xx` بـ acceptance criteria (Given/When/Then) · scope in/out · NFRs · glossary | research, competitor-analysis, grilling, domain-modeling, to-questionnaire, create-prd, speckit-specify/clarify/checklist | **Approved Business** مكتوبة من الـ BO | إننا ما افترضناش، جودة الأسئلة والمقترحات، اكتمال الـ features |
| **02 Product Design** | User flows · شاشات `D-xx` مربوطة بـ F-xx · prototype (RTL + LTR، Desktop + Mobile) · design system بسيط | prototype, Impeccable, web-design-guidelines | **Approved Design** | الربط بالـ features، البساطة، الـ UX في الميدان |
| **03 Engineering Planning** | Architecture · ADRs (stack، الخريطة، الـ DB، الـ auth، الـ hosting) · data model · API contract · test strategy · Tasks `T-xx` · **Technical Specification** | speckit-plan/tasks/analyze, codebase-design, domain-modeling, security-threat-model, to-tickets | ⛔ **مراجعة الإدارة — STOP** | جودة القرارات وتبريرها، تجنب التعقيد |
| **04 Implementation** | كود · unit tests قبل الكود · PR لكل task مربوط بالـ issue · CI أخضر | codex-delegate, tdd, diagnosing-bugs, code-review, verification-before-completion | Review لكل PR | جودة الكود والتحكم في مخرجات الـ AI |
| **05 Testing & QA** | Test cases `TC-xx` · E2E (Playwright) + API (Postman) · Bugs `B-xx` · retest · traceability · test report | playwright-cli, Playwright Test, postman, security-best-practices | Exit criteria (مفيش critical مفتوح) | تغطية المتطلبات، جودة الـ bugs |
| **06 Release** | Build الـ FE و BE · طريقة تشغيل · release notes بالـ features · tag | pr, retro, release-readiness | نسخة شغالة | إنها شغالة وكاملة |
| **التسليم** | App شغال · repo بالـ history · مخرجات كل المراحل · الـ skills والـ instructions · تقرير (الخبرة، الوقت، التحديات، النتائج) | — | — | إدارة الوقت والمجهود |

## نظام الـ IDs (Traceability)
`F-xx` Feature → `D-xx` Screen → `T-xx` Task → `TC-xx` Test case → `B-xx` Bug → Release notes.
`Q-xx` سؤال للـ BO · `P-xx` مقترح · `DEC-xx` قرار معتمد.

## حالة المتطلب
`Proposed` (مننا) → `Asked` (اتبعت للـ BO) → `Approved` / `Rejected` / `Deferred` (رد الـ BO، مكتوب).
متطلب مش `Approved` ما يدخلش الـ spec.

## مؤجل عمدًا
- Governance (Epics، boards) — G8.
- Quality Matrix الكاملة — G11.
