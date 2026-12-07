# أونه سوشي: إعداد الطلبات والدفع

## 1. إعداد Supabase

1. أنشئ مشروع Supabase جديدًا، ثم افتح SQL Editor وشغّل `supabase/schema.sql` كاملًا.
2. انسخ Project URL وPublishable/anon key إلى `supabase-config.js` في `supabaseUrl` و`supabaseAnonKey`. هذان إعدادان عامان للواجهة؛ لا تضع `service_role` أو Ziina access token في هذا الملف.
3. أنشئ مستخدمًا للمشرف من Authentication في لوحة Supabase. انسخ UUID للمستخدم ثم أضفه في SQL Editor:

```sql
insert into public.staff_users (user_id) values ('SUPABASE_AUTH_USER_UUID');
```

4. من مجلد `www` اربط Supabase وانشر الدوال:

```powershell
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy create-checkout
supabase functions deploy ziina-webhook
supabase functions deploy admin-orders
supabase functions deploy track-order
supabase functions deploy review-order
```

تستخدم الدوال متغيرات Supabase الجاهزة `SUPABASE_URL` و`SUPABASE_ANON_KEY` و`SUPABASE_SERVICE_ROLE_KEY` داخل بيئة Edge Functions.

## 2. إعداد Ziina

1. أكمل توثيق حساب Ziina، ثم من [custom integration](https://ziina.com/business/connect) اختر `Other builder or custom` وأنشئ access token. احفظه بأمان؛ Ziina تعرضه مرة واحدة.
2. أضف `ZIINA_ACCESS_TOKEN` و`ZIINA_WEBHOOK_SECRET` في Supabase Dashboard → Edge Functions → Secrets. أنشئ webhook secret عشوائيًا واحفظ القيمة نفسها لاستخدامها عند تسجيل Ziina webhook. لا تضع أيًا منهما في ملفات الموقع أو المحادثة.

أضف أيضًا `ZIINA_TEST_MODE=true` و`SITE_URL` و`SITE_ORIGIN` ضمن أسرار المشروع. استخدم عنوان GitHub Pages المنشور، مع origin فقط في `SITE_ORIGIN`.

3. انشر الدوال أعلاه، ثم سجّل webhook لدى Ziina باستخدام access token مع صلاحية `write_webhooks`. أرسل `POST https://api-v2.ziina.com/api/webhook` مع JSON يحوي `url` بقيمة `https://YOUR_SUPABASE_PROJECT.supabase.co/functions/v1/ziina-webhook` و`secret` بالقيمة نفسها التي وضعتها في `ZIINA_WEBHOOK_SECRET`.
4. اختبر التدفق مع `ZIINA_TEST_MODE=true`؛ الدفع التجريبي لا يخصم مبالغ. بعد التحقق، اضبط `ZIINA_TEST_MODE=false` في Supabase Secrets واستخدم بيانات الإنتاج.

## 3. النشر

ارفع ملفات `www` إلى GitHub Pages. بعد النشر افتح لوحة التحكم من عنوان GitHub Pages المنشور وأنشئ QR البوث؛ لا تطبع QR المولّد على `localhost`.

## التشغيل

- يختار العميل الأصناف، يحدد الكمية ويكتب ملاحظة لكل صنف، مثل «جبن زيادة»، ثم يدفع عبر صفحة Ziina المستضافة.
- يمنح الخادم كل طلب رقمًا متسلسلًا؛ أول طلب يأخذ 1، ثم 2 وهكذا. الرقم يولّد من قاعدة البيانات لتفادي تكرار الأرقام عند الطلب المتزامن.
- تظهر الطلبات المدفوعة في لوحة الإدارة بعد تسجيل دخول مستخدم موجود في `staff_users`. تغيير الحالة إلى «جاهز» يحدّث صفحة التتبع.
- QR واحد عند البوث يفتح `track.html`؛ بعد الطلب يدخل العميل رقم الطلب وآخر أربعة أرقام من هاتفه. لا يُطلب رقم طاولة.
- تصدر صفحة التتبع نغمة وإشعارًا بعد الجاهزية ما دامت الصفحة مفتوحة والهاتف يسمح بالصوت والإشعارات. تنبيه يعمل بعد إغلاق الصفحة أو قفل الهاتف يحتاج خدمة Web Push ومفاتيح VAPID، وهي غير مضمنة هنا.
- يمكن للعميل تقييم الطلب بعد أن يضعه المشرف في حالة «مكتمل».
- عند عدم وجود إعداد Supabase تبقى بيانات الطلبات التجريبية ظاهرة، ولا يتم تحصيل أي مبلغ.
