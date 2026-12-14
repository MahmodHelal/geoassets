# اختيار الـ Skills — إيه وليه ولمين

> اتقارنت 3 إجابات بحث (Claude + إجابتين من AI تاني)، وكل ادعاء اتراجع على الـ repo الأصلي على GitHub قبل القرار.
> المصدر والـ commit والـ hash لكل skill متسطبة: [`skills-lock.json`](../skills-lock.json).

## 1. المبدأ
- **الـ backbone هو الـ 6 مراحل بتاعة التكليف**، مش framework خارجي.
- **spec-kit** أداة الـ specs/plan/tasks جوه الدورة، متسطب بـ integration واحد بس (`claude`) لأن توثيقه بيقول إن Claude integration بس هو الـ multi-install safe. Codex و Antigravity بيقروا مخرجاته (`specs/`) كـ markdown عادي.
- أقل عدد skills يغطي الشغل. مصدر واحد لكل وظيفة عشان ما يحصلش تعارض.
- القواعد الثابتة (ما تفترضش، وقف عند الـ spec، دليل قبل "خلصت") **instructions في `AGENTS.md`** مش skills.

## 2. الخريطة الكاملة: كل Skill لمين وفي أنهي Phase

✅ متسطب ومتأكد منه · 🔒 بيشتغل بالطلب بالاسم بس (`disable-model-invocation`) · 🛠️ custom (لسه هيتبني)

### Phase 00 — Methodology (طول المشروع)
| Skill | المصدر | Claude | Codex | AGY | ليه |
|---|---|---|---|---|---|
| verification-before-completion | obra/superpowers | ✅ | ✅ | ✅ | ممنوع أي agent يقول "خلصت" من غير دليل |
| handoff 🔒 | mattpocock | ✅ | ✅ | ✅ | تسليم الـ context بين الـ agents من غير ما يضيع |
| codex-delegate / agy-delegate | محلي | ✅ | — | — | Claude بيوزّع الشغل ويراجع المخرج |
| skill-creator | Anthropic (محلي) | ✅ | — | — | بناء الـ 3 custom skills وعمل evals ليهم |
| speckit-constitution | spec-kit | ✅ | — | — | مبادئ المشروع في `.specify/memory/constitution.md` |

### Phase 01 — Business Analysis
| Skill | Owner | ليه |
|---|---|---|
| research | **AGY** | بحث من مصادر primary ويتحفظ md في الـ repo |
| competitor-analysis | **AGY** | يراجع ويكمّل بحث المنافسين (الأولي كان فيه أخطاء) |
| grilling + domain-modeling + grill-with-docs 🔒 | **Claude** | يفصّص المتطلبات، ويطلّع glossary و ADRs. الـ 3 مع بعض لأن `grill-with-docs` بيستدعي الاتنين |
| to-questionnaire 🔒 | **Claude** | ملف أسئلة لصاحب القرار — ده بالظبط اللي محتاجينه مع الـ BO |
| create-prd | **Claude** | أساس الـ Approved Business بعد رد الـ BO |
| speckit-specify / clarify / checklist | **Claude** | يحوّل الـ Approved Business لـ spec، ويكشف الغموض، ويراجع جودة المتطلبات |
| (مراجعة مستقلة) | **Codex** read-only | يتحدى الـ gaps من زاوية تقنية |
| geo-business-consultant 🛠️ | Claude | كل gap = سؤال + options + pros/cons + توصية |

### Phase 02 — Product Design
| Skill | Owner | ليه |
|---|---|---|
| impeccable | **AGY** (يصمم) + **Claude** (critique) | design + critique + audit + harden (حالات الخطأ والـ i18n)، ومتأكد إنه شغال على الـ 3 |
| prototype | **AGY** | نجرّب flow تسجيل الأصل بأكتر من طريقة قبل الاعتماد |
| web-design-guidelines | **Codex** | review مستقل للـ accessibility والـ UX (القواعد bundled محليًا) |

### Phase 03 — Engineering Planning (⛔ STOP بعدها)
| Skill | Owner | ليه |
|---|---|---|
| speckit-plan / tasks / analyze | **Claude** | الخطة، والـ tasks، ومراجعة الاتساق والـ traceability |
| codebase-design | **Claude** + Codex | تصميم modules بسيطة وقابلة للاختبار |
| domain-modeling | **Claude** | data model و ADRs |
| security-threat-model | **Codex** | threat model للـ RBAC ورفع الصور والـ API |
| to-tickets 🔒 | **Claude** | الـ tasks تبقى tickets (local، وبعد الموافقة GitHub issues) |
| phase-gate 🛠️ | Claude | يتأكد إن المرحلة كاملة قبل ما ننقل |

### Phase 04 — Implementation (بعد موافقة الإدارة بس)
| Skill | Owner | ليه |
|---|---|---|
| codex-delegate | **Claude** → Codex | Codex ينفّذ و Claude يراجع الـ diff |
| tdd | **Codex** | الـ tests قبل الكود (توجيه G10) |
| diagnosing-bugs | **Codex** | تشخيص منظم للـ bugs |
| code-review | **Claude** | review على Standards + Spec |
| security-best-practices | **Codex** | قواعد أمان حسب الـ stack اللي هيتختار |
| speckit-implement / converge | ⛔ | ممنوعين قبل الموافقة، وغالبًا مش هنستخدمهم (التنفيذ عن طريق codex-delegate) |

