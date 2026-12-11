import React from 'react';
import { Helmet } from 'react-helmet-async';
import { LANGS, siteUrl } from '../lib/i18n';

/** روابط hreflang لنفس الصفحة بكل اللغات (لمحركات البحث) */
const LangAlternates: React.FC<{ path: string }> = ({ path }) => (
  <Helmet>
    {LANGS.map((l) => (
      <link key={l.code} rel="alternate" hrefLang={l.code} href={siteUrl(path, l.code)} />
    ))}
    <link rel="alternate" hrefLang="x-default" href={siteUrl(path, 'ar')} />
  </Helmet>
);

export default LangAlternates;
