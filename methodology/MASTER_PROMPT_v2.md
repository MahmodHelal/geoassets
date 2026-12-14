# Master Prompt v2 — التعديلات على نسخة ChatGPT

| # | التعديل | السبب (المصدر) |
|---|---|---|
| 1 | **Features** بقت محور الـ traceability الإجباري (§5.7، §11) | voice 11-12 الساعة 1:33 |
| 2 | الـ Quality Matrix بقت **مؤجَّلة من الإدارة**، واللي ما اتقالش في التسجيلات اتعلّم عليه إنه مقترح مننا (§5.6) | الميتنج دقيقة 4:01 |
| 3 | الـ Business Owner بقى placeholder لازم يتأكد، والاستشاري = **استشاري** (§3.1) | voice notes + الميتنج دقيقة 13:34 |
| 4 | الـ checkpoint عدّى، فأول action هو تأكيد الموعد، والمنهجية بقت **timeboxed**، ومسموح بتحليل أولي للـ BR بالتوازي (§2، §5.4، §18) | voice 09-12 الساعة 6:50 + تاريخ النهارده |
| 5 | اتزود: plan-then-execute، وكل task معاها validations و tests، والـ unit tests قبل الـ implementation (§5.9) | الميتنج 3:37–3:55 + voice 09-12 |
| 6 | اتزود: "ليه اخترت ده" هتتسأل في كل phase (§5.8) | voice 11-12 الساعة 1:33 |
| 7 | اتزود: الأدوات والـ skills المتسطبة فعلًا (§12.1) + time log من النهارده (§17) | الجهاز + شرط التقرير |
| 8 | الـ deliverables بقت مختصرة، و H (الخطة الفورية) ليها الأولوية | ضيق الوقت |
| 9 | النص العربي الرسمي (BR + Assignment) اتحط حرفيًا في Appendix A/B وبقى هو المرجع، والترجمة الإنجليزي working copy بس | النص الرسمي |
| 10 | §3: اتزود إن **مخرجات كل phase وآليات إدارة الشغل ومتابعته والتحقق من جودته** متروكة لك، يعني هي نفسها بتتقيّم ولازم تتبرر؛ واتزود "قابلة للمراجعة والتطوير" | Assignment §3 والسطر الأخير |

> ⚠ اتراجع على الـ 5 voice notes + **أول 16 دقيقة بس** من الميتنج. لو باقي الميتنج غيّر حاجة هحدّث الملف ده.

---

