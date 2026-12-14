# السيرفر المشترك (srv1976530) — اقرأ هذا قبل أي تعديل أو نشر

> هذا السيرفر يستضيف **عدة مواقع حيّة** يعمل عليها موظفون ومشتركون الآن.
> أي تعديل لموقع khfdesign يجب ألا يؤثر على أي موقع آخر.

## 1) معلومات السيرفر

| البند | القيمة |
|---|---|
| النظام | Ubuntu 26.04 |
| Nginx | 1.28 على المضيف (المنافذ 80/443) |
| Docker | 29 + Compose 2.40 |
| Certbot | 4.0 |
| IPv4 | 187.124.182.108 |
| IPv6 | 2a02:4780:79:6f5e::1 |

ملفات Nginx الموجودة في `/etc/nginx/sites-enabled`:

| الملف | الموقع | ملاحظات |
|---|---|---|
| `khfdesign.cloud` (+ www) | **هذا المشروع** | pm2 باسم `khfdesign-api` على المنفذ 5000، الملفات في `/var/www/khfdesign` |
| `albaraa.khfdesign.cloud` | موقع آخر | لا تلمسه |
| `alanwar.187.124.182.108.sslip.io` | موقع alanwar | حاويات Docker `alanwar-*` على 127.0.0.1:8095 و 8445 — لا تلمسه |
| `malekalteer.khfdesign.cloud` | موقع ALTEER | التفاصيل في القسم 3 — لا تلمسه |

## 2) تعديل IPv6 على ملف Nginx الخاص بـ khfdesign.cloud

- **المشكلة:** كان الملف يستقبل IPv4 فقط، فكانت طلبات IPv6 تذهب لموقع alanwar، ويرى زوار IPv6 شهادة SSL خاطئة.
- **الإصلاح:** أُضيف سطران إلى `/etc/nginx/sites-available/khfdesign.cloud`:
  ```nginx
  listen [::]:80;          # بعد listen 80;
  listen [::]:443 ssl;     # بعد listen 443 ssl http2;
  ```
- **النسخة الاحتياطية قبل التعديل:** `/root/khfdesign.cloud.backup`
- القالب في المستودع (`deploy/nginx-khfdesign.conf`) يحتوي هذين السطرين أيضاً. إن نُسخ القالب إلى السيرفر يوماً ما فيجب أن يبقيا فيه، وإلا عادت مشكلة IPv6.
- ⚠️ **لا تضف `ipv6only=on`**: موجودة مرة واحدة في ملف alanwar، وتكرارها يُفشل Nginx كله (فتتوقف كل المواقع).
- التحذير `listen ... http2 is deprecated` غير ضار. إن أردت التخلص منه: احذف `http2` من سطر `listen` وأضف سطر `http2 on;` داخل نفس الـ server.

## 3) موقع malekalteer.khfdesign.cloud — لا تلمسه

- المسار: `/opt/alteer-portfolio` — المستودع: `github.com/Malkalteer/My_Portfolio`
- Docker Compose باسم مشروع ثابت `alteer-portfolio`:
  - الحاويات: `alteer-portfolio-app-1` و `alteer-portfolio-mongo-1`
  - الأحجام (volumes): `alteer-portfolio_mongo-data` و `alteer-portfolio_uploads`
- المنفذ `127.0.0.1:5077` محجوز له — **لا تستخدمه**
- له MongoDB خاصة داخل Docker بدون أي منفذ خارجي
- ملف Nginx: `/etc/nginx/sites-available/malekalteer.khfdesign.cloud` مع شهادة Let's Encrypt خاصة به

## 4) قواعد أي تعديل على السيرفر

1. **Nginx:**
   - نفّذ `nginx -t` قبل تطبيق أي تعديل، ولا تكمل إلا إذا نجح.
   - طبّق التعديل بـ `systemctl reload nginx` وليس `restart`.
   - عدّل ملف `khfdesign.cloud` فقط. لا تعدّل ملفات المواقع الأخرى ولا `nginx.conf` الرئيسي.
   - خذ نسخة احتياطية من الملف قبل تعديله.
2. **ممنوع تنفيذ:**
   - `docker system prune`
   - `docker compose down -v`
   - `apt upgrade` شامل
   - `ufw enable`
   - إعادة تثبيت Docker
3. **Docker:** استخدم دائماً اسم مشروع ثابتاً (`name:` في ملف compose)، وافتح المنافذ على `127.0.0.1` فقط.
4. **المنافذ المستخدمة — لا تستخدمها لشيء جديد:**

   | المنفذ | الاستخدام |
   |---|---|
   | 80، 443 | Nginx |
   | 5000 | khfdesign-api (هذا المشروع) |
   | 8095، 8445 | alanwar |
   | 5077 | alteer-portfolio |

5. **الشهادات:** `certbot --nginx -d <الدومين>` يعدّل ملف ذلك الدومين فقط. حدّد الدومين دائماً، ولا تشغّل certbot بدون `-d`.
6. **pm2:** أعد تشغيل `khfdesign-api` بالاسم فقط. لا تستخدم `pm2 restart all` ولا `pm2 delete all`.

## 5) نشر khfdesign بأمان

```bash
cd /var/www/khfdesign && git pull
```
```bash
bash deploy/deploy.sh
```

سكربت النشر لا يلمس Nginx ولا Docker ولا المواقع الأخرى. كل ما يفعله:
- `git pull`
- `npm ci` وبناء الواجهة داخل `/var/www/khfdesign`
- `pm2 restart khfdesign-api`
- فحص `http://127.0.0.1:5000/health`
