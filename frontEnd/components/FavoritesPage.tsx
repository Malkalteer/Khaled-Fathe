import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { api, Project, categoryNameOf } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from './ProductCard';
import { useI18n } from '../lib/i18n';

const FavoritesPage: React.FC = () => {
  const { user, checking } = useAuth();
  const [favorites, setFavorites] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { t } = useI18n();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api.getFavorites()
      .then(setFavorites)
      .catch(() => setFavorites([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user && !checking) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-dark-bg flex items-center justify-center px-6 text-center">
        <div className="max-w-lg card p-8">
          <Heart className="mx-auto mb-4 h-12 w-12 text-red-500" fill="currentColor" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('nav.favorites')}</h1>
          <p className="mt-3 text-gray-600 dark:text-gray-400">{t('favorites.loginRequired')}</p>
          <button onClick={() => navigate('/login')} className="btn-primary mt-6">{t('auth.loginTitle')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-16 dark:bg-dark-bg">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-primary-600">{t('favorites.yourList')}</p>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('favorites.title')}</h1>
          </div>
          <Link to="/" className="btn-secondary">{t('favorites.back')}</Link>
        </div>

        {loading || checking ? (
          <div className="flex justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
          </div>
        ) : favorites.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-gray-500 dark:border-gray-700 dark:bg-dark-card dark:text-gray-400">
            {t('favorites.empty')}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((product, i) => (
              <ProductCard key={product._id} project={product} index={i} categoryName={categoryNameOf(product)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FavoritesPage;
