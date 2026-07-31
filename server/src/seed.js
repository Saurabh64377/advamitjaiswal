import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import slugify from 'slugify';
import { Admin, Page, Content, Settings, Media } from './models/index.js';

if (!process.env.MONGODB_URI) {
  console.error('Missing MONGODB_URI. Configure server/.env before seeding.');
  process.exit(1);
}

const now = new Date();
const photos = {
  court: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1600&q=85',
  advocate: 'https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&w=1200&q=85',
  library: 'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=1600&q=85',
  meeting: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1400&q=85',
  contract: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1400&q=85',
  office: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=85',
  city: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=85',
  family: 'https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=1400&q=85',
  cyber: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1400&q=85'
};
const published = { status: 'published', publishedAt: now };
const hero = (title, subtitle, image = photos.court) => ({ type: 'page-hero', eyebrow: 'Advocate Amit Jaiswal', title, subtitle, backgroundImage: image, visible: true, order: 0 });
const collection = (collectionName, title, subtitle, layout = 'cards') => ({ type: 'collection', contentSource: collectionName, title, subtitle, layout, visible: true, order: 1 });
const rich = (title, content, image = photos.library) => ({ type: 'rich-content', title, content, image, visible: true, order: 1 });
const cta = { type: 'cta', eyebrow: 'Confidential Legal Support', title: 'Your Matter Deserves a Clear Strategy', subtitle: 'Schedule a private consultation with our legal team and understand your options.', primaryButton: { label: 'Book a Consultation', url: '/consultation' }, visible: true, order: 9 };
const page = (slug, title, description, sections) => ({ slug, title, description, ...published, seo: { metaTitle: `${title} | Advocate Amit Jaiswal`, metaDescription: description, index: true }, sections: [...sections, ...(slug === 'privacy-policy' || slug === 'terms-and-conditions' ? [] : [cta])] });
const item = (type, title, fields = {}, order = 0) => ({ type, title, slug: slugify(title, { lower: true, strict: true }), order, ...published, ...fields });

const practiceAreas = [
  ['Criminal Defence', 'Strategic representation from investigation and bail through trial and appeal.', 'Scale', photos.court],
  ['Civil Litigation', 'Practical resolution of commercial, contractual, recovery, and injunction disputes.', 'Landmark', photos.library],
  ['Family & Matrimonial Law', 'Sensitive counsel for divorce, custody, maintenance, and family settlements.', 'Users', photos.family],
  ['Property & Real Estate', 'Title diligence, documentation, property disputes, and transaction support.', 'Building2', photos.city],
  ['Corporate & Commercial Law', 'Business-focused advice on contracts, governance, compliance, and disputes.', 'BriefcaseBusiness', photos.meeting],
  ['Employment & Labour Law', 'Advisory and representation for employers, executives, and employees.', 'Handshake', photos.office],
  ['Consumer Protection', 'Effective remedies for defective products, deficient services, and unfair practices.', 'ShieldCheck', photos.contract],
  ['Cyber & Technology Law', 'Guidance on cybercrime, privacy, data incidents, and digital transactions.', 'LockKeyhole', photos.cyber]
].map(([title, excerpt, icon, featuredImage], order) => item('practice-area', title, { excerpt, icon, featuredImage, content: `<p>${excerpt}</p><p>Our approach combines early risk assessment, careful evidence review, and decisive representation.</p>` }, order));

const legalServices = [
  ['Legal Consultation & Opinions', 'Clear written and oral opinions grounded in law, facts, and commercial reality.', 'MessagesSquare'],
  ['Litigation & Court Representation', 'Prepared, persuasive advocacy before courts, tribunals, and statutory authorities.', 'Gavel'],
  ['Contract Drafting & Review', 'Precise agreements that protect interests, allocate risk, and prevent disputes.', 'FileSignature'],
  ['Negotiation & Mediation', 'Solution-oriented negotiation designed to preserve value and relationships.', 'Handshake'],
  ['Compliance & Risk Advisory', 'Practical compliance frameworks and preventive legal reviews for businesses.', 'BadgeCheck'],
  ['Legal Notices & Responses', 'Timely, strategic notices and replies that protect your legal position.', 'MailCheck']
].map(([title, excerpt, icon], order) => item('legal-service', title, { excerpt, icon, featuredImage: [photos.contract, photos.court, photos.library][order % 3] }, order));

