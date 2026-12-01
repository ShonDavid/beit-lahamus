import {
  ALL_DIMENSIONS,
  PRIMARY_DIMENSIONS,
  emptyScoreVector,
  getQuizAllDimensions,
  getQuizPrimaryDimensions,
} from './dimensions.js';

export { ALL_DIMENSIONS, PRIMARY_DIMENSIONS };

function appliedWeight(question, dimension, raw, primaryDimensions) {
  const value = Number(raw) || 0;
  if (question.scoringRole === 'partnerPerception' && primaryDimensions.includes(dimension)) {
    return value * 0.35;
  }
  return value;
}

/**
 * Sum raw dimension weights for the selected answers.
 * Partner-perception questions contribute lightly to primary dimensions.
 */
export function accumulateRawScores(quiz, selectedAnswerIds) {
  const dimensions = getQuizAllDimensions(quiz);
  const primary = getQuizPrimaryDimensions(quiz);
  const totals = emptyScoreVector(dimensions);
  const answerIndex = buildAnswerIndex(quiz);

  for (const answerId of selectedAnswerIds) {
    const entry = answerIndex.get(answerId);
    if (!entry) continue;
    const { answer, question } = entry;
    for (const [dimension, raw] of Object.entries(answer.weights || {})) {
      if (!(dimension in totals)) continue;
      totals[dimension] += appliedWeight(question, dimension, raw, primary);
    }
  }
  return totals;
}

export function computeDimensionBounds(quiz) {
  const dimensions = getQuizAllDimensions(quiz);
  const primary = getQuizPrimaryDimensions(quiz);
  const mins = emptyScoreVector(dimensions);
  const maxs = emptyScoreVector(dimensions);

  for (const question of quiz.questions) {
    const dimMins = emptyScoreVector(dimensions);
    const dimMaxs = emptyScoreVector(dimensions);
    for (const dimension of dimensions) {
      dimMins[dimension] = Infinity;
      dimMaxs[dimension] = -Infinity;
    }
    for (const answer of question.answers) {
      for (const dimension of dimensions) {
        const applied = appliedWeight(question, dimension, answer.weights?.[dimension] || 0, primary);
        dimMins[dimension] = Math.min(dimMins[dimension], applied);
        dimMaxs[dimension] = Math.max(dimMaxs[dimension], applied);
      }
    }
    for (const dimension of dimensions) {
      if (dimMins[dimension] === Infinity) {
        dimMins[dimension] = 0;
        dimMaxs[dimension] = 0;
      }
      mins[dimension] += dimMins[dimension];
      maxs[dimension] += dimMaxs[dimension];
    }
  }
  return { mins, maxs };
}

export function normalizeScores(rawScores, bounds, quiz = null) {
  const dimensions = quiz ? getQuizAllDimensions(quiz) : Object.keys(bounds.mins);
  const normalized = emptyScoreVector(dimensions);
  for (const dimension of dimensions) {
    const min = bounds.mins[dimension];
    const max = bounds.maxs[dimension];
    const raw = rawScores[dimension] || 0;
    if (max <= min) {
      normalized[dimension] = 50;
    } else {
      const ratio = (raw - min) / (max - min);
      normalized[dimension] = Math.round(Math.min(100, Math.max(0, ratio * 100)));
    }
  }
  return normalized;
}

/**
 * Weighted Euclidean distance between participant scores and a personality target vector.
 * Lower is better. Only primary dimensions participate in classification.
 */
export function distanceToProfile(normalizedScores, targetVector, primaryDimensions, dimensionWeights = null) {
  let sum = 0;
  for (const dimension of primaryDimensions) {
    const weight = dimensionWeights?.[dimension] ?? 1;
    const delta = (normalizedScores[dimension] ?? 0) - (targetVector[dimension] ?? 50);
    sum += weight * delta * delta;
  }
  return Math.sqrt(sum);
}

/**
 * Deterministic classification: closest target vector wins.
 * Ties resolve by personality list order (stable IDs in quiz.personalities).
 */
export function classifyPersonality(quiz, normalizedScores) {
  const primary = getQuizPrimaryDimensions(quiz);
  let best = null;
  let bestDistance = Infinity;
  for (const personality of quiz.personalities) {
    const distance = distanceToProfile(
      normalizedScores,
      personality.targetScores,
      primary,
      quiz.classificationWeights,
    );
    if (distance < bestDistance - 1e-9) {
      bestDistance = distance;
      best = personality;
    }
  }
  return { personality: best, distance: bestDistance };
}

export function allQuestionsAnswered(quiz, selectedAnswerIds = {}) {
  return quiz.questions.every((question) => (
    question.answers.some((answer) => answer.id === selectedAnswerIds[question.id])
  ));
}

/**
 * Final-question quizzes record every answer and classify from one mapped answer.
 * Weighted quizzes keep the dimension path below.
 */
function scoreByFinalQuestion(quiz, selectedAnswerIds) {
  const strategy = quiz.resultStrategy;
  const question = quiz.questions.find((item) => item.id === strategy.questionId);
  const decisiveAnswerId = question
    ? selectedAnswerIds.find((id) => question.answers.some((answer) => answer.id === id)) || null
    : null;
  const personalityId = decisiveAnswerId ? strategy.answerToPersonality?.[decisiveAnswerId] : null;
  const personality = quiz.personalities.find((item) => item.id === personalityId) || null;
  return {
    rawScores: {},
    normalizedScores: {},
    personality,
    distance: 0,
    selectedAnswerIds: [...selectedAnswerIds],
    decisiveAnswerId,
  };
}

export function scoreQuiz(quiz, selectedAnswerIds) {
  if (quiz.resultStrategy?.type === 'finalQuestion') {
    return scoreByFinalQuestion(quiz, selectedAnswerIds);
  }
  const bounds = computeDimensionBounds(quiz);
  const rawScores = accumulateRawScores(quiz, selectedAnswerIds);
  const normalizedScores = normalizeScores(rawScores, bounds, quiz);
  const { personality, distance } = classifyPersonality(quiz, normalizedScores);
  return {
    rawScores,
    normalizedScores,
    personality,
    distance,
    selectedAnswerIds: [...selectedAnswerIds],
  };
}

export function buildAnswerIndex(quiz) {
  const map = new Map();
  for (const question of quiz.questions) {
    for (const answer of question.answers) {
      map.set(answer.id, { answer, question });
    }
  }
  return map;
}

export function getAnswerById(quiz, answerId) {
  return buildAnswerIndex(quiz).get(answerId)?.answer || null;
}

/** Exhaustive reachability helper for offline validation. */
export function enumeratePersonalityReachability(quiz) {
  const counts = Object.fromEntries(quiz.personalities.map((p) => [p.id, 0]));
  const questions = quiz.questions;
  const totals = questions.reduce((acc, q) => acc * q.answers.length, 1);
  const indices = new Array(questions.length).fill(0);

  for (let i = 0; i < totals; i++) {
    const selected = questions.map((q, qi) => q.answers[indices[qi]].id);
    const result = scoreQuiz(quiz, selected);
    counts[result.personality.id] += 1;

    for (let q = questions.length - 1; q >= 0; q--) {
      indices[q] += 1;
      if (indices[q] < questions[q].answers.length) break;
      indices[q] = 0;
    }
  }
  return { totals, counts };
}
