import React, { useEffect, useState } from 'react';
import articles from './articles.json' with { type: 'json' };
import { SiteHeader, SiteFooter } from './SiteLayout.jsx';
import Horoscope, { HoroscopeFeature } from './Horoscope.jsx';
import { NativeAdCard, SidebarAd, useSelectedCampaigns, interleaveNativeAds } from './Ads.jsx';
import { nativeAdCountFor } from './adSelection.js';

export { articles };
export const disclosure = 'בית לחמוס הוא אתר סאטירי. הדמויות, סיפורי האימוץ, האירועים והדיווחים באתר הם פרי הדמיון ואינם מתארים פעילות או התרחשויות אמיתיות.';
const date = (value) => new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(value));

function ShareIcon({ name }) {
  if (name === 'whatsapp') {
    return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M19.05 4.91A9.82 9.82 0 0 0 12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.91-7.01Zm-7.01 15.24c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.55-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.17 1.75 2.67 4.23 3.74 2.49 1.07 2.49.71 2.94.67.45-.04 1.45-.59 1.65-1.16.21-.57.21-1.05.14-1.16-.05-.1-.22-.17-.47-.29Z" /></svg>;
  }
  const paths = {
    copy: <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3" /></>,
    share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m9 10 6-4m-6 8 6 4" /></>,
  };
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function ArticleShare({ article }) {
  const path = `/blog/${article.slug}`;
  const [url, setUrl] = useState(`https://beit-lahamus.web.app${path}`);
  const [nativeSharing, setNativeSharing] = useState(false);
  const [status, setStatus] = useState('');
  useEffect(() => {
    setUrl(new URL(path, window.location.origin).href);
    setNativeSharing(Boolean(navigator.share));
  }, [path]);
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''), 2500);
    return () => clearTimeout(timer);
  }, [status]);
  const shareText = `${article.title}\n${article.excerpt}`;
  async function copyLink() {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setStatus('הקישור הועתק ✓');
      } else setStatus('אפשר להעתיק את כתובת העמוד מהדפדפן.');
    } catch {
      setStatus('ההעתקה לא הושלמה.');
    }
  }
  async function shareNative() {
    try {
      await navigator.share({ title: article.title, text: shareText, url });
      setStatus('');
    } catch (error) {
      if (error.name !== 'AbortError') setStatus('השיתוף לא הושלם.');
    }
  }
  return <div className="article-share">
    <div className="article-share-actions" aria-label="שיתוף הכתבה">
      <a className="article-share-btn" href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`} target="_blank" rel="noopener noreferrer" aria-label="שיתוף ב־WhatsApp"><ShareIcon name="whatsapp" /></a>
      <button type="button" className="article-share-btn" onClick={copyLink} aria-label="העתקת קישור"><ShareIcon name="copy" /></button>
      {nativeSharing && <button type="button" className="article-share-btn" onClick={shareNative} aria-label="שיתוף"><ShareIcon name="share" /></button>}
    </div>
    <p className="article-share-status" role="status">{status}</p>
  </div>;
}

function CoverImage({ article, className, loading }) {
  const image = <img className={className} src={article.coverImage} alt={article.coverAlt} loading={loading} width={article.coverWidth || 1536} height={article.coverHeight || 1024} />;
  return article.slug === 'shon-and-benarosh' ? <div className={['cover-edge-crop', className].filter(Boolean).join(' ')}>{image}</div> : image;
}

function NewsCard({ article }) {
  return <article className="news-card"><a href={`/blog/${article.slug}`}>
    <CoverImage article={article} loading="lazy" />
    <div className="news-card-copy"><span className="news-category">{article.category}</span><h3>{article.title}</h3><p>{article.excerpt}</p>
      <span className="news-meta"><time dateTime={article.publishedAt}>{date(article.publishedAt)}</time> · {article.readingTime} דקות קריאה</span><span className="news-read">לכתבה המלאה ←</span>
    </div>
  </a></article>;
}

export function HomeNews() {
  return <section className="wrap home-news" id="news" aria-labelledby="home-news-title"><div className="section-heading"><div><span className="eyebrow green">04 / מהדורת בית לחמוס</span><h2 id="home-news-title">חמוס <em>היום.</em></h2></div><p>כל החדשות שחשוב לחמוס לדעת.<br />וגם אלו שלא.</p></div>
    <div className="news-grid">{articles.slice(0, 3).map(article => <NewsCard key={article.id} article={article} />)}</div><HoroscopeFeature /><div className="news-actions"><a className="button" href="/blog">לכל החדשות מעולם החמוסים</a></div>
  </section>;
}

function inline(text) {
  return text.split(/(\*\*.*?\*\*)/g).map((part, i) => part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part);
}

function renderBlock(block, index, article) {
  const lines = block.trim().split('\n');
  if (lines[0].startsWith('> ')) return <blockquote key={index}>{inline(block.trim().slice(2))}</blockquote>;
  if (block.trim() === '[VIDEO_PENDING]') return <figure className="video-pending" key={index}><img src={article.coverImage} alt={article.coverAlt} loading="lazy" /><figcaption>הסרטון המלא בקרוב</figcaption></figure>;
  if (lines[0].startsWith('### ')) return <h3 key={index}>{inline(lines[0].slice(4))}</h3>;
  if (lines[0].startsWith('## ')) return <h2 key={index}>{inline(lines[0].slice(3))}</h2>;
  if (lines[0].startsWith('|')) {
    const rows = lines.map(line => line.replace(/^\||\|$/g, '').split('|').map(cell => cell.trim()));
    return <div className="table-scroll" key={index}><table><thead><tr>{rows[0].map((cell, i) => <th scope="col" key={i}>{inline(cell)}</th>)}</tr></thead><tbody>{rows.slice(2).map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{inline(cell)}</td>)}</tr>)}</tbody></table></div>;
  }
  if (lines.every(line => /^\d+\. /.test(line))) return <ol key={index}>{lines.map((line, i) => <li key={i}>{inline(line.replace(/^\d+\. /, ''))}</li>)}</ol>;
  const listStart = lines.findIndex(line => line.startsWith('- '));
  if (listStart !== -1 && lines.slice(listStart).every(line => line.startsWith('- '))) return <React.Fragment key={index}>{listStart > 0 && <p>{inline(lines.slice(0, listStart).join('\n'))}</p>}<ul>{lines.slice(listStart).map((line, i) => <li key={i}>{inline(line.slice(2))}</li>)}</ul></React.Fragment>;
  return <p key={index}>{inline(block)}</p>;
}

function ArticleBody({ article, mobileAds = [] }) {
  const blocks = article.content.split(/\n\s*\n/);
  const nodes = [];
  // Place the compact mobile ad after the first complete section, before the next heading.
  const sectionHeadings = blocks.flatMap((block, index) => /^## /.test(block.trim()) ? [index] : []);
  const adBoundary = sectionHeadings[1] ?? blocks.length;
  blocks.forEach((block, index) => {
    if (index === adBoundary && mobileAds[0]) {
      nodes.push(<SidebarAd key="mobile-ad-0" campaign={mobileAds[0]} className="sidebar-ad-mobile" />);
    }
    nodes.push(renderBlock(block, index, article));
  });
  if (adBoundary === blocks.length && mobileAds[0]) {
    nodes.push(<SidebarAd key="mobile-ad-0" campaign={mobileAds[0]} className="sidebar-ad-mobile" />);
  }
  return <div className="article-body">{nodes}</div>;
}

function NewsGridWithAds({ items, pathname }) {
  const adCount = nativeAdCountFor(items.length);
  const ads = useSelectedCampaigns({ placement: 'native', count: adCount, pathname });
  const feed = interleaveNativeAds(items, ads);
  return <div className="news-grid">
    {feed.map(item => item.type === 'ad'
      ? <NativeAdCard key={`ad-slot-${item.slot}`} campaign={item.campaign} />
      : <NewsCard key={item.article.id} article={item.article} />)}
  </div>;
}

function ArticleLayout({ article, pathname }) {
  const sidebarAds = useSelectedCampaigns({ placement: 'sidebar', count: 1, pathname });
  const mobileAds = sidebarAds;
  return <div className="wrap article-layout">
    <article className="news-article">
      <nav className="news-breadcrumb" aria-label="מיקום באתר"><a href="/">בית לחמוס</a><span aria-hidden="true">/</span><a href="/blog">חמוס היום</a></nav>
      <span className="news-category">{article.category}</span>
      <h1>{article.title}</h1>
      <ArticleShare article={article} />
      <p className="news-deck">{article.excerpt}</p>
      <p className="news-meta">מערכת חמוס היום · <time dateTime={article.publishedAt}>{date(article.publishedAt)}</time> · {article.readingTime} דקות קריאה</p>
      <CoverImage article={article} className="article-cover" />
      <ArticleBody article={article} mobileAds={mobileAds} />
      <ArticleSupport />
    </article>
    <aside className="article-sidebar" aria-label="פרסומות">
      {sidebarAds.length
        ? sidebarAds.map(campaign => <SidebarAd key={campaign.id} campaign={campaign} />)
        : <div className="sidebar-ad sidebar-ad-placeholder" aria-hidden="true" />}
    </aside>
  </div>;
}

function ArticleSupport() {
  return <section className="article-support" aria-labelledby="support-title"><div className="support-heading"><span className="eyebrow">אהבתם את חמוס היום?</span><h2 id="support-title">לתרומות עבור בית לחמוס</h2><p>תמיכה אופציונלית בשון דוד, יוצר האתר הסאטירי, ובפיתוחו. התשלום אינו מיועד להצלת בעלי חיים.</p></div>
    <div className="support-options" aria-label="בחירת סכום תמיכה">{[25, 50, 500, 1000].map(amount => <button key={amount} type="button" data-amount={amount} aria-label={`תמיכה בסך ${amount} שקלים`}>₪{amount.toLocaleString('he-IL')}</button>)}</div>
    <p className="support-caption">תמיכה חד־פעמית באמצעות PayPal · גילוי ואישור לפני המעבר לתשלום</p><a className="support-terms" data-footer="money" href="#where-money-goes">תנאי תמיכה והחזרים</a>
  </section>;
}

export default function BlogPage({ pathname, menuOpen, menuRef }) {
  const slug = pathname.replace(/\/$/, '').split('/')[2];
  const article = articles.find(item => pathname.replace(/\/$/, '') === `/blog/${item.slug}`);
  const lead = articles[0];
  return <><a className="skip" href="#main">דילוג לתוכן</a><SiteHeader {...{menuOpen, menuRef}} /><main id="main">
    {slug === 'horoscope' ? <Horoscope /> : !slug ? <div className="wrap news-index"><div className="news-masthead"><span className="eyebrow green">החדשות של בית לחמוס</span><h1>חמוס היום</h1><p>כל החדשות שחשוב לחמוס לדעת. וגם אלו שלא.</p></div><p className="news-disclosure" id="satire-disclosure">{disclosure}</p>
      <a className="news-lead" href={`/blog/${lead.slug}`}><CoverImage article={lead} /><div><span className="news-category">הכתבה המובילה / {lead.category}</span><h2>{lead.title}</h2><p>{lead.excerpt}</p><span className="news-read">לכתבה המלאה ←</span></div></a>
      <HoroscopeFeature /><h2 className="news-all">כל החדשות</h2><NewsGridWithAds items={articles} pathname={pathname} />
    </div> : article ? <><ArticleLayout article={article} pathname={pathname} />
      <section className="wrap news-related" aria-labelledby="related-title"><h2 id="related-title">עוד מעולם החמוסים</h2><div className="news-grid">{articles.filter(item => item.id !== article.id).slice(0, 3).map(item => <NewsCard key={item.id} article={item} />)}</div><a className="news-back" href="/blog">לכל החדשות מעולם החמוסים ←</a></section>
    </> : <section className="wrap"><h1>הכתבה לא נמצאה</h1><a className="button" href="/blog">בחזרה לחמוס היום</a></section>}
  </main><SiteFooter /></>;
}
