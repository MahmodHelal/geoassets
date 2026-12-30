# نظام GeoAssets v1.0: التثبيت والتشغيل

تحتوي هذه الحزمة على التطبيق جاهزًا للتشغيل، ولا تحتاج إلى الكود المصدري أو Git أو Node.js. المصدر الإنجليزي: `INSTALL.md`.

## المتطلبات
- جهاز بمعالج Intel أو AMD ‏64-bit، وعليه Docker Desktop ‏(Windows أو macOS) أو Docker Engine مع Compose v2 ‏(Linux).
- اتصال بالإنترنت في أول مرة لتنزيل قاعدة البيانات، وبعدها لعرض خلفية الخريطة.
- أن يكون المنفذ 8080 غير مستخدم، وكذلك 8443 عند استخدام الجوال.

لأنواع المعالجات الأخرى (مثل Apple M)، يُبنى التطبيق من [الكود المصدري](https://github.com/MahmodHelal/geoassets) حسب ملف README.

## التثبيت
افتح الطرفية (PowerShell على Windows) داخل المجلد بعد فك الضغط:

1. حمّل صورة التطبيق:

   `docker load -i geoassets-app-image.tar.gz`
2. شغّل النظام:

   `docker compose up -d --no-build --wait`
3. أنشئ أول مدير نظام. يطلب الأمر اسم المستخدم والاسم الكامل وكلمة مرور من 12 إلى 128 حرفًا، ولا تظهر كلمة المرور على الشاشة:

   `docker compose exec app npm run admin:create`
4. افتح `http://localhost:8080` وسجّل الدخول. أنشئ التصنيفات أولًا ثم الأصول.

اختياري: بيانات تجريبية، ولا تُضاف إلا قبل إنشاء أي تصنيف أو أصل:

`docker compose exec app npm run seed:synthetic -- --assets 1000`

## الإعدادات
لكل إعداد قيمة افتراضية. لتغيير أي منها انسخ `.env.example` إلى `.env` وعدّله ثم أعد الخطوة 2. أما مصدر الخريطة (`MAP_TILE_*`) فيُحدَّد عند بناء الصورة، وتغييره يتطلب البناء من الكود المصدري.

## الجوال على الشبكة نفسها
1. في `.env` اجعل `LAN_HOST` عنوان الجهاز على الشبكة (من `ipconfig`)، مثل `192.168.1.20`، واجعل `APP_ORIGIN` ‏`https://192.168.1.20:8443`.
2. نفّذ `docker compose --profile https up -d --no-build --wait`، واسمح بالمنفذ 8443 على الشبكة الخاصة إذا سأل جدار الحماية.
3. استخرج الشهادة المحلية:

   `docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt ./geoassets-local-root.crt`
4. أرسل الملف إلى الجوال وثق به:
   - **Android:** Settings ← Security ← Encryption & credentials ← Install a certificate ← CA certificate.
   - **iPhone:** افتح الملف وثبّت الملف التعريفي، ثم Settings ← General ← About ← Certificate Trust Settings وفعّل الثقة الكاملة.
5. افتح عنوان `APP_ORIGIN` على الجوال. واستخدم العنوان نفسه على الجهاز أيضًا من الآن.
6. احذف الشهادة من الجوال عند التوقف عن استخدام النظام.

## الاستخدام اليومي
| المطلوب | الأمر |
|---|---|
| الإيقاف مع بقاء البيانات | `docker compose down` (مع الجوال: `docker compose --profile https down`) |
| التشغيل مرة أخرى | الخطوة 2 |
| التأكد من سلامة التشغيل | `docker compose ps` |
| عرض السجل | `docker compose logs app` |
| النسخ الاحتياطي | `.\scripts\backup.ps1` (Windows) أو `scripts/backup.sh` |
| الاستعادة إلى نظام فارغ | `.\scripts\restore.ps1 -Backup backups\<date-time> -Yes` أو `scripts/restore.sh backups/<date-time> --yes` |

إذا رفض PowerShell تشغيل السكربت، استخدم `powershell -ExecutionPolicy Bypass -File scripts\backup.ps1`.

الأمر `docker compose down -v` **يحذف كل البيانات**. لا تستخدمه إلا للبدء من الصفر.

## الحدود
- النظام مخصص لجهاز واحد وشبكته المحلية. كلمة مرور قاعدة البيانات في `docker-compose.yml` محلية ومعروفة، ويجب تغييرها قبل أي نشر أوسع (DEC-96).
- بقية الحدود المعروفة في `RELEASE_NOTES.md`.
