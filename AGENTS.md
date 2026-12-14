# AGENTS.md — قواعد الشغل لكل الـ Agents (Claude / Codex / Antigravity)

اقرأ الملف ده كامل قبل أي task في المشروع.

## 1. المشروع
GeoAssets: نظام ويب لإدارة الأصول الجغرافية (تسجيل على الخريطة، الحالة، لوحة متابعة)، واجهة عربي RTL وإنجليزي LTR، Desktop و Mobile.
المرجع الرسمي للمتطلبات: `docs/00-assignment/BUSINESS_REQUIREMENTS_AR.md`. التوجيهات الشفهية: `docs/00-assignment/VERBAL_GUIDANCE.md`.

## 2. دورة العمل (الـ Backbone)
6 مراحل، بالترتيب، كل مرحلة ليها مخرجات مكتوبة وموافقة. التفاصيل في `methodology/lifecycle.md`.
01 Business Analysis → 02 Product Design → 03 Engineering Planning → 04 Implementation → 05 Testing & QA → 06 Release.

spec-kit هو أداة الـ specs/plan/tasks جوه الدورة دي، مش بديل عنها.

## 3. قواعد ثابتة (Non-negotiable)
1. **ممنوع تفترض أي business rule.** أي غموض يتحول لسؤال للـ BO فيه options + pros/cons + توصية. المقترح يفضل "Proposed" لحد ما الـ BO يعتمده كتابةً ويتسجل في `docs/decisions-log.md`.
2. **وقف عند الـ Technical Specification.** ممنوع كتابة production code قبل موافقة الإدارة المسجلة. `speckit-implement` و `speckit-converge` ممنوع تشغيلهم قبلها.
3. **Plan then execute.** كل task ليها plan مكتوب في md، و validations و tests، والـ tests قبل الكود.
4. **Traceability:** Feature `F-xx` ← Screen/Design `D-xx` ← Task `T-xx` ← Test `TC-xx` ← Bug `B-xx` ← Release. أي مخرج لازم يشاور على الـ ID اللي جاي منه.
5. **ممنوع تقول "خلصت" من غير دليل** (output أمر، نتيجة test، screenshot). استخدم `verification-before-completion`.
6. **"ليه؟"**: كل قرار تقني أو تصميمي يتكتب بالبدائل وسبب الاختيار (ADR أو سطر في decisions-log).
7. **ممنوع push أو merge أو إنشاء issues أو أي تعامل مع نظام خارجي** من غير موافقة الـ Human Owner.
8. **سجّل:** أي استخدام مهم للـ AI في `docs/ai-usage-log.md`، والوقت في `docs/time-log.md`.

## 4. قواعد GIS (من مراجع TerraLabAI/geoai-skills، مرجع بس)
- خزّن الإحداثيات WGS84 (EPSG:4326)، lon/lat بالترتيب ده في GeoJSON.
- أي حساب مسافة أو مساحة يكون بالمتر على geography/geodesic، مش درجات.
- إطار KSA-GRF17 الوطني: سؤال مفتوح للـ BO (Q-26)، ما تختارش من نفسك.
- ما تختارش PostGIS أو Leaflet أو أي تقنية قبل مقارنة البدائل في Phase 03.

## 5. توزيع الأدوار
| Agent | الدور |
|---|---|
| Claude | Orchestrator، تحليل البيزنس، الـ specs والـ plan، المراجعة، التجميع |
| Codex | مراجعة تقنية مستقلة (read-only في 01–03)، التنفيذ والاختبارات الآلية بعد الموافقة |
| Antigravity | البحث والمنافسين، التصميم والـ prototype، مراجعة GIS، اختبار من المتصفح |

## 6. الـ Skills
القايمة والأسباب في `methodology/skill-selection.md`. المصدر والإصدار في `skills-lock.json`.
- Claude: `.claude/skills/` — Codex و Antigravity: `.agents/skills/`.
- ما تسطبش skill جديدة من غير مراجعة الـ SKILL.md والـ scripts وموافقة.

## 7. اللغة
- المستندات الداخلية: عربي، والمصطلحات التقنية إنجليزي.
- المستندات الموجهة للـ BO: عربي فصيح رسمي.
- الكود والـ commits: إنجليزي.