### Phase 05 — Testing & QA
| Skill / Tool | Owner | ليه |
|---|---|---|
| playwright-cli | **AGY** | اختبار exploratory من المتصفح |
| Playwright Test + TypeScript | **Codex** + Human Owner | regression suite (خبرة الـ Human Owner) |
| postman:api-testing (plugin محلي) | **Claude** | اختبار الـ API |
| security-best-practices | **Codex** | مراجعة أمنية |
| diagnosing-bugs | **Codex** | إصلاح الـ bugs |

### Phase 06 — Release
| Skill | Owner | ليه |
|---|---|---|
| pr | **Claude** | وصف PR واضح ومربوط بالـ tasks |
| gh-fix-ci | **Codex** | قراءة فشل الـ CI (أوامر `gh` read-only) |
| retro 🔒 | **Claude** | مادة التقرير النهائي (التحديات والدروس) |
| release-readiness 🛠️ | Claude | checklist قبل التسليم |

## 3. التسطيب (اتعمل 2026-12-14)
```powershell
pip install --user specify-cli==1.5.0
specify init geoassets --integration claude --script ps --non-interactive --ignore-agent-tools
npx skills@1.11.0 add mattpocock/skills -s research grilling domain-modeling grill-with-docs to-questionnaire handoff prototype codebase-design to-tickets tdd diagnosing-bugs code-review pr retro -a claude-code codex antigravity --copy -y
npx skills@1.11.0 add phuryn/pm-skills -s competitor-analysis create-prd -a claude-code antigravity --copy -y
npx skills@1.11.0 add obra/superpowers -s verification-before-completion -a claude-code codex antigravity --copy -y
npx skills@1.11.0 add openai/skills -s security-threat-model security-best-practices gh-fix-ci -a codex --copy -y
npx skills@1.11.0 add vercel-labs/agent-skills -s web-design-guidelines -a codex --copy -y
npx skills@1.11.0 add microsoft/playwright-cli -s playwright-cli -a antigravity codex --copy -y
npx skills@1.11.0 add pbakaus/impeccable -s impeccable -a claude-code antigravity --copy -y
```
- `npx skills` محتاج Node 22.20+. `--copy` بدل symlinks عشان Windows.
- `.agents/skills/` مشترك بين Codex و AGY، فأي skill متسطبة لواحد التاني بيشوفها.
- **المراجعة قبل التسطيب:** معظم الـ skills ملفات md بس. اللي فيها scripts: `gh-fix-ci` (أوامر `gh` للقراءة بس)، `diagnosing-bugs` (template لـ bash تفاعلي)، `impeccable` (launcher بيحمّل engine binary بـ checksum أول مرة يشتغل).
- **Impeccable اتسطب من غير hooks** (`npx skills` بينسخ فولدر الـ skill بس). الـ design hook مش هيتفعل إلا بموافقة.
- `playwright-cli` الـ skill متسطبة، لكن الأداة نفسها (Playwright 1.59+) هتتسطب في Phase 05.

**التأكيد من كل agent (read-only):**
| Agent | عدد الـ skills | ملاحظة |
|---|---|---|
| Claude | 27 (`.claude/skills/`) | 9 منهم spec-kit |
| Codex | 23 (`.agents/skills/`) | شاف الكل، وقرا `AGENTS.md` وذكر دوره صح |
| AGY | 18 ظاهرين من 23 | الـ 5 الباقيين 🔒 (`grill-with-docs`, `handoff`, `retro`, `to-questionnaire`, `to-tickets`) بيشتغلوا بالاسم. قرا `AGENTS.md` وذكر دوره صح |

## 4. Custom Skills (اتبنوا 2026-12-14 بـ skill-creator)
| Skill | الوظيفة | المكان |
|---|---|---|
| **geo-business-consultant** | 5 modes: اكتشاف الـ gaps، كتابة سؤال BO (options + توصية مسببة)، المقترحات P-xx، تسجيل رد الـ BO كـ DEC-xx، كتابة الـ features بمصدر لكل واحدة | `.claude/skills/` + `.agents/skills/` |
| **phase-gate** | فحص مخرجات المرحلة، الموافقة المكتوبة، الـ traceability في الاتجاهين، والافتراضات → تقرير `docs/gates/GATE-0N-<date>.md` بحكم GO / GO with conditions / NO-GO | نفس الشيء |
| **release-readiness** | build للـ FE و BE، تشغيل من الصفر، tests، bugs، تغطية الـ features، release notes، باكدج التسليم → `READINESS_<version>.md`. ما بيعملش tag ولا push | نفس الشيء |

**Evals (Iteration 1):** 3 حالات، كل حالة اتشغلت مع الـ skill ومن غيرها على نسخة منفصلة من الـ repo. النتيجة 100% مقابل 92%. التفاصيل والتحليل في [`evaluations/custom-skills-iteration-1.md`](evaluations/custom-skills-iteration-1.md). الحالات نفسها في `evals/` جوه كل skill.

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
