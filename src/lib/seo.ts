import type { Metadata } from "next";
import {
  locales,
  defaultLocale,
  SITE_URL,
  CONTACT_EMAIL,
  WHATSAPP_NUMBER,
  type Locale,
} from "./i18n";
import { getDict } from "./dictionaries";
import { COVER_PNG_WIDTH, COVER_PNG_HEIGHT } from "./cover-art";

type Alternates = NonNullable<Metadata["alternates"]>;

/** Absolute URL for a locale + locale-independent path ("" | "/blog" | "/blog/x"). */
export function urlFor(locale: Locale, path = ""): string {
  return `${SITE_URL}/${locale}${path}`;
}

/**
 * Canonical + full hreflang cluster for one page.
 *
 * Google throws away an hreflang set unless every URL in it is reciprocal AND
 * self-referencing, so the current locale is listed alongside the others.
 * `x-default` points at the default locale (en) because that is a real 200 URL
 * that is also in the sitemap — the bare "/" only 307-redirects.
 */
export function alternatesFor(locale: Locale, path = ""): Alternates {
  const languages: NonNullable<Alternates["languages"]> = {};
  for (const l of locales) languages[l] = urlFor(l, path);
  languages["x-default"] = urlFor(defaultLocale, path);
  return { canonical: urlFor(locale, path), languages };
}

/** Same cluster, in the shape `sitemap.ts` wants. */
export function sitemapLanguagesFor(path = ""): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = urlFor(l, path);
  languages["x-default"] = urlFor(defaultLocale, path);
  return languages;
}

/** og:locale needs language_TERRITORY; the company is registered in Saudi Arabia. */
export const OG_LOCALE: Record<Locale, string> = {
  ar: "ar_SA",
  en: "en_US",
};

/** Brand lockup (2600x1139 raster) — kept as PNG because social scrapers do not render WebP. */
/** The company logo (the Cloud Valley mark, transparent background), square. */
export const BRAND_IMAGE = `${SITE_URL}/brand/cloud-valley-logo.png`;
export const BRAND_IMAGE_WIDTH = 512;
export const BRAND_IMAGE_HEIGHT = 512;

/** Default share image for pages without their own: the logo on the site's paper colour (public/og-default.png). */
export const SHARE_IMAGE = `${SITE_URL}/og-default.png`;
export const SHARE_IMAGE_WIDTH = 1200;
export const SHARE_IMAGE_HEIGHT = 630;

/** An article's cover / share image (src/app/[locale]/blog/[slug]/cover), a 2x PNG. */
export const COVER_IMAGE_WIDTH = COVER_PNG_WIDTH;
export const COVER_IMAGE_HEIGHT = COVER_PNG_HEIGHT;
export const coverUrl = (locale: Locale, slug: string) =>
  urlFor(locale, `/blog/${slug}/cover`);

/** Stable @id values so Article/Service can point at one Organization node. */
export const ORG_ID = `${SITE_URL}/#organization`;
/** One WebSite node per locale — they have different URLs and inLanguage. */
export const websiteId = (locale: Locale) => `${urlFor(locale)}#website`;

/**
 * Organization node. Every value here is taken from this site's own content:
 * brand names from the dictionaries, email + WhatsApp from lib/i18n, the
 * commercial-registration number and Saudi jurisdiction from the terms page.
 * The legal entity name and street address are not published yet, so they
 * are left out rather than guessed.
 * `sameAs` is deliberately absent — this project publishes no social profiles.
 */
export function organizationSchema(locale: Locale) {
  const dict = getDict(locale);
  const isAr = locale === "ar";
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: dict.brand.name,
    alternateName: isAr ? "Cloud Valley" : "وادي السحاب",
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: BRAND_IMAGE,
      width: BRAND_IMAGE_WIDTH,
      height: BRAND_IMAGE_HEIGHT,
    },
    image: BRAND_IMAGE,
    description: dict.meta.description,
    email: CONTACT_EMAIL,
    telephone: `+${WHATSAPP_NUMBER}`,
    address: {
      "@type": "PostalAddress",
      addressCountry: "SA",
    },
    areaServed: {
      "@type": "Country",
      name: isAr ? "المملكة العربية السعودية" : "Saudi Arabia",
    },
    identifier: {
      "@type": "PropertyValue",
      name: isAr ? "السجل التجاري" : "Commercial Registration",
      value: "1010637845",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: isAr ? "خدمة العملاء" : "customer support",
      email: CONTACT_EMAIL,
      telephone: `+${WHATSAPP_NUMBER}`,
      availableLanguage: ["ar", "en"],
      // Working days shown on the site (owner decision D4). No hours are
      // published, so only the days are given.
      hoursAvailable: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ],
      },
    },
  };
}

/** WebSite node. No SearchAction: this site has no internal search to point at. */
export function webSiteSchema(locale: Locale) {
  const dict = getDict(locale);
  return {
    "@type": "WebSite",
    "@id": websiteId(locale),
    url: urlFor(locale),
    name: dict.brand.name,
    description: dict.meta.description,
    inLanguage: locale,
    publisher: { "@id": ORG_ID },
  };
}

type PageMetaInput = {
  locale: Locale;
  /** Locale-independent path: "" | "/about" | "/blog/slug". */
  path?: string;
  title?: string;
  description?: string;
  /** Blog posts pass "article" plus the publish date. */
  article?: { publishedTime: string; modifiedTime?: string };
  /** Page-specific share image; defaults to the site share image (1200x630). */
  image?: { url: string; alt: string; width?: number; height?: number };
};

/**
 * One metadata builder for every page, so canonical + hreflang can never be
 * forgotten again.
 *
 * `openGraph.title`/`description` and `twitter.title`/`description` are left
 * out deliberately: Next replaces the whole `openGraph` object per segment
 * rather than deep-merging it, so omitting them makes them resolve from this
 * page's own title/description instead of freezing the site-wide ones onto
 * every page.
 */
export function pageMetadata({
  locale,
  path = "",
  title,
  description,
  article,
  image,
}: PageMetaInput): Metadata {
  const dict = getDict(locale);
  const shareImage = image ?? { url: SHARE_IMAGE, alt: dict.brand.wordmark };
  const other: Locale = locale === "ar" ? "en" : "ar";
  return {
    // Titles shown in Google and the browser tab never end in a full stop,
    // even when the on-page heading (a sentence) does.
    ...(title ? { title: title.replace(/\.\s*$/, "") } : {}),
    ...(description ? { description } : {}),
    alternates: {
      ...alternatesFor(locale, path),
      // Feed autodiscovery: every page advertises its own language's feed.
      types: { "application/rss+xml": urlFor(locale, "/feed.xml") },
    },
    openGraph: {
      ...(article
        ? {
            type: "article" as const,
            publishedTime: article.publishedTime,
            ...(article.modifiedTime
              ? { modifiedTime: article.modifiedTime }
              : {}),
          }
        : { type: "website" as const }),
      siteName: dict.brand.name,
      url: urlFor(locale, path),
      locale: OG_LOCALE[locale],
      alternateLocale: OG_LOCALE[other],
      images: [
        {
          url: shareImage.url,
          width: shareImage.width ?? SHARE_IMAGE_WIDTH,
          height: shareImage.height ?? SHARE_IMAGE_HEIGHT,
          alt: shareImage.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      images: [{ url: shareImage.url, alt: shareImage.alt }],
    },
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** Wraps one or more schema nodes into a single @graph document. */
export function graph(...nodes: object[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}
