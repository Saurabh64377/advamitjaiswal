import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import * as Icons from 'lucide-react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { publicApi } from '../lib/api';

const ease = [0.22, 1, 0.36, 1];
const reveal = { initial: { opacity: 0, y: 32 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-80px' }, transition: { duration: .8, ease } };
const stagger = { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-60px' }, variants: { hidden: {}, show: { transition: { staggerChildren: .08 } } } };
const itemReveal = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: .7, ease } } };
const Icon = ({ name = 'Scale', ...props }) => { const Component = Icons[name] || Icons.Scale; return <Component {...props} />; };
const Button = ({ button, outline = false, children }) => {
  if (!button?.label) return null;
  const className = `btn ${outline ? 'btn-outline' : 'btn-primary'}`;
  const content = <>{children || button.label}<Icons.ArrowUpRight size={15} /></>;
  return button.url?.startsWith('tel:') || button.url?.startsWith('http') ? <a className={className} href={button.url || '#'}>{content}</a> : <Link className={className} to={button.url || '#'}>{content}</Link>;
};
const Heading = ({ section, center = false, light = false }) => <motion.div {...reveal} className={`${center ? 'text-center mx-auto' : ''} max-w-2xl`}><div className={`flex items-center gap-4 mb-6 ${center ? 'justify-center' : ''}`}><span className="gold-line" /><span className="eyebrow">{section.eyebrow || 'Distinguished Legal Counsel'}</span></div><h2 className="serif section-title text-balance">{section.title}</h2>{section.subtitle && <p className={`body-copy mt-7 max-w-xl ${light ? 'text-white/65' : ''}`}>{section.subtitle}</p>}</motion.div>;

