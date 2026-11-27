const STORAGE_PREFIX = 'beit-lahamus:quiz:';

function storageKey(quizId) {
  return `${STORAGE_PREFIX}${quizId}`;
}

function canUseStorage() {
  try {
    const key = '__quiz_storage_probe__';
    window.localStorage.setItem(key, '1');
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function createEmptyProgress(quiz) {
  return {
    quizId: quiz.id,
    contentVersion: quiz.contentVersion,
    currentQuestionIndex: 0,
    selectedAnswerIds: {},
    completed: false,
    resultId: null,
    updatedAt: Date.now(),
  };
}

export function loadProgress(quiz) {
  if (typeof window === 'undefined' || !canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(storageKey(quiz.id));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.quizId !== quiz.id) return null;
    if (parsed.contentVersion !== quiz.contentVersion) {
      clearProgress(quiz.id);
      return null;
    }
    if (typeof parsed.currentQuestionIndex !== 'number') return null;
    if (!parsed.selectedAnswerIds || typeof parsed.selectedAnswerIds !== 'object') return null;
    return {
      quizId: parsed.quizId,
      contentVersion: parsed.contentVersion,
      currentQuestionIndex: Math.max(0, Math.min(parsed.currentQuestionIndex, quiz.questions.length - 1)),
      selectedAnswerIds: sanitizeSelectedAnswers(quiz, parsed.selectedAnswerIds),
      completed: Boolean(parsed.completed),
      resultId: typeof parsed.resultId === 'string' ? parsed.resultId : null,
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch {
    clearProgress(quiz.id);
    return null;
  }
}

function sanitizeSelectedAnswers(quiz, selected) {
  const valid = {};
  const answerIds = new Set(quiz.questions.flatMap((q) => q.answers.map((a) => a.id)));
  for (const question of quiz.questions) {
    const answerId = selected[question.id];
    if (typeof answerId === 'string' && answerIds.has(answerId)) {
      const belongs = question.answers.some((answer) => answer.id === answerId);
      if (belongs) valid[question.id] = answerId;
    }
  }
  return valid;
}

export function saveProgress(quiz, progress) {
  if (typeof window === 'undefined' || !canUseStorage()) return false;
  try {
    const payload = {
      ...progress,
      quizId: quiz.id,
      contentVersion: quiz.contentVersion,
      selectedAnswerIds: sanitizeSelectedAnswers(quiz, progress.selectedAnswerIds || {}),
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(storageKey(quiz.id), JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(quizId) {
  if (typeof window === 'undefined' || !canUseStorage()) return;
  try {
    window.localStorage.removeItem(storageKey(quizId));
  } catch {
    // Ignore storage failures; quiz remains usable without persistence.
  }
}

export function hasIncompleteProgress(progress, quiz) {
  if (!progress || progress.completed) return false;
  const answered = Object.keys(progress.selectedAnswerIds || {}).length;
  return answered > 0 || progress.currentQuestionIndex > 0;
}
