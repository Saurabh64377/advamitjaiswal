import mongoose from 'mongoose';

const seoSchema = new mongoose.Schema({
  metaTitle: String, metaDescription: String, keywords: [String], ogImage: String,
  canonicalUrl: String, index: { type: Boolean, default: true }
}, { _id: false });

const buttonSchema = new mongoose.Schema({ label: String, url: String, variant: { type: String, default: 'primary' } }, { _id: false });
const itemSchema = new mongoose.Schema({
  title: String, subtitle: String, description: String, content: String, icon: String,
  image: String, video: String, file: String, value: String, label: String, link: String,
  date: String, rating: Number, visible: { type: Boolean, default: true }
}, { timestamps: true });
const sectionSchema = new mongoose.Schema({
  type: { type: String, required: true }, eyebrow: String, title: String, subtitle: String,
  content: String, image: String, video: String, backgroundImage: String,
  primaryButton: buttonSchema, secondaryButton: buttonSchema, items: [itemSchema],
  trustBadges: [String],
  contentSource: String, layout: String,
  theme: { type: String, default: 'light' }, backgroundColor: String,
  visible: { type: Boolean, default: true }, order: { type: Number, default: 0 }
}, { timestamps: true });

const pageSchema = new mongoose.Schema({
  title: { type: String, required: true }, slug: { type: String, required: true, unique: true, index: true },
  description: String, status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  sections: [sectionSchema], seo: seoSchema, publishedAt: Date
}, { timestamps: true });

const adminSchema = new mongoose.Schema({
  name: { type: String, default: 'Administrator' }, email: { type: String, unique: true, lowercase: true },
  password: { type: String, required: true }, lastLogin: Date
}, { timestamps: true });

const contentSchema = new mongoose.Schema({
  type: { type: String, required: true, index: true }, title: { type: String, required: true }, slug: { type: String, index: true },
  excerpt: String, content: String, category: String, tags: [String], featuredImage: String,
  image: String, video: String, file: String, icon: String, clientName: String, rating: Number,
  approved: { type: Boolean, default: true }, featured: { type: Boolean, default: false },
  status: { type: String, enum: ['draft', 'published'], default: 'published' },
  order: { type: Number, default: 0 }, seo: seoSchema, publishedAt: Date,
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });
contentSchema.index({ title: 'text', excerpt: 'text', content: 'text' });

const consultationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true }, phone: { type: String, required: true }, email: { type: String, required: true, lowercase: true },
  practiceArea: String, subject: String, preferredDate: Date, message: { type: String, required: true },
  status: { type: String, enum: ['new', 'viewed', 'in-progress', 'replied', 'closed', 'contacted', 'scheduled', 'completed', 'cancelled'], default: 'new' }, notes: String
}, { timestamps: true, strict: false });
consultationSchema.index({ createdAt: -1 });
consultationSchema.index({ status: 1, createdAt: -1 });
consultationSchema.index({ practiceArea: 1, createdAt: -1 });
consultationSchema.index({ name: 'text', email: 'text', phone: 'text', practiceArea: 'text', subject: 'text', message: 'text', city: 'text', address: 'text', source: 'text' });

const officeSchema = new mongoose.Schema({
  officeName: { type: String, required: true, trim: true },
  officeType: { type: String, enum: ['Head Office', 'Branch'], default: 'Branch', index: true },
  advocateName: { type: String, trim: true },
  address: String, landmark: String, city: String, state: String, country: String, postalCode: String,
  phone: String, alternatePhone: String, email: { type: String, lowercase: true, trim: true },
  googleMapEmbed: String, latitude: Number, longitude: Number, officeTimings: String,
  description: String, officeImage: String, displayOrder: { type: Number, default: 0, index: true },
  isHeadOffice: { type: Boolean, default: false, index: true },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active', index: true }
}, { timestamps: true });
officeSchema.index({ status: 1, isHeadOffice: -1, displayOrder: 1 });
officeSchema.index({ officeName: 'text', city: 'text', state: 'text', address: 'text', phone: 'text', email: 'text' });

const mediaSchema = new mongoose.Schema({
  name: String, url: { type: String, required: true }, publicId: String, resourceType: String,
  format: String, mimeType: String, bytes: Number, alt: String, folder: String,
  storage: { type: String, enum: ['cloudinary', 'local', 'external'], default: 'external' },
  localPath: String, originalName: String
}, { timestamps: true });

const settingsSchema = new mongoose.Schema({
  key: { type: String, default: 'global', unique: true }, websiteName: String, tagline: String,
  advocateName: String, mobileNumber: String, whatsappNumber: String, callNumber: String,
  logo: String, favicon: String, primaryColor: String, secondaryColor: String,
  loaderEnabled: { type: Boolean, default: true }, loaderLogo: String,
  loaderText: { type: String, default: 'Preparing Your Legal Experience...' },
  loaderBackgroundColor: { type: String, default: '#f7f5f0' },
  headingFont: String, bodyFont: String, phone: String, alternatePhone: String, email: String,
  address: String, mapEmbedUrl: String, workingHours: String, whatsapp: String,
  whatsappMessage: String, floatingButtonsEnabled: { type: Boolean, default: true },
  scrollToTopEnabled: { type: Boolean, default: true }, callButtonEnabled: { type: Boolean, default: true },
  whatsappButtonEnabled: { type: Boolean, default: true },
  footerText: String, copyright: String, socialLinks: [{ platform: String, url: String }],
  navigation: [{ label: String, url: String, visible: { type: Boolean, default: true }, order: Number }],
  analyticsCode: String, defaultSeo: seoSchema
}, { timestamps: true });

const activitySchema = new mongoose.Schema({ action: String, entity: String, entityId: mongoose.Schema.Types.ObjectId, detail: String }, { timestamps: true });

export const Admin = mongoose.model('Admin', adminSchema);
export const Page = mongoose.model('Page', pageSchema);
export const Content = mongoose.model('Content', contentSchema);
export const Consultation = mongoose.model('Consultation', consultationSchema);
export const Office = mongoose.model('Office', officeSchema);
export const Media = mongoose.model('Media', mediaSchema);
export const Settings = mongoose.model('Settings', settingsSchema);
export const Activity = mongoose.model('Activity', activitySchema);