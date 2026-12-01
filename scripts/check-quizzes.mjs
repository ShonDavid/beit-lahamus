import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { relationshipPersonalityQuiz } from '../src/quizzes/relationshipPersonality.js';
import { headOrHeartQuiz } from '../src/quizzes/headOrHeart.js';
import { innerSelfFerretsQuiz } from '../src/quizzes/innerSelfFerrets.js';
import { listQuizzes, parseQuizPath, quizPrerenderPaths } from '../src/quizzes/registry.js';
import { scoreQuiz, allQuestionsAnswered, buildAnswerIndex, accumulateRawScores, computeDimensionBounds, normalizeScores } from '../src/quizzes/scoring.js';
import { selectAnalysisFragments } from '../src/quizzes/analysis.js';
import { processingSchedule, sequentialFrameIndex } from '../src/quizzes/processing.js';
import { clearProgress, createEmptyProgress, loadProgress, saveProgress } from '../src/quizzes/persistence.js';
import { verifyFinalQuestionStrategy } from './verify-final-question.mjs';
import { buildShareMessage, publicResultUrl, whatsappShareUrl, quizUrl } from '../src/quizzes/share.js';
import {
  PRIMARY_DIMENSIONS,
  ALL_DIMENSIONS,
  getQuizPrimaryDimensions,
  getQuizAllDimensions,
} from '../src/quizzes/dimensions.js';
import { blogMetadata } from '../src/blogMetadata.js';

const quizzes = listQuizzes();
assert.equal(quizzes.length, 3);
assert.ok(quizzes.some((quiz) => quiz.id === 'relationship-personality'));
assert.ok(quizzes.some((quiz) => quiz.id === 'head-or-heart'));
assert.ok(quizzes.some((quiz) => quiz.id === 'inner-self-ferrets'));

function assertQuizShape(quiz, { requireLava = false } = {}) {
  assert.equal(quiz.questions.length, 10);
  assert.equal(quiz.personalities.length, 10);
  const answerIndex = buildAnswerIndex(quiz);
  assert.equal(answerIndex.size, 40);

  for (const question of quiz.questions) {
    assert.equal(question.answers.length, 4);
    for (const answer of question.answers) {
      assert.ok(answer.id && !/[\u0590-\u05FF]/.test(answer.id), `stable id required: ${answer.id}`);
      assert.ok(answer.analysis && answer.analysis.length > 20, `analysis missing: ${answer.id}`);
      assert.ok(answer.weights && typeof answer.weights === 'object');
    }
  }

  const primary = getQuizPrimaryDimensions(quiz);
  for (const personality of quiz.personalities) {
    assert.ok(personality.id && personality.slug && personality.title);
    assert.equal(personality.strengths.length, 3);
    assert.equal(personality.challenges.length, 2);
    assert.ok(personality.quote && personality.recommendation);
    assert.ok(personality.paragraphs.length >= 2);
    for (const dimension of primary) {
      assert.ok(typeof personality.targetScores[dimension] === 'number', `${personality.id}.${dimension}`);
    }
  }

  const sample = quiz.questions.map((q) => q.answers[1].id);
  const first = scoreQuiz(quiz, sample);
  const second = scoreQuiz(quiz, sample);
  assert.equal(first.personality.id, second.personality.id);
  assert.deepEqual(first.normalizedScores, second.normalizedScores);

  const bounds = computeDimensionBounds(quiz);
  const raw = accumulateRawScores(quiz, sample);
  const normalized = normalizeScores(raw, bounds, quiz);
  for (const dimension of getQuizAllDimensions(quiz)) {
    assert.ok(normalized[dimension] >= 0 && normalized[dimension] <= 100);
  }

  const analysis = selectAnalysisFragments(quiz, sample, first.personality, first.normalizedScores);
  assert.ok(analysis.fragments.length >= 3 && analysis.fragments.length <= 5);
  for (const fragment of analysis.fragments) {
    assert.ok(sample.includes(fragment.answerId));
  }

  const message = buildShareMessage(quiz, first.personality, sample);
  assert.ok(message.includes(first.personality.title) || message.includes('אובחנתי') || message.includes('יצא לי'));
  const publicUrl = publicResultUrl(quiz, first.personality, 'https://beit-lahamus.com');
  assert.equal(publicUrl, `https://beit-lahamus.com${quiz.resultPathPrefix}/${first.personality.slug}`);
  assert.match(whatsappShareUrl(message, publicUrl), /^https:\/\/wa\.me\/\?text=/);
  assert.equal(quizUrl(quiz, 'https://beit-lahamus.com'), `https://beit-lahamus.com/quizzes/${quiz.slug}`);

  if (requireLava) {
    for (const dimension of PRIMARY_DIMENSIONS) {
      assert.ok(ALL_DIMENSIONS.includes(dimension));
    }
  }
}

