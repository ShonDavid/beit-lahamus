import { useEffect, useState } from 'react';
import {
  campaignHref,
  createPageSeed,
  getAdvertiser,
  hashString,
  interleaveNativeAds,
  selectCampaigns,
} from './adSelection.js';

export { campaignHref, getAdvertiser, interleaveNativeAds, selectCampaigns };

export function AdDisclosure({ className = '' }) {
  return <span className={`ad-disclosure ${className}`.trim()}>תוכן שיווקי</span>;
}

export function AdCreative({ campaign, orientation = 'landscape', className = '', loading = 'lazy' }) {
  const landscape = orientation === 'landscape';
  const src = landscape ? campaign.landscapeImage : campaign.portraitImage;
  const alt = landscape ? campaign.landscapeAlt : campaign.portraitAlt;
  const width = landscape ? 1536 : 1024;
  const height = landscape ? 1024 : 1536;
  return <img
    className={className}
    src={src}
    alt={alt}
    width={width}
    height={height}
    loading={loading}
    decoding="async"
  />;
}

export function NativeAdCard({ campaign }) {
  const href = campaignHref(campaign);
  return <article className="news-card satire-card feed-satire" data-advertiser={campaign.advertiserId}>
    <a href={href} aria-label={`${campaign.brandName}: ${campaign.headline}`}>
      <AdCreative campaign={campaign} orientation="landscape" />
      <div className="news-card-copy">
        <AdDisclosure />
        <span className="ad-brand">{campaign.brandName}</span>
        <h3>{campaign.headline}</h3>
        <p>{campaign.description}</p>
        <span className="news-read ad-cta">{campaign.cta} ←</span>
      </div>
    </a>
  </article>;
}

export function SidebarAd({ campaign, className = '' }) {
  if (!campaign) return null;
  const href = campaignHref(campaign);
  return <aside className={`sidebar-ad ${className}`.trim()} data-advertiser={campaign.advertiserId} aria-label={`פרסומת של ${campaign.brandName}`}>
    <AdDisclosure />
    <a className="sidebar-ad-link" href={href}>
      <AdCreative campaign={campaign} orientation={className.includes('sidebar-ad-mobile') ? 'landscape' : 'portrait'} className="sidebar-ad-image" />
      <div className="sidebar-ad-copy">
        <span className="ad-brand">{campaign.brandName}</span>
        <h3>{campaign.headline}</h3>
        <p>{campaign.description}</p>
        <span className="ad-cta">{campaign.cta} ←</span>
      </div>
    </a>
  </aside>;
}

/**
 * Client-stable page seed: null on SSR/first paint, filled after mount.
 * Prevents hydration mismatches while keeping ads fixed during reading.
 */
export function useAdPageSeed(pathname) {
  const [seed, setSeed] = useState(null);
  useEffect(() => {
    setSeed(createPageSeed(pathname));
  }, [pathname]);
  return seed;
}

export function useSelectedCampaigns({ placement, count, pathname, excludeAdvertiserIds = [] }) {
  const seed = useAdPageSeed(pathname);
  // Render native cards on the server and match them on the first hydration pass.
  if (seed == null && placement !== 'native') return [];
  return selectCampaigns({
    placement,
    count,
    seed: seed ?? hashString(pathname),
    excludeAdvertiserIds,
  });
}

export function AdSlot({ placement, count = 1, pathname, excludeAdvertiserIds = [] }) {
  const campaigns = useSelectedCampaigns({ placement, count, pathname, excludeAdvertiserIds });
  if (!campaigns.length) {
    return placement === 'sidebar'
      ? <div className="sidebar-ad sidebar-ad-placeholder" aria-hidden="true" />
      : null;
  }
  if (placement === 'sidebar') {
    return <>{campaigns.map(campaign => <SidebarAd key={campaign.id} campaign={campaign} />)}</>;
  }
  return <>{campaigns.map(campaign => <NativeAdCard key={campaign.id} campaign={campaign} />)}</>;
}
