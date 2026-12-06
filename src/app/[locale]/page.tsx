import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import ShowcaseClient from '@/components/v2/ShowcaseClient';

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('title'),
    description: t('description'),
    alternates: { canonical: `/${locale}` },
    openGraph: {
      title: t('title'),
      description: t('description'),
      images: [{ url: '/images/og.jpg', width: 1200, height: 630 }],
    },
  };
}

// The product-page homepage. The 3D teardown that used to live here is at /3d,
// linked from the hero and from the "Inside" section.
export default async function HomePage({ params }: Params) {
  const { locale } = await params;
  // Without this the route reads request headers and goes dynamic; see the
  // layout, which has to call it too.
  setRequestLocale(locale);

  return <ShowcaseClient />;
}