function AnimatedValue({ value }) {
  const match = String(value || '').match(/^([\d,.]+)(.*)$/);
  const target = match ? Number(match[1].replace(/,/g, '')) : 0;
  const suffix = match?.[2] || '';
  const [display, setDisplay] = useState(match ? 0 : value);
  const ref = useRef(null);
  useEffect(() => {
    if (!match || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      const start = performance.now();
      const tick = now => {
        const progress = Math.min((now - start) / 1200, 1);
        const current = Math.round(target * (1 - Math.pow(1 - progress, 3)));
        setDisplay(current.toLocaleString('en-IN'));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      observer.disconnect();
    }, { threshold: .35 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target]);
  return <span ref={ref}>{display}{suffix}</span>;
}

function Hero({ section, data }) {
  const settings = data?.settings || {};
  const callNumber = settings.callNumber || settings.mobileNumber || settings.phone;
  const primaryButton = section.primaryButton?.label ? section.primaryButton : { label: 'Book Consultation', url: '/consultation' };
  const secondaryButton = section.secondaryButton?.label ? section.secondaryButton : { label: 'Call Now', url: `tel:${callNumber || ''}` };
  const stats = section.items?.length ? section.items.slice(0, 3) : [{ value: '18+', label: 'Years of Experience' }, { value: '2,500+', label: 'Cases Handled' }, { value: '96%', label: 'Client Satisfaction' }];
  const badges = section.trustBadges?.length ? section.trustBadges : ['Client Focused', 'Confidential Consultation', 'Transparent Legal Advice', 'Dedicated Representation'];
  const textVariants = { hidden: { opacity: 0, y: 34 }, show: { opacity: 1, y: 0, transition: { duration: .9, ease } } };
  return <>
    <section className="hero-luxury dark-section" style={section.backgroundColor ? { backgroundColor: section.backgroundColor } : undefined}>
      {section.backgroundImage && <motion.div initial={{ scale: 1.1, opacity: 0 }} animate={{ scale: 1.02, opacity: .22 }} transition={{ duration: 1.8, ease }} className="hero-luxury__background" style={{ backgroundImage: `url(${section.backgroundImage})` }} />}
      <div className="hero-luxury__wash" />
      <div className="hero-luxury__orb hero-luxury__orb--one" /><div className="hero-luxury__orb hero-luxury__orb--two" />
      <div className="hero-luxury__grid" />
      <div className="container-wide hero-luxury__content">
        <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: .12, delayChildren: .12 } } }} className="hero-luxury__copy">
          <motion.div variants={textVariants} className="flex items-center gap-4"><span className="gold-line" /><span className="eyebrow">{section.eyebrow || `${settings.advocateName || settings.websiteName} · Legal Counsel`}</span></motion.div>
          <motion.h1 variants={textVariants} className="serif hero-luxury__title text-balance">{section.title}</motion.h1>
          <motion.p variants={textVariants} className="hero-luxury__subtitle">{section.subtitle}</motion.p>
          <motion.div variants={textVariants} className="flex flex-wrap gap-3 mt-9"><Button button={primaryButton} /><Button button={secondaryButton} outline /></motion.div>
          <motion.div variants={textVariants} className="hero-stats">
            {stats.map((item, i) => <div className="hero-stat" key={`${item.label}-${i}`}><strong className="serif"><AnimatedValue value={item.value} /></strong><span>{item.label}</span></div>)}
          </motion.div>
        </motion.div>
        {section.image && <motion.div initial={{ opacity: 0, x: 70 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1.15, delay: .25, ease }} className="hero-portrait-wrap">
          <div className="hero-portrait-frame"><img src={section.image} alt={`${settings.advocateName || 'Advocate'} - professional advocate`} loading="eager" /></div>
          <motion.div animate={{ y: [0, -7, 0] }} transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }} className="hero-glass hero-glass--identity"><span className="hero-glass__icon"><Icons.ShieldCheck size={18} /></span><div><b>Confidential</b><small>Legal Consultation</small></div></motion.div>
        </motion.div>}
      </div>
      <div className="hero-scroll"><span>Explore</span><span className="hero-scroll__line" /></div>
    </section>
    <section className="trust-strip" aria-label="Our client commitments"><div className="container-wide trust-strip__grid">{badges.map((badge, i) => <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .08, duration: .55 }} className="trust-badge" key={badge}><span><Icons.Check size={14} /></span>{badge}</motion.div>)}</div></section>
  </>;
}

function PracticeGrid({ section, data }) { const items = data.practiceAreas || section.items || []; return <section className="section-pad bg-paper section-shell section-shell--right"><div className="container-wide"><Heading section={section} /><motion.div {...stagger} className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mt-16">{items.map((item, i) => <motion.article variants={itemReveal} key={item._id || i} className="premium-card group p-7 lg:p-8 min-h-72 flex flex-col"><div className="flex items-center justify-between"><span className="icon-orb"><Icon name={item.icon} size={22} strokeWidth={1.6} /></span><span className="text-[9px] text-gold tracking-[.2em] font-bold">{String(i + 1).padStart(2, '0')}</span></div><h3 className="serif text-3xl mt-auto pt-10">{item.title}</h3><p className="body-copy text-xs mt-3">{item.excerpt || item.description}</p><span className="mt-5 text-[9px] uppercase tracking-widest text-gold opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition">Explore practice <Icons.ArrowRight className="inline" size={13} /></span></motion.article>)}</motion.div></div></section>; }

function Split({ section }) { return <section className="section-pad bg-white section-shell section-shell--left"><div className="container-wide grid lg:grid-cols-2 gap-16 lg:gap-28 items-center"><motion.div {...reveal} className="relative"><div className="absolute -bottom-6 -right-6 w-2/3 h-2/3 rounded-[28px] bg-gold/10" /><div className="media-frame relative"><img loading="lazy" className="w-full aspect-[4/5] object-cover grayscale-[10%]" src={section.image} alt={section.title} /></div><div className="absolute -left-5 top-10 glass-card bg-ink text-white px-5 py-4"><Icons.Scale className="text-gold" size={20} /><span className="block text-[8px] uppercase tracking-widest mt-2 text-white/60">Senior attention</span></div></motion.div><div><Heading section={section} /><div className="body-copy mt-8 [&_p]:mb-4" dangerouslySetInnerHTML={{ __html: section.content }} /><Button button={section.primaryButton} children={<>{section.primaryButton?.label}<Icons.ArrowRight size={14} /></>} /></div></div></section>; }

function Stats({ section }) { return <section className="dark-section section-pad relative overflow-hidden"><div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_50%_0%,rgba(184,138,68,.25),transparent_44%)]" /><div className="container-wide relative"><Heading section={section} center light /><motion.div {...stagger} className="grid grid-cols-2 lg:grid-cols-4 mt-16 rounded-[28px] overflow-hidden border border-white/10 bg-white/[.03]">{section.items?.map((item, i) => <motion.div variants={itemReveal} key={i} className="text-center p-7 sm:p-10 border-r border-b lg:border-b-0 border-white/10 last:border-r-0"><strong className="serif text-5xl lg:text-7xl text-gold font-medium"><AnimatedValue value={item.value} /></strong><p className="text-[9px] uppercase tracking-[.2em] text-white/50 mt-4">{item.label}</p></motion.div>)}</motion.div></div></section>; }