const team = [
  ['Advocate Amit Jaiswal', 'Founder & Managing Counsel', '18+ years in litigation, corporate advisory, and dispute strategy.', photos.advocate, 'Bar Council of Delhi; Supreme Court Bar Association'],
  ['Legal Associate', 'Partner, Civil & Family Practice', 'Known for thoughtful strategy in complex family and civil disputes.', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1000&q=85', 'Delhi High Court Bar Association'],
  ['Legal Associate', 'Senior Associate, Corporate Law', 'Advises founders and established enterprises on contracts and compliance.', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=1000&q=85', 'Institute of Company Secretaries - Associate'],
  ['Legal Associate', 'Associate, Criminal & Cyber Law', 'Focused on criminal defence, cyber complaints, and digital evidence.', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=1000&q=85', 'Indian Criminal Justice Association']
].map(([title, category, excerpt, featuredImage, memberships], order) => item('team-member', title, { category, excerpt, featuredImage, metadata: { designation: category, experience: `${18 - order * 3}+ years`, memberships } }, order));

const caseStudies = [
  ['Urgent Stay Protects Family-Owned Enterprise', 'Commercial Dispute', 'Obtained interim protection within 48 hours, preserving operations during a shareholder dispute.', photos.city],
  ['Negotiated Settlement in Complex Matrimonial Matter', 'Family Law', 'Resolved custody, maintenance, and asset issues through confidential mediation without prolonged trial.', photos.family],
  ['Title Risk Identified Before Major Acquisition', 'Property Law', 'Diligence revealed an undisclosed encumbrance and helped the client restructure a high-value transaction.', photos.contract],
  ['Cyber Fraud Funds Traced and Account Secured', 'Cyber Law', 'Coordinated rapid complaints and banking representations after a sophisticated payment diversion incident.', photos.cyber]
].map(([title, category, excerpt, featuredImage], order) => item('case-study', title, { category, excerpt, featuredImage, content: `<h2>The challenge</h2><p>${excerpt}</p><h2>Our approach</h2><p>We developed an evidence-led strategy, coordinated stakeholders, and acted within critical timelines.</p>`, metadata: { result: 'Favourable outcome', confidentiality: 'Names changed to protect client privacy' } }, order));

const testimonials = [
  ['Exceptional guidance at every step', 'R. Sharma', 'The team brought clarity to a difficult dispute. Communication was prompt, advice was honest, and the preparation was exceptional.'],
  ['Commercially practical and legally precise', 'A. Mehta, Business Owner', 'Advocate Amit Jaiswal understood both the legal issue and its impact on our business. The solution protected us without creating unnecessary conflict.'],
  ['Reassuring during a sensitive family matter', 'N. Kapoor', 'I felt heard and respected throughout. Every option was explained patiently and my matter was handled with complete discretion.'],
  ['A dependable legal partner', 'V. Rao, Founder', 'From contracts to compliance, the firm has become an extension of our leadership team. Their responsiveness is outstanding.']
].map(([title, clientName, content], order) => item('testimonial', title, { clientName, content, rating: 5, approved: true }, order));

const faqs = [
  ['What should I bring to my first consultation?', 'Bring notices, agreements, correspondence, identification, and a brief chronology of important events.'],
  ['Is my consultation confidential?', 'Yes. Communications are treated with strict professional confidentiality, subject to applicable law.'],
  ['How are professional fees determined?', 'Fees depend on complexity, urgency, forum, and scope. A transparent engagement proposal is shared before work begins.'],
  ['Can consultations be held online?', 'Yes. Secure video and telephone consultations are available for clients across India and overseas.'],
  ['How quickly can urgent matters be reviewed?', 'Time-sensitive matters are prioritised. Call our office and clearly mention the deadline or hearing date.'],
  ['Do you guarantee outcomes?', 'No ethical legal professional can guarantee a result. We do guarantee careful preparation, candid advice, and committed representation.']
].map(([title, content], order) => item('faq', title, { content }, order));

const blogs = [
  ['What to Do After Receiving a Legal Notice', 'Legal Guidance', 'A calm, structured response protects your position and prevents avoidable risk.', photos.court],
  ['Seven Clauses Every Commercial Contract Should Address', 'Corporate Law', 'Strong contracts define expectations, allocate risk, and create a practical exit path.', photos.contract],
  ['Understanding Anticipatory Bail in India', 'Criminal Law', 'When liberty is at risk, timing, facts, and careful preparation become critical.', photos.library],
  ['A Practical Guide to Property Due Diligence', 'Property Law', 'Verify title, approvals, possession, and encumbrances before committing funds.', photos.city],
  ['Mediation: Resolving Family Disputes with Dignity', 'Family Law', 'A structured settlement process can reduce conflict while protecting important rights.', photos.family],
  ['Responding to Online Financial Fraud', 'Cyber Law', 'Immediate reporting and preservation of digital evidence can materially improve recovery prospects.', photos.cyber]
].map(([title, category, excerpt, featuredImage], order) => item('blog', title, { category, excerpt, featuredImage, featured: order < 2, tags: [category, 'Legal Insights'], content: `<h2>Why this matters</h2><p>${excerpt}</p><h2>Recommended first steps</h2><p>Preserve relevant records, avoid reactive communication, note every deadline, and obtain advice based on your specific facts.</p><p>This article provides general information and is not a substitute for legal advice.</p>` }, order));

const news = [
  ['Advocate Amit Jaiswal Recognised in Emerging Litigation Practices 2026', 'Firm News', 'The recognition reflects the team’s preparation, client service, and responsible advocacy.', photos.meeting],
  ['Founder Addresses Young Advocates on Courtroom Preparation', 'Events', 'Advocate Amit Jaiswal shared practical lessons on case theory, evidence, and professional ethics.', photos.court],
  ['New Cyber Law Advisory Desk Announced', 'Practice Update', 'A focused desk now supports individuals and businesses facing digital fraud and data incidents.', photos.cyber]
].map(([title, category, excerpt, featuredImage], order) => item('news', title, { category, excerpt, featuredImage, content: `<p>${excerpt}</p><p>Contact our office for further information.</p>` }, order));

const gallery = [photos.office, photos.library, photos.meeting, photos.court, photos.contract, photos.city].map((featuredImage, order) => item('gallery', ['Client Conference Suite', 'Legal Research Library', 'Strategy Meeting', 'Court Preparation', 'Document Review', 'New Delhi Chambers'][order], { category: order < 3 ? 'Our Office' : 'Our Work', featuredImage, excerpt: 'A professional environment built for focused, confidential legal work.' }, order));
const awards = [
  ['Excellence in Client Service', 'Legal Practice Awards 2025'], ['Notable Litigation Practice', 'India Legal Directory 2024'], ['Pro Bono Contribution', 'Access to Justice Forum 2024'], ['18+ Years of Advocacy', 'Professional Milestone']
].map(([title, excerpt], order) => item('award', title, { excerpt, icon: ['Award', 'Trophy', 'HeartHandshake', 'BadgeCheck'][order] }, order));

const homeSections = [
  { type: 'hero', eyebrow: 'Advocate Amit Jaiswal · Justice. Integrity. Excellence.', title: 'Strategic Legal Counsel. Unwavering Advocacy.', subtitle: 'Protecting your rights, business, and future through experienced representation and personal attention.', image: photos.advocate, backgroundImage: photos.court, backgroundColor: '#12211d', primaryButton: { label: 'Book Consultation', url: '/consultation' }, secondaryButton: { label: 'Call Now', url: 'tel:+919651261581' }, items: [{ value: '18+', label: 'Years of Experience' }, { value: '2,500+', label: 'Cases Handled' }, { value: '96%', label: 'Client Satisfaction' }], trustBadges: ['Client Focused', 'Confidential Consultation', 'Transparent Legal Advice', 'Dedicated Representation'], visible: true, order: 0 },
  { type: 'practice-grid', title: 'Expertise for Every Legal Challenge', subtitle: 'Focused counsel across a comprehensive range of legal matters.', visible: true, order: 1 },
  { type: 'split', eyebrow: 'About the Practice', title: 'A Tradition of Trust. A Record of Results.', content: '<p>We combine rigorous legal insight with a clear understanding of what is at stake for every client.</p><p>Every matter receives senior attention, practical strategy, and determined advocacy.</p>', image: photos.advocate, primaryButton: { label: 'Discover Our Story', url: '/about' }, visible: true, order: 2 },
  { type: 'stats', title: 'Experience That Speaks', subtitle: 'Measured in trust, preparation, and meaningful outcomes.', items: [{ value: '18+', label: 'Years Experience' }, { value: '2,500+', label: 'Matters Handled' }, { value: '96%', label: 'Client Satisfaction' }, { value: '24/7', label: 'Urgent Support' }], visible: true, order: 3 },
  { type: 'features', title: 'Why Clients Choose Us', subtitle: 'A modern practice founded on enduring professional values.', items: [{ title: 'Personal Attention', description: 'Direct access and clear communication at every stage.', icon: 'UserRound' }, { title: 'Strategic Thinking', description: 'Practical strategies built around your priorities.', icon: 'Landmark' }, { title: 'Prepared Advocacy', description: 'Thorough research and persuasive representation.', icon: 'Scale' }], visible: true, order: 4 },
  { type: 'testimonials', title: 'Trusted by Our Clients', subtitle: 'Relationships built through clarity, confidence, and results.', visible: true, order: 5 },
  { type: 'blogs', title: 'Legal Insights & Updates', subtitle: 'Clear perspectives on legal issues that matter.', visible: true, order: 6 },
  { type: 'faq', title: 'Frequently Asked Questions', subtitle: 'Helpful answers before your first conversation.', visible: true, order: 7 },
  { type: 'map', title: 'Visit Our Office', subtitle: 'Conveniently located and available by appointment.', visible: true, order: 10 }
];

const pages = [
  page('home', 'Home', 'Experienced legal counsel and strategic advocacy.', homeSections),
  page('about', 'About Advocate Amit Jaiswal', 'Meet a client-first legal practice built on preparation, integrity, and responsible advocacy.', [hero('Counsel Built on Trust', 'Experienced advocates. Clear advice. Personal commitment.', photos.advocate), rich('The Practice Behind Every Matter', '<p>Advocate Amit Jaiswal was founded to provide sophisticated legal counsel without losing the human connection every client deserves.</p><p>Our team brings courtroom experience, commercial awareness, and disciplined preparation to every engagement.</p>', photos.meeting), collection('awards', 'Recognition & Professional Milestones', 'Achievements that reflect consistent service and professional responsibility.')]),
  page('practice-areas', 'Practice Areas', 'Comprehensive representation across disputes, transactions, family, property, and business law.', [hero('Focused Expertise for Complex Matters', 'Legal guidance shaped around your facts, priorities, and desired outcome.'), collection('practiceAreas', 'Our Areas of Practice', 'Experienced guidance across diverse legal needs.')]),
  page('legal-services', 'Legal Services', 'End-to-end legal support from preventive advice to negotiation and courtroom representation.', [hero('Advice. Documentation. Representation.', 'Practical legal services for individuals, families, founders, and established organisations.', photos.contract), collection('legalServices', 'How We Can Assist', 'Flexible support for one-time matters and ongoing legal requirements.')]),
  page('team', 'Team & Advocates', 'Meet the advocates responsible for your strategy and representation.', [hero('Experienced Minds. Shared Standards.', 'A collaborative team committed to preparation, discretion, and responsive service.', photos.meeting), collection('teamMembers', 'Your Legal Team', 'Professionals who combine specialised knowledge with practical judgment.', 'profiles')]),
  page('case-studies', 'Case Studies', 'Selected anonymised matters demonstrating strategic legal problem-solving.', [hero('Strategy in Action', 'Representative outcomes shared without compromising client confidentiality.'), collection('caseStudies', 'Selected Matters & Outcomes', 'Every case is unique; these examples illustrate our method, not guaranteed results.', 'editorial')]),
  page('testimonials', 'Client Testimonials', 'What clients say about working with Advocate Amit Jaiswal', [hero('Trust Earned Through Service', 'Client experiences shaped by clarity, responsiveness, and preparation.'), collection('testimonials', 'In Their Own Words', 'Feedback from individuals and businesses we have advised.', 'quotes')]),
  page('faqs', 'Frequently Asked Questions', 'Straightforward answers about consultations, confidentiality, fees, and process.', [hero('Answers with Clarity', 'Helpful information before your first conversation.'), { type: 'faq', title: 'Common Questions', subtitle: 'If your question is not listed, our team will be pleased to assist.', visible: true, order: 1 }]),
  page('blogs', 'Legal Insights', 'Practical articles explaining important legal issues and preventive steps.', [hero('Law, Explained Clearly', 'General legal information to help you recognise risks and ask better questions.', photos.library), collection('blogs', 'Latest from Our Journal', 'Insights from our advocates across key practice areas.', 'editorial')]),
  page('gallery', 'Gallery', 'A look inside our chambers, team, and professional work.', [hero('Inside Advocate Amit Jaiswal', 'A professional, welcoming environment designed for confidential collaboration.', photos.office), collection('gallery', 'Our Practice in Pictures', 'Chambers, preparation, and moments from professional life.', 'gallery')]),
  page('news', 'News & Articles', 'Firm announcements, events, recognitions, and practice updates.', [hero('Latest from the Firm', 'News, events, and developments from Advocate Amit Jaiswal', photos.meeting), collection('news', 'Newsroom', 'Recent announcements and professional updates.', 'editorial')]),
  page('consultation', 'Consultation Booking', 'Request a confidential consultation with an advocate.', [hero('Start with a Confidential Conversation', 'Tell us what happened, what concerns you, and any urgent dates.'), { type: 'consultation-form', title: 'Request Your Consultation', subtitle: 'Our office generally responds within one working day.', visible: true, order: 1 }]),
  page('contact', 'Contact', 'Speak with our office or request a legal consultation.', [{ type: 'contact', title: 'We Are Here to Help', subtitle: 'Contact our chambers for appointments, urgent assistance, and general enquiries.', visible: true, order: 0 }, { type: 'map', title: 'New Delhi Chambers', subtitle: 'Visitor meetings are available by prior appointment.', visible: true, order: 1 }]),
  page('privacy-policy', 'Privacy Policy', 'How Advocate Amit Jaiswal handles personal information submitted through this website.', [hero('Your Privacy Matters', 'Our commitment to responsible and transparent handling of personal information.'), rich('Privacy Policy', '<h2>Information we collect</h2><p>We may collect contact details and information voluntarily submitted through consultation or enquiry forms.</p><h2>How information is used</h2><p>Information is used to respond to enquiries, assess whether we can assist, provide services, and meet legal obligations.</p><h2>Confidentiality and security</h2><p>Reasonable safeguards are used to protect information. Submitting an enquiry does not by itself create an advocate-client relationship.</p><h2>Your choices</h2><p>Contact our office to request access, correction, or deletion where applicable.</p>', photos.library)]),
  page('terms-and-conditions', 'Terms & Conditions', 'Terms governing use of the Advocate Amit Jaiswal website.', [hero('Website Terms of Use', 'Please read these terms before relying on website information.'), rich('Terms & Conditions', '<h2>General information only</h2><p>Website content is provided for general awareness and does not constitute legal advice.</p><h2>No advocate-client relationship</h2><p>Use of this website or submission of a form does not create a professional relationship until formally accepted.</p><h2>No guarantee</h2><p>Past matters do not guarantee similar outcomes. Legal results depend on facts, evidence, law, and forum.</p><h2>Intellectual property</h2><p>Website text, design, and branding may not be reproduced without permission.</p>', photos.contract)])
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([Admin.deleteMany({}), Page.deleteMany({}), Content.deleteMany({}), Settings.deleteMany({}), Media.deleteMany({ storage: 'external' })]);
  await Admin.create({ name: 'Site Administrator', email: process.env.ADMIN_EMAIL || 'admin@example.com', password: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'ChangeMe123!', 12) });
  await Settings.create({ key: 'global', websiteName: 'Advocate Amit Jaiswal', advocateName: 'Advocate Amit Jaiswal', tagline: 'Strategic counsel. Unwavering advocacy.', logo: '', loaderEnabled: true, loaderLogo: '', loaderText: 'Preparing Your Legal Experience...', loaderBackgroundColor: '#f7f5f0', primaryColor: '#b78b45', secondaryColor: '#12211d', headingFont: 'Cormorant Garamond', bodyFont: 'Manrope', phone: '+91 9651261581', mobileNumber: '+91 9651261581', callNumber: '+91 9651261581', alternatePhone: '', email: 'counsel@advocateamitjaiswal.com', address: 'Suite 804, Meridian Legal Chambers, Connaught Place, New Delhi 110001', workingHours: 'Monday-Saturday: 9:00 AM-7:00 PM; Sunday: Urgent matters by appointment', whatsapp: '919651261581', whatsappNumber: '919651261581', whatsappMessage: 'Hello Advocate Amit Jaiswal,\n\nI visited your website and would like to discuss my legal matter. Please let me know a convenient time for a consultation.\n\nThank you.', floatingButtonsEnabled: true, scrollToTopEnabled: true, callButtonEnabled: true, whatsappButtonEnabled: true, footerText: 'Distinguished legal counsel for individuals, families, founders, and businesses.', copyright: `Copyright ${new Date().getFullYear()} Advocate Amit Jaiswal. All rights reserved.`, socialLinks: [{ platform: 'LinkedIn', url: 'https://linkedin.com' }, { platform: 'Facebook', url: 'https://facebook.com' }, { platform: 'Instagram', url: 'https://instagram.com' }, { platform: 'YouTube', url: 'https://youtube.com' }], navigation: [{ label: 'Home', url: '/', order: 1 }, { label: 'About', url: '/about', order: 2 }, { label: 'Practice Areas', url: '/practice-areas', order: 3 }, { label: 'Services', url: '/legal-services', order: 4 }, { label: 'Team', url: '/team', order: 5 }, { label: 'Insights', url: '/blogs', order: 6 }, { label: 'Contact', url: '/contact', order: 7 }], defaultSeo: { metaTitle: 'Advocate Amit Jaiswal | Advocate & Legal Consultant', metaDescription: 'Strategic legal counsel and dedicated representation from Advocate Amit Jaiswal.', index: true } });
  await Page.insertMany(pages);
  await Content.insertMany([...practiceAreas, ...legalServices, ...team, ...caseStudies, ...testimonials, ...faqs, ...blogs, ...gallery, ...news, ...awards]);
  await Media.insertMany(Object.entries(photos).map(([name, url]) => ({ name: `Demo ${name}`, url, alt: `${name} - Advocate Amit Jaiswal`, resourceType: 'image', format: 'jpg', storage: 'external', folder: 'demo' })));
  console.log(`Database seeded: ${pages.length} pages and ${practiceAreas.length + legalServices.length + team.length + caseStudies.length + testimonials.length + faqs.length + blogs.length + gallery.length + news.length + awards.length} content items.`);
  await mongoose.disconnect();
}

seed().catch(error => { console.error(error); process.exit(1); });