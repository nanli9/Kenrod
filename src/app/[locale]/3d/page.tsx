import type { Metadata } from 'next';
import { preload } from 'react-dom';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CAD_URL, CAD_INDEX_URL } from '@/lib/modelRev';
import HomeClient from '@/components/HomeClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('teardown_title'),
    description: t('description'),
    // Its products, about and contact sections repeat the homepage's, so it is
    // left to the homepage to be the page search finds.
    robots: { index: false, follow: true },
  };
}

// The 3D teardown. It was the homepage until the product-page version took
// that place; it lives here now, linked from the homepage's hero and "Inside"
// section.
//
// The locale has to be set here as well as in the layout, and this is the part
// that is easy to get wrong. A layout and the page inside it are rendered as
// separate units, so the layout calling setRequestLocale does not cover the
// page; if the page reaches for request headers on its own, the route goes
// dynamic no matter how static the layout is. Calling it in both is what next-intl
// requires for a statically rendered segment.
//
// This is also why the component now takes `params` at all. It rendered fine
// without them — HomeClient is a client component that reads its copy from the
// NextIntlClientProvider in the layout — but "renders fine" was exactly the
// symptom: the page was being server-rendered on every request to produce
// identical output.
export default async function TeardownPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Start the hero's geometry during HTML parse. React hoists these into <head>.
  // The scene fetches these from a useEffect in a 'use client' component, so
  // without this the transfer cannot begin until the JS bundle has downloaded,
  // parsed and hydrated — typically 1-3 s of a cold load, in front of the one
  // asset the hero is blank without.
  //
  // Here and not in the layout: the layout also wraps the homepage, which has
  // no 3D scene, and a preload there made every visit to it download 4 MB of CAD.
  //
  // crossOrigin is REQUIRED and is not decoration: `as: 'fetch'` only matches a
  // later request whose CORS and credentials modes agree, and "anonymous" is
  // what a bare fetch(url) uses. Get it wrong and the preload is discarded and
  // the 4 MB downloads twice — which is worse than not preloading at all.
  // Verify in the network panel that the second request is served from the
  // preload cache.
  preload(CAD_URL, { as: 'fetch', crossOrigin: 'anonymous' });
  preload(CAD_INDEX_URL, { as: 'fetch', crossOrigin: 'anonymous' });

  return <HomeClient />;
}
