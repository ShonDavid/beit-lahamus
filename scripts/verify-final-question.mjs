import assert from 'node:assert/strict';
import { scoreQuiz } from '../src/quizzes/scoring.js';

/**
 * Proves a final-question quiz records every answer, ignores questions 1–9,
 * and maps each final answer to exactly one personality.
 */
export function verifyFinalQuestionStrategy(quiz) {
  const strategy = quiz.resultStrategy;
  assert.equal(strategy?.type, 'finalQuestion');
  assert.equal(quiz.questions.at(-1)?.id, strategy.questionId);
  assert.equal(quiz.questions.at(-1)?.order, quiz.questions.length);

  const decisive = quiz.questions.at(-1);
  const leading = quiz.questions.slice(0, -1);
  assert.equal(leading.length > 0, true);
  const expectedByAnswer = strategy.answerToPersonality;
  assert.deepEqual(
    Object.keys(expectedByAnswer).sort(),
    decisive.answers.map((answer) => answer.id).sort(),
  );

  const totals = leading.reduce((count, question) => count * question.answers.length, 1);
  const indices = new Array(leading.length).fill(0);
  const counts = Object.fromEntries(quiz.personalities.map((personality) => [personality.id, 0]));

  for (let combo = 0; combo < totals; combo += 1) {
    const leadingIds = leading.map((question, index) => question.answers[indices[index]].id);
    for (const answer of decisive.answers) {
      const selected = [...leadingIds, answer.id];
      const result = scoreQuiz(quiz, selected);
      const expected = expectedByAnswer[answer.id];
      assert.equal(result.personality?.id, expected, `${answer.id} with leading combo ${combo}`);
      assert.deepEqual(result.selectedAnswerIds, selected);
      counts[expected] += 1;

      if (combo === 0) {
        const shuffled = [answer.id, ...leadingIds];
        assert.equal(scoreQuiz(quiz, shuffled).personality.id, expected);
      }
    }

    for (let index = leading.length - 1; index >= 0; index -= 1) {
      indices[index] += 1;
      if (indices[index] < leading[index].answers.length) break;
      indices[index] = 0;
    }
  }

  for (const personality of quiz.personalities) {
    assert.equal(counts[personality.id] > 0, true, personality.id);
  }
  const unique = new Set(Object.values(expectedByAnswer));
  assert.equal(unique.size, decisive.answers.length);
  return { totals: totals * decisive.answers.length, counts };
}
