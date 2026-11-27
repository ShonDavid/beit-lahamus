import articles from './articles.json' with { type: 'json' };
import { getCampaignByRoute, getAdvertiser } from './adSelection.js';
import { getQuizBySlug, getPersonalityBySlug } from './quizzes/registry.js';

export function blogMetadata(pathname) {
  const normalized = pathname.replace(/\/$/, '') || '/';
  if (normalized === '/quizzes' || normalized.startsWith('/quizzes/')) {
    const parts = normalized.split('/').filter(Boolean);
    if (parts.length === 1) {
      return {
        title: 'שאלוני אישיות | בית לחמוס',
        description: 'באמצעות סדרת שאלוני האישיות של בית לחמוס, תוכלו לבחון את עצמכם במגוון תחומי חיים ולהבין אילו תהליכים אישיים עוד נדרשים לפני שקילת גידול חמוס.',
        path: '/quizzes',
        image: '/assets/quizzes/relationship-cover.jpg',
        imageAlt: 'זוג יושב יחד בסלון חם ומעוצב',
        type: 'website',
        imageWidth: 1536,
        imageHeight: 1024,
      };
    }
    const quiz = getQuizBySlug(parts[1]);
    if (!quiz) {
      return {
        title: 'השאלון לא נמצא | בית לחמוס',
        description: 'השאלון שחיפשתם אינו זמין כרגע.',
        path: normalized,
        image: '/assets/quizzes/relationship-cover.jpg',
        imageAlt: 'שאלוני אישיות בבית לחמוס',
        type: 'website',
        imageWidth: 1536,
        imageHeight: 1024,
      };
    }
    if (parts[2] === 'results' && parts[3]) {
      const personality = getPersonalityBySlug(quiz, parts[3]);
      if (!personality) {
        return {
          title: 'התוצאה לא נמצאה | בית לחמוס',
          description: 'עמוד התוצאה שחיפשתם אינו זמין.',
          path: normalized,
          image: quiz.coverImage,
          imageAlt: quiz.coverAlt,
          type: 'website',
          imageWidth: quiz.coverWidth,
          imageHeight: quiz.coverHeight,
        };
      }
      return {
        title: `${personality.title} | ${quiz.title} | בית לחמוס`,
        description: personality.summary,
        path: `${quiz.resultPathPrefix}/${personality.slug}`,
        image: personality.image,
        imageAlt: personality.imageAlt,
        type: 'website',
        imageWidth: 1536,
        imageHeight: 1024,
      };
    }
    return {
      title: `${quiz.title} | בית לחמוס`,
      description: quiz.shortDescription,
      path: `/quizzes/${quiz.slug}`,
      image: quiz.coverImage,
      imageAlt: quiz.coverAlt,
      type: 'website',
      imageWidth: quiz.coverWidth || 1536,
      imageHeight: quiz.coverHeight || 1024,
    };
  }
  if (normalized.startsWith('/ads/')) {
    const parts = normalized.split('/').filter(Boolean);
    const campaign = parts.length >= 3 ? getCampaignByRoute(parts[1], parts[2]) : null;
    const advertiser = campaign ? getAdvertiser(campaign.advertiserId) : null;
    if (!campaign || !advertiser) {
      return {
        title: 'הקמפיין לא נמצא | בית לחמוס',
        description: 'הפרסומת שחיפשתם אינה זמינה.',
        path: normalized, image: articles[0].coverImage, imageAlt: articles[0].coverAlt,
        type: 'website', imageWidth: 1536, imageHeight: 1024,
      };
    }
    return {
      title: `${campaign.campaignName} · ${advertiser.name} | בית לחמוס`,
      description: campaign.description,
      path: `/ads/${campaign.advertiserId}/${campaign.slug}`,
      image: campaign.landscapeImage,
      imageAlt: campaign.landscapeAlt,
      type: 'website',
      imageWidth: 1536,
      imageHeight: 1024,
    };
  }
  if (pathname !== '/blog' && !pathname.startsWith('/blog/')) return null;
  const article = articles.find(item => pathname.replace(/\/$/, '') === `/blog/${item.slug}`);
  const index = pathname.replace(/\/$/, '') === '/blog';
  if (pathname.replace(/\/$/, '') === '/blog/horoscope') return {
    title: 'הורוסקופ החמוסים | בית לחמוס',
    description: 'הורוסקופ החמוסים לאוקטובר 2026: אהבה, קריירה, כסף וקולרים. בחרו מזל וגלו את התחזית של מאדאם חמוסטרה.',
    path: '/blog/horoscope', image: '/assets/blog-zodiac.jpg',
    imageAlt: 'מאדאם חמוסטרה עם כדור בדולח', type: 'website', imageWidth: 1536, imageHeight: 1024,
  };
  return {
    title: `${article ? article.title : index ? 'חמוס היום' : 'הכתבה לא נמצאה'} | בית לחמוס`,
    description: article?.excerpt || 'כל החדשות שחשוב לחמוס לדעת. וגם אלו שלא.',
    path: article ? `/blog/${article.slug}` : pathname.replace(/\/$/, ''),
    image: article?.coverImage || articles[0].coverImage,
    imageAlt: article?.coverAlt || articles[0].coverAlt,
    imageWidth: article?.coverWidth || articles[0].coverWidth || 1536,
    imageHeight: article?.coverHeight || articles[0].coverHeight || 1024,
    type: article ? 'article' : 'website',
    publishedAt: article?.publishedAt,
  };
}

export function updateBlogMetadata(pathname) {
  const data = blogMetadata(pathname);
  if (!data) return;
  const canonical = document.querySelector('link[rel="canonical"]');
  const origin = new URL(canonical?.href || window.location.origin).origin;
  document.title = data.title;
  if (canonical) canonical.href = origin + data.path;
  const values = {
    description: data.description, 'og:title': data.title, 'og:description': data.description,
    'og:url': origin + data.path, 'og:type': data.type, 'og:image': origin + data.image,
    'og:image:secure_url': origin + data.image, 'og:image:alt': data.imageAlt,
    'og:image:width': String(data.imageWidth || 1536), 'og:image:height': String(data.imageHeight || 1024),
    'twitter:title': data.title, 'twitter:description': data.description,
    'twitter:image': origin + data.image, 'twitter:image:alt': data.imageAlt,
  };
  if (data.publishedAt) values['article:published_time'] = data.publishedAt;
  for (const [key, value] of Object.entries(values)) {
    const attribute = key.startsWith('og:') || key.startsWith('article:') ? 'property' : 'name';
    let meta = document.querySelector(`meta[${attribute}="${key}"]`);
    if (!meta) { meta = document.createElement('meta'); meta.setAttribute(attribute, key); document.head.appendChild(meta); }
    meta.content = value;
  }
}