function Features({ section }) { return <section className="section-pad bg-[#e9ece7] section-shell"><div className="container-wide"><Heading section={section} center /><motion.div {...stagger} className="grid md:grid-cols-3 gap-5 mt-16">{section.items?.map((item, i) => <motion.article variants={itemReveal} key={i} className="premium-card p-9 lg:p-10 group"><div className="icon-orb"><Icon name={item.icon} size={21} /></div><span className="block text-[9px] text-gold tracking-[.2em] mt-8">0{i + 1} / VALUES</span><h3 className="serif text-3xl mt-4">{item.title}</h3><p className="body-copy mt-4">{item.description}</p></motion.article>)}</motion.div></div></section>; }

function VideoSection({ section }) { const [playing, setPlaying] = useState(false); return <section className="section-pad bg-paper section-shell section-shell--right"><div className="container-wide grid lg:grid-cols-[.82fr_1.18fr] gap-14 lg:gap-24 items-center"><div><Heading section={section} /><div className="body-copy mt-8 [&_p]:mb-4" dangerouslySetInnerHTML={{ __html: section.content || section.description }} />{section.items?.length > 0 && <ul className="grid gap-4 mt-8">{section.items.slice(0, 3).map((item, i) => <li className="flex items-center gap-3 text-sm font-semibold" key={i}><span className="w-6 h-6 rounded-full bg-gold/15 text-gold grid place-items-center"><Icons.Check size={14} /></span>{item.title || item.description || item.label}</li>)}</ul>}<Button button={section.primaryButton} /><p className="text-[9px] uppercase tracking-[.16em] text-ink/40 mt-8 flex items-center gap-2"><Icons.ShieldCheck size={14} className="text-gold" /> Confidential conversations. Personal attention.</p></div><motion.div {...reveal} className="relative"><div className="absolute -inset-3 rounded-[34px] border border-gold/20 rotate-2" /><div className="relative aspect-video rounded-[28px] overflow-hidden bg-ink shadow-[0_30px_75px_rgba(16,32,27,.2)]"><video className="w-full h-full object-cover" src={section.video} poster={section.image} controls={playing} playsInline preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} /><button type="button" aria-label={playing ? 'Pause video' : 'Play video'} onClick={e => { const video = e.currentTarget.previousElementSibling; if (video.paused) video.play(); else video.pause(); }} className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-gold text-white grid place-items-center shadow-[0_0_0_12px_rgba(184,138,68,.2)] transition ${playing ? 'opacity-0 pointer-events-none' : 'opacity-100 hover:scale-110'}`}><Icons.Play fill="currentColor" size={25} /></button></div><div className="flex justify-between items-center mt-5 text-[9px] uppercase tracking-[.18em] text-ink/40"><span>Advocate introduction</span><span className="flex gap-2 items-center"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Private & secure</span></div></motion.div></div></section>; }

function Testimonials({ section, data }) { return <section className="section-pad bg-white"><div className="container-wide"><Heading section={section} /><motion.div {...stagger} className="grid lg:grid-cols-2 gap-5 mt-14">{data.testimonials?.map((item, i) => <motion.article variants={itemReveal} key={item._id} className="premium-card p-8 lg:p-11"><div className="flex justify-between items-center"><span className="text-gold tracking-widest text-sm">{'★'.repeat(item.rating || 5)}</span><Icons.Quote size={28} className="text-gold/25" /></div><p className="serif text-2xl lg:text-3xl leading-snug mt-7">“{item.content}”</p><div className="mt-9 pt-6 border-t border-ink/10 text-[10px] uppercase tracking-widest font-bold text-ink/70">{item.clientName}</div></motion.article>)}</motion.div></div></section>; }

function Blogs({ section, data }) { return <section className="section-pad bg-paper section-shell"><div className="container-wide"><div className="flex flex-wrap justify-between items-end gap-6"><Heading section={section} /><Link className="text-[10px] uppercase tracking-widest font-bold text-gold hover:translate-x-1 transition" to="/blogs">View all insights <Icons.ArrowRight className="inline" size={14} /></Link></div><motion.div {...stagger} className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-14">{data.blogs?.map(item => <motion.article variants={itemReveal} key={item._id} className="group"><Link to={`/blogs/${item.slug}`}><div className="media-frame aspect-[4/3]"><img loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-700" src={item.featuredImage} alt={item.title} /></div><div className="py-6"><span className="eyebrow">{item.category}</span><h3 className="serif text-3xl mt-3 group-hover:text-gold transition">{item.title}</h3><p className="body-copy mt-3">{item.excerpt}</p><span className="block text-[9px] uppercase tracking-widest text-gold mt-5">Read article <Icons.ArrowUpRight className="inline" size={13} /></span></div></Link></motion.article>)}</motion.div></div></section>; }

function Faq({ section, data }) { const [open, setOpen] = useState(0); return <section className="section-pad bg-white"><div className="container-wide grid lg:grid-cols-[.8fr_1.2fr] gap-16"><Heading section={section} /><div className="rounded-[28px] border border-ink/10 px-6 sm:px-9">{data.faqs?.map((item, i) => <div key={item._id} className="border-b border-ink/10 last:border-0"><button className="w-full py-6 text-left flex justify-between items-center gap-5 serif text-xl hover:text-gold transition" onClick={() => setOpen(open === i ? -1 : i)}>{item.title}<span className={`w-8 h-8 rounded-full border border-ink/10 grid place-items-center shrink-0 transition ${open === i ? 'rotate-45 bg-gold text-white border-gold' : ''}`}><Icons.Plus size={16} /></span></button>{open === i && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="body-copy pb-7 pr-10">{item.content}</motion.p>}</div>)}</div></div></section>; }

function CTA({ section }) { return <section className="dark-section py-28 text-center relative overflow-hidden"><div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(184,138,68,.2),transparent_45%)]" /><div className="container-narrow relative"><Heading section={section} center light /><Button button={section.primaryButton} /></div></section>; }
function PageHero({ section, data }) { return <section className="dark-section min-h-[520px] flex items-end pb-24 pt-40 relative overflow-hidden"><div className="absolute inset-0 bg-cover bg-center opacity-25" style={section.backgroundImage ? { backgroundImage: `url(${section.backgroundImage})` } : undefined} /><div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/90 to-ink/40" /><div className="container-wide relative"><span className="eyebrow">{section.eyebrow || data?.settings?.advocateName || data?.settings?.websiteName}</span><h1 className="serif display mt-6 max-w-4xl text-balance">{section.title}</h1><p className="body-copy max-w-xl mt-7">{section.subtitle}</p></div></section>; }
function RichContent({ section }) { return <section className="section-pad bg-white"><div className="container-wide grid lg:grid-cols-[.9fr_1.1fr] gap-14 lg:gap-24 items-start">{section.image && <motion.div {...reveal} className="media-frame lg:sticky lg:top-28"><img className="w-full aspect-[4/3] object-cover" src={section.image} alt={section.title} /></motion.div>}<div><Heading section={section} /><div className="body-copy mt-8 text-base [&_h2]:serif [&_h2]:text-3xl [&_h2]:text-ink [&_h2]:mt-9 [&_h2]:mb-4 [&_p]:mb-5" dangerouslySetInnerHTML={{ __html: section.content }} /></div></div></section>; }

function Collection({ section, data }) { const items = data[section.contentSource] || section.items || []; const isGallery = section.layout === 'gallery'; const isQuotes = section.layout === 'quotes'; const isProfiles = section.layout === 'profiles'; return <section className="section-pad bg-paper section-shell section-shell--left"><div className="container-wide"><Heading section={section} /><motion.div {...stagger} className={`mt-14 grid gap-6 ${isGallery ? 'sm:grid-cols-2 lg:grid-cols-3' : isQuotes ? 'lg:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'}`}>{items.map((item, index) => <motion.article variants={itemReveal} key={item._id || index} className={`${isGallery ? 'group relative overflow-hidden aspect-[4/3] rounded-[28px]' : 'premium-card overflow-hidden'} ${isQuotes ? 'p-10 lg:p-12' : ''}`}>{isQuotes ? <><div className="text-gold tracking-widest">{'★'.repeat(item.rating || 5)}</div><p className="serif text-2xl leading-snug mt-6">“{item.content}”</p><p className="eyebrow mt-8">{item.clientName}</p></> : <>{item.featuredImage && <div className={`overflow-hidden ${isGallery ? 'absolute inset-0' : `${isProfiles ? 'aspect-[4/3]' : 'aspect-[4/3]'}`}`}><img className={`w-full h-full object-cover group-hover:scale-105 transition duration-700 ${isProfiles ? 'grayscale-[12%]' : ''}`} src={item.featuredImage} alt={item.title} loading="lazy" /></div>}<div className={`${isGallery ? 'absolute inset-x-0 bottom-0 p-7 pt-20 bg-gradient-to-t from-ink to-transparent text-white' : 'p-7 lg:p-8'}`}>{item.icon && <div className="icon-orb mb-7"><Icon name={item.icon} size={22} /></div>}<span className="eyebrow">{item.category || item.metadata?.designation || `0${index + 1}`}</span><h3 className="serif text-2xl lg:text-3xl mt-3">{item.title}</h3>{item.excerpt && <p className={`body-copy mt-3 ${isGallery ? 'text-white/65' : ''}`}>{item.excerpt}</p>}{item.metadata?.experience && <p className="text-[10px] uppercase tracking-widest text-gold mt-5">{item.metadata.experience}</p>}</div></>}</motion.article>)}</motion.div>{items.length === 0 && <p className="body-copy mt-10">Content is being prepared.</p>}</div></section>; }

export function ConsultationForm({ data, dark = false }) { const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm(); const submit = async values => { try { const response = await publicApi.consultation(values); reset(); Swal.fire({ icon: 'success', title: 'Request received', text: response.message, confirmButtonColor: '#b88a44' }); } catch (e) { Swal.fire('Unable to submit', e.response?.data?.message || 'Please try again.', 'error'); } }; return <form onSubmit={handleSubmit(submit)} className={`grid md:grid-cols-2 gap-4 ${dark ? 'text-white' : ''}`}><input className="input" placeholder="Full name *" {...register('name', { required: true })} /><input className="input" placeholder="Phone number *" {...register('phone', { required: true })} /><input className="input" type="email" placeholder="Email address *" {...register('email', { required: true })} /><select className="input" {...register('practiceArea')}><option value="">Select practice area</option>{data.practiceAreas?.map(x => <option key={x._id}>{x.title}</option>)}</select><input className="input" placeholder="Subject" {...register('subject')} /><input className="input" type="date" {...register('preferredDate')} /><textarea className="input md:col-span-2 min-h-32" placeholder="Tell us briefly about your legal matter *" {...register('message', { required: true })} /><button className="btn btn-primary mt-5 md:col-span-2 md:justify-self-start" disabled={isSubmitting}>{isSubmitting ? 'Sending...' : 'Request Consultation'}<Icons.ArrowUpRight size={15} /></button></form>; }
function FormSection({ section, data }) { return <section className="section-pad bg-white"><div className="container-wide grid lg:grid-cols-[.75fr_1.25fr] gap-16"><Heading section={section} /><div className="premium-card p-7 sm:p-10"><ConsultationForm data={data} /></div></div></section>; }
function Contact({ section, data }) { const s = data.settings; return <><PageHero section={section} data={data} /><section className="section-pad bg-white"><div className="container-wide grid lg:grid-cols-2 gap-16"><div><p className="eyebrow">Contact {s?.advocateName || 'the Advocate'}</p><h2 className="serif section-title mt-5">Begin a Conversation</h2><div className="grid gap-6 mt-10 body-copy"><p><b className="text-ink">Office</b><br />{s?.address}</p><p><b className="text-ink">Telephone</b><br /><a className="hover:text-gold" href={`tel:${s?.callNumber || s?.mobileNumber || s?.phone}`}>{s?.mobileNumber || s?.phone}</a></p><p><b className="text-ink">Email</b><br />{s?.email}</p><p><b className="text-ink">Hours</b><br />{s?.workingHours}</p></div></div><div className="premium-card p-7 sm:p-10"><ConsultationForm data={data} /></div></div></section></>; }
function Map({ section, data }) { return <section className="bg-[#e9ece7] py-20"><div className="container-wide grid lg:grid-cols-[.5fr_1.5fr] gap-12 items-center"><Heading section={section} />{data.settings?.mapEmbedUrl ? <iframe title="Office location" className="w-full h-96 rounded-[28px] border-0 shadow-xl" loading="lazy" src={data.settings.mapEmbedUrl} /> : <div className="h-96 rounded-[28px] bg-ink text-white grid place-items-center p-10 text-center shadow-xl"><div><Icons.MapPin className="mx-auto text-gold mb-5" /><p className="serif text-3xl">{data.settings?.address}</p></div></div>}</div></section>; }

export function SectionRenderer({ sections = [], data }) {
  const components = { hero: Hero, 'practice-grid': PracticeGrid, split: Split, stats: Stats, features: Features, video: VideoSection, testimonials: Testimonials, blogs: Blogs, faq: Faq, cta: CTA, 'page-hero': PageHero, 'rich-content': RichContent, collection: Collection, 'consultation-form': FormSection, contact: Contact, map: Map };
  let targetCtaRendered = false;
  const visibleSections = sections.filter(section => {
    if (section.visible === false) return false;

    const isDuplicateTarget = section.type === 'cta'
      && section.eyebrow === 'Confidential Legal Support'
      && section.title === 'Your Matter Deserves a Clear Strategy'
      && section.subtitle === 'Schedule a private consultation with our legal team and understand your options.';

    if (!isDuplicateTarget) return true;
    if (targetCtaRendered) return false;
    targetCtaRendered = true;
    return true;
  });

  return visibleSections
    .sort((a, b) => a.order - b.order)
    .map((section, i) => {
      const Component = components[section.type] || RichContent;
      return <Component key={section._id || i} section={section} data={data} />;
    });
}