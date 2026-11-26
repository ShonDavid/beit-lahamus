import { SiteHeader, SiteFooter } from './SiteLayout.jsx';
import { AdCreative, AdDisclosure, getAdvertiser } from './Ads.jsx';
import { campaigns, getCampaignByRoute } from './adSelection.js';

export function parseAdPath(pathname) {
  const parts = pathname.replace(/\/$/, '').split('/').filter(Boolean);
  if (parts[0] !== 'ads' || parts.length < 3) return null;
  return { advertiserId: parts[1], campaignSlug: parts[2] };
}

export function adPaths() {
  return campaigns.filter(item => item.active).map(item => `/ads/${item.advertiserId}/${item.slug}`);
}

function CampaignStory({ campaign }) {
  // Editorial paragraph breaks and quotations live in the campaign data.
  return <div className="ad-story">
    {campaign.story.map((block, index) => block.type === 'quote'
      ? <blockquote key={index}><p>{block.text}</p>{block.attribution && <cite>{block.attribution}</cite>}</blockquote>
      : <p key={index}>{block.text}</p>)}
  </div>;
}

export default function AdvertiserPage({ pathname, menuOpen, menuRef }) {
  const route = parseAdPath(pathname);
  const campaign = route ? getCampaignByRoute(route.advertiserId, route.campaignSlug) : null;
  const advertiser = campaign ? getAdvertiser(campaign.advertiserId) : null;
  const siblings = campaign
    ? campaigns.filter(item => item.advertiserId === campaign.advertiserId && item.active && item.id !== campaign.id)
    : [];

  return <>
    <a className="skip" href="#main">דילוג לתוכן</a>
    <SiteHeader {...{ menuOpen, menuRef }} />
    <main id="main">
      {!campaign || !advertiser ? (
        <section className="wrap ad-page">
          <h1>הקמפיין לא נמצא</h1>
          <p>הפרסומת שחיפשתם אינה זמינה.</p>
          <a className="button" href="/blog">בחזרה לחמוס היום</a>
        </section>
      ) : (
        <article className="wrap ad-page" data-advertiser={advertiser.id} style={{ '--ad-accent': advertiser.accent, '--ad-color': advertiser.color }}>
          <nav className="news-breadcrumb" aria-label="מיקום באתר">
            <a href="/">בית לחמוס</a>
            <span aria-hidden="true">/</span>
            <a href="/blog">חמוס היום</a>
            <span aria-hidden="true">/</span>
            <span>{advertiser.name}</span>
          </nav>
          <div className="ad-page-hero">
            <div className="ad-page-intro">
              <AdDisclosure />
              <p className="ad-page-brand">{advertiser.name}</p>
              <p className="ad-page-edition">{campaign.campaignName}</p>
              <h1>{campaign.headline}</h1>
              <p className="ad-page-lead">{campaign.description}</p>
            </div>
            <AdCreative campaign={campaign} orientation="landscape" className="ad-page-cover" loading="eager" />
          </div>
          <div className="ad-page-body">
            <div className="ad-page-details">
              <section className="ad-page-story" aria-label="על המוצר">
                <CampaignStory campaign={campaign} />
              </section>
              <section className="ad-specification" aria-labelledby="ad-spec-title">
                <span className="ad-section-label">{campaign.campaignName}</span>
                <h2 id="ad-spec-title">הפרטים הקטנים</h2>
                <ol>{campaign.features.map((feature, index) => <li key={feature}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><p>{feature}</p></li>)}</ol>
              </section>
            </div>
            <section className="ad-brand-profile" aria-label={`אודות ${advertiser.name}`}>
              <p className="ad-page-brand">{advertiser.name}</p>
              <h2>{advertiser.slogan}</h2>
              <p>{advertiser.description}</p>
              {advertiser.tagline && <p className="ad-page-tagline" lang="en" dir="ltr">{advertiser.tagline}</p>}
            </section>
            {siblings.length > 0 && (
              <section className="ad-page-related" aria-labelledby="ad-related-title">
                <h2 id="ad-related-title">עוד מ־{advertiser.name}</h2>
                <div className="ad-page-related-grid">
                  {siblings.map(item => (
                    <a key={item.id} className="ad-page-related-card" href={`/ads/${item.advertiserId}/${item.slug}`}>
                      <AdCreative campaign={item} orientation="landscape" />
                      <div>
                        <span className="ad-brand">{item.campaignName}</span>
                        <strong>{item.headline}</strong>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>
      )}
    </main>
    <SiteFooter />
  </>;
}
