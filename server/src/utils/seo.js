const strip = (html = '') => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
export const withSeo = (doc, settings) => {
  const value = doc.toObject ? doc.toObject() : doc;
  const source = value.description || value.excerpt || value.sections?.find(s => s.content)?.content || settings?.tagline || '';
  const brandName = settings?.advocateName || settings?.websiteName || 'Legal Services';
  return { ...value, seo: {
    metaTitle: value.seo?.metaTitle || `${value.title} | ${brandName}`,
    metaDescription: value.seo?.metaDescription || strip(source).slice(0, 160),
    keywords: value.seo?.keywords?.length ? value.seo.keywords : [value.title, 'advocate', 'legal services'],
    ogImage: value.seo?.ogImage || value.featuredImage || value.sections?.find(s => s.image)?.image || settings?.logo,
    canonicalUrl: value.seo?.canonicalUrl || '', index: value.seo?.index !== false
  }};
};