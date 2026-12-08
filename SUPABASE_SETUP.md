# أونه سوشي: إعداد الطلبات

## 1. إعداد Supabase

1. أنشئ مشروع Supabase جديدًا، ثم افتح SQL Editor وشغّل `supabase/schema.sql` كاملًا.
2. انسخ Project URL وPublishable/anon key إلى `supabase-config.js` في `supabaseUrl` و`supabaseAnonKey`. هذان إعدادان عامان للواجهة؛ لا تضع `service_role` في هذا الملف.
3. أنشئ مستخدمًا للمشرف من Authentication في لوحة Supabase. انسخ UUID للمستخدم ثم أضفه في SQL Editor:

```sql
insert into public.staff_users (user_id) values ('SUPABASE_AUTH_USER_UUID');
```

4. من مجلد `www` اربط Supabase وانشر الدوال:

```powershell
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy place-order
supabase functions deploy admin-orders
supabase functions deploy track-order
supabase functions deploy review-order
```

تستخدم الدوال متغيرات Supabase الجاهزة `SUPABASE_URL` و`SUPABASE_ANON_KEY` و`SUPABASE_SERVICE_ROLE_KEY` داخل بيئة Edge Functions. أضف `SITE_ORIGIN` ضمن أسرار المشروع، مع origin فقط للموقع المنشور.

## 2. النشر

ارفع ملفات `www` إلى GitHub Pages. بعد النشر افتح لوحة التحكم من عنوان GitHub Pages المنشور وأنشئ QR البوث؛ لا تطبع QR المولّد على `localhost`.

## التشغيل

- يختار العميل الأصناف، يحدد الكمية ويكتب ملاحظة لكل صنف، مثل «جبن زيادة»، ثم يرسل الطلب. يظهر الطلب فورًا في لوحة الإدارة بحالة «جديد».
- يمنح الخادم كل طلب رقمًا متسلسلًا؛ أول طلب يأخذ 1، ثم 2 وهكذا. الرقم يولّد من قاعدة البيانات لتفادي تكرار الأرقام عند الطلب المتزامن.
- تظهر الطلبات في لوحة الإدارة بعد تسجيل دخول مستخدم موجود في `staff_users`. تغيير الحالة إلى «جاهز» يحدّث صفحة التتبع.
- QR واحد عند البوث يفتح `track.html`؛ بعد الطلب يدخل العميل رقم الطلب وآخر أربعة أرقام من هاتفه. لا يُطلب رقم طاولة.
- تصدر صفحة التتبع نغمة وإشعارًا بعد الجاهزية ما دامت الصفحة مفتوحة والهاتف يسمح بالصوت والإشعارات. تنبيه يعمل بعد إغلاق الصفحة أو قفل الهاتف يحتاج خدمة Web Push ومفاتيح VAPID، وهي غير مضمنة هنا.
- يمكن للعميل تقييم الطلب بعد أن يضعه المشرف في حالة «مكتمل».
- عند عدم وجود إعداد Supabase تبقى بيانات الطلبات التجريبية ظاهرة.
