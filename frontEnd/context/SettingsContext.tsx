import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { DEFAULT_SETTINGS, SiteSettings } from '../lib/siteSettings';
import { setWhatsappRuntime } from '../lib/whatsapp';

const CACHE_KEY = 'site_settings';

const readCache = (): SiteSettings => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULT_SETTINGS;
};

interface Ctx {
  settings: SiteSettings;
  /** بعد الحفظ من لوحة التحكم */
  replace: (next: SiteSettings) => void;
}

const SettingsContext = createContext<Ctx>({ settings: DEFAULT_SETTINGS, replace: () => undefined });

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SiteSettings>(() => {
    const cached = readCache();
    setWhatsappRuntime(cached.contact.whatsapp, cached.whatsapp.greeting);
    return cached;
  });

  const replace = useCallback((next: SiteSettings) => {
    setWhatsappRuntime(next.contact.whatsapp, next.whatsapp.greeting);
    setSettings(next);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    api.getSettings().then(replace).catch(() => undefined);
  }, [replace]);

  return <SettingsContext.Provider value={{ settings, replace }}>{children}</SettingsContext.Provider>;
};

export const useSettings = () => useContext(SettingsContext).settings;
export const useSettingsActions = () => useContext(SettingsContext);
