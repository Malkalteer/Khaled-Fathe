const { app, request, createUser, login } = require('./helpers');
const { _clearCache } = require('../services/settings');

describe('site settings', () => {
  beforeEach(() => _clearCache());

  test('defaults are returned when nothing is saved', async () => {
    const res = await request(app).get('/api/settings');
    expect(res.status).toBe(200);
    expect(res.body.contact.whatsapp).toBe('201143226557');
    expect(res.body.whatsapp.greeting).toBe('مرحبا باش مهندس خالد');
    expect(res.body.hero.slides).toHaveLength(4);
  });

  test('only admins can update; values are sanitized and validated', async () => {
    const current = (await request(app).get('/api/settings')).body;
    const user = await login(await createUser());
    expect((await user.put('/api/settings').send(current)).status).toBe(403);

    const admin = await login(await createUser({ isAdmin: true }));
    const bad = await admin.put('/api/settings').send({ ...current, social: { ...current.social, facebook: 'javascript:alert(1)' } });
    expect(bad.status).toBe(400);
    expect((await admin.put('/api/settings').send({ ...current, contact: { ...current.contact, whatsapp: '12' } })).status).toBe(400);
    expect((await admin.put('/api/settings').send({ ...current, hero: { slides: [] } })).status).toBe(400);

    const next = {
      ...current,
      contact: { ...current.contact, whatsapp: '+20 100 123 4567', email: 'shop@khf.dev' },
      store: { ...current.store, title: '  متجر KHF  ' },
      hero: { slides: [{ ...current.hero.slides[0], title: 'عرض خاص', image: 'https://img.test/h.webp' }] },
      hacker: { evil: true },
    };
    const ok = await admin.put('/api/settings').send(next);
    expect(ok.status).toBe(200);
    expect(ok.body.contact.whatsapp).toBe('201001234567');
    expect(ok.body.store.title).toBe('متجر KHF');
    expect(ok.body.hacker).toBeUndefined();

    _clearCache();
    const pub = (await request(app).get('/api/settings')).body;
    expect(pub.hero.slides).toHaveLength(1);
    expect(pub.hero.slides[0].title).toBe('عرض خاص');
  });
});