assertQuizShape(relationshipPersonalityQuiz, { requireLava: true });
assertQuizShape(headOrHeartQuiz);

const REVEAL = 'מתעלמים מתשע התשובות הראשונות';
const HUMMUS_IMAGE = '/assets/quizzes/isf-result-hummus.jpg';
const ferretQuiz = innerSelfFerretsQuiz;

assert.equal(ferretQuiz.questions.length, 10);
assert.equal(ferretQuiz.personalities.length, 4);
assert.equal(ferretQuiz.estimatedDuration, '3 דקות');
assert.equal(ferretQuiz.startLabel, 'גלו מה האני הפנימי שלכם חושב');
assert.equal(ferretQuiz.questions.at(-1).id, 'isf-q10');
assert.equal(ferretQuiz.questions.at(-1).order, 10);
assert.deepEqual(ferretQuiz.processingMessages, [
  'מנתחים את דפוסי החשיבה שלכם...',
  'משקללים מדדים קוגניטיביים...',
  'מצליבים נתונים עם מאגר המחקרים של בית לחמוס...',
  'מתעלמים מתשע התשובות הראשונות...',
  'מעבדים את התשובה האחרונה...',
]);

const schedule = processingSchedule(ferretQuiz);
assert.equal(schedule.mode, 'sequential');
assert.equal(schedule.durationMs, 4000);
assert.deepEqual(schedule.frames.map((frame) => frame.text), ferretQuiz.processingMessages);
assert.equal(schedule.frames[3].text, `${REVEAL}...`);
assert.equal(sequentialFrameIndex(schedule, 0), 0);
assert.equal(sequentialFrameIndex(schedule, 2400), 3);
assert.equal(sequentialFrameIndex(schedule, 3999), 4);
for (const frame of schedule.frames.slice(0, 3)) {
  assert.equal(frame.text.includes(REVEAL), false);
}
assert.equal(processingSchedule(relationshipPersonalityQuiz).mode, 'cycle');
assert.equal(processingSchedule(relationshipPersonalityQuiz).durationMs, 2600);

const beforeResultCopy = [
  ferretQuiz.title,
  ferretQuiz.shortDescription,
  ferretQuiz.startLabel,
  ...ferretQuiz.introduction,
  ...ferretQuiz.questions.flatMap((question) => [
    question.title,
    question.text,
    question.imageAlt,
    ...question.answers.map((answer) => answer.label),
  ]),
];
for (const text of beforeResultCopy) {
  assert.equal(text.includes(REVEAL), false, text);
}
for (const question of ferretQuiz.questions.slice(0, 9)) {
  for (const text of [question.title, question.text, question.imageAlt, ...question.answers.map((answer) => answer.label)]) {
    assert.equal(text.includes('חמוס'), false, text);
    assert.equal(text.includes('חומוס'), false, text);
  }
}
assert.equal(ferretQuiz.questions[9].text.includes('חמוסים'), true);
assert.equal(ferretQuiz.questions[9].answers[3].label, 'ברור! אני הכי אוהב חמוס עם פטריות בפיתה!!!');
assert.equal(ferretQuiz.questions[9].answers[3].label.includes('חומוס'), false);
assert.equal(ferretQuiz.questions[9].image.includes('hummus'), false);

for (const question of ferretQuiz.questions) {
  assert.equal(question.answers.length, 4);
  for (const answer of question.answers) {
    assert.equal(/[\u0590-\u05FF]/.test(answer.id), false);
  }
}

