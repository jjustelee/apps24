import Link from "next/link";
import { GUIDES, GUIDE_UI } from "@/features/guides/content";
import type { Locale } from "@/lib/site";

export function GuideLinks({ locale, toolId, toolIds, isIndex = false }: { locale: Locale; toolId?: string; toolIds?: readonly string[]; isIndex?: boolean }) {
  const guides = GUIDES.filter(guide => (!toolId || guide.toolId === toolId) && (!toolIds || toolIds.includes(guide.toolId)));
  if (!guides.length) return null;
  const copy = GUIDE_UI[locale];
  const Heading = isIndex ? "h2" : "h3";
  return <section className="guide-links">
    {!isIndex && <h2><Link href={`/${locale}/guides`}>{copy.title}</Link></h2>}
    <p>{copy.intro}</p>
    <div className="guide-link-grid">{guides.map(guide => <Link key={guide.slug} href={`/${locale}/guides/${guide.slug}`}>
      <Heading>{guide.copy[locale].title}</Heading><p>{guide.copy[locale].intro}</p>
    </Link>)}</div>
  </section>;
}
