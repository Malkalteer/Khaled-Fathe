import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ShieldCheck } from 'lucide-react';
import { SITE_URL } from '../lib/config';
import { useSettings } from '../context/SettingsContext';
const UPDATED = '3 ديسمبر 2026';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mt-8">
    <h2 className="mb-3 text-xl font-bold text-gray-900 dark:text-white">{title}</h2>
    <div className="space-y-2 leading-relaxed text-gray-700 dark:text-gray-300">{children}</div>
  </section>
);

/** سياسة الخصوصية — مطلوبة من Google لتفعيل «المتابعة باستخدام Google» */
const PrivacyPage: React.FC = () => {
  const { contact } = useSettings();
  return (
  <div className="min-h-screen bg-gray-50 px-4 py-12 dark:bg-dark-bg" dir="rtl">
    <Helmet>
      <title>سياسة الخصوصية | KHF Designs</title>
      <meta name="description" content="كيف يجمع موقع KHF Designs بياناتك ويستخدمها ويحميها." />
      <link rel="canonical" href={`${SITE_URL}/privacy`} />
    </Helmet>
    <article className="card mx-auto max-w-3xl p-6 sm:p-10">
      <Link to="/" className="text-sm text-gray-500 hover:text-primary-600">← العودة للرئيسية</Link>
      <h1 className="mt-4 flex items-center gap-3 text-3xl font-bold text-gray-900 dark:text-white">
        <ShieldCheck className="text-primary-600" /> سياسة الخصوصية
      </h1>
      <p className="mt-2 text-sm text-gray-500">آخر تحديث: {UPDATED}</p>
      <p className="mt-6 leading-relaxed text-gray-700 dark:text-gray-300">
        توضح هذه السياسة كيف يجمع موقع <strong>KHF Designs</strong> ({SITE_URL.replace(/^https?:\/\//, '')})، التابع للمهندس خالد فتحي،
        بياناتك الشخصية ويستخدمها ويحميها عند استخدامك للموقع.
      </p>

      <Section title="1. البيانات التي نجمعها">
        <ul className="list-disc space-y-1 pr-5">
          <li><strong>عند إنشاء حساب:</strong> الاسم، البريد الإلكتروني، رقم الهاتف، وكلمة المرور (تُحفظ مشفّرة ولا يمكن لأحد قراءتها).</li>
          <li>
            <strong>عند تسجيل الدخول عبر Google:</strong> نحصل من Google فقط على اسمك وبريدك الإلكتروني وصورة حسابك ومعرّف الحساب.
            لا نحصل على كلمة مرور Google ولا على أي بيانات أخرى من حسابك.
          </li>
          <li><strong>عند التواصل معنا:</strong> الاسم ورقم الهاتف والبريد (اختياري) ونص الرسالة وأي ملف تصميم ترفقه.</li>
          <li><strong>عند استخدام الموقع:</strong> تقييماتك للمنتجات، والمفضلة، وآراؤك المنشورة، ومحتوى السلة (يُحفظ في متصفحك فقط).</li>
          <li><strong>بيانات تقنية:</strong> عنوان IP لأغراض الحماية من محاولات الاختراق، وسجلات تقنية مؤقتة.</li>
        </ul>
      </Section>

      <Section title="2. كيف نستخدم بياناتك">
        <ul className="list-disc space-y-1 pr-5">
          <li>إنشاء حسابك وتسجيل دخولك والحفاظ على أمانه.</li>
          <li>الرد على رسائلك وطلباتك وتجهيز عروض الأسعار وتنفيذ الطلبات.</li>
          <li>عرض تقييمات المنتجات وآراء العملاء (يظهر اسمك مع رأيك بعد موافقة الإدارة).</li>
          <li>حماية الموقع من إساءة الاستخدام.</li>
        </ul>
        <p>لا نبيع بياناتك ولا نؤجرها ولا نستخدمها للإعلانات.</p>
      </Section>

      <Section title="3. ملفات تعريف الارتباط (Cookies)">
        <p>
          نستخدم ملفات تعريف ارتباط ضرورية فقط لإبقائك مسجلاً للدخول (محمية ولا يمكن قراءتها من الصفحة). لا نستخدم ملفات تتبع أو إعلانات.
          كما نحفظ في متصفحك تفضيلاتك مثل الوضع الليلي ومحتوى السلة.
        </p>
      </Section>

      <Section title="4. مشاركة البيانات">
        <ul className="list-disc space-y-1 pr-5">
          <li><strong>واتساب:</strong> عند ضغطك «إتمام الشراء عبر واتساب» أو «راسلنا على واتساب» تُفتح رسالة جاهزة في تطبيق واتساب، ولا تُرسل إلا عندما تضغط أنت إرسال.</li>
          <li><strong>Google:</strong> فقط للتحقق من هويتك عند اختيارك تسجيل الدخول عبر Google.</li>
          <li><strong>المساعد الذكي:</strong> الأسئلة التي تكتبها له تُرسل إلى خدمة Google Gemini لتوليد الرد.</li>
          <li>قد نكشف البيانات إذا طلبتها جهة قانونية مختصة.</li>
        </ul>
      </Section>

      <Section title="5. أين تُحفظ بياناتك وكيف نحميها">
        <p>
          تُحفظ البيانات والملفات على خوادمنا الخاصة، ويتم الاتصال دائماً عبر HTTPS مشفّر.
          ملفات التصميم التي ترسلها لا يطّلع عليها إلا فريق الإدارة.
        </p>
      </Section>

      <Section title="6. حقوقك وحذف البيانات">
        <p>
          يمكنك في أي وقت طلب الاطلاع على بياناتك أو تصحيحها أو <strong>حذف حسابك وكل بياناته</strong>، بمراسلتنا على البريد أو واتساب أدناه،
          وسننفّذ الطلب خلال 7 أيام. إذا سجّلت عبر Google يمكنك أيضاً إلغاء صلاحية الموقع من إعدادات حسابك في Google.
        </p>
      </Section>

      <Section title="7. الأطفال">
        <p>الموقع غير موجّه لمن هم دون 13 عاماً، ولا نجمع بياناتهم عن قصد.</p>
      </Section>

      <Section title="8. التعديلات على هذه السياسة">
        <p>قد نحدّث هذه السياسة، وسيظهر تاريخ آخر تحديث أعلى الصفحة.</p>
      </Section>

      <Section title="9. تواصل معنا">
        <p>
          {contact.email && <>البريد: <a className="text-primary-600 hover:underline" dir="ltr" href={`mailto:${contact.email}`}>{contact.email}</a><br /></>}
          واتساب: <a className="text-primary-600 hover:underline" dir="ltr" href={`https://wa.me/${contact.whatsapp}`}>+{contact.whatsapp}</a>
        </p>
      </Section>
    </article>
  </div>
  );
};

export default PrivacyPage;
