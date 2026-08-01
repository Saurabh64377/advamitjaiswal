import { Router } from 'express';
import slugify from 'slugify';
import { Page, Content, Consultation, Office, Settings, Media, Activity } from '../models/index.js';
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

const consultationStatuses = ['new', 'viewed', 'in-progress', 'replied', 'closed'];
const legacyStatusMap = { contacted: 'viewed', scheduled: 'in-progress', completed: 'closed', cancelled: 'closed' };
const statusFilterMap = { viewed: ['viewed', 'contacted'], 'in-progress': ['in-progress', 'scheduled'], closed: ['closed', 'completed', 'cancelled'] };
const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const startOfToday = () => { const date = new Date(); date.setHours(0, 0, 0, 0); return date; };
const dateRange = value => {
  if (!value) return null;
  const start = startOfToday();
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  if (value === 'today') return { $gte: start, $lt: end };
  if (value === 'week') { start.setDate(start.getDate() - 6); return { $gte: start, $lt: end }; }
  if (value === 'month') { start.setDate(1); return { $gte: start, $lt: end }; }
  return null;
};
const consultationSearchFields = ['name', 'fullName', 'email', 'emailAddress', 'phone', 'phoneNumber', 'mobile', 'practiceArea', 'subject', 'message', 'city', 'address', 'source'];
const consultationFilter = query => {
  const filter = {};
  if (query.status && consultationStatuses.includes(query.status)) filter.status = statusFilterMap[query.status] ? { $in: statusFilterMap[query.status] } : query.status;
  if (query.practiceArea) filter.practiceArea = query.practiceArea;
  const createdAt = dateRange(query.date);
  if (createdAt) filter.createdAt = createdAt;
  if (query.search?.trim()) {
    const search = { $regex: escapeRegex(query.search.trim()), $options: 'i' };
    filter.$or = consultationSearchFields.map(field => ({ [field]: search }));
  }
  return filter;
};
const consultationSort = query => {
  const fields = { createdAt: 'createdAt', updatedAt: 'updatedAt', name: 'name', status: 'status', preferredDate: 'preferredDate' };
  return { [fields[query.sort] || 'createdAt']: query.order === 'asc' ? 1 : -1 };
};
const consultationStats = async () => {
  const today = startOfToday();
  const [total, newRequests, replied, closed, todayRequests] = await Promise.all([
    Consultation.countDocuments(), Consultation.countDocuments({ status: 'new' }), Consultation.countDocuments({ status: 'replied' }),
    Consultation.countDocuments({ status: { $in: statusFilterMap.closed } }), Consultation.countDocuments({ createdAt: { $gte: today } })
  ]);
  return { total, new: newRequests, replied, closed, today: todayRequests };
};
router.get('/consultations/stats', async (_req, res) => res.json(await consultationStats()));
router.get('/consultations', async (req, res) => {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const filter = consultationFilter(req.query);
  const [items, total, stats, practiceAreas] = await Promise.all([
    Consultation.find(filter).sort(consultationSort(req.query)).skip((page - 1) * limit).limit(limit).lean(),
    Consultation.countDocuments(filter), consultationStats(),
    Consultation.distinct('practiceArea', { practiceArea: { $nin: [null, ''] } })
  ]);
  res.json({ items: items.map(item => ({ ...item, status: legacyStatusMap[item.status] || item.status })), stats, practiceAreas: practiceAreas.sort(), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});
router.put('/consultations/:id', async (req, res) => {
  const reservedFields = new Set(['_id', '__v', 'createdAt', 'updatedAt']);
  const update = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => !reservedFields.has(key) && !key.startsWith('$') && !key.includes('.')));
  if (update.status) {
    if (!consultationStatuses.includes(update.status)) return res.status(400).json({ message: 'Invalid consultation status' });
  }
  const consultation = await Consultation.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).lean();
  if (!consultation) return res.status(404).json({ message: 'Consultation not found' });
  res.json({ ...consultation, status: legacyStatusMap[consultation.status] || consultation.status });
});
router.patch('/consultations/:id/status', async (req, res) => {
  if (!consultationStatuses.includes(req.body.status)) return res.status(400).json({ message: 'Invalid consultation status' });
  const consultation = await Consultation.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true }).lean();
  if (!consultation) return res.status(404).json({ message: 'Consultation not found' });
  res.json({ ...consultation, status: legacyStatusMap[consultation.status] || consultation.status });
});
router.delete('/consultations/:id', async (req, res) => {
  const consultation = await Consultation.findByIdAndDelete(req.params.id).lean();
  if (!consultation) return res.status(404).json({ message: 'Consultation not found' });
  await log('deleted', 'consultation', consultation._id, consultation.name || consultation.email);
  res.json({ message: 'Consultation deleted', id: consultation._id });
});