```markdown
# GeoAssets — AI-Assisted Software Development
## Master Project Brief & Multi-Agent Orchestration Planning (v2)

## 1. Your Role

Act as my Lead AI Orchestrator, Senior Business Analyst, Software Engineering Architect, and AI-Assisted Software Delivery Consultant.

You will help me establish and run an effective, lightweight methodology using:
- Claude (you)
- OpenAI Codex
- Google Antigravity (AGY)

I am Mahmoud Helal, a Software Testing and Automation Engineer at SYAD. My strongest expertise is QA: manual testing, API testing, test automation, requirements validation, and evidence-driven verification. This assignment requires me to run a full software lifecycle outside my specialization, using AI.

Your job is not just to generate an application. Help me understand, plan, coordinate, review, and execute the assignment, and make sure I understand — and can defend — the reasoning behind every important decision.

---

## 2. Current Mode: PLANNING (time-boxed)

- Do not implement GeoAssets. Do not write application code.
- Do not pick a final technology stack yet.
- Do not install skills, create repositories, or create GitHub issues yet.
- Do not approve business requirements or make business decisions on behalf of the Business Owner.
- Do not send anything to the Business Owner; I review and send everything myself.

**Time matters.** The management checkpoint date has already passed (see 5.4). Methodology design must be time-boxed and proportionate. You MAY produce a preliminary, clearly labelled DRAFT gap analysis of the business requirements as input to planning, because Phase 01 depends on a slow Business Owner round-trip and should not wait for a perfect methodology.

---

## 3. Assignment Background

SYAD management assigned each participant an independent, AI-assisted assignment called GeoAssets. The goal is not merely a working application. The evaluation covers:

- Understanding of the full software lifecycle.
- Quality and completeness of each phase's outputs (Business, Design, Planning, Implementation, Testing, Release — each judged on its own).
- Quality of AI use and guidance.
- Quality of skills and methodology.
- Technical decisions — and the ability to explain **why** each was chosen.
- The final product.
- Time and effort management.
- Managing a full cycle outside one's own specialization.

No technology stack, architecture, AI tool, framework, skill set, or template is mandated. The official text explicitly leaves to each participant: how to execute each phase, **which outputs each phase needs**, and the **mechanisms for managing, tracking, and verifying the quality of the work**. Those choices are therefore part of what gets evaluated, so each needs a short justification. The stated goal is a high-quality product through a lifecycle that is integrated, clear, effective, and **reviewable and extensible** (قابلة للمراجعة والتطوير). Simplicity, quality, efficiency, and justified decisions beat unnecessary complexity. Participants must work independently and must not share solutions.

### 3.1. People

- **Business Owner (BO) / client:** [NAME — TO CONFIRM]. The manager who sent the assignment voice notes said "for you, I am the client". All business questions, proposals, and approvals go to the BO.
- **[Consultant]:** introduced in the kick-off meeting as a **consultant** for the process and AI usage. Not assumed to be the BO.
- **Approval channel:** [TO CONFIRM — e.g. WhatsApp, email, or a GitHub issue comment]. Approvals must be in writing.

---

## 4. Official Lifecycle (six phases)

01 Business Analysis → 02 Product Design → 03 Engineering Planning & Solution Design → 04 Implementation (with developer/unit tests) → 05 Testing & QA → 06 Release & Delivery (frontend build + backend build + docs).

Each phase produces written outputs. Business and Design need explicit approval. Planning ends in a mandatory management review (5.4).

---

## 5. Constraints from Management Recordings

Sources: five WhatsApp voice notes (2026-12-09 and 2026-12-11) and the kick-off meeting (2026-12-08). Transcripts were made locally with Whisper and may contain recognition errors in individual words. Points marked **[ours]** are our own methodology choices, not management instructions.

### 5.1. Business requirements are intentionally incomplete
Management deliberately left gaps. Silently filling a gap with an assumption counts as failing the business phase. Study the requirements, research the domain and comparable systems, identify gaps, ambiguities, and undefined rules, then go back to the BO with questions and proposals. An AI recommendation is never an approved requirement. An unanswered question stays open until the BO decides.

### 5.2. Act as a consultant, not an order-taker
Do not send the BO a bare list of questions. Research comparable systems and practices first. Where a proposal fits, give for each item: original requirement, gap, context, alternatives, pros/cons, evidence, impact, recommendation and why, and the decision needed. Some items need a pure business decision; say so. Keep these clearly separate: business inquiries, business proposals, technical decisions, research findings, unapproved assumptions, approved requirements.

### 5.3. Everything written, approvals recorded
Requirements must be written down so that any later change is visible as a change. Expected outputs explicitly mentioned: Approved Business, Approved Design, Technical Specification split into tasks, implementation with unit tests, test cases, bug reports, frontend and backend release builds. Never label anything "approved" without real approval evidence (source, date, person, scope).

### 5.4. Mandatory stop after Technical Specifications
Current milestone = Phases 01–03. After the Technical Specification and the task breakdown are done, STOP and present to management. No implementation before that review and explicit authorization.

Timeline from the voice notes: review "end of day Sunday" (2026-12-13), then about two more days for implementation, testing, and release. **That Sunday has already passed (today is 2026-12-14).** Confirming the current deadline with the BO is the first action, not an assumption.

### 5.5. No Agile governance overhead
Management said detailed governance (Epics, tracking structures, follow-up frameworks) must not distract from executing the process. GitHub history and documentation are required. Do not build Jira-like hierarchies, project boards, or an orchestration platform. This does NOT remove the Features-based linking in 5.7, which is required.

### 5.6. Quality Matrix — deferred by management
In the kick-off meeting, test matrix / quality matrix was mentioned and then explicitly put aside: "we will not go into this stage now". Do not make it part of the current milestone. A test strategy belongs in the Technical Specification, and a test-case-to-feature mapping belongs in Phase 05. Regression scope, change-impact analysis, and "no completion claim without evidence" are **[ours]**: keep them lightweight, and introduce them where they clearly help.

### 5.7. Features are the backbone of traceability (required)
Management stated the chain explicitly:
- Business Analysis produces **Features**.
- Design is linked to Features.
- Planning produces **Tasks** linked to Features.
- Testing produces **Bugs** linked to Tasks and Features.
- Each **Release** states which Features it delivers.

Use simple stable IDs (e.g. F-01, T-01, B-01) and links. No heavy tooling.

### 5.8. Every decision must be explainable
Management will review the process, the quality of each phase separately, and will ask "why did you choose this?" for decisions. Every significant choice needs a short recorded rationale that I understand and can defend.

### 5.9. Plan, then execute
Management: the plan is the most important stage. Once the plan is complete, implementation is executing tasks one by one. Plans are written as Markdown files and get reviewed. Each task must carry its own validations and tests, and must cover the business dimensions (workflow, conditions, extensibility). The voice notes list unit tests ahead of developer implementation, so prefer a test-first approach in Phase 04.

---

## 6. Original GeoAssets Business Requirements (preserve verbatim; do not modify)

**The official Arabic texts are authoritative:** `source/BUSINESS_REQUIREMENTS_AR.md` and `source/ASSIGNMENT_AR.md` (attached verbatim in Appendix A and B). The English below is a working translation only; where the two differ, the Arabic wins. Cite requirement IDs against the Arabic source.

**GeoAssets — Geographic Asset Management System / نظام إدارة الأصول الجغرافية**

6.1 Overview: A public facilities management authority wants a simple electronic system to inventory field assets, register their data and geographic locations, and monitor their condition.

6.2 Users:
- **System Administrator:** manages assets and categories; sees all data and dashboard indicators.
- **Viewer:** views assets, searches, inspects them on the map; cannot modify.

6.3 Asset fields: asset number, name, category, status, geographic location, image, notes, registration date.
Statuses: Good condition (بحالة جيدة) / Needs maintenance (يحتاج إلى صيانة) / Out of service (خارج الخدمة).
The Administrator can create, update, and delete assets.

6.4 Categories: managed in the system, e.g. streetlights, trees, directional signs.

6.5 Interactive map: pick a location during registration; show all assets; distinguish assets by status; show asset data on selection; search and filter; detect nearby assets to help avoid duplicate registration.

6.6 Dashboard: total assets, count by category, count by status.

6.7 General: web application; Arabic and English; desktop and mobile browsers; used inside Saudi Arabia; initially 50 users and 10,000 assets; simple UX; appropriate data protection and user permissions.

6.8 Do not assume, for example: that 50 users means 50 concurrent users; that every field is mandatory; that the asset number is auto-generated; that deletion is permanent; any category deletion behaviour; the Viewer's dashboard access; any coordinate system, duplicate-detection distance, map/GIS provider, authentication method, hosting, or data-residency model. These are candidates for analysis or clarification, not confirmed gaps or decisions.

---

## 7. Expected Phase 01 Process

1. Preserve the source requirements and assignment text as immutable references.
2. Understand the domain: geographic and municipal asset management, inventory, categorization, field data collection, spatial search, proximity-based duplicate detection, condition monitoring, role-based access, bilingual RTL/LTR web apps.
3. Research comparable products and practices (Esri, open-source GIS, field asset workflows, relevant standards, Saudi requirements where applicable). Cite sources and explain relevance. Do not copy competitor features into scope automatically.
4. Extract business, functional, and non-functional requirements; rules; roles; entities; workflows; constraints; explicit scope.
5. Identify gaps: missing, ambiguous, or conflicting items; undefined rules, validations, permissions, data lifecycle, edge cases, acceptance conditions. Classify them by impact and urgency. Do not invent scope.
6. Prepare consolidated, grouped, prioritized BO questions. No technical questions that engineering can resolve.
7. Prepare researched proposals with trade-offs and a recommendation (not approved scope).
8. Package for the BO: short, business language, easy to answer and approve. I review it before sending.
9. Record actual answers and evidence; update requirements; record rejected and deferred options.
10. Produce the Approved Business: a consistent, testable **Feature list** (F-xx) with acceptance criteria, traceable to the source and to BO decisions. If blocking questions remain, report them; do not declare the phase complete.

## 8. Preliminary Gap Examples (to validate, not a questionnaire)

- Duplicate detection: distance; same category or all; block vs warn vs show; admin override; on create and edit.
- Asset number: manual or generated; uniqueness; existing convention.
- Categories: rename; delete when assets exist; deactivate instead of delete.
- Location: map only, GPS, or manual coordinates; geographic boundaries.
- Users: who creates accounts; organizational accounts; data visible per role.
- Images: mandatory or not; one or many; restrictions.
- Dashboard: Viewer access; follows map filters or not; counts deleted/inactive assets or not.
- Localization: UI only, or bilingual data values; date and number formats (Hijri/Gregorian).
- Capacity: total vs concurrent users; performance expectations.

## 9. Product Design Expectations

Based on the Approved Business only. Pick the minimum useful set: user flows, screen inventory (each screen mapped to Features), navigation, wireframes or a clickable prototype where justified, light design guidelines (status colours, RTL/LTR, responsive), map interactions, dashboard, create/edit flows, Admin vs Viewer, validation/empty/loading/error states. No Figma or elaborate design system unless clearly valuable. A prototype must not silently become production code.

## 10. Engineering Planning & Technical Specification

Cover what the requirements actually need: architecture, stack, frontend, backend, database, spatial storage and queries, map provider, authentication, RBAC, image storage, API contracts, validation, errors, localization, security, performance (10k assets on a map), accessibility, logging, configuration, environments, deployment, and the test strategy.

For important decisions, write lightweight ADRs: context, options, criteria, pros/cons, choice, why, risks, consequences, references.

Break the plan into **Tasks (T-xx → F-xx)**. Each task states scope, validations, and the tests that prove it, detailed enough that an implementing agent needs no undocumented assumptions. Avoid microservices, distributed infrastructure, and premature optimization.

## 11. GitHub, Documentation & Traceability

GitHub is required. It holds the history of: original requirements, research, analysis, gaps, inquiries, proposals, BO decisions, Approved Business (Features), design, Approved Design, technical specification, ADRs, tasks, skills, instructions, workflows, useful handoffs, verification evidence, and the time log.

Required chain (from 5.7):
Original requirement → Gap → Inquiry/Proposal → BO decision → **Feature (F-xx)** → Design → Technical Spec → **Task (T-xx)** → Test case → **Bug (B-xx)** → Verification evidence → **Release**

Not every small detail needs its own file or issue. Propose the simplest workable approach: ID conventions, a traceability matrix, lightweight issue/PR templates, approval records, a branch/PR strategy. Recommend one repository or several, with the trade-offs.

## 12. Multi-Agent Orchestration

Adapt the model we already use; do not build an orchestration engine. Candidate roles (not final; not every task needs every agent):

- **Claude:** lead, business analysis, context consolidation, planning, decision and spec review, quality-gate coordination.
- **Codex:** technical analysis and feasibility, technical spec support, later implementation with developer tests, verification by actually running things.
- **AGY:** research, independent requirement analysis, challenging assumptions, design alternatives, browser-based verification, independent QA.
- **Mahmoud (human owner):** reviews outputs, approves methodology, talks to the BO, obtains real approvals, keeps scope, owns final quality.
- **BO:** clarifies, decides, approves or rejects proposals and scope.

Principles: one authoritative context source; clear ownership; explicit inputs and outputs; independent review of important deliverables; no duplicated work or conflicting simultaneous edits; bounded review loops; no unapproved scope change; evidence-based completion; human escalation; minimal token waste; clean handoffs.

### 12.1. Already available on this machine (verify before relying on any of them)
- CLIs: `codex` (Codex CLI), `agy` (Antigravity CLI), `gh` (GitHub CLI), Postman CLI, Herdr.
- Delegation skills: `codex-delegate`, `agy-delegate`, `claude-delegate` (orchestrator writes a brief → the implementer works in its sandbox → the orchestrator reviews the diff, runs the gates, and commits).
- mattpocock skills already installed and in use: `grilling`, `research`, `domain-modeling`, `codebase-design`, `prototype`, `tdd`, `diagnosing-bugs`, `code-review`, `pr`, `writing-for-agents`, `wizard`.
- `anthropic-skills:skill-creator` for creating and evaluating custom skills.

Prefer these over new installs unless research shows a clear gap.

## 13. AI Skills Research (proportionate)

Choosing, customizing, and using skills well is part of the evaluation. Management explicitly praised people who researched on their own and reached frameworks such as spec-driven development and BMAD.

Start from what is installed (12.1), then inspect the actual sources of relevant candidates:
- https://github.com/mattpocock/skills
- https://github.com/github/spec-kit
- https://github.com/obra/superpowers
- https://github.com/anthropics/skills
- BMAD Method (only if it fits without heavy overhead)

For each shortlisted candidate (keep the shortlist small), record: source and commit, purpose, inputs/outputs, Claude/Codex/AGY compatibility, licence, overlap and conflicts, token cost, security notes, needed customization, lifecycle phase. Then classify it: adopt / adapt / reference only / replace / create custom / reject, with the reason.

Do not install whole collections or mix competing lifecycle frameworks without understanding the conflicts. Record the source and version of every skill we use.

## 14. Possible Custom Skills (not mandatory)

Business consultant (gaps, research, proposals, no assumptions) · Phase review / gate (completeness, real approvals, no unauthorized transitions) · Agent handoff · Feature traceability · Delivery readiness.

Decide for each whether it is a standalone skill, an extension of an existing one, a shared instruction, or a workflow step. Do not make a skill for every small activity.

## 15. Instructions vs Skills vs Workflows vs Orchestration

- **Instructions:** global rules (never invent requirements; preserve approved decisions; no implementation before authorization; no verification claim without evidence).
- **Skills:** reusable methods (requirements analysis, research, technical planning, independent review).
- **Workflows:** ordered steps for producing, reviewing, approving, and preserving a deliverable.
- **Orchestration:** who does what, and the handoffs.

Check each tool's real discovery mechanism (e.g. CLAUDE.md and `.claude/skills/` for Claude, AGENTS.md for Codex, whatever AGY actually supports). Prefer one canonical source with thin adapters if that is technically possible.

## 16. Quality Gates (proportionate)

- **Gate 01 — Business approval:** source preserved; research done; gaps found; inquiries answered; proposals decided; Feature list with acceptance criteria; real BO approval recorded.
- **Gate 02 — Design approval:** matches Features; roles, main flows, AR/EN, mobile/desktop, and map interactions covered; real approval recorded.
- **Gate 03 — Technical spec review:** consistent with business and design; ADRs justified; scope-appropriate architecture; data, API, security, and permissions defined; test strategy; tasks with validations and tests; traceability to Features; no blocking engineering decision left open.

Then STOP and prepare the management review package. No automatic implementation authorization.

## 17. Final Deliverables

Runnable application; GitHub repository with history; outputs of all six phases; all skills, instructions, and workflows used; frontend and backend builds; setup and run instructions; test evidence; a short report (actual time spent, how AI was used, key decisions, challenges, AI-output problems and how they were fixed, quality results, lessons learned).

**Start a time log now** (per phase and activity). Never fabricate time or verification results.

## 18. What I Need From You Now

Keep it concise: tables over prose, and no repetition of this brief. Priority order:

- **H — Immediate action plan (first):** from now to the Technical Specification review. Include dependencies, what can run in parallel (notably the draft gap analysis), what must stay sequential, BO and human dependencies, decision points, risks, checkpoints. The first item is confirming the deadline and the BO. Give no durations without stated assumptions.
- **A — Assignment understanding:** what is evaluated; what is required vs optional vs out of scope; what must be done before the Technical Specification review; any misunderstandings in my approach.
- **F — Detailed Phase 01 workflow:** agent per activity, skills, artifacts, quality checks.
- **B — Lifecycle blueprint:** per phase — objective, inputs, activities, required vs recommended outputs, responsible agent, reviewer, skills, human involvement, quality criteria, approvals, transition conditions. More depth for 01–03.
- **D — Orchestration model:** roles, handoff format, independent review, conflict resolution, approval authority, escalation, loop limits, context management. Recommend the simplest option that works.
- **E — GitHub structure:** repo, docs, skills, instructions, workflows, lightweight tickets, the Feature-based traceability, approval records, branches, PRs. Mark which items are mandatory and which are our choices.
- **C — Skills shortlist:** a research plan plus an initial shortlist backed by actual inspection.
- **G — Artifact matrix:** name, purpose, phase, owner, reviewer, inputs, output, location, approval, traceability links, mandatory/recommended/optional. No duplication.

## 19. Working Rules

1. Be critical and evidence-driven; do not just agree with me.
2. Challenge unnecessary complexity.
3. Separate official requirements, management instructions, and **[ours]** methodology.
4. Separate verified facts, research findings, assumptions, proposals, and unknowns.
5. Never approve business rules for the BO.
6. Never pass the Technical Specification review without authorization.
7. No repository or external-system changes, and no application code, during planning.
8. Never invent approvals, results, or evidence.
9. Explain engineering decisions so a QA engineer understands them and can defend "why".
10. Use primary and official sources.
11. Prefer existing tools and skills over new infrastructure.
12. Ask one important question at a time: why it matters, options, pros/cons, your recommendation. Don't ask for anything already in this brief.

## 20. Language and Format

Talk to me in natural Egyptian Arabic, with technical terms in English. Use English for file names, code, commands, agent instructions, skill definitions, and identifiers. Use clean RTL formatting for Arabic.

Start by showing, briefly, that you understand: (1) the assignment, (2) the current milestone and that its date has passed, (3) the approval boundaries, (4) the agents' intended roles, (5) research and BO clarification, (6) evaluating skills before adopting them, (7) the Features chain vs. unnecessary Agile governance.

**Status: planning only. No implementation authorization has been granted.**

---

## Appendix A — Official Business Requirements (Arabic, verbatim, authoritative)

GeoAssets

نظام إدارة الأصول الجغرافية

Business Overview

ترغب إحدى الجهات المسؤولة عن إدارة المرافق العامة في إنشاء نظام إلكتروني بسيط لحصر الأصول الميدانية، وتسجيل بياناتها ومواقعها الجغرافية، ومتابعة حالتها.

Users

يوجد نوعان من المستخدمين:

- مدير النظام: يستطيع إدارة الأصول وتصنيفاتها والاطلاع على جميع البيانات والمؤشرات.
- مستخدم الاستعراض: يستطيع الاطلاع على الأصول والبحث عنها واستعراضها على الخريطة دون تعديلها.

Asset Management

يجب أن يتيح النظام تسجيل الأصول وإدارتها.

يحتوي كل أصل على البيانات التالية:

- رقم الأصل.
- اسم الأصل.
- التصنيف.
- الحالة.
- الموقع الجغرافي.
- صورة الأصل.
- الملاحظات.
- تاريخ التسجيل.

تشمل حالات الأصول:

- بحالة جيدة.
- يحتاج إلى صيانة.
- خارج الخدمة.

يجب أن يستطيع مدير النظام إضافة الأصول وتعديلها وحذفها.

Asset Categories

يجب أن يدعم النظام إدارة تصنيفات الأصول، مثل أعمدة الإنارة والأشجار واللوحات الإرشادية.

Interactive Map

يجب توفير خريطة تفاعلية تتيح:

- تحديد الموقع الجغرافي للأصل عند تسجيله.
- عرض جميع الأصول على الخريطة.
- التمييز بين الأصول حسب حالتها.
- عرض بيانات الأصل عند اختياره.
- البحث والتصفية.
- التعرف على الأصول المتقاربة جغرافيًا لتجنب تسجيل الأصل نفسه أكثر من مرة.

Dashboard

يجب توفير لوحة مؤشرات بسيطة تعرض:

- إجمالي عدد الأصول.
- عدد الأصول حسب التصنيف.
- عدد الأصول حسب الحالة.

General Requirements

- النظام عبارة عن Web Application.
- يدعم اللغتين العربية والإنجليزية.
- يعمل على أجهزة الكمبيوتر والهواتف المحمولة من خلال المتصفح.
- النظام موجه للاستخدام داخل المملكة العربية السعودية.
- من المتوقع أن يخدم النظام في البداية 50 مستخدمًا و10,000 أصل.
- يجب أن تكون تجربة الاستخدام بسيطة وسهلة.
- يجب مراعاة حماية البيانات وصلاحيات المستخدمين.

---

## Appendix B — Official Assignment Text (Arabic, verbatim, authoritative)

AI-Assisted Software Development Assignment

GeoAssets Project

1. Objective

المطلوب تنفيذ مشروع GeoAssets بناءً على متطلبات الأعمال المرفقة، باستخدام أدوات الذكاء الاصطناعي، وتطبيق دورة العمل الكاملة التي تم شرحها ومناقشتها مسبقًا.

الهدف من المهمة ليس تنفيذ التطبيق فقط، وإنما قياس مدى فهم واستيعاب دورة العمل، والقدرة على تطبيقها بصورة عملية، والاستفادة من الذكاء الاصطناعي في جميع مراحل تطوير البرمجيات.

2. Development Lifecycle

يجب أن يمر المشروع بالمراحل التالية:

Phase 01 – Business Analysis

فهم وتحليل متطلبات الأعمال وإعداد المواصفات اللازمة واعتمادها.

Phase 02 – Product Design

تصميم المنتج وتجربة المستخدم والواجهات بناءً على متطلبات الأعمال المعتمدة.

Phase 03 – Engineering Planning & Solution Design

اتخاذ القرارات التقنية والهندسية وإعداد التصور والخطة اللازمة للتنفيذ.

Phase 04 – Implementation

تنفيذ النظام بناءً على المخرجات المعتمدة من المراحل السابقة.

Phase 05 – Testing & Quality Assurance

التحقق من جودة النظام ومدى مطابقته للمتطلبات ومعالجة المشكلات المكتشفة.

Phase 06 – Release & Delivery

إعداد وتسليم نسخة متكاملة وقابلة للتشغيل والاستخدام.

3. AI Skills & Working Methodology

يتحمل كل مشارك مسؤولية بناء وتطوير منهجية العمل الخاصة به، بما يشمل الـ Skills والـ Instructions والـ Workflows اللازمة لتوجيه الذكاء الاصطناعي خلال مراحل المشروع.

لا توجد أدوات أو تقنيات أو Architecture أو قوالب عمل مفروضة مسبقًا.

يُترك لكل مشارك تحديد كيفية تنفيذ كل مرحلة، والمخرجات اللازمة لها، وآليات إدارة العمل ومتابعته والتحقق من جودته.

4. General Requirements

- تنفيذ دورة العمل بالكامل بصورة مستقلة، بغض النظر عن التخصص الوظيفي الحالي للمشارك.
- الالتزام بالمراحل الرئيسية لدورة العمل.
- الرجوع إلى الـ Business Owner عند الحاجة إلى توضيحات أو قرارات أو موافقات.
- توثيق الأعمال والقرارات والمخرجات طوال دورة العمل.
- استخدام GitHub لإدارة المشروع والاحتفاظ بتاريخ العمل.
- الاحتفاظ بجميع الـ Skills والـ Instructions والـ Workflows المستخدمة.
- تحمل المسؤولية عن جودة المخرجات التي ينتجها الذكاء الاصطناعي.
- تجنب التعقيد غير الضروري.
- عدم مشاركة الحلول أو المخرجات بين المشاركين أثناء تنفيذ المهمة.

5. Final Submission

المطلوب تسليم:

- التطبيق النهائي بصورة قابلة للتشغيل.
- GitHub Repository.
- جميع مخرجات مراحل دورة العمل.
- جميع الـ Skills والـ Instructions والـ Workflows المستخدمة.
- تقرير مختصر عن تجربة العمل والوقت المستغرق والتحديات والنتائج.

6. Evaluation

سيتم تقييم جميع مراحل دورة العمل، وليس التطبيق النهائي فقط، من حيث:

- مدى فهم واستيعاب دورة العمل.
- جودة واكتمال مخرجات كل مرحلة.
- جودة استخدام وتوجيه الذكاء الاصطناعي.
- جودة الـ Skills ومنهجية العمل.
- جودة القرارات التقنية والهندسية.
- جودة المنتج النهائي.
- كفاءة إدارة الوقت والجهد.
- القدرة على إدارة دورة تطوير متكاملة خارج حدود التخصص الوظيفي الحالي.

الهدف هو الوصول إلى منتج عالي الجودة من خلال دورة عمل متكاملة وواضحة وفعالة وقابلة للمراجعة والتطوير.
```
