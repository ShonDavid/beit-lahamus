import { getQuizPrimaryDimensions } from './dimensions.js';
import { buildAnswerIndex } from './scoring.js';

/**
 * Deterministically select 3–5 analysis fragments from selected answers.
 * Prefer fragments that reinforce dominant personality dimensions and diversify questions.
 */
export function selectAnalysisFragments(quiz, selectedAnswerIds, personality, normalizedScores) {
  const answerIndex = buildAnswerIndex(quiz);
  const selected = selectedAnswerIds
    .map((id) => answerIndex.get(id))
    .filter(Boolean);
  const primary = getQuizPrimaryDimensions(quiz);

  const dominant = [...primary]
    .sort((a, b) => (normalizedScores[b] || 0) - (normalizedScores[a] || 0) || a.localeCompare(b))
    .slice(0, 3);

  const ranked = selected.map(({ answer, question }, order) => {
    const weights = answer.weights || {};
    let relevance = 0;
    for (const dimension of dominant) {
      relevance += (Number(weights[dimension]) || 0) * (4 - dominant.indexOf(dimension));
    }
    const peaks = Object.entries(personality.targetScores || {})
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 2)
      .map(([id]) => id);
    for (const dimension of peaks) {
      relevance += (Number(weights[dimension]) || 0) * 1.5;
    }
    const tieBreak = question.order * 10 + order;
    return { answer, question, relevance, tieBreak };
  });

  ranked.sort((a, b) => b.relevance - a.relevance || a.tieBreak - b.tieBreak);

  const chosen = [];
  const usedQuestions = new Set();
  for (const item of ranked) {
    if (chosen.length >= 5) break;
    if (usedQuestions.has(item.question.id) && chosen.length >= 3) continue;
    if (usedQuestions.has(item.question.id)) continue;
    chosen.push(item);
    usedQuestions.add(item.question.id);
  }

  if (chosen.length < 3) {
    for (const item of ranked) {
      if (chosen.length >= 3) break;
      if (chosen.some((c) => c.answer.id === item.answer.id)) continue;
      chosen.push(item);
    }
  }

  const limit = ranked.length >= 4 ? Math.min(5, Math.max(3, chosen.length >= 4 ? 4 : 3)) : Math.min(3, chosen.length);
  const fragments = chosen.slice(0, limit).map((item) => ({
    answerId: item.answer.id,
    questionId: item.question.id,
    text: item.answer.analysis,
  }));

  return {
    fragments,
    narrative: composeNarrative(fragments.map((f) => f.text)),
  };
}

function composeNarrative(texts) {
  if (texts.length === 0) return '';
  if (texts.length === 1) return texts[0];
  const connectors = [
    'בהמשך לכך, ',
    'במקביל, ',
    'ניכר גם כי ',
    'לבסוף, ',
  ];
  return texts.map((text, index) => {
    if (index === 0) return text;
    const connector = connectors[(index - 1) % connectors.length];
    const body = text.charAt(0).toLocaleLowerCase('he') + text.slice(1);
    return connector + body;
  }).join(' ');
}

/** Optional supplementary metric note for relationship quiz lava-lamp answers. */
export function lavaLampInterpretation(score, selectedAnswerId, quiz) {
  const answer = quiz.questions
    .find((q) => q.id === 'rp-q2')
    ?.answers.find((a) => a.id === selectedAnswerId);

  if (answer?.lavaLampNote) return answer.lavaLampNote;

  if (score >= 75) {
    return 'רמת התלות במנורת לבה גבוהה במיוחד. מדובר בתנאי סף זוגי שיש לקחת בחשבון בתכנון חופשות.';
  }
  if (score >= 45) {
    return 'קיימת רגישות מתונה לנוכחותה של מנורת לבה, מבלי שהיא בהכרח מכתיבה את סדר היום הזוגי.';
  }
  return 'התלות במנורת לבה נמוכה יחסית. החופשה הזוגית עשויה להתנהל גם בתנאי תאורה סטנדרטיים.';
}

function selectedAnswerForQuestion(quiz, questionId, selectedAnswerIds) {
  return quiz.questions
    .find((q) => q.id === questionId)
    ?.answers
    .find((a) => selectedAnswerIds.includes(a.id));
}

export function supplementaryInterpretation(quiz, dimension, score, selectedAnswerIds) {
  if (dimension === 'lavaLamp') {
    const answer = selectedAnswerForQuestion(quiz, 'rp-q2', selectedAnswerIds);
    return lavaLampInterpretation(score, answer?.id, quiz);
  }

  if (dimension === 'pigeonApplause') {
    const answer = selectedAnswerForQuestion(quiz, 'hh-q2', selectedAnswerIds);
    if (answer?.supplementaryNote) return answer.supplementaryNote;
    if (score >= 75) {
      return 'רמת הנכונות למחוא כפיים ליונים גבוהה במיוחד. הביטחון העצמי של עופות מקומיים נתפס אצלכם כנושא הראוי להשקעת זמן בלוח השנה.';
    }
    if (score >= 45) {
      return 'קיימת נכונות מתונה לתמוך בביטחון העצמי של יונים, לצד שמירה על גבולות סבירים של מעורבות שכונתית.';
    }
    return 'הנכונות למחוא כפיים ליונים נמוכה יחסית. תמיכה רגשית בעופות עשויה להידחות עד לקבלת נתונים נוספים.';
  }

  return null;
}

/** Build the note shown under the first supplementary meter. */
export function primarySupplementaryNote(quiz, normalizedScores, selectedAnswerIds) {
  const dimension = quiz?.supplementaryDimensions?.[0];
  if (!dimension) return '';
  return supplementaryInterpretation(quiz, dimension, normalizedScores[dimension], selectedAnswerIds) || '';
}
