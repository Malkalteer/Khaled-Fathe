import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ui/Toast';
import { useI18n, translateServerMessage } from '../lib/i18n';

const labelKeys = ['', 'review.l1', 'review.l2', 'review.l3', 'review.l4', 'review.l5'];

const ReviewForm: React.FC = () => {
  const { user, checking } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useI18n();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating || text.trim().length < 3) {
      setError(t('review.required'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      // اسم ومعرّف المستخدم يأخذهما الخادم من الجلسة
      const res = await api.addReview(rating, text.trim());
      toast.success(translateServerMessage(res.message));
      navigate('/#evaluation');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.unexpectedError'));
    } finally {
      setLoading(false);
    }
  };

  if (!user && !checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-bg px-4">
        <div className="card p-8 text-center max-w-md">
          <p className="text-gray-700 dark:text-gray-200">{t('review.loginRequired')}</p>
          <Link to="/login" className="btn-primary mt-4">{t('auth.loginTitle')}</Link>
        </div>
      </div>
    );
  }

  const shown = hover || rating;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-bg py-16 px-4">
      <form onSubmit={handleSubmit} className="card max-w-md mx-auto p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">{t('review.title')}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('review.subtitle')}</p>
        </div>
        <div>
          <span className="field-label">{t('review.rating')}</span>
          <div className="flex items-center gap-3">
            <div className="flex gap-1" dir="ltr" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  type="button"
                  key={i}
                  className={`text-3xl leading-none transition ${i <= shown ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'} hover:scale-110`}
                  onClick={() => setRating(i)}
                  onMouseEnter={() => setHover(i)}
                  aria-label={t('rating.starsLabel', { n: i })}
                  aria-pressed={rating === i}
                >
                  ★
                </button>
              ))}
            </div>
            <span className="text-sm text-gray-500">{labelKeys[shown] ? t(labelKeys[shown]) : ''}</span>
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="review-text">{t('review.comment')}</label>
          <textarea id="review-text" className="field" rows={5} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} required />
          <div className="mt-1 text-xs text-gray-400 text-end">{text.length}/1000</div>
        </div>
        {error && <div className="rounded-lg bg-red-50 dark:bg-red-950/40 px-3 py-2 text-sm text-red-600" role="alert">{error}</div>}
        <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
          {loading ? <><Loader2 className="animate-spin" size={18} /> {t('common.sending')}</> : t('review.submit')}
        </button>
        <button type="button" className="btn-ghost w-full" onClick={() => navigate('/#evaluation')}>{t('review.viewAll')}</button>
      </form>
    </div>
  );
};

export default ReviewForm;
