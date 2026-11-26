import ads from './ads.json' with { type: 'json' };

/** @typedef {import('./adTypes.js').Campaign} Campaign */
/** @typedef {import('./adTypes.js').Advertiser} Advertiser */
/** @typedef {import('./adTypes.js').AdPlacement} AdPlacement */

export const advertisers = ads.advertisers;
export const campaigns = ads.campaigns;
const articlesPerNativeAd = 4;

/**
 * @param {string} id
 * @returns {Advertiser | undefined}
 */
export function getAdvertiser(id) {
  return advertisers.find(item => item.id === id);
}

/**
 * @param {string} advertiserId
 * @param {string} campaignSlug
 * @returns {Campaign | undefined}
 */
export function getCampaignByRoute(advertiserId, campaignSlug) {
  return campaigns.find(item => item.advertiserId === advertiserId && item.slug === campaignSlug && item.active);
}

/**
 * @param {string} campaignId
 * @returns {Campaign | undefined}
 */
export function getCampaign(campaignId) {
  return campaigns.find(item => item.id === campaignId);
}

/**
 * @param {Campaign} campaign
 * @returns {string}
 */
export function campaignHref(campaign) {
  return `/ads/${campaign.advertiserId}/${campaign.slug}`;
}

/**
 * @param {AdPlacement} placement
 * @returns {Campaign[]}
 */
export function activeCampaignsFor(placement) {
  return campaigns.filter(item => item.active && item.placements.includes(placement));
}

/**
 * Mulberry32: small deterministic PRNG.
 * @param {number} seed
 */
function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {string} value
 * @returns {number}
 */
export function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Select campaigns for a page without repeating advertisers when possible.
 * Selection is stable for a given seed (no mid-read rotation).
 *
 * @param {{ placement: AdPlacement, count: number, seed: number, excludeAdvertiserIds?: string[] }} options
 * @returns {Campaign[]}
 */
export function selectCampaigns({ placement, count, seed, excludeAdvertiserIds = [] }) {
  if (count <= 0) return [];
  const pool = activeCampaignsFor(placement).filter(item => !excludeAdvertiserIds.includes(item.advertiserId));
  if (!pool.length) return [];

  const random = mulberry32(seed || 1);
  const byAdvertiser = new Map();
  for (const campaign of pool) {
    const list = byAdvertiser.get(campaign.advertiserId) || [];
    list.push(campaign);
    byAdvertiser.set(campaign.advertiserId, list);
  }

  const advertiserIds = [...byAdvertiser.keys()].sort((a, b) => a.localeCompare(b));
  for (let i = advertiserIds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [advertiserIds[i], advertiserIds[j]] = [advertiserIds[j], advertiserIds[i]];
  }

  const selected = [];
  const usedAdvertisers = new Set();

  for (const advertiserId of advertiserIds) {
    if (selected.length >= count) break;
    const options = byAdvertiser.get(advertiserId);
    const campaign = options[Math.floor(random() * options.length)];
    selected.push(campaign);
    usedAdvertisers.add(advertiserId);
  }

  // If more slots than advertisers, allow additional campaigns while still preferring unused ones first.
  if (selected.length < count) {
    const remaining = pool.filter(item => !selected.some(chosen => chosen.id === item.id));
    for (let i = remaining.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }
    for (const campaign of remaining) {
      if (selected.length >= count) break;
      if (usedAdvertisers.has(campaign.advertiserId) && selected.length < advertiserIds.length) continue;
      selected.push(campaign);
      usedAdvertisers.add(campaign.advertiserId);
    }
    for (const campaign of remaining) {
      if (selected.length >= count) break;
      if (selected.some(chosen => chosen.id === campaign.id)) continue;
      selected.push(campaign);
    }
  }

  return selected.slice(0, count);
}

/**
 * Insert one native ad after every four editorial items.
 * @param {unknown[]} items
 * @param {Campaign[]} adsForFeed
 * @returns {Array<{ type: 'article', article: unknown } | { type: 'ad', campaign: Campaign, slot: number }>}
 */
export function interleaveNativeAds(items, adsForFeed) {
  const result = [];
  let adIndex = 0;
  for (const [index, article] of items.entries()) {
    result.push({ type: 'article', article });
    if ((index + 1) % articlesPerNativeAd === 0 && adIndex < adsForFeed.length) {
      result.push({ type: 'ad', campaign: adsForFeed[adIndex], slot: adIndex });
      adIndex += 1;
    }
  }
  return result;
}

/**
 * @param {number} articleCount
 * @returns {number}
 */
export function nativeAdCountFor(articleCount) {
  return Math.floor(articleCount / articlesPerNativeAd);
}

/**
 * Build a page seed that stays stable during a single document lifetime,
 * and changes on full navigations/refreshes.
 * @param {string} pathname
 * @returns {number}
 */
export function createPageSeed(pathname) {
  const entropy = Math.floor(Math.random() * 0xffffffff);
  return hashString(`${pathname}:${entropy}`) || 1;
}