const officeTypes = ['Head Office', 'Branch'];
const officeStatuses = ['Active', 'Inactive'];
const officeSearchFields = ['officeName', 'advocateName', 'address', 'landmark', 'city', 'state', 'country', 'postalCode', 'phone', 'alternatePhone', 'email', 'description'];
const normalizeOffice = body => {
  const update = { ...body };
  delete update._id; delete update.__v; delete update.createdAt; delete update.updatedAt;
  const isHeadOffice = update.isHeadOffice === true || update.officeType === 'Head Office';
  update.officeType = isHeadOffice ? 'Head Office' : 'Branch';
  update.isHeadOffice = isHeadOffice;
  if (update.displayOrder !== undefined) update.displayOrder = Number(update.displayOrder) || 0;
  if (update.latitude !== undefined && update.latitude !== '') update.latitude = Number(update.latitude);
  if (update.longitude !== undefined && update.longitude !== '') update.longitude = Number(update.longitude);
  return update;
};
const officeFilter = query => {
  const filter = {};
  if (query.status && officeStatuses.includes(query.status)) filter.status = query.status;
  if (query.officeType && officeTypes.includes(query.officeType)) filter.officeType = query.officeType;
  if (query.state) filter.state = query.state;
  if (query.city) filter.city = query.city;
  if (query.search?.trim()) {
    const search = { $regex: escapeRegex(query.search.trim()), $options: 'i' };
    filter.$or = officeSearchFields.map(field => ({ [field]: search }));
  }
  return filter;
};
const officeSort = { isHeadOffice: -1, displayOrder: 1, createdAt: 1 };
const demoteHeadOffices = id => Office.updateMany({ isHeadOffice: true, ...(id ? { _id: { $ne: id } } : {}) }, { $set: { isHeadOffice: false, officeType: 'Branch' } });
const officeStats = async () => {
  const [total, active, branches, headOffice] = await Promise.all([
    Office.countDocuments(), Office.countDocuments({ status: 'Active' }), Office.countDocuments({ officeType: 'Branch' }), Office.countDocuments({ isHeadOffice: true })
  ]);
  return { total, active, branches, headOffice: Math.min(headOffice, 1) };
};

router.get('/offices', async (req, res) => {
  const filter = officeFilter(req.query);
  const [items, states, stats] = await Promise.all([
    Office.find(filter).sort(officeSort).lean(), Office.distinct('state', { state: { $nin: [null, ''] } }), officeStats()
  ]);
  res.json({ items, states: states.sort(), stats });
});
router.get('/offices/head', async (_req, res) => res.json(await Office.findOne({ isHeadOffice: true }).sort(officeSort).lean()));
router.get('/offices/branches', async (_req, res) => res.json(await Office.find({ officeType: 'Branch' }).sort({ displayOrder: 1, createdAt: 1 }).lean()));
router.post('/offices', async (req, res) => {
  const payload = normalizeOffice(req.body);
  if (!payload.officeName) return res.status(400).json({ message: 'Office name is required' });
  if (!officeStatuses.includes(payload.status)) payload.status = 'Active';
  if (payload.isHeadOffice) await demoteHeadOffices();
  if (payload.displayOrder === undefined) payload.displayOrder = await Office.countDocuments({ officeType: 'Branch' });
  const office = await Office.create(payload);
  await log('created', 'office', office._id, office.officeName);
  res.status(201).json(office);
});
router.put('/offices/:id', async (req, res) => {
  const payload = normalizeOffice(req.body);
  if (!officeTypes.includes(payload.officeType) || !officeStatuses.includes(payload.status)) return res.status(400).json({ message: 'Invalid office type or status' });
  if (payload.isHeadOffice) await demoteHeadOffices(req.params.id);
  const office = await Office.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true }).lean();
  if (!office) return res.status(404).json({ message: 'Office not found' });
  await log('updated', 'office', office._id, office.officeName);
  res.json(office);
});
router.patch('/offices/:id/head', async (req, res) => {
  const office = await Office.findById(req.params.id);
  if (!office) return res.status(404).json({ message: 'Office not found' });
  await demoteHeadOffices(office._id);
  office.isHeadOffice = true; office.officeType = 'Head Office';
  await office.save();
  await log('updated', 'office', office._id, `${office.officeName} is now the Head Office`);
  res.json(office);
});
router.patch('/offices/reorder', async (req, res) => {
  const officeIds = Array.isArray(req.body.officeIds) ? req.body.officeIds : [];
  if (!officeIds.length) return res.status(400).json({ message: 'Provide an officeIds array' });
  await Promise.all(officeIds.map((id, index) => Office.findByIdAndUpdate(id, { displayOrder: index }, { runValidators: true })));
  res.json(await Office.find().sort(officeSort).lean());
});
router.delete('/offices/:id', async (req, res) => {
  const office = await Office.findById(req.params.id);
  if (!office) return res.status(404).json({ message: 'Office not found' });
  if (office.isHeadOffice) {
    const successor = await Office.findOne({ _id: { $ne: office._id }, officeType: 'Branch' }).sort({ status: -1, displayOrder: 1, createdAt: 1 });
    if (successor) { await demoteHeadOffices(); successor.isHeadOffice = true; successor.officeType = 'Head Office'; await successor.save(); }
  }
  await office.deleteOne();
  await log('deleted', 'office', office._id, office.officeName);
  res.json({ message: 'Office deleted', id: office._id });
});
router.get('/settings', async (_req, res) => res.json(await Settings.findOne({ key: 'global' }).lean()));
router.put('/settings', async (req, res) => { const settings = await Settings.findOneAndUpdate({ key: 'global' }, req.body, { new: true, upsert: true }); await log('updated', 'settings', settings._id, 'Website settings'); res.json(settings); });
router.get('/media', async (_req, res) => res.json(await Media.find().sort('-createdAt').lean()));
router.put('/media/:id', async (req, res) => res.json(await Media.findByIdAndUpdate(req.params.id, req.body, { new: true })));
router.delete('/media/:id', async (req, res) => { await Media.findByIdAndDelete(req.params.id); res.json({ message: 'Media deleted' }); });
export default router;