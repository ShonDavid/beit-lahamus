import { relationshipPersonalityQuiz } from './relationshipPersonality.js';
import { headOrHeartQuiz } from './headOrHeart.js';
import { innerSelfFerretsQuiz } from './innerSelfFerrets.js';

const quizzes = [relationshipPersonalityQuiz, headOrHeartQuiz, innerSelfFerretsQuiz];

export function listQuizzes() {
  return quizzes;
}

export function getQuizBySlug(slug) {
  return quizzes.find((quiz) => quiz.slug === slug) || null;
}

export function getQuizById(id) {
  return quizzes.find((quiz) => quiz.id === id) || null;
}

export function getPersonalityBySlug(quiz, resultSlug) {
  return quiz?.personalities.find((item) => item.slug === resultSlug) || null;
}

export function quizPrerenderPaths() {
  const paths = ['/quizzes'];
  for (const quiz of quizzes) {
    paths.push(`/quizzes/${quiz.slug}`);
    for (const personality of quiz.personalities) {
      paths.push(`${quiz.resultPathPrefix}/${personality.slug}`);
    }
  }
  return paths;
}

export function parseQuizPath(pathname) {
  const parts = pathname.replace(/\/$/, '').split('/').filter(Boolean);
  if (parts[0] !== 'quizzes') return { kind: 'none' };
  if (parts.length === 1) return { kind: 'index' };
  const quiz = getQuizBySlug(parts[1]);
  if (!quiz) return { kind: 'missing-quiz', slug: parts[1] };
  if (parts.length === 2) return { kind: 'quiz', quiz };
  if (parts[2] === 'results' && parts[3]) {
    const personality = getPersonalityBySlug(quiz, parts[3]);
    if (!personality) return { kind: 'missing-result', quiz, resultSlug: parts[3] };
    return { kind: 'public-result', quiz, personality };
  }
  return { kind: 'missing-quiz', slug: parts.slice(1).join('/') };
}
