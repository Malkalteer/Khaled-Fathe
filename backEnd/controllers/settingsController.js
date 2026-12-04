const { getSettings, saveSettings, DEFAULTS } = require('../services/settings');

// GET /api/settings — عام، تستخدمه الواجهة
exports.get = async (req, res) => {
  res.set('Cache-Control', 'public, max-age=60');
  res.json(await getSettings());
};

// GET /api/settings/defaults — للمدير (زر «استعادة الافتراضي»)
exports.defaults = (req, res) => res.json(DEFAULTS);

// PUT /api/settings — للمدير
exports.update = async (req, res) => {
  res.json(await saveSettings(req.body));
};
