# لمخيمات عرفة عام 1447 B2b2C لوحه جاهزيه قطاع المشاعر

لوحة React + Vite لعرض جاهزية المواقع، الرسوم البيانية، وتقارير PDF.

## التشغيل المحلي

1. تثبيت الحزم:

```bash
npm install
```

2. تشغيل المشروع:

```bash
npm run dev
```

3. بناء نسخة الإنتاج:

```bash
npm run build
```

سيتم إنشاء ملفات الإنتاج داخل مجلد `dist`.

## النشر على Netlify

### الطريقة الأسرع

1. ارفع المشروع إلى GitHub.
2. ادخل إلى [Netlify](https://app.netlify.com/).
3. اختر `Add new site` ثم `Import an existing project`.
4. اربط المستودع.
5. استخدم إعدادات البناء التالية:

- Build command: `npm run build`
- Publish directory: `dist`

ثم اضغط `Deploy site`.

### طريقة السحب والإفلات

1. نفذ:

```bash
npm install
npm run build
```

2. افتح Netlify.
3. اسحب مجلد `dist` إلى صفحة النشر.

## إعدادات Netlify المضافة في المشروع

تمت إضافة الملفات التالية لتسهيل النشر:

- `netlify.toml`
  لتحديد أمر البناء ومجلد النشر.
- `public/_redirects`
  لدعم React Router عند فتح أي رابط داخلي مباشرة.

## ملاحظات مهمة

- إذا ظهر خطأ `Page not found` بعد فتح رابط داخلي، تأكد أن ملف `_redirects` موجود داخل `public`.
- إذا عدلت البيانات أو الواجهة، أعد البناء قبل النشر:

```bash
npm run build
```

## أوامر مفيدة

```bash
npm run dev
npm run build
npm run preview
```
