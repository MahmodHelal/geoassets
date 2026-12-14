# اختيار الـ Skills — إيه وليه ولمين

> اتقارنت 3 إجابات بحث (Claude + إجابتين من AI تاني)، وكل ادعاء اتراجع على الـ repo الأصلي على GitHub قبل القرار.
> المصدر والـ commit والـ hash لكل skill متسطبة: [`skills-lock.json`](../skills-lock.json).

## 1. المبدأ
- **الـ backbone هو الـ 6 مراحل بتاعة التكليف**، مش framework خارجي.
- **spec-kit** أداة الـ specs/plan/tasks جوه الدورة، متسطب بـ integration واحد بس (`claude`) لأن توثيقه بيقول إن Claude integration بس هو الـ multi-install safe. Codex و Antigravity بيقروا مخرجاته (`specs/`) كـ markdown عادي.
- أقل عدد skills يغطي الشغل. مصدر واحد لكل وظيفة عشان ما يحصلش تعارض.
- القواعد الثابتة (ما تفترضش، وقف عند الـ spec، دليل قبل "خلصت") **instructions في `AGENTS.md`** مش skills.

## 2. المتسطب دلوقتي (Phase 00–03)

| Skill | المصدر | Claude | Codex + AGY | ليه |
|---|---|---|---|---|
| speckit-specify / clarify / checklist / plan / tasks / analyze / constitution | github/spec-kit 1.5.0 | ✅ | — | specs و plan و tasks، و `analyze` للاتساق والـ traceability |
| research | mattpocock/skills | ✅ | ✅ | بحث من مصادر primary (AGY) |
| competitor-analysis | phuryn/pm-skills | ✅ | ✅ | تكملة ومراجعة بحث المنافسين (AGY) |
| grilling + domain-modeling + grill-with-docs | mattpocock/skills | ✅ | ✅ | الـ 3 مع بعض (`grill-with-docs` بيستدعي الاتنين). glossary و ADRs |
| to-questionnaire | mattpocock/skills | ✅ | ✅ | ملف أسئلة لصاحب القرار — نفس احتياجنا مع الـ BO |
| create-prd | phuryn/pm-skills | ✅ | ✅ | أساس الـ Approved Business (هيتعدل) |
| handoff | mattpocock/skills | ✅ | ✅ | تسليم الـ context بين الـ agents |
| prototype | mattpocock/skills | ✅ | ✅ | Phase 02 (AGY) |
| codebase-design + to-tickets | mattpocock/skills | ✅ | ✅ | Phase 03 |
| verification-before-completion | obra/superpowers | ✅ | ✅ | ممنوع "خلصت" من غير دليل |
| security-threat-model | openai/skills | — | ✅ | Threat model في Phase 03 (Codex) |
| codex-delegate / agy-delegate | محلي عند الـ Human Owner | ✅ | — | Claude بيوزّع على Codex و AGY ويراجع |
| skill-creator | Anthropic (محلي) | ✅ | — | بناء الـ custom skills وعمل evals ليها |

**طريقة التسطيب** (اتعملت 2026-12-14):
```powershell
pip install --user specify-cli==1.5.0
specify init geoassets --integration claude --script ps --non-interactive --ignore-agent-tools
npx skills@1.11.0 add mattpocock/skills -s research grilling domain-modeling grill-with-docs to-questionnaire handoff prototype codebase-design to-tickets -a claude-code codex antigravity --copy -y
npx skills@1.11.0 add phuryn/pm-skills -s competitor-analysis create-prd -a claude-code antigravity --copy -y
npx skills@1.11.0 add obra/superpowers -s verification-before-completion -a claude-code codex antigravity --copy -y
npx skills@1.11.0 add openai/skills -s security-threat-model -a codex --copy -y
```
- `npx skills` محتاج Node 22.20 أو أحدث. `--copy` بدل symlinks عشان Windows.
- قبل التسطيب اتراجع محتوى كل skill: ملفات md و yaml بس، مفيش scripts، ومفيش أوامر push أو delete أو network.
- **اتأكدنا** إن Codex و AGY شايفين الـ skills (سؤال read-only لكل واحد). 4 skills (`grill-with-docs`, `handoff`, `to-questionnaire`, `to-tickets`) بتشتغل بالاسم بس (`disable-model-invocation`).

## 3. هيتسطب بعدين
| Skill | إمتى | لمين |
|---|---|---|
| Impeccable (pbakaus, Apache) — من غير الـ design hook لحد ما نراجعه | Phase 02 | AGY + Claude |
| web-design-guidelines (vercel-labs) | Phase 02 | Codex |
| tdd, diagnosing-bugs, code-review, pr, retro (mattpocock) | Phase 04–06 | Claude + Codex |
| playwright-cli (Microsoft) | Phase 05 | AGY |
| security-best-practices, gh-fix-ci (openai) | Phase 04–05 | Codex |
| Postman api-testing (محلي) | Phase 05 | Claude |

## 4. Custom Skills (هتتبني بـ skill-creator + evals)
1. **geo-business-consultant** — كل gap يطلع سؤال بـ options + pros/cons + توصية، ومفيش اعتماد من غير الـ BO.
2. **phase-gate** — يتأكد إن مخرجات المرحلة كاملة، والموافقة متسجلة، والـ traceability سليمة.
3. **release-readiness** — builds، tests، طريقة التشغيل، known issues.

## 5. مرفوض أو مؤجل — وليه
| الاسم | القرار | السبب (بعد التحقق) |
|---|---|---|
| `requirements-engineering`, `prd-writer`, `postgres-postgis-architect`, `leaflet-mapbox-gis`, `playwright-e2e-testing` | ❌ | **مش موجودين** في المصدر اللي اتذكر (sickn33)، الموجود بس `database-design` |
| sickn33/antigravity-awesome-skills (11k skill) | ❌ | جودة متفاوتة، و `geo-*` فيه معناها SEO مش GIS |
| UI UX Pro Max | ❌ | ادعاء دعم RTL مش موجود في الـ README، وفيه Python scripts كتير و skills مش محتاجينها. Impeccable بيغطي التصميم والمراجعة |
| TerraLabAI/geoai-skills | 📖 مرجع | موجه لـ QGIS/Python desktop مش web app. قواعده اتنقلت لـ `AGENTS.md` §4 |
| BMAD الكامل و BMAD TEA | 📖 مرجع | تقيل (BMad v7 core + uv + Node 22.20)، والـ license مش واضح |
| superpowers الكامل كـ plugin | ⏸️ | بيحط bootstrap hook ويفرض workflow منافس. بناخد skills بعينها بس |
| spec-kit لـ Codex/AGY | ⏸️ | الـ integrations دي مش multi-install safe حسب توثيق spec-kit |
| `speckit-implement`, `speckit-converge` | ⛔ قبل الموافقة | التنفيذ ممنوع قبل مراجعة الإدارة |
| gstack | ❌ | بيعمل push و PR لوحده، وبيتداخل مع غيره |
| superpowers `brainstorming`, `using-git-worktrees` | ❌ | مش مناسبين للـ flow بتاعنا |

## 6. توزيع الشغل بين الـ agents
| Phase | Owner | Reviewer | الاعتماد |
|---|---|---|---|
| 01 Business | Claude | Codex (read-only) + AGY (بحث) | Business Owner |
| 02 Design | AGY | Claude + Codex | Business Owner |
| 03 Planning | Claude | Codex + AGY | الإدارة |
| 04 Implementation | Codex | Claude | Human Owner |
| 05 QA | AGY + Human Owner | Claude | Human Owner |
| 06 Release | Codex | Claude | Human Owner |
