/**
 * Anonymous quiz engagement hooks.
 * No analytics provider exists on the site yet; this keeps event names stable
 * without transmitting selected answers or personalized analysis.
 */
export function trackQuizEvent(name, payload = {}) {
  if (typeof window === 'undefined') return;
  const safe = {
    quizId: payload.quizId,
    questionId: payload.questionId,
    resultId: payload.resultId,
    method: payload.method,
  };
  window.dispatchEvent(new CustomEvent('beit-lahamus:quiz', { detail: { name, ...safe } }));
}
