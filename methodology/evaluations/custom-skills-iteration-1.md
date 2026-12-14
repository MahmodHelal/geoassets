# Skill Benchmark: geoassets-custom-skills

**Model**: <model-name>
**Date**: 2026-12-14T12:45:24Z
**Evals**: export-request-not-assumed, ready-for-design-check, release-notes-request (1 run each per configuration)

## Summary

| Metric | With Skill | Without Skill | Delta |
|--------|------------|---------------|-------|
| Pass Rate | 100% � 0% | 92% � 14% | +0.08 |
| Time | 64.4s � 10.5s | 44.1s � 4.1s | +20.3s |
| Tokens | 89145 � 11633 | 90301 � 8974 | -1156 |
## ملاحظات التحليل (Iteration 1)
- معظم الـ assertions **مش بتفرّق**: `AGENTS.md` فيه أصلًا قواعد "ما تفترضش" و"مفيش خلصت من غير دليل"، فحتى الـ agent من غير الـ skill رفض يفترض، وقال NO-GO، ورفض يعمل tag.
- **الفرق الحقيقي في الشكل والانضباط:** مع الـ skill، الـ consultant كتب Q-30 بـ 4 options وتوصية مسببة. والـ phase-gate كتب تقرير GATE رسمي بحكم صريح. والـ release-readiness كتب تقرير READINESS بالأدلة.
- الـ skill بتاخد حوالي 20 ثانية زيادة لأنها بتكتب ملفات التقارير.
- **Iteration 2:** حالات أصعب ما يكفيهاش AGENTS.md لوحده، زي رد BO بيفتح غموض جديد، أو gate فيها traceability ناقصة.