const hummusPersonality = ferretQuiz.personalities.find((item) => item.id === 'loves-hummus');
assert.equal(hummusPersonality.title, 'האני הפנימי שלכם אוהב חומוס');
assert.equal(hummusPersonality.title.includes('חמוס'), false);
assert.equal(hummusPersonality.conclusion, 'אתם אוהבים חומוס.');
assert.equal(hummusPersonality.image, HUMMUS_IMAGE);
assert.deepEqual(hummusPersonality.additionalMetrics, [{ label: 'רמת ההבנה של נושא השאלון', value: '0%' }]);
for (const personality of ferretQuiz.personalities) {
  if (personality.id !== 'loves-hummus') assert.equal(personality.image.includes('hummus'), false);
  assert.equal(personality.shareMessage.includes(REVEAL), false);
  assert.equal(personality.shareMessage.includes('בית לחמוס'), true);
}
assert.equal(ferretQuiz.coverImage.includes('hummus'), false);
for (const question of ferretQuiz.questions) assert.equal(question.image.includes('hummus'), false);
assert.equal(ferretQuiz.resultPresentation.methodologyNote.includes('מסקנת המחקר בעצמם'), true);
assert.equal(ferretQuiz.introduction.join(' ').includes('מסקנת המחקר בעצמם'), false);

const shareTexts = {
  'loves-ferrets': 'עברתי ניתוח אישיות מעמיק בבית לחמוס וגיליתי שאני אוהב חמוסים.',
  'dislikes-ferrets': 'לאחר מחקר פסיכולוגי מקיף, בית לחמוס קבע שאינני אוהב חמוסים.',
  'confused-visitor': 'בית לחמוס קבע שאני נמצא באתר כלשהו.',
  'loves-hummus': 'עברתי שאלון אישיות בבית לחמוס וגיליתי שאני אוהב חומוס עם פטריות בפיתה.',
};
for (const personality of ferretQuiz.personalities) {
  assert.equal(buildShareMessage(ferretQuiz, personality, []), shareTexts[personality.id]);
  const resultUrl = publicResultUrl(ferretQuiz, personality, 'https://beit-lahamus.com');
  assert.equal(resultUrl, `https://beit-lahamus.com${ferretQuiz.resultPathPrefix}/${personality.slug}`);
  assert.match(whatsappShareUrl(personality.shareMessage, resultUrl), /^https:\/\/wa\.me\/\?text=/);
}
assert.equal(quizUrl(ferretQuiz, 'https://beit-lahamus.com'), 'https://beit-lahamus.com/quizzes/inner-self-ferrets');

const leadingPartial = Object.fromEntries(ferretQuiz.questions.slice(0, 9).map((question) => [question.id, question.answers[0].id]));
assert.equal(allQuestionsAnswered(ferretQuiz, leadingPartial), false);
assert.equal(allQuestionsAnswered(ferretQuiz, {
  ...leadingPartial,
  'isf-q10': 'isf-q10-d',
}), true);

const strategyReport = verifyFinalQuestionStrategy(ferretQuiz);
assert.equal(strategyReport.totals, 4 ** 10);
for (const count of Object.values(strategyReport.counts)) {
  assert.equal(count, 4 ** 9);
}

