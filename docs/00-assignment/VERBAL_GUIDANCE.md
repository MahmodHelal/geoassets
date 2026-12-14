# التوجيهات الشفهية (من ميتنج الانطلاق والـ voice notes)

> المصدر: ميتنج 2026-12-08 و 5 voice notes (2026-12-09 و 2026-12-11)، اتفرّغوا محليًا بـ faster-whisper.
> التسجيلات والتفريغ نفسه **مش منشورين** هنا. ده ملخص للنقط اللي تخص الشغل بس.
> ⚠ تفريغ آلي للعامية؛ المعنى مضمون لكن مش كل كلمة حرفيًا. الميتنج لسه بيتفرّغ، والملف ده هيتحدث.

| # | التوجيه | المصدر | الأثر على شغلنا |
|---|---|---|---|
| G1 | الـ business ناقص عن قصد وفيه gaps. ارجع للـ client بأسئلة، **ممنوع تفترض وتكمل**. | voice 12-11 | ملف أسئلة الـ BO قبل أي spec |
| G2 | إنت **consultant مش منفذ**: ادرس الأنظمة الشبيهة وارجع بمقترحات، كل مقترح بمميزاته وعيوبه وأيهم الأفضل. | voice 12-11 | كل سؤال فيه options + توصية |
| G3 | **Traceability**: Features ← Design ← Tasks ← Bugs ← Release، كله مربوط. | voice 12-11 | نظام الـ IDs في `AGENTS.md` |
| G4 | التقييم على الـ process وجودة كل مرحلة لوحدها، وهيتسأل **"ليه اخترت ده؟"**. | voice 12-11 | decisions-log و ADRs |
| G5 | كل مرحلة تتكتب وتتعمد: approved business ← approved design ← technical spec مقسمة tasks ← unit tests + implementation ← test cases + bug reports ← release (build للـ FE و build للـ BE). | voice 12-09 | `methodology/lifecycle.md` |
| G6 | **Checkpoint:** تقف عند الـ Technical Specification وتعرضها قبل التنفيذ. | voice 12-09 | Gate إجباري في Phase 03 |
| G7 | المواعيد: مراجعة الـ specs كانت يوم الأحد 12-13، وبعدها حوالي يومين للتنفيذ والاختبار والـ release. | voice 12-09 | ⚠ محتاج تأكيد (Q-38) |
| G8 | الـ Governance (Epics ومتابعة) **مش مطلوبة دلوقتي**. | voice 12-09 | ربط بسيط بالـ IDs بس |
| G9 | لو فيه حاجة مش واضحة في الـ process، ارجع واسأل. | voice 12-09 | — |
| G10 | الـ business لازم يتكتب عشان أي تغيير يبان. الـ plans تتكتب md وتتراجع. **Plan then execute**، وكل task بالـ validations والـ tests بتاعتها. | meeting 12-08 | `AGENTS.md` §3 |
| G11 | الـ Test / Quality Matrix **مؤجلة** في المرحلة دي. | meeting 12-08 | مش هنعمل matrix كاملة دلوقتي |
| G12 | البحث في spec-driven development و BMAD والـ skills كان إيجابي. | meeting 12-08 | spec-kit كأداة specs |
