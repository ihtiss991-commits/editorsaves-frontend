import type { Metadata } from 'next';
import HomePageClient from '@/components/HomePageClient';
import { SITE_URL } from '@/lib/constants';
import './homepage.css';
import './editor/editor.css';
import './editor/unreal/editor.css';

const title = 'Professional Online Save Editor – Edit Game Save Files Online for Free';
const description =
  'Edit your game saves online in three simple steps. Our professional save editor works with RPG saves, character stats, inventory items, and more – no software installation required.';
const socialImage = SITE_URL + '/opengraph-image';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: [
    'online save editor',
    'game save editor',
    'edit game save files online',
    'free save editor',
    'RPG save editor',
    'save file editor',
    'browser-based save editor',
    'save file editing'
  ],
  alternates: { canonical: SITE_URL + '/' },
  openGraph: {
    title,
    description,
    type: 'website',
    url: SITE_URL + '/',
    siteName: 'EditorSaves',
    images: [{ url: socialImage, width: 1200, height: 630, alt: 'Professional Online Save Editor' }]
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [socialImage]
  }
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': SITE_URL + '/#organization',
      name: 'EditorSaves',
      url: SITE_URL + '/',
      logo: { '@type': 'ImageObject', url: SITE_URL + '/logo.png' }
    },
    {
      '@type': 'WebSite',
      '@id': SITE_URL + '/#website',
      url: SITE_URL + '/',
      name: 'EditorSaves',
      description,
      publisher: { '@id': SITE_URL + '/#organization' },
      inLanguage: 'en'
    },
    {
      '@type': 'WebApplication',
      '@id': SITE_URL + '/#save-editor',
      name: 'Professional Online Save Editor',
      url: SITE_URL + '/',
      applicationCategory: 'GameApplication',
      operatingSystem: 'Web browser',
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD'
      },
      browserRequirements: 'A modern web browser with JavaScript enabled'
    },
    {
      '@type': 'WebPage',
      '@id': SITE_URL + '/#webpage',
      url: SITE_URL + '/',
      name: title,
      description,
      isPartOf: { '@id': SITE_URL + '/#website' },
      about: { '@id': SITE_URL + '/#save-editor' },
      primaryImageOfPage: { '@type': 'ImageObject', url: socialImage },
      datePublished: '2026-10-20',
      dateModified: '2026-11-30',
      inLanguage: 'en'
    }
  ]
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
      />
      <HomePageClient />
    </>
  );
}
