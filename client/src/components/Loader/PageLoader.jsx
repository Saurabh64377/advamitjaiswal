import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Scale } from 'lucide-react';

export function LoaderLogo({ settings, reduceMotion = false }) {
  const logo = settings?.loaderLogo || settings?.logo;
  const nameParts = (settings?.advocateName || settings?.websiteName || 'AJ').split(/\s+/).filter(word => word && word.toLowerCase() !== 'advocate');
  const initials = [nameParts[0], nameParts.at(-1)].filter(Boolean).map(word => word[0]).join('').toUpperCase();

  return <motion.div className="loader-logo" initial={reduceMotion ? false : { opacity: 0, scale: .72 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduceMotion ? 0 : .8, ease: [0.22, 1, .36, 1] }}>
    <span className="loader-logo__halo" aria-hidden="true" />
    {logo ? <img src={logo} alt="" /> : <span className="loader-logo__initials">{initials || <Scale size={27} strokeWidth={1.2} />}</span>}
  </motion.div>;
}

export function LoaderProgress({ reduceMotion = false }) {
  return <div className="loader-progress" role="progressbar" aria-label="Loading website">
    <motion.span initial={reduceMotion ? false : { scaleX: 0, opacity: .5 }} animate={reduceMotion ? { scaleX: .72, opacity: .72 } : { scaleX: [0, .72, 1], opacity: [.5, 1, .72] }} transition={reduceMotion ? { duration: 0 } : { duration: 1.8, ease: [0.22, 1, .36, 1], repeat: Infinity, repeatType: 'reverse' }} />
  </div>;
}

export default function PageLoader({ settings, visible = true, label }) {
  const reduceMotion = useReducedMotion();
  const background = settings?.loaderBackgroundColor || '#f7f5f0';
  const text = label || settings?.loaderText || 'Preparing Your Legal Experience...';
  const transition = reduceMotion ? { duration: .01 } : { duration: .55, ease: [0.76, 0, .24, 1] };

  return <AnimatePresence>
    {visible && <motion.div className="page-loader" style={{ '--loader-background': background }} role="status" aria-live="polite" aria-label={text} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: reduceMotion ? 1 : 1.015 }} transition={transition}>
      <div className="page-loader__content">
        <LoaderLogo settings={settings} reduceMotion={reduceMotion} />
        <motion.div className="page-loader__rule" initial={reduceMotion ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={reduceMotion ? { duration: 0 } : { delay: .18, duration: .7, ease: 'easeOut' }} />
        <motion.p className="page-loader__text" initial={reduceMotion ? false : { opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} transition={reduceMotion ? { duration: 0 } : { delay: .28, duration: .55 }}>{text}</motion.p>
        <LoaderProgress reduceMotion={reduceMotion} />
      </div>
    </motion.div>}
  </AnimatePresence>;
}