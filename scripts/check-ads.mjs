import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import {
  activeCampaignsFor,
  campaignHref,
  getCampaignByRoute,
  interleaveNativeAds,
  nativeAdCountFor,
  selectCampaigns,
  advertisers,
  campaigns,
} from '../src/adSelection.js';

assert.equal(advertisers.length, 6);
assert.equal(campaigns.length, 18);
assert.equal(new Set(campaigns.map(item => item.id)).size, 18);
assert.equal(campaigns.filter(item => item.active).length, 18);

for (const campaign of campaigns) {
  assert.ok(campaign.headline.trim());
  assert.ok(campaign.description.trim());
  assert.ok(campaign.cta.trim());
  assert.ok(campaign.extendedDescription.trim());
  assert.ok(campaign.features.length >= 3);
  assert.ok(campaign.story.length >= 2, `${campaign.id}: story needs paragraph breaks`);
  for (const block of campaign.story) {
    assert.ok(['paragraph', 'quote'].includes(block.type));
    assert.ok(block.text.trim());
  }
  // Formatting must preserve every word of the edited campaign story.
  const storyText = campaign.story.map(block => block.type === 'quote'
    ? `״${block.text}״, ${block.attribution}` : block.text).join(' ');
  assert.equal(storyText, campaign.extendedDescription);
  assert.ok(campaign.placements.includes('native'));
  assert.ok(campaign.placements.includes('sidebar'));
  assert.match(campaign.headline, /[\u0590-\u05FF]/);
  assert.match(campaign.description, /[\u0590-\u05FF]/);
  assert.ok(!campaign.headline.includes('—'));
  assert.ok(!campaign.description.includes('—'));
  assert.ok(!campaign.extendedDescription.includes('—'));
  await access(`public${campaign.landscapeImage}`);
  await access(`public${campaign.portraitImage}`);
  const html = await readFile(`dist/ads/${campaign.advertiserId}/${campaign.slug}/index.html`, 'utf8');
  assert.ok(html.includes(campaign.campaignName));
  assert.ok(html.includes(`data-advertiser="${campaign.advertiserId}"`));
  assert.ok(html.includes(`<h1>${campaign.headline}</h1>`));
  assert.ok(html.includes('ad-specification'));
  assert.ok(html.includes('תוכן שיווקי'));
  assert.ok(!html.includes('המוצרים בדיוניים.'));
  assert.ok(!html.includes('המותגים, המוצרים והשירותים בעמוד זה'));
  assert.ok(html.includes(`src="${campaign.landscapeImage}"`));
  assert.equal(campaignHref(campaign), `/ads/${campaign.advertiserId}/${campaign.slug}`);
  assert.equal(getCampaignByRoute(campaign.advertiserId, campaign.slug)?.id, campaign.id);
}

const native = activeCampaignsFor('native');
assert.equal(native.length, 18);

const selected = selectCampaigns({ placement: 'native', count: 4, seed: 42 });
assert.equal(selected.length, 4);
assert.equal(new Set(selected.map(item => item.advertiserId)).size, 4);

const again = selectCampaigns({ placement: 'native', count: 4, seed: 42 });
assert.deepEqual(again.map(item => item.id), selected.map(item => item.id));

const different = selectCampaigns({ placement: 'native', count: 4, seed: 99 });
assert.equal(different.length, 4);

const disabled = campaigns.map((item, index) => index === 0 ? { ...item, active: false } : item);
// Simulate filtering: only active campaigns from module are used; verify empty handling via placement with no matches.
assert.deepEqual(selectCampaigns({ placement: 'native', count: 3, seed: 1, excludeAdvertiserIds: advertisers.map(item => item.id) }), []);

const articles = Array.from({ length: 10 }, (_, i) => ({ id: i + 1 }));
const feedAds = selectCampaigns({ placement: 'native', count: 3, seed: 7 });
const feed = interleaveNativeAds(articles, feedAds);
const adPositions = feed.map((item, index) => item.type === 'ad' ? index : -1).filter(index => index >= 0);
assert.deepEqual(adPositions, [4, 9]);
assert.equal(nativeAdCountFor(3), 0);
assert.equal(nativeAdCountFor(4), 1);
assert.ok(feed.filter(item => item.type === 'article').length === 10);

const articleList = JSON.parse(await readFile('src/articles.json', 'utf8'));
const blogIndex = await readFile('dist/blog/index.html', 'utf8');
const expectedCards = articleList.length + nativeAdCountFor(articleList.length);
assert.equal((blogIndex.match(/class="news-card[\s"]/g) || []).length, expectedCards);
const cards = [...blogIndex.matchAll(/<article class="news-card([^"]*)"/g)];
const nativePositions = cards.flatMap(([, classes], index) => classes.includes('feed-satire') ? [index] : []);
assert.deepEqual(nativePositions, Array.from({ length: nativeAdCountFor(articleList.length) }, (_, i) => 4 + 5 * i));
assert.equal((blogIndex.match(/class="news-card satire-card feed-satire"[^>]*><a href="\/ads\//g) || []).length, nativePositions.length);
assert.ok(blogIndex.includes('תוכן שיווקי'));

const sampleArticle = JSON.parse(await readFile('src/articles.json', 'utf8'))[0];
const articleHtml = await readFile(`dist/blog/${sampleArticle.slug}/index.html`, 'utf8');
assert.ok(articleHtml.includes('article-layout') || articleHtml.includes('article-sidebar'));

console.log('Passed: advertisers, campaigns, Hebrew copy, assets, rotation stability, duplicate prevention, interleave cadence, ad pages, blog integration hooks.');
// Keep reference so unused var lint-like checks stay quiet in editors.
void disabled;
