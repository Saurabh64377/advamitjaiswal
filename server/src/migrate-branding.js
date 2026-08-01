import 'dotenv/config';
import mongoose from 'mongoose';
import { Content, Office, Page, Settings } from './models/index.js';

const advocateName = 'Advocate Amit Jaiswal';
const mobileNumber = '+91 9651261581';
const whatsappNumber = '919651261581';
const publicEmail = 'advocateamitgkp@gmail.com';
const whatsappMessage = `Hello Advocate Amit Jaiswal,

I visited your website and would like to discuss my legal matter. Please let me know a convenient time for a consultation.

Thank you.`;

const heroDefaults = {
  eyebrow: 'Advocate Amit Jaiswal · Justice. Integrity. Excellence.',
  title: 'Strategic Legal Counsel. Unwavering Advocacy.',
  subtitle: 'Protecting your rights, business, and future through experienced representation and personal attention.',
  primaryButton: { label: 'Book Consultation', url: '/consultation' },
  secondaryButton: { label: 'Call Now', url: 'tel:+919651261581' },
  items: [
    { value: '18+', label: 'Years of Experience' },
    { value: '2,500+', label: 'Cases Handled' },
    { value: '96%', label: 'Client Satisfaction' }
  ],
  trustBadges: ['Client Focused', 'Confidential Consultation', 'Transparent Legal Advice', 'Dedicated Representation'],
  backgroundColor: '#12211d'
};

function replaceLegacyBranding(value) {
  if (typeof value === 'string') {
    return value
      .replace(/Juris\s*&\s*Co\.?/gi, advocateName)
      .replace(/Advocate\s+Arjun\s+Mehra/gi, advocateName)
      .replace(/Arjun\s+Mehra/gi, advocateName)
      .replace(/\+?91[\s-]*98765[\s-]*43210/g, mobileNumber)
      .replace(/919876543210/g, whatsappNumber);
  }
  if (value instanceof Date || value instanceof mongoose.Types.ObjectId) return value;
  if (Array.isArray(value)) return value.map(replaceLegacyBranding);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceLegacyBranding(item)]));
  }
  return value;
}

async function migrateBranding() {
  if (!process.env.MONGODB_URI) throw new Error('Missing MONGODB_URI in server/.env');
  await mongoose.connect(process.env.MONGODB_URI);

  await Settings.findOneAndUpdate(
    { key: 'global' },
    {
      $set: {
        websiteName: advocateName,
        advocateName,
        phone: mobileNumber,
        mobileNumber,
        callNumber: mobileNumber,
        email: publicEmail,
        whatsapp: whatsappNumber,
        whatsappNumber,
        whatsappMessage,
        loaderEnabled: true,
        loaderLogo: '',
        loaderText: 'Preparing Your Legal Experience...',
        loaderBackgroundColor: '#f7f5f0',
        floatingButtonsEnabled: true,
        scrollToTopEnabled: true,
        callButtonEnabled: true,
        whatsappButtonEnabled: true,
        'defaultSeo.metaTitle': 'Advocate Amit Jaiswal | Advocate & Legal Consultant',
        'defaultSeo.metaDescription': 'Strategic legal counsel and dedicated representation from Advocate Amit Jaiswal.'
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Office.updateMany({}, { $set: { email: publicEmail } });

  const home = await Page.findOne({ slug: 'home' });
  if (home) {
    home.title = replaceLegacyBranding(home.title);
    home.description = replaceLegacyBranding(home.description);
    const sections = replaceLegacyBranding(home.sections.toObject());
    const hero = sections.find(section => section.type === 'hero');
    if (hero) Object.assign(hero, heroDefaults);
    home.sections = sections;
    if (home.seo) {
      home.seo.metaTitle = `Home | ${advocateName}`;
      home.seo.metaDescription = replaceLegacyBranding(home.seo.metaDescription);
    }
    home.markModified('sections');
    await home.save();
  }

  const pages = await Page.find({ slug: { $ne: 'home' } });
  for (const page of pages) {
    page.title = replaceLegacyBranding(page.title);
    page.description = replaceLegacyBranding(page.description);
    page.sections = replaceLegacyBranding(page.sections.toObject());
    if (page.seo) {
      page.seo.metaTitle = replaceLegacyBranding(page.seo.metaTitle);
      page.seo.metaDescription = replaceLegacyBranding(page.seo.metaDescription);
    }
    page.markModified('sections');
    await page.save();
  }

  const content = await Content.find({});
  for (const item of content) {
    const updated = replaceLegacyBranding(item.toObject());
    for (const key of ['title', 'excerpt', 'content', 'category', 'clientName', 'metadata', 'seo']) {
      if (updated[key] !== undefined) item[key] = updated[key];
    }
    if (item.isModified()) await item.save();
  }

  console.log(`Branding migration complete: 1 settings record, ${pages.length + (home ? 1 : 0)} pages, and ${content.length} content items checked.`);
  await mongoose.disconnect();
}

migrateBranding().catch(async error => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});