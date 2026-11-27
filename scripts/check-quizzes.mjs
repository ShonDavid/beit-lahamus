import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { relationshipPersonalityQuiz } from '../src/quizzes/relationshipPersonality.js';
import { headOrHeartQuiz } from '../src/quizzes/headOrHeart.js';
import { listQuizzes, parseQuizPath, quizPrerenderPaths } from '../src/quizzes/registry.js';
import { scoreQuiz, buildAnswerIndex, accumulateRawScores, computeDimensionBounds, normalizeScores } from '../src/quizzes/scoring.js';
import { selectAnalysisFragments } from '../src/quizzes/analysis.js';
import { buildShareMessage, publicResultUrl, whatsappShareUrl, quizUrl } from '../src/quizzes/share.js';
import {
  PRIMARY_DIMENSIONS,
  ALL_DIMENSIONS,
  getQuizPrimaryDimensions,
  getQuizAllDimensions,
} from '../src/quizzes/dimensions.js';
import { blogMetadata } from '../src/blogMetadata.js';

const quizzes = listQuizzes();
assert.equal(quizzes.length, 2);
assert.ok(quizzes.some((quiz) => quiz.id === 'relationship-personality'));
assert.ok(quizzes.some((quiz) => quiz.id === 'head-or-heart'));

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

assert.equal(parseQuizPath('/quizzes').kind, 'index');
assert.equal(parseQuizPath('/quizzes/relationship-personality').kind, 'quiz');
assert.equal(parseQuizPath('/quizzes/head-or-heart').kind, 'quiz');
assert.equal(parseQuizPath('/quizzes/relationship-personality/results/ha-metavech-ha-logisti').kind, 'public-result');
assert.equal(parseQuizPath('/quizzes/head-or-heart/results/ha-mancehal-shel-ha-regashot').kind, 'public-result');
assert.equal(parseQuizPath('/quizzes/missing').kind, 'missing-quiz');

assert.equal(blogMetadata('/quizzes').title, 'שאלוני אישיות | בית לחמוס');
assert.ok(blogMetadata('/quizzes/relationship-personality').title.includes(relationshipPersonalityQuiz.title));
assert.ok(blogMetadata('/quizzes/head-or-heart').title.includes(headOrHeartQuiz.title));
assert.ok(
  blogMetadata(`${headOrHeartQuiz.resultPathPrefix}/${headOrHeartQuiz.personalities[0].slug}`).title
    .includes(headOrHeartQuiz.personalities[0].title),
);

const paths = quizPrerenderPaths();
assert.ok(paths.includes('/quizzes'));
assert.ok(paths.includes('/quizzes/relationship-personality'));
assert.ok(paths.includes('/quizzes/head-or-heart'));
assert.equal(paths.length, 1 + quizzes.length * 11);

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

console.log('Passed: quiz content, scoring determinism, analysis privacy, sharing helpers, routes, metadata, prerendered pages, assets, and navigation for both quizzes.');
