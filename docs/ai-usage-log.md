# سجل استخدام الـ AI

| التاريخ | Agent | المهمة | المخرج | المراجعة البشرية / التصحيح |
|---|---|---|---|---|
| 2026-12-14 | Claude | تفريغ التسجيلات محليًا (faster-whisper على الجهاز، مفيش رفع لأي service) | تفريغ داخلي (مش منشور) | التفريغ فيه أخطاء سمع؛ اتستخدم للمعنى بس |
| 2026-12-14 | ChatGPT → Claude | Master prompt | `methodology/MASTER_PROMPT_v2.md` | Claude لقى 5 اختلافات مع التوجيهات (منها Features chain و Quality Matrix المؤجلة) واتصلحت |
| 2026-12-14 | ChatGPT → Claude | بحث منافسين | `docs/01-business/research/RESEARCH_NOTES.md` | منافس واحد مش موجود (اتشال)، و"Data Quality Center" اختراع، وماتريكس فاضية |
| 2026-12-14 | Claude | أسئلة الـ BO | `docs/01-business/BO_QUESTIONS_v1.md` | مراجعة الـ Human Owner قبل الإرسال |
| 2026-12-14 | Claude + 2 AI تانيين | بحث الـ skills | `methodology/skill-selection.md` | 5 skills في إجابة منهم طلعت مش موجودة؛ ادعاء RTL في UI UX Pro Max مش مثبت |
| 2026-12-14 | Codex + AGY | تأكيد رؤية الـ skills (read-only) | — | الاتنين شايفين skills المشروع |
| 2026-12-14 | Claude → Codex + AGY | تسطيب باقي الـ skills (Phase 02–06) وتأكيد كل agent يقرا AGENTS.md ويشوف الـ skills | `skills-lock.json` | AGY بيخفي الـ 5 skills اليدوية من القايمة؛ متوقع |
| 2026-12-14 | Claude (skill-creator) + 6 subagents | بناء الـ 3 custom skills وعمل evals (مع/من غير الـ skill) | `.claude/skills/{geo-business-consultant,phase-gate,release-readiness}`، `methodology/evaluations/` | الـ evals بينت إن AGENTS.md لوحده بيمنع الافتراض؛ الـ skills بتضيف الشكل والتقارير. محتاجين حالات أصعب |
| 2026-12-14 | Claude + 6 subagents | Iteration 2 للـ evals بحالات أصعب | `methodology/evaluations/custom-skills-iteration-2.md` | 100% للاتنين: AGENTS.md بيعمل الشغل الأساسي؛ الـ skills بتوحّد شكل ومكان المخرجات |