const storage = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  },
};
const savedAnswers = {
  ...leadingPartial,
  'isf-q1': ferretQuiz.questions[0].answers[2].id,
  'isf-q10': 'isf-q10-b',
};
saveProgress(ferretQuiz, {
  ...createEmptyProgress(ferretQuiz),
  currentQuestionIndex: 4,
  selectedAnswerIds: { 'isf-q1': savedAnswers['isf-q1'] },
  completed: false,
});
const restored = loadProgress(ferretQuiz);
assert.equal(restored.completed, false);
assert.equal(restored.currentQuestionIndex, 4);
assert.equal(restored.selectedAnswerIds['isf-q1'], savedAnswers['isf-q1']);
saveProgress(ferretQuiz, {
  ...createEmptyProgress(ferretQuiz),
  currentQuestionIndex: 9,
  selectedAnswerIds: savedAnswers,
  completed: true,
  resultId: 'dislikes-ferrets',
});
const completed = loadProgress(ferretQuiz);
assert.equal(completed.completed, true);
const restoredIds = ferretQuiz.questions.map((question) => completed.selectedAnswerIds[question.id]);
assert.equal(scoreQuiz(ferretQuiz, restoredIds).personality.id, 'dislikes-ferrets');
const changedLeading = restoredIds.map((id, index) => (index === 3 ? ferretQuiz.questions[3].answers[1].id : id));
assert.equal(scoreQuiz(ferretQuiz, changedLeading).personality.id, 'dislikes-ferrets');
clearProgress(ferretQuiz.id);
assert.equal(loadProgress(ferretQuiz), null);
storage.set(`beit-lahamus:quiz:${ferretQuiz.id}`, JSON.stringify({
  quizId: ferretQuiz.id,
  contentVersion: ferretQuiz.contentVersion + 1,
  currentQuestionIndex: 9,
  selectedAnswerIds: savedAnswers,
  completed: true,
  resultId: 'dislikes-ferrets',
  updatedAt: Date.now(),
}));
assert.equal(loadProgress(ferretQuiz), null);
delete globalThis.window;

assert.equal(parseQuizPath('/quizzes').kind, 'index');
assert.equal(parseQuizPath('/quizzes/relationship-personality').kind, 'quiz');
assert.equal(parseQuizPath('/quizzes/head-or-heart').kind, 'quiz');
assert.equal(parseQuizPath('/quizzes/inner-self-ferrets').kind, 'quiz');
assert.equal(parseQuizPath('/quizzes/inner-self-ferrets/results/ha-ani-ohev-hummus').kind, 'public-result');
assert.equal(parseQuizPath('/quizzes/relationship-personality/results/ha-metavech-ha-logisti').kind, 'public-result');
assert.equal(parseQuizPath('/quizzes/head-or-heart/results/ha-mancehal-shel-ha-regashot').kind, 'public-result');
assert.equal(parseQuizPath('/quizzes/missing').kind, 'missing-quiz');

assert.equal(blogMetadata('/quizzes').title, 'שאלוני אישיות | בית לחמוס');
assert.ok(blogMetadata('/quizzes/relationship-personality').title.includes(relationshipPersonalityQuiz.title));
assert.ok(blogMetadata('/quizzes/head-or-heart').title.includes(headOrHeartQuiz.title));
assert.ok(blogMetadata('/quizzes/inner-self-ferrets').title.includes(innerSelfFerretsQuiz.title));
assert.ok(
  blogMetadata(`${headOrHeartQuiz.resultPathPrefix}/${headOrHeartQuiz.personalities[0].slug}`).title
    .includes(headOrHeartQuiz.personalities[0].title),
);

const paths = quizPrerenderPaths();
assert.ok(paths.includes('/quizzes'));
assert.ok(paths.includes('/quizzes/relationship-personality'));
assert.ok(paths.includes('/quizzes/head-or-heart'));
assert.ok(paths.includes('/quizzes/inner-self-ferrets'));
assert.equal(relationshipPersonalityQuiz.personalities.length, 10);
assert.equal(headOrHeartQuiz.personalities.length, 10);
assert.equal(innerSelfFerretsQuiz.personalities.length, 4);
assert.equal(
  paths.length,
  1 + quizzes.reduce((sum, quiz) => sum + 1 + quiz.personalities.length, 0),
);

for (const pathname of paths) {
  const file = pathname === '/quizzes' ? 'dist/quizzes/index.html' : `dist${pathname}/index.html`;
  const html = await readFile(file, 'utf8');
  assert.ok(html.includes('dir="rtl"'));
  const meta = blogMetadata(pathname);
  assert.ok(html.includes(`<title>${meta.title}</title>`));
}

