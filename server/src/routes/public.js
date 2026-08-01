import { Router } from 'express';
import nodemailer from 'nodemailer';
import { Page, Content, Consultation, Settings } from '../models/index.js';
import { buildConsultationEmail } from '../utils/consultationEmail.js';
import { withSeo } from '../utils/seo.js';
const router = Router();

const sendConsultationNotification = async consultation => {
  const settings = await Settings.findOne({ key: 'global' }).lean();
  const port = Number(process.env.SMTP_PORT) || 587;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  const email = buildConsultationEmail({ consultation, settings });
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: process.env.NOTIFICATION_EMAIL,
    replyTo: consultation.email,
    ...email
  });
};

const removeDuplicateHomeCta = page => {
  if (!page || page.slug !== 'home' || !Array.isArray(page.sections)) return page;

  const seen = new Set();
  page.sections = page.sections.filter(section => {
    const isTargetCta = section.type === 'cta'
      && section.eyebrow === 'Confidential Legal Support'
      && section.title === 'Your Matter Deserves a Clear Strategy'
      && section.subtitle === 'Schedule a private consultation with our legal team and understand your options.';

    if (!isTargetCta) return true;
    if (seen.has('confidential-legal-support')) return false;
    seen.add('confidential-legal-support');
    return true;
  });

  return page;
};

const moveHomeVideoAboveAbout = page => {
  if (!page || page.slug !== 'home' || !Array.isArray(page.sections)) return page;

  const sections = [...page.sections].sort((a, b) => (a.order || 0) - (b.order || 0));
  const videoIndex = sections.findIndex(section => section.type === 'video');
  const aboutIndex = sections.findIndex(section => section.type === 'split' && section.eyebrow === 'About the Practice');
  if (videoIndex === -1 || aboutIndex === -1) return page;

  const [video] = sections.splice(videoIndex, 1);
  const updatedAboutIndex = sections.findIndex(section => section.type === 'split' && section.eyebrow === 'About the Practice');
  const videoTargetIndex = Math.min(updatedAboutIndex + 3, sections.length);
  sections.splice(videoTargetIndex, 0, video);
  page.sections = sections.map((section, index) => ({ ...section, order: index }));
  return page;
};

router.get('/loader-settings', async (_req, res) => {
  const settings = await Settings.findOne({ key: 'global' })
    .select('loaderEnabled loaderLogo loaderText loaderBackgroundColor logo advocateName websiteName primaryColor')
    .lean();
  res.json({
    loaderEnabled: settings?.loaderEnabled !== false,
    loaderLogo: settings?.loaderLogo || settings?.logo || '',
    loaderText: settings?.loaderText || 'Preparing Your Legal Experience...',
    loaderBackgroundColor: settings?.loaderBackgroundColor || '#f7f5f0',
    logo: settings?.logo || '',
    advocateName: settings?.advocateName || settings?.websiteName || 'Advocate',
    websiteName: settings?.websiteName || '',
    primaryColor: settings?.primaryColor || '#b88a44'
  });
});
router.get('/bootstrap', async (_req, res) => {
  const [settings, pages, content] = await Promise.all([
    Settings.findOne({ key: 'global' }).lean(), Page.find({ status: 'published' }).select('title slug description updatedAt').lean(),
    Content.find({ status: 'published' }).sort({ order: 1, publishedAt: -1 }).lean()
  ]);
  const collectionNames = { 'practice-area': 'practiceAreas', 'legal-service': 'legalServices', 'team-member': 'teamMembers', 'case-study': 'caseStudies', testimonial: 'testimonials', faq: 'faqs', blog: 'blogs', gallery: 'gallery', news: 'news', award: 'awards' };
  const collections = content.reduce((all, item) => {
    const key = collectionNames[item.type] || `${item.type.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())}s`;
    (all[key] ||= []).push(item);
    return all;
  }, {});
  res.json({ settings, pages, ...collections, practiceAreas: collections.practiceAreas || [], testimonials: collections.testimonials || [], faqs: collections.faqs || [], blogs: collections.blogs || [] });
});
router.get('/pages/:slug', async (req, res) => {
  const [page, settings] = await Promise.all([Page.findOne({ slug: req.params.slug, status: 'published' }), Settings.findOne({ key: 'global' }).lean()]);
  if (!page) return res.status(404).json({ message: 'Page not found' });
  const homePage = moveHomeVideoAboveAbout(removeDuplicateHomeCta(page.toObject()));
  res.json(withSeo(homePage, settings));
});
router.get('/content/:type', async (req, res) => {
  const filter = { type: req.params.type, status: 'published' };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) filter.$text = { $search: req.query.search };
  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const items = await Content.find(filter).sort({ featured: -1, publishedAt: -1, order: 1 }).limit(limit).lean();
  res.json(items);
});
router.get('/content/:type/:slug', async (req, res) => {
  const [item, settings] = await Promise.all([Content.findOne({ type: req.params.type, slug: req.params.slug, status: 'published' }), Settings.findOne({ key: 'global' }).lean()]);
  if (!item) return res.status(404).json({ message: 'Content not found' });
  const related = await Content.find({ type: req.params.type, status: 'published', _id: { $ne: item._id }, $or: [{ category: item.category }, { tags: { $in: item.tags } }] }).limit(3).lean();
  res.json({ item: withSeo(item, settings), related });
});
router.post('/consultations', async (req, res) => {
  const consultation = await Consultation.create(req.body);
  if (process.env.SMTP_HOST && process.env.NOTIFICATION_EMAIL) {
    sendConsultationNotification(consultation)
      .catch(error => console.error('Consultation notification email failed:', error));
  }
  res.status(201).json({ message: 'Your consultation request has been received.', id: consultation._id });
});
export default router;