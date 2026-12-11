import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Twitter, Youtube } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useI18n } from '../lib/i18n';

const WhatsAppIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 50 500 640" className="h-6 w-6 fill-current" aria-hidden="true">
    <path fill="currentColor" d="M476.9 161.1C435 119.1 379.2 96 319.9 96C197.5 96 97.9 195.6 97.9 318C97.9 357.1 108.1 395.3 127.5 429L96 544L213.7 513.1C246.1 530.8 282.6 540.1 319.8 540.1L319.9 540.1C442.2 540.1 544 440.5 544 318.1C544 258.8 518.8 203.1 476.9 161.1zM319.9 502.7C286.7 502.7 254.2 493.8 225.9 477L219.2 473L149.4 491.3L168 423.2L163.6 416.2C145.1 386.8 135.4 352.9 135.4 318C135.4 216.3 218.2 133.5 320 133.5C369.3 133.5 415.6 152.7 450.4 187.6C485.2 222.5 506.6 268.8 506.5 318.1C506.5 419.9 421.6 502.7 319.9 502.7zM421.1 364.5C415.6 361.7 388.3 348.3 383.2 346.5C378.1 344.6 374.4 343.7 370.7 349.3C367 354.9 356.4 367.3 353.1 371.1C349.9 374.8 346.6 375.3 341.1 372.5C308.5 356.2 287.1 343.4 265.6 306.5C259.9 296.7 271.3 297.4 281.9 276.2C283.7 272.5 282.8 269.3 281.4 266.5C280 263.7 268.9 236.4 264.3 225.3C259.8 214.5 255.2 216 251.8 215.8C248.6 215.6 244.9 215.6 241.2 215.6C237.5 215.6 231.5 217 226.4 222.5C221.3 228.1 207 241.5 207 268.8C207 296.1 226.9 322.5 229.6 326.2C232.4 329.9 268.7 385.9 324.4 410C359.6 425.2 373.4 426.5 391 423.9C401.7 422.3 423.8 410.5 428.4 397.5C433 384.5 433 373.4 431.6 371.1C430.3 368.6 426.6 367.2 421.1 364.5z" />
  </svg>
);

const TikTokIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
    <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.59c.27 0 .53.04.77.12V9.79a5.74 5.74 0 0 0-.77-.05 5.67 5.67 0 1 0 5.68 5.66V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48z" />
  </svg>
);

const Footer: React.FC = () => {
  const settings = useSettings();
  const { contact, social } = settings;
  const { t, lang } = useI18n();
  const tr = (settings as { i18n?: Record<string, { footer?: Partial<typeof settings.footer>; contact?: Partial<typeof contact> }> }).i18n?.[lang] || {};
  const footer = { ...settings.footer, ...Object.fromEntries(Object.entries(tr.footer || {}).filter(([, v]) => v)) };
  const address = tr.contact?.address || contact.address;
  const hours = tr.contact?.workingHours || contact.workingHours;
  const scrollToSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  const socials = [
    { url: social.instagram, label: 'Instagram', icon: <Instagram size={20} /> },
    { url: social.facebook, label: 'Facebook', icon: <Facebook size={20} /> },
    { url: social.tiktok, label: 'TikTok', icon: <TikTokIcon /> },
    { url: social.youtube, label: 'YouTube', icon: <Youtube size={20} /> },
    { url: social.x, label: 'X', icon: <Twitter size={20} /> },
    { url: contact.whatsapp ? `https://wa.me/${contact.whatsapp}` : '', label: 'WhatsApp', icon: <WhatsAppIcon /> },
  ].filter((s) => s.url);

  return (
    <footer id="contact" className="scroll-mt-28 border-t border-gray-800 bg-gray-900 py-12 text-white">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h3 className="mb-4 text-2xl font-bold">KHF <span className="text-primary-500">DESIGNS</span></h3>
            {footer.about && <p className="mb-6 text-sm leading-relaxed text-gray-400">{footer.about}</p>}
            <div className="flex items-center gap-4">
              {socials.map((s) => (
                <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer" className="text-gray-400 transition-colors hover:text-white" aria-label={s.label}>
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-lg font-semibold text-gray-200">{t('footer.quickLinks')}</h4>
            <ul className="space-y-2 text-gray-400">
              <li><button onClick={() => scrollToSection('home')} className="cursor-pointer border-none bg-transparent transition-colors hover:text-primary-500">{t('nav.home')}</button></li>
              <li><button onClick={() => scrollToSection('portfolio')} className="cursor-pointer border-none bg-transparent transition-colors hover:text-primary-500">{t('nav.store')}</button></li>
              <li><button onClick={() => scrollToSection('chat')} className="cursor-pointer border-none bg-transparent transition-colors hover:text-primary-500">{t('footer.assistant')}</button></li>
              <li><Link to="/contact" className="transition-colors hover:text-primary-500">{t('nav.contact')}</Link></li>
              <li><Link to="/privacy" className="transition-colors hover:text-primary-500">{t('footer.privacy')}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-lg font-semibold text-gray-200">{t('nav.contact')}</h4>
            <ul className="space-y-4 text-gray-400">
              {contact.phone && (
                <li className="flex items-center gap-3">
                  <Phone size={18} className="text-primary-500" />
                  <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-primary-500"><span dir="ltr">{contact.phone}</span></a>
                </li>
              )}
              {contact.email && (
                <li className="flex items-center gap-3">
                  <Mail size={18} className="text-primary-500" />
                  <a href={`mailto:${contact.email}`} className="transition-colors hover:text-primary-500" dir="ltr">{contact.email}</a>
                </li>
              )}
              {address && (
                <li className="flex items-center gap-3">
                  <MapPin size={18} className="text-primary-500" />
                  {contact.mapUrl
                    ? <a href={contact.mapUrl} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-primary-500">{t('footer.address')}: {address}</a>
                    : <span>{t('footer.address')}: {address}</span>}
                </li>
              )}
              {hours && (
                <li className="flex items-center gap-3">
                  <Clock size={18} className="text-primary-500" />
                  <span>{hours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-gray-800 pt-6 text-center text-sm text-gray-500">
          {footer.copyright} &copy; {new Date().getFullYear()}
          <p>{t('footer.madeBy')} <a href="https://wa.me/963954847418" target="_blank" rel="noopener noreferrer" style={{ color: '#007bff' }}>ALTEER</a></p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
