import { Router } from 'express';
import slugify from 'slugify';
import { Page, Content, Consultation, Settings, Media, Activity } from '../models/index.js';
import { protect } from '../middleware/auth.js';
const router = Router();
router.use(protect);

const log = (action, entity, entityId, detail) => Activity.create({ action, entity, entityId, detail });

router.get('/dashboard', async (_req, res) => {
  const [consultations, blogs, pages, media, latestConsultations, latestBlogs, activity] = await Promise.all([
    Consultation.countDocuments(), Content.countDocuments({ type: 'blog' }), Page.countDocuments(), Media.countDocuments(),
    Consultation.find().sort('-createdAt').limit(5).lean(), Content.find({ type: 'blog' }).sort('-createdAt').limit(5).lean(), Activity.find().sort('-createdAt').limit(10).lean()
  ]);
  const pipeline = [{ $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, value: { $sum: 1 } } }, { $sort: { _id: 1 } }, { $limit: 12 }];
  const chart = await Consultation.aggregate(pipeline);
  res.json({ stats: { consultations, blogs, pages, media }, latestConsultations, latestBlogs, activity, chart });
});

router.get('/pages', async (_req, res) => res.json(await Page.find().sort('title').lean()));
router.post('/pages', async (req, res) => {
  const page = await Page.create({ ...req.body, slug: req.body.slug || slugify(req.body.title, { lower: true, strict: true }) });
  await log('created', 'page', page._id, page.title); res.status(201).json(page);
});
router.put('/pages/:id', async (req, res) => {
  const update = { ...req.body, updatedAt: new Date() }; if (update.status === 'published') update.publishedAt = new Date();
  const page = await Page.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  await log('updated', 'page', page._id, page.title); res.json(page);
});
router.delete('/pages/:id', async (req, res) => { const page = await Page.findByIdAndDelete(req.params.id); await log('deleted', 'page', req.params.id, page?.title); res.json({ message: 'Page deleted' }); });

router.get('/content', async (req, res) => {
  const filter = req.query.type ? { type: req.query.type } : {};
  res.json(await Content.find(filter).sort({ order: 1, createdAt: -1 }).lean());
});
router.post('/content', async (req, res) => {
  const item = await Content.create({ ...req.body, slug: req.body.slug || slugify(req.body.title, { lower: true, strict: true }), publishedAt: req.body.status === 'published' ? new Date() : undefined });
  await log('created', item.type, item._id, item.title); res.status(201).json(item);
});
router.put('/content/:id', async (req, res) => {
  const update = { ...req.body }; if (update.status === 'published' && !update.publishedAt) update.publishedAt = new Date();
  const item = await Content.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  await log('updated', item.type, item._id, item.title); res.json(item);
});
router.delete('/content/:id', async (req, res) => { const item = await Content.findByIdAndDelete(req.params.id); await log('deleted', item?.type, req.params.id, item?.title); res.json({ message: 'Content deleted' }); });
router.post('/content/:id/duplicate', async (req, res) => {
  const original = await Content.findById(req.params.id).lean(); delete original._id; delete original.createdAt; delete original.updatedAt;
  const copy = await Content.create({ ...original, title: `${original.title} Copy`, slug: `${original.slug}-copy-${Date.now()}`, status: 'draft' }); res.status(201).json(copy);
});

router.get('/consultations', async (_req, res) => res.json(await Consultation.find().sort('-createdAt').lean()));
router.put('/consultations/:id', async (req, res) => res.json(await Consultation.findByIdAndUpdate(req.params.id, req.body, { new: true })));
router.delete('/consultations/:id', async (req, res) => { await Consultation.findByIdAndDelete(req.params.id); res.json({ message: 'Consultation deleted' }); });
router.get('/settings', async (_req, res) => res.json(await Settings.findOne({ key: 'global' }).lean()));
router.put('/settings', async (req, res) => { const settings = await Settings.findOneAndUpdate({ key: 'global' }, req.body, { new: true, upsert: true }); await log('updated', 'settings', settings._id, 'Website settings'); res.json(settings); });
router.get('/media', async (_req, res) => res.json(await Media.find().sort('-createdAt').lean()));
router.put('/media/:id', async (req, res) => res.json(await Media.findByIdAndUpdate(req.params.id, req.body, { new: true })));
router.delete('/media/:id', async (req, res) => { await Media.findByIdAndDelete(req.params.id); res.json({ message: 'Media deleted' }); });
export default router;