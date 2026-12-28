# نشر CATCH — بوابة الاختبارات وRailway

## اللي شغال من الريبو لوحده

- `.github/workflows/build-apk.yml` (موجود أصلاً): على كل push لـ `main`
  بيشغّل `npm ci` ثم `npm test` ثم `npm run build` قبل بناء الـ APK،
  و`npm run build` نفسه بيضغط الأصول (`scripts/optimize-assets.mjs`)،
  و`versionCode` بيزيد تلقائياً من وقت آخر commit (أو متغير `VERSION_CODE`).
  ده الـ check اللي Railway هيستناه لو فعّلت Wait for CI.
- ملحوظة صلاحيات: تطبيق GitHub بتاع Muse مالوش صلاحية `workflows`،
  فمش قادر يضيف/يعدّل ملفات `.github/workflows/*` (بياخد 403). عشان كده
  مفيش `ci.yml` منفصل؛ لو عايزه، يا إما تمنح التطبيق صلاحية Workflows
  من إعدادات الـ GitHub App، يا إما تنشئ الملف بنفسك من واجهة GitHub
  (المحتوى الجاهز في آخر الملف ده). مش شرط لتشغيل البوابة.
- `railway.toml`: بناء من الـ Dockerfile، وفحص صحة `/health` قبل ما النشر
  الجديد يستقبل ترافيك، ونسخة واحدة بس (الغرف وقاعدة JSON في عملية واحدة).

## خطوة يدوية واحدة على محمد (مش بتتظبط من الريبو)

Railway بينشر عند الـ push على طول ومش بيستنى GitHub Actions، إلا لو فعّلت:

1. افتح مشروع Railway واختار خدمة اللعبة (اللي عنوانها
   `ca-tch-production.up.railway.app`).
2. **Settings → Deploy** (أو **Source** حسب شكل اللوحة).
3. فعّل **Wait for CI**.
4. من اللحظة دي، أي push اختباراته حمراء مش هيتنشر؛ النشر بيستنى
   الـ checks الخضراء (Build APK اللي فيه الاختبارات).

ملحوظة: تفعيلها يعني النشر هيتأخر لحد ما الـ Actions تخلص (دقائق)،
وده المقصود. لو احتجت نشر طارئ والـ CI واقع، اقفلها مؤقتاً من نفس المكان.

## مراقبة الأخطاء (من غير حسابات خارجية)

- `GET /health`: فيه `commit` الحي، و`uptimeSec`، وعدد الأخطاء الأخيرة
  (`recentErrors`) ووقت آخر خطأ — من غير أي تفاصيل حساسة.
- `GET /api/admin/errors` (بمصادقة الأدمن): آخر 50 خطأ سيرفر مسجل
  (رسالة + stack مختصر + وقت). الذاكرة مؤقتة وبتتصفر مع إعادة التشغيل.
- `GET /api/admin/reports` (بمصادقة الأدمن): آخر بلاغات اللاعبين عن بعض.
- أخطاء العميل (المتصفح) بتتبعت لـ `POST /api/client-error` وبتتسجل في نفس القائمة.

## لسه محتاج قرار/مفاتيح من محمد

- توقيع APK بـ release keystore: محتاج توليد مفتاح وحفظه في مكان آمن
  (لو ضاع، التحديث فوق النسخ القديمة بيبوظ) — لسه debug signing.
- نقل قاعدة البيانات لـ PostgreSQL: قرار منفصل، ما اتعملش.


## اختياري: ملف CI منفصل (ينشأ يدوياً من واجهة GitHub)

أنشئ `.github/workflows/ci.yml` بالمحتوى ده لو عايز check اختبارات
مستقل عن بناء الـ APK (أسرع، وبيشتغل على الـ PRs كمان):

```yaml
name: CI
on:
  push:
    branches: [main, master]
  pull_request:
concurrency:
  group: catch-ci-${{ github.ref }}
  cancel-in-progress: true
permissions:
  contents: read
jobs:
  test-and-build:
    name: Tests + production build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm test
      - run: npm run build
```
