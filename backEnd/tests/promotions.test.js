const { app, request, createUser, login, createProject } = require('./helpers');
const Category = require('../models/Category');
const Promotion = require('../models/Promotion');

const inDays = (d) => new Date(Date.now() + d * 864e5).toISOString();
const byTitle = (list, title) => list.find((p) => p.title === title);

describe('promotions (site-wide and category discounts)', () => {
  test('only admins manage promotions; input is validated', async () => {
    const payload = { scope: 'site', percent: 20, end: inDays(3) };
    expect((await request(app).post('/api/promotions').send(payload)).status).toBe(401);
    const user = await login(await createUser());
    expect((await user.post('/api/promotions').send(payload)).status).toBe(403);
    expect((await user.get('/api/promotions')).status).toBe(403);

    const admin = await login(await createUser({ isAdmin: true }));
    expect((await admin.post('/api/promotions').send({ ...payload, percent: 0 })).status).toBe(400);
    expect((await admin.post('/api/promotions').send({ ...payload, percent: 95 })).status).toBe(400);
    expect((await admin.post('/api/promotions').send({ ...payload, end: '' })).status).toBe(400);
    expect((await admin.post('/api/promotions').send({ ...payload, start: inDays(4) })).status).toBe(400);
    expect((await admin.post('/api/promotions').send({ ...payload, scope: 'category' })).status).toBe(400);

    const ok = await admin.post('/api/promotions').send(payload);
    expect(ok.status).toBe(201);
    expect(ok.body.status).toBe('active');

    const upd = await admin.put(`/api/promotions/${ok.body._id}`).send({ ...payload, enabled: false });
    expect(upd.body.status).toBe('paused');
    expect((await admin.get('/api/promotions')).body).toHaveLength(1);
    expect((await admin.delete(`/api/promotions/${ok.body._id}`)).status).toBe(200);
    expect(await Promotion.countDocuments()).toBe(0);
  });

  test('site and category discounts apply to prices; best deal wins; expired/scheduled ignored', async () => {
    const wood = await Category.create({ name: 'خشب', image: 'https://img.test/w.jpg' });
    const marble = await Category.create({ name: 'رخام', image: 'https://img.test/m.jpg' });
    await createProject({ title: 'A', code: 'A1', category: wood._id, price: 1000 });
    await createProject({ title: 'B', code: 'B1', category: marble._id, price: 999 });
    await createProject({ title: 'C', code: 'C1', category: wood._id, price: 500, salePrice: 300, saleEnd: inDays(2) });
    await createProject({ title: 'D', code: 'D1', category: marble._id, price: 0 });
    await createProject({ title: 'E', code: 'E1', categories: [marble._id, wood._id], category: marble._id, price: 200 });

    const admin = await login(await createUser({ isAdmin: true }));
    await admin.post('/api/promotions').send({ scope: 'site', percent: 10, end: inDays(5) }).expect(201);
    await admin.post('/api/promotions').send({ scope: 'category', category: String(wood._id), percent: 25, end: inDays(1) }).expect(201);
    // مجدول ومنتهٍ: لا يُطبّقان
    await Promotion.create({ scope: 'site', percent: 80, start: inDays(1), end: inDays(3) });
    await Promotion.create({ scope: 'site', percent: 70, end: inDays(-1) });

    const list = (await request(app).get('/api/projects')).body;
    const a = byTitle(list, 'A');
    expect(a).toMatchObject({ onSale: true, finalPrice: 750, salePrice: 750, discountPercent: 25, saleSource: 'category' });
    expect(new Date(a.saleEnd).getTime()).toBeGreaterThan(Date.now());

    expect(byTitle(list, 'B')).toMatchObject({ onSale: true, finalPrice: 899, discountPercent: 10, saleSource: 'site' });
    // خصم المنتج نفسه (40%) أفضل من خصم الفئة (25%)
    expect(byTitle(list, 'C')).toMatchObject({ finalPrice: 300, saleSource: 'product' });
    // السعر عند الطلب: لا خصم
    expect(byTitle(list, 'D').onSale).toBe(false);
    // منتج في فئتين: يأخذ خصم الفئة الأفضل
    expect(byTitle(list, 'E')).toMatchObject({ finalPrice: 150, saleSource: 'category' });

    const active = (await request(app).get('/api/promotions/active')).body;
    expect(active.map((p) => p.percent).sort()).toEqual([10, 25]);

    // صفحة المنتج تطبّق الخصم أيضاً
    const one = await request(app).get(`/api/projects/${a._id}`);
    expect(one.body.finalPrice).toBe(750);
  });

  test('deleting a category removes its promotions', async () => {
    const cat = await Category.create({ name: 'فارغة', image: 'https://img.test/x.jpg' });
    const admin = await login(await createUser({ isAdmin: true }));
    await admin.post('/api/promotions').send({ scope: 'category', category: String(cat._id), percent: 15, end: inDays(2) }).expect(201);
    expect((await admin.delete(`/api/categories/${cat._id}`)).status).toBe(200);
    expect(await Promotion.countDocuments()).toBe(0);
  });
});
