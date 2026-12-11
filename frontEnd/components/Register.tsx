import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ui/Toast';
import GoogleSignIn from './GoogleSignIn';
import { useI18n, t as tr } from '../lib/i18n';

const rules = [
  { test: (p: string) => p.length >= 8, label: () => tr('auth.rule8') },
  { test: (p: string) => /[A-Z]/.test(p), label: () => tr('auth.ruleUpper') },
  { test: (p: string) => /[a-z]/.test(p), label: () => tr('auth.ruleLower') },
  { test: (p: string) => /\d/.test(p), label: () => tr('auth.ruleDigit') },
];

const Register: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { register, login } = useAuth();
  const toast = useToast();
  const { t } = useI18n();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const username = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (username.length < 2) return setError(t('auth.nameTooShort'));
    if (phone.trim().length < 5) return setError(t('auth.phoneInvalid'));
    if (!rules.every((r) => r.test(password))) return setError(t('auth.passwordRules'));

    setLoading(true);
    try {
      await register({ username, email: normalizedEmail, password, phone: phone.trim() });
      await login(normalizedEmail, password);
      toast.success(t('auth.registered', { name: username }));
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.registerFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-bg px-4 py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <Link to="/" className="text-2xl font-bold text-gray-900 dark:text-white">KHF <span className="text-primary-500 text-sm">DESIGNS</span></Link>
        <h1 className="text-2xl font-bold mt-6 mb-6 text-gray-900 dark:text-white">{t('auth.registerTitle')}</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="reg-name">{t('auth.name')}</label>
            <input id="reg-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} className="field" />
          </div>
          <div>
            <label className="field-label" htmlFor="reg-email">{t('auth.email')}</label>
            <input id="reg-email" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="field" />
          </div>
          <div>
            <label className="field-label" htmlFor="reg-phone">{t('auth.phone')}</label>
            <input id="reg-phone" type="tel" dir="ltr" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required maxLength={30} className="field" />
          </div>
          <div>
            <label className="field-label" htmlFor="reg-password">{t('auth.password')}</label>
            <input id="reg-password" type="password" dir="ltr" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="field" />
            <ul className="mt-2 grid grid-cols-2 gap-1 text-xs">
              {rules.map((r) => {
                const ok = r.test(password);
                return (
                  <li key={r.label()} className={`flex items-center gap-1 ${ok ? 'text-emerald-600' : 'text-gray-400'}`}>
                    <Check size={12} className={ok ? '' : 'opacity-30'} /> {r.label()}
                  </li>
                );
              })}
            </ul>
          </div>
          {error && <p className="rounded-lg bg-red-50 dark:bg-red-950/40 px-3 py-2 text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
          <button className="btn-primary w-full py-2.5" disabled={loading}>
            {loading ? <><Loader2 className="animate-spin" size={18} /> {t('auth.registering')}</> : t('auth.registerTitle')}
          </button>
        </form>
        <GoogleSignIn />
        <p className="mt-3 text-center text-xs text-gray-400">{t('auth.agreeRegister')} <Link to="/privacy" className="underline hover:text-primary-600">{t('footer.privacy')}</Link></p>
        <p className="text-sm mt-5 text-gray-600 dark:text-gray-300">
          {t('auth.haveAccount')} <Link to="/login" className="text-primary-600 font-semibold">{t('auth.loginLink')}</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
