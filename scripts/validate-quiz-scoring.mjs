/**
 * Offline exhaustive scoring validation across all 4^10 answer combinations.
 * Not part of the default test suite — run manually or via npm run test:quiz-scoring.
 */
import { relationshipPersonalityQuiz } from '../src/quizzes/relationshipPersonality.js';
import { headOrHeartQuiz } from '../src/quizzes/headOrHeart.js';
import { innerSelfFerretsQuiz } from '../src/quizzes/innerSelfFerrets.js';
import { enumeratePersonalityReachability, scoreQuiz } from '../src/quizzes/scoring.js';
import { verifyFinalQuestionStrategy } from './verify-final-question.mjs';
import { getQuizAllDimensions } from '../src/quizzes/dimensions.js';

function validateQuiz(quiz, { lavaCheck = false } = {}) {
  console.log(`\n=== ${quiz.id} ===`);
  console.log('Enumerating 1,048,576 combinations...');
  const started = Date.now();
  const { totals, counts } = enumeratePersonalityReachability(quiz);
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);

  const unreachable = Object.entries(counts).filter(([, count]) => count === 0).map(([id]) => id);
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);

  console.log(`Totals: ${totals}`);
  console.log(`Elapsed: ${elapsed}s`);
  console.log('Distribution:');
  for (const [id, count] of sorted) {
    const pct = ((count / totals) * 100).toFixed(2);
    console.log(`  ${id}: ${count} (${pct}%)`);
  }

  if (unreachable.length) {
    console.error('Unreachable personalities:', unreachable.join(', '));
    process.exit(1);
  }

  const firstAnswers = quiz.questions.map((q) => q.answers[0].id);
  const lastAnswers = quiz.questions.map((q) => q.answers[3].id);
  for (const selected of [firstAnswers, lastAnswers]) {
    const result = scoreQuiz(quiz, selected);
    for (const dimension of getQuizAllDimensions(quiz)) {
      const value = result.normalizedScores[dimension];
      if (value < 0 || value > 100) {
        console.error(`Invalid score for ${dimension}: ${value}`);
        process.exit(1);
      }
    }
  }

  if (lavaCheck) {
    const base = quiz.questions.map((q, index) => (index === 1 ? q.answers[0].id : q.answers[2].id));
    const alt = quiz.questions.map((q, index) => (index === 1 ? q.answers[2].id : q.answers[2].id));
    const baseResult = scoreQuiz(quiz, base);
    const altResult = scoreQuiz(quiz, alt);
    if (baseResult.normalizedScores.lavaLamp === altResult.normalizedScores.lavaLamp) {
      console.error('Lava lamp metric did not change when Q2 answer changed.');
      process.exit(1);
    }
  }

  const dominantShare = sorted[0][1] / totals;
  if (dominantShare > 0.45) {
    console.warn(`Warning: dominant personality ${sorted[0][0]} covers ${(dominantShare * 100).toFixed(1)}%`);
  }

  console.log(`Validation passed for ${quiz.id}.`);
  return { counts, totals, sorted };
}

validateQuiz(relationshipPersonalityQuiz, { lavaCheck: true });
validateQuiz(headOrHeartQuiz);

const finalQuestion = verifyFinalQuestionStrategy(innerSelfFerretsQuiz);
console.log(`\n=== ${innerSelfFerretsQuiz.id} ===`);
console.log(`Final-question combinations: ${finalQuestion.totals}`);
console.log('Distribution:', finalQuestion.counts);
console.log(`Validation passed for ${innerSelfFerretsQuiz.id}.`);

console.log('\nAll quiz scoring validations passed.');