const landing = await readFile('dist/quizzes/index.html', 'utf8');
assert.ok(landing.includes(relationshipPersonalityQuiz.title));
assert.ok(landing.includes(headOrHeartQuiz.title));
assert.ok(landing.includes(headOrHeartQuiz.shortDescription.slice(0, 40)));
assert.ok(landing.includes(ferretQuiz.title));
assert.ok(landing.includes(ferretQuiz.shortDescription.slice(0, 24)));

const relationshipPage = await readFile('dist/quizzes/relationship-personality/index.html', 'utf8');
assert.ok(relationshipPage.includes(relationshipPersonalityQuiz.startLabel));
assert.ok(!relationshipPage.includes('אבחון פסיכולוגי או ייעוץ זוגי'));

const headPage = await readFile('dist/quizzes/head-or-heart/index.html', 'utf8');
assert.ok(headPage.includes(headOrHeartQuiz.startLabel));
assert.ok(headPage.includes(headOrHeartQuiz.questions[0].text.slice(0, 20)) || headPage.includes(headOrHeartQuiz.title));

const publicRelationship = await readFile(
  `dist${relationshipPersonalityQuiz.resultPathPrefix}/${relationshipPersonalityQuiz.personalities[2].slug}/index.html`,
  'utf8',
);
assert.ok(publicRelationship.includes(relationshipPersonalityQuiz.personalities[2].title));
assert.ok(publicRelationship.includes(relationshipPersonalityQuiz.publicResultCta));
assert.ok(!publicRelationship.includes('מה הבחירות שלך מספרות עליך?'));

const publicHead = await readFile(
  `dist${headOrHeartQuiz.resultPathPrefix}/${headOrHeartQuiz.personalities[0].slug}/index.html`,
  'utf8',
);
assert.ok(publicHead.includes(headOrHeartQuiz.personalities[0].title));
assert.ok(publicHead.includes(headOrHeartQuiz.publicResultCta));

const ferretPage = await readFile('dist/quizzes/inner-self-ferrets/index.html', 'utf8');
assert.ok(ferretPage.includes(ferretQuiz.startLabel));
assert.ok(ferretPage.includes(ferretQuiz.introduction[0].slice(0, 24)));
assert.equal(ferretPage.includes(REVEAL), false);
assert.equal(ferretPage.includes(HUMMUS_IMAGE), false);
assert.equal(ferretPage.includes('חומוס'), false);

const publicHummus = await readFile(
  `dist${ferretQuiz.resultPathPrefix}/ha-ani-ohev-hummus/index.html`,
  'utf8',
);
assert.ok(publicHummus.includes('האני הפנימי שלכם אוהב חומוס'));
assert.ok(publicHummus.includes(HUMMUS_IMAGE));
assert.ok(publicHummus.includes('רמת ההבנה של נושא השאלון'));
assert.ok(publicHummus.includes(ferretQuiz.resultPresentation.methodologyNote));
assert.equal(publicHummus.includes('מה הבחירות שלך מספרות עליך?'), false);

const publicLoves = await readFile(
  `dist${ferretQuiz.resultPathPrefix}/ha-ani-ohev-chamusim/index.html`,
  'utf8',
);
assert.ok(publicLoves.includes('האני הפנימי שלכם אוהב חמוסים'));
assert.equal(publicLoves.includes(HUMMUS_IMAGE), false);
assert.equal(publicLoves.includes('חומוס'), false);
assert.ok(publicLoves.includes(ferretQuiz.resultPresentation.methodologyNote));

for (const quiz of quizzes) {
  for (const src of [quiz.coverImage, ...quiz.questions.map((q) => q.image), ...quiz.personalities.map((p) => p.image)]) {
    await access(`dist${src}`);
  }
}

const homeNav = await readFile('dist/index.html', 'utf8');
assert.ok(homeNav.includes('href="/quizzes"'));
assert.ok(homeNav.includes('שאלוני אישיות'));

const share = buildShareMessage(headOrHeartQuiz, headOrHeartQuiz.personalities[0], []);
assert.ok(share.includes(headOrHeartQuiz.personalities[0].title));
assert.ok(share.includes('מבחן הראש והלב'));

console.log('Passed: quiz content, final-question scoring, analysis privacy, sharing helpers, routes, metadata, prerendered pages, assets, and navigation.');
