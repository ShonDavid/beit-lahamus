import { getAnswerById } from './scoring.js';

export function buildShareMessage(quiz, personality, selectedAnswerIds = []) {
  if (personality.shareMessage) return personality.shareMessage;
  if (quiz.shareMessageTemplate) {
    return quiz.shareMessageTemplate.replaceAll('{title}', personality.title);
  }

  const hints = selectedAnswerIds
    .map((id) => getAnswerById(quiz, id))
    .filter((answer) => answer?.shareHint)
    .slice(0, 2)
    .map((answer) => answer.shareHint);

  let detail = '';
  if (hints.length === 1) {
    detail = ` מסתבר ש${hints[0]} מלמדת הרבה על הזוגיות שלי.`;
  } else if (hints.length >= 2) {
    detail = ` מסתבר ש${hints[0]}, וגם ${hints[1]}, מלמדות הרבה על הזוגיות שלי.`;
  }

  return `${personality.shareTitle || `אובחנתי בתור ${personality.title}`}.${detail} איזה טיפוס אתם?`;
}

export function publicResultUrl(quiz, personality, origin = typeof window !== 'undefined' ? window.location.origin : 'https://beit-lahamus.com') {
  return new URL(`${quiz.resultPathPrefix}/${personality.slug}`, origin).href;
}

export function quizUrl(quiz, origin = typeof window !== 'undefined' ? window.location.origin : 'https://beit-lahamus.com') {
  return new URL(`/quizzes/${quiz.slug}`, origin).href;
}

export function whatsappShareUrl(text, url) {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
}

export async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return true;
  }
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
}

export async function nativeShare({ title, text, url }) {
  if (!navigator.share) return { supported: false };
  try {
    await navigator.share({ title, text, url });
    return { supported: true, shared: true };
  } catch (error) {
    if (error?.name === 'AbortError') return { supported: true, shared: false, aborted: true };
    return { supported: true, shared: false, error };
  }
}
