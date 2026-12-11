import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ShieldCheck } from 'lucide-react';
import { SITE_URL } from '../lib/config';
import { useSettings } from '../context/SettingsContext';
import { useI18n, siteUrl } from '../lib/i18n';
import { PRIVACY } from '../locales/privacy';
import LangAlternates from './LangAlternates';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mt-8">
    <h2 className="mb-3 text-xl font-bold text-gray-900 dark:text-white">{title}</h2>
    <div className="space-y-2 leading-relaxed text-gray-700 dark:text-gray-300">{children}</div>
  </section>
);

/** سياسة الخصوصية — مطلوبة من Google لتفعيل «المتابعة باستخدام Google» */
const PrivacyPage: React.FC = () => {
  const { contact } = useSettings();
  const { t, lang } = useI18n();
  const p = PRIVACY[lang];
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-12 dark:bg-dark-bg">
      <Helmet>
        <title>{`${p.title} | KHF Designs`}</title>
        <meta name="description" content={p.metaDescription} />
        <link rel="canonical" href={siteUrl('/privacy')} />
      </Helmet>
      <LangAlternates path="/privacy" />
      <article className="card mx-auto max-w-3xl p-6 sm:p-10">
        <Link to="/" className="text-sm text-gray-500 hover:text-primary-600"><span className="inline-block ltr:rotate-180">←</span> {t('common.backHome')}</Link>
        <h1 className="mt-4 flex items-center gap-3 text-3xl font-bold text-gray-900 dark:text-white">
          <ShieldCheck className="text-primary-600" /> {p.title}
        </h1>
        <p className="mt-2 text-sm text-gray-500">{p.updated}</p>
        <p className="mt-6 leading-relaxed text-gray-700 dark:text-gray-300">
          {p.intro[0]} <strong>KHF Designs</strong> {p.intro[1].replace('{site}', SITE_URL.replace(/^https?:\/\//, ''))}
        </p>

        {p.sections.map((s) => (
          <Section key={s.title} title={s.title}>
            {s.items && (
              <ul className="list-disc space-y-1 ps-5">
                {s.items.map((it, i) => (
                  <li key={i}>{Array.isArray(it) ? <><strong>{it[0]}</strong> {it[1]}</> : it}</li>
                ))}
              </ul>
            )}
            {s.paragraphs?.map((para, i) => <p key={i}>{para}</p>)}
          </Section>
        ))}

        <Section title={p.contactTitle}>
          <p>
            {contact.email && <>{p.email} <a className="text-primary-600 hover:underline" dir="ltr" href={`mailto:${contact.email}`}>{contact.email}</a><br /></>}
            {p.whatsapp} <a className="text-primary-600 hover:underline" dir="ltr" href={`https://wa.me/${contact.whatsapp}`}>+{contact.whatsapp}</a>
          </p>
        </Section>
      </article>
    </div>
  );
};

export default PrivacyPage;
