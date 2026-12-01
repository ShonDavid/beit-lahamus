import { useEffect, useId, useRef, useState } from 'react';
import { SiteHeader, SiteFooter } from './SiteLayout.jsx';
import { listQuizzes, parseQuizPath } from './quizzes/registry.js';
import {
  createEmptyProgress,
  loadProgress,
  saveProgress,
  clearProgress,
  hasIncompleteProgress,
} from './quizzes/persistence.js';
import { scoreQuiz, allQuestionsAnswered } from './quizzes/scoring.js';
import { selectAnalysisFragments, primarySupplementaryNote } from './quizzes/analysis.js';
import { processingSchedule } from './quizzes/processing.js';
import {
  buildShareMessage,
  publicResultUrl,
  quizUrl,
  whatsappShareUrl,
  copyText,
  nativeShare,
} from './quizzes/share.js';
import { downloadResultCard } from './quizzes/resultCard.js';
import { trackQuizEvent } from './quizzes/analytics.js';
import {
  getQuizMeterDimensions,
  getQuizSupplementaryDimensions,
  getQuizDimensionLabels,
} from './quizzes/dimensions.js';

function introParagraphs(quiz) {
  if (Array.isArray(quiz.introduction)) return quiz.introduction;
  return quiz.introduction ? [quiz.introduction] : [];
}

function resultCopy(quiz) {
  return {
    profileTitle: 'הפרופיל האישיותי',
    dimensionsTitle: 'הפרופיל הזוגי שלך',
    strengthsTitle: 'נקודות החוזקה שלך בזוגיות',
    challengesTitle: 'נקודות שכדאי לשים לב אליהן',
    recommendationTitle: 'ההמלצה שלנו לזוגיות שלך',
    quoteTitle: 'המשפט שמסכם את הגישה שלך לזוגיות',
    ...(quiz.resultCopy || {}),
  };
}

function QuizImage({ src, alt, width = 1536, height = 1024, className = '', loading = 'lazy' }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return <div className={`quiz-image-fallback ${className}`} role="img" aria-label={alt} />;
  }
  return (
    <img
      className={className}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      onError={() => setFailed(true)}
    />
  );
}

function QuizShareIcon({ name }) {
  if (name === 'whatsapp') {
    return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M19.05 4.91A9.82 9.82 0 0 0 12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.91-7.01Zm-7.01 15.24c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.55-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.17 1.75 2.67 4.23 3.74 2.49 1.07 2.49.71 2.94.67.45-.04 1.45-.59 1.65-1.16.21-.57.21-1.05.14-1.16-.05-.1-.22-.17-.47-.29Z" /></svg>;
  }
  const paths = {
    share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m9 10 6-4m-6 8 6 4" /></>,
    copy: <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3" /></>,
    download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M4 19h16" /></>,
    restart: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>,
  };
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function Landing() {
  const quizzes = listQuizzes();
  return (
    <article className="wrap quiz-page quiz-landing">
      <nav className="news-breadcrumb" aria-label="מיקום באתר">
        <a href="/">בית לחמוס</a>
        <span aria-hidden="true">/</span>
        <span>שאלוני אישיות</span>
      </nav>
      <div className="quiz-landing-header">
        <h1>שאלוני <em>אישיות</em></h1>
        <p>
          החברה המודרנית מציבה בפנינו שורה של מדדים להצלחה: השכלה, קריירה, זוגיות, עצמאות כלכלית והקמת משפחה. אלא שמדדים אלו מספקים תמונה חלקית בלבד של יכולותיו האמיתיות של האדם, ואינם מאפשרים לקבוע באופן מספק את מידת התאמתו לגידול חמוס.
        </p>
        <p>
          באמצעות סדרת שאלוני האישיות של בית לחמוס, תוכלו לבחון את עצמכם במגוון תחומי חיים, לזהות נקודות חוזקה וחולשה ולהבין אילו תהליכים אישיים עוד נדרשים מכם לפני שתוכלו לשקול ברצינות את הצעד המשמעותי הזה.
        </p>
      </div>
      <div className="quiz-landing-grid">
        {quizzes.map((quiz) => (
          <article key={quiz.id} className="quiz-card">
            <div className="quiz-card-copy">
              <h2>{quiz.title}</h2>
              <p>{quiz.shortDescription}</p>
              <p className="quiz-card-meta">
                <span>{quiz.estimatedDuration}</span>
                <span aria-hidden="true">·</span>
                <span>{quiz.questions.length} שאלות</span>
              </p>
              <a className="button" href={`/quizzes/${quiz.slug}`}>{quiz.startLabel}</a>
            </div>
            <QuizImage
              src={quiz.coverImage}
              alt={quiz.coverAlt}
              width={quiz.coverWidth}
              height={quiz.coverHeight}
              className="quiz-card-cover"
            />
          </article>
        ))}
      </div>
    </article>
  );
}

function Missing({ title, body, href, label }) {
  return (
    <section className="wrap quiz-page quiz-missing">
      <h1>{title}</h1>
      <p>{body}</p>
      <a className="button" href={href}>{label}</a>
    </section>
  );
}

function selectedIdsInOrder(quiz, selectedAnswerIds) {
  return quiz.questions
    .map((question) => selectedAnswerIds[question.id])
    .filter(Boolean);
}

function buildResultAnalysis(quiz, selected, scored) {
  if (quiz.resultPresentation?.showPersonalAnalysis === false) {
    return { fragments: [], narrative: '' };
  }
  return selectAnalysisFragments(quiz, selected, scored.personality, scored.normalizedScores);
}

function QuizExperience({ quiz }) {
  const [phase, setPhase] = useState('intro');
  const [progress, setProgress] = useState(() => createEmptyProgress(quiz));
  const [result, setResult] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [lavaNote, setLavaNote] = useState('');
  const [processingMessage, setProcessingMessage] = useState('');
  const [shareMessage, setShareMessage] = useState('');
  const [shareStatus, setShareStatus] = useState('');
  const [nativeSharing, setNativeSharing] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState('');
  const questionHeadingRef = useRef(null);
  const progressBarId = useId();

  useEffect(() => {
    trackQuizEvent('quiz_viewed', { quizId: quiz.id });
    setNativeSharing(Boolean(navigator.share));
    const stored = loadProgress(quiz);
    if (stored?.completed && stored.resultId) {
      const selected = selectedIdsInOrder(quiz, stored.selectedAnswerIds);
      if (selected.length === quiz.questions.length) {
        const scored = scoreQuiz(quiz, selected);
        const fragments = buildResultAnalysis(quiz, selected, scored);
        setProgress(stored);
        setResult(scored);
        setAnalysis(fragments);
        const selectedList = selectedIdsInOrder(quiz, stored.selectedAnswerIds);
        setLavaNote(primarySupplementaryNote(quiz, scored.normalizedScores, selectedList));
        setShareMessage(buildShareMessage(quiz, scored.personality, selected));
        setPhase('result');
        return;
      }
    }
    if (hasIncompleteProgress(stored, quiz)) {
      setProgress(stored);
      setPhase('resume');
      return;
    }
    if (stored) setProgress(stored);
  }, [quiz]);

  useEffect(() => {
    if (phase !== 'question') return;
    questionHeadingRef.current?.focus();
    const next = quiz.questions[progress.currentQuestionIndex + 1];
    if (next?.image) {
      const preload = new Image();
      preload.src = next.image;
    }
  }, [phase, progress.currentQuestionIndex, quiz]);

  const answerFingerprint = quiz.questions.map((q) => progress.selectedAnswerIds[q.id] || '').join('|');

  useEffect(() => {
    if (phase !== 'processing') return undefined;
    const selectedMap = { ...progress.selectedAnswerIds };
    const schedule = processingSchedule(quiz);

    const finish = () => {
      if (!allQuestionsAnswered(quiz, selectedMap)) {
        setPhase('question');
        return;
      }
      const selected = selectedIdsInOrder(quiz, selectedMap);
      const scored = scoreQuiz(quiz, selected);
      const fragments = buildResultAnalysis(quiz, selected, scored);
      const note = primarySupplementaryNote(quiz, scored.normalizedScores, selected);
      const nextProgress = {
        quizId: quiz.id,
        contentVersion: quiz.contentVersion,
        selectedAnswerIds: selectedMap,
        completed: true,
        resultId: scored.personality.id,
        currentQuestionIndex: quiz.questions.length - 1,
        updatedAt: Date.now(),
      };
      setResult(scored);
      setAnalysis(fragments);
      setLavaNote(note);
      setShareMessage(buildShareMessage(quiz, scored.personality, selected));
      setProgress(nextProgress);
      saveProgress(quiz, nextProgress);
      trackQuizEvent('quiz_completed', { quizId: quiz.id, resultId: scored.personality.id });
      setPhase('result');
    };

    let interval;
    if (schedule.mode === 'sequential') {
      const frames = schedule.frames;
      let index = 0;
      setProcessingMessage(frames[0]?.text || '');
      interval = setInterval(() => {
        index += 1;
        if (index < frames.length) setProcessingMessage(frames[index].text);
      }, schedule.stepMs);
    } else {
      const messages = schedule.messages;
      const seed = answerFingerprint.length % Math.min(4, messages.length);
      const chosen = messages.slice(seed, seed + 4);
      while (chosen.length < 3 && chosen.length < messages.length) {
        chosen.push(messages[chosen.length % messages.length]);
      }
      let index = 0;
      setProcessingMessage(chosen[0]);
      interval = setInterval(() => {
        index = (index + 1) % chosen.length;
        setProcessingMessage(chosen[index]);
      }, schedule.stepMs);
    }

    const timeout = setTimeout(finish, schedule.durationMs);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [phase, quiz, answerFingerprint]);

  function persist(next) {
    setProgress(next);
    saveProgress(quiz, next);
  }

  function startFresh() {
    clearProgress(quiz.id);
    const empty = createEmptyProgress(quiz);
    setProgress(empty);
    setResult(null);
    setAnalysis(null);
    setLavaNote('');
    setShareMessage('');
    setShareStatus('');
    setDownloadStatus('');
    trackQuizEvent('quiz_restarted', { quizId: quiz.id });
    trackQuizEvent('quiz_started', { quizId: quiz.id });
    setPhase('question');
  }

  function continueQuiz() {
    trackQuizEvent('quiz_started', { quizId: quiz.id });
    setPhase('question');
  }

  function selectAnswer(questionId, answerId) {
    const next = {
      ...progress,
      selectedAnswerIds: { ...progress.selectedAnswerIds, [questionId]: answerId },
      completed: false,
      resultId: null,
    };
    persist(next);
    trackQuizEvent('quiz_question_answered', { quizId: quiz.id, questionId });
  }

  function goNext() {
    const index = progress.currentQuestionIndex;
    if (!progress.selectedAnswerIds[quiz.questions[index].id]) return;
    if (index >= quiz.questions.length - 1) {
      if (!allQuestionsAnswered(quiz, progress.selectedAnswerIds)) return;
      setPhase('processing');
      return;
    }
    persist({ ...progress, currentQuestionIndex: index + 1 });
  }

  function goPrev() {
    if (progress.currentQuestionIndex <= 0) return;
    persist({ ...progress, currentQuestionIndex: progress.currentQuestionIndex - 1 });
  }

  async function handleShare(method) {
    const personality = result.personality;
    const url = publicResultUrl(quiz, personality);
    const text = shareMessage.trim() || buildShareMessage(quiz, personality, selectedIdsInOrder(quiz, progress.selectedAnswerIds));
    try {
      if (method === 'native') {
        const outcome = await nativeShare({ title: personality.title, text, url });
        if (outcome.shared) {
          trackQuizEvent('quiz_result_shared', { quizId: quiz.id, resultId: personality.id, method: 'native' });
          setShareStatus('התוצאה שותפה.');
        } else if (!outcome.aborted) {
          await copyText(`${text}\n${url}`);
          setShareStatus('הודעת השיתוף הועתקה ✓');
          trackQuizEvent('quiz_result_shared', { quizId: quiz.id, resultId: personality.id, method: 'copy' });
        }
      } else if (method === 'copy-quiz') {
        await copyText(quizUrl(quiz));
        setShareStatus('קישור השאלון הועתק ✓');
      } else if (method === 'copy-result') {
        await copyText(`${text}\n${url}`);
        setShareStatus('הודעת השיתוף הועתקה ✓');
        trackQuizEvent('quiz_result_shared', { quizId: quiz.id, resultId: personality.id, method: 'copy' });
      }
    } catch {
      setShareStatus('השיתוף לא הושלם. אפשר להעתיק את ההודעה ידנית.');
    }
  }

  async function handleDownload() {
    setDownloadStatus('מכינים את כרטיס התוצאה...');
    try {
      await downloadResultCard({ quiz, personality: result.personality, siteUrl: 'beit-lahamus.com' });
      setDownloadStatus('כרטיס התוצאה הורד ✓');
      trackQuizEvent('quiz_result_card_downloaded', { quizId: quiz.id, resultId: result.personality.id });
    } catch {
      setDownloadStatus('לא הצלחנו ליצור את כרטיס התוצאה. אפשר לנסות שוב.');
    }
  }

  const question = quiz.questions[progress.currentQuestionIndex];
  const selected = question ? progress.selectedAnswerIds[question.id] : null;
  const isLast = progress.currentQuestionIndex === quiz.questions.length - 1;

  return (
    <article className="wrap quiz-page">
      <nav className="news-breadcrumb" aria-label="מיקום באתר">
        <a href="/">בית לחמוס</a>
        <span aria-hidden="true">/</span>
        <a href="/quizzes">שאלוני אישיות</a>
        <span aria-hidden="true">/</span>
        <span>{quiz.title}</span>
      </nav>

      {phase === 'intro' && (
        <section className="quiz-intro">
          <div className="quiz-intro-copy">
            {quiz.eyebrow && <span className="eyebrow green">{quiz.eyebrow}</span>}
            <h1>{quiz.title}</h1>
            {introParagraphs(quiz).map((paragraph) => (
              <p className="quiz-intro-lead" key={paragraph}>{paragraph}</p>
            ))}
            <ul className="quiz-intro-meta">
              <li>{quiz.estimatedDuration}</li>
              <li>{quiz.questions.length} שאלות</li>
              <li>{quiz.personalities.length} טיפוסי אישיות</li>
            </ul>
            <button type="button" className="button" onClick={() => { trackQuizEvent('quiz_started', { quizId: quiz.id }); setPhase('question'); }}>
              {quiz.startLabel}
            </button>
          </div>
          <QuizImage
            src={quiz.coverImage}
            alt={quiz.coverAlt}
            width={quiz.coverWidth}
            height={quiz.coverHeight}
            className="quiz-intro-cover"
            loading="eager"
          />
        </section>
      )}

      {phase === 'resume' && (
        <section className="quiz-resume" aria-labelledby="quiz-resume-title">
          <span className="eyebrow green">המשך אבחון</span>
          <h1 id="quiz-resume-title">נמצא שאלון שלא הושלם</h1>
          <p>אפשר להמשיך מהמקום שבו עצרתם, או להתחיל מחדש ולמחוק את התשובות השמורות לשאלון זה בלבד.</p>
          <div className="quiz-resume-actions">
            <button type="button" className="button" onClick={continueQuiz}>המשך השאלון</button>
            <button type="button" className="button quiz-button-secondary" onClick={startFresh}>התחלה מחדש</button>
          </div>
        </section>
      )}

      {phase === 'question' && question && (
        <section className="quiz-question" aria-labelledby="quiz-question-title">
          <div className="quiz-question-top">
            <p className="quiz-question-kicker">{quiz.title}</p>
            <div className="quiz-progress" aria-describedby={progressBarId}>
              <span id={progressBarId}>שאלה {progress.currentQuestionIndex + 1} מתוך {quiz.questions.length}</span>
              <div className="quiz-progress-track" aria-hidden="true">
                <div style={{ width: `${((progress.currentQuestionIndex + 1) / quiz.questions.length) * 100}%` }} />
              </div>
            </div>
          </div>
          <div className="quiz-question-layout">
            <div className="quiz-question-main">
              {question.title && <p className="quiz-scenario">{question.title}</p>}
              <h2 id="quiz-question-title" tabIndex={-1} ref={questionHeadingRef}>{question.text}</h2>
              <div
                className="quiz-answers"
                role="radiogroup"
                aria-labelledby="quiz-question-title"
                aria-live="polite"
              >
                {question.answers.map((answer) => {
                  const isSelected = selected === answer.id;
                  return (
                    <button
                      key={answer.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`quiz-answer${isSelected ? ' is-selected' : ''}`}
                      onClick={() => selectAnswer(question.id, answer.id)}
                    >
                      <span className="quiz-answer-marker" aria-hidden="true" />
                      <span>{answer.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="quiz-nav">
                <button type="button" className="button quiz-button-secondary" onClick={goPrev} disabled={progress.currentQuestionIndex === 0}>
                  הקודמת
                </button>
                <button type="button" className="button" onClick={goNext} disabled={!selected}>
                  {isLast ? 'קבלת תוצאות האבחון' : 'הבאה'}
                </button>
              </div>
            </div>
            <QuizImage
              src={question.image}
              alt={question.imageAlt}
              className="quiz-question-image"
              loading="eager"
            />
          </div>
        </section>
      )}

      {phase === 'processing' && (
        <section className="quiz-processing" aria-live="polite" aria-busy="true">
          <div className="quiz-processing-orb" aria-hidden="true" />
          <h1>מעבדים את התשובות</h1>
          <p>{processingMessage}</p>
        </section>
      )}

      {phase === 'result' && result?.personality && analysis && (
        <PrivateResult
          quiz={quiz}
          result={result}
          analysis={analysis}
          lavaNote={lavaNote}
          shareMessage={shareMessage}
          setShareMessage={setShareMessage}
          shareStatus={shareStatus}
          downloadStatus={downloadStatus}
          nativeSharing={nativeSharing}
          onShare={handleShare}
          onDownload={handleDownload}
          onRestart={startFresh}
          whatsappHref={whatsappShareUrl(
            shareMessage.trim() || buildShareMessage(quiz, result.personality, selectedIdsInOrder(quiz, progress.selectedAnswerIds)),
            publicResultUrl(quiz, result.personality),
          )}
        />
      )}
    </article>
  );
}

function metricPercent(value) {
  const parsed = Number.parseInt(String(value), 10);
  if (Number.isNaN(parsed)) return 0;
  return Math.min(100, Math.max(0, parsed));
}

function ResearchFindings({ quiz, personality }) {
  const presentation = quiz.resultPresentation || {};
  const copy = resultCopy(quiz);
  const metrics = [
    ...(presentation.accuracy
      ? [{ label: presentation.accuracy.label, value: personality.accuracy || presentation.accuracy.value }]
      : []),
    ...(personality.additionalMetrics || []),
  ];
  const paragraphs = personality.paragraphs.filter((paragraph) => paragraph !== personality.summary);
  return (
    <>
      <section className="quiz-result-section" aria-labelledby="quiz-profile-title">
        <h2 id="quiz-profile-title">{copy.profileTitle}</h2>
        {(paragraphs.length ? paragraphs : personality.paragraphs).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </section>

      {metrics.length > 0 && (
        <section className="quiz-result-section" aria-labelledby="quiz-dims-title">
          <h2 id="quiz-dims-title">{copy.dimensionsTitle}</h2>
          <div className="quiz-meters">
            {metrics.map((metric) => {
              const percent = metricPercent(metric.value);
              return (
                <div key={metric.label} className="quiz-meter">
                  <div className="quiz-meter-label">
                    <strong>{metric.label}</strong>
                    <span>{metric.value}</span>
                  </div>
                  <div
                    className="quiz-meter-track"
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    aria-label={metric.label}
                  >
                    <div style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {personality.conclusion && (
        <section className="quiz-result-section quiz-quote" aria-labelledby="quiz-quote-title">
          <h2 id="quiz-quote-title">{presentation.conclusionLabel || copy.quoteTitle}</h2>
          <blockquote>{personality.conclusion}</blockquote>
        </section>
      )}
      {presentation.methodologyNote && <p className="quiz-method-note">{presentation.methodologyNote}</p>}
    </>
  );
}

function PrivateResult({
  quiz,
  result,
  analysis,
  lavaNote,
  shareMessage,
  setShareMessage,
  shareStatus,
  downloadStatus,
  nativeSharing,
  onShare,
  onDownload,
  onRestart,
  whatsappHref,
}) {
  const personality = result.personality;
  const copy = resultCopy(quiz);
  const research = quiz.resultPresentation?.variant === 'research';
  const meterDimensions = getQuizMeterDimensions(quiz);
  const supplementaryDimensions = getQuizSupplementaryDimensions(quiz);
  const dimensionLabels = getQuizDimensionLabels(quiz);
  return (
    <div className="quiz-result">
      <div className="quiz-result-hero">
        <span className="eyebrow green">תוצאות האבחון</span>
        <h1>{personality.title}</h1>
        {quiz.resultPresentation?.showSummary !== false && (
          <p className="quiz-result-summary">{personality.summary}</p>
        )}
        <QuizImage
          src={personality.image}
          alt={personality.imageAlt}
          className="quiz-result-image"
          loading="eager"
        />
      </div>

      {research ? <ResearchFindings quiz={quiz} personality={personality} /> : (
      <>
      <section className="quiz-result-section" aria-labelledby="quiz-profile-title">
        <h2 id="quiz-profile-title">{copy.profileTitle}</h2>
        {personality.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </section>

      <section className="quiz-result-section quiz-result-personal" aria-labelledby="quiz-personal-title">
        <h2 id="quiz-personal-title">מה הבחירות שלך מספרות עליך?</h2>
        <p>{analysis.narrative}</p>
      </section>

      <section className="quiz-result-section" aria-labelledby="quiz-dims-title">
        <h2 id="quiz-dims-title">{copy.dimensionsTitle}</h2>
        <div className="quiz-meters">
          {meterDimensions.map((dimension) => (
            <div key={dimension} className="quiz-meter">
              <div className="quiz-meter-label">
                <strong>{dimensionLabels[dimension]}</strong>
                <span>{result.normalizedScores[dimension]}%</span>
              </div>
              <div
                className="quiz-meter-track"
                role="meter"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={result.normalizedScores[dimension]}
                aria-label={dimensionLabels[dimension]}
              >
                <div style={{ width: `${result.normalizedScores[dimension]}%` }} />
              </div>
            </div>
          ))}
        </div>
        {supplementaryDimensions.map((dimension) => (
          <div className="quiz-lava" key={dimension}>
            <div className="quiz-meter-label">
              <strong>{dimensionLabels[dimension]}</strong>
              <span>{result.normalizedScores[dimension]}%</span>
            </div>
            <div
              className="quiz-meter-track quiz-meter-track-lava"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={result.normalizedScores[dimension]}
              aria-label={dimensionLabels[dimension]}
            >
              <div style={{ width: `${result.normalizedScores[dimension]}%` }} />
            </div>
            {lavaNote && <p>{lavaNote}</p>}
          </div>
        ))}
      </section>

      <section className="quiz-result-section" aria-labelledby="quiz-strengths-title">
        <h2 id="quiz-strengths-title">{copy.strengthsTitle}</h2>
        <ul>{personality.strengths.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>

      <section className="quiz-result-section" aria-labelledby="quiz-challenges-title">
        <h2 id="quiz-challenges-title">{copy.challengesTitle}</h2>
        <ul>{personality.challenges.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>

      <section className="quiz-result-section" aria-labelledby="quiz-rec-title">
        <h2 id="quiz-rec-title">{copy.recommendationTitle}</h2>
        <p>{personality.recommendation}</p>
      </section>

      <section className="quiz-result-section quiz-quote" aria-labelledby="quiz-quote-title">
        <h2 id="quiz-quote-title">{copy.quoteTitle}</h2>
        <blockquote>{personality.quote}</blockquote>
      </section>
      </>
      )}

      <section className="quiz-result-section quiz-share" aria-labelledby="quiz-share-title">
        <h2 id="quiz-share-title">שיתוף התוצאה</h2>
        <label className="quiz-share-editor">
          <span>עריכת הודעת השיתוף</span>
          <textarea
            value={shareMessage}
            onChange={(event) => setShareMessage(event.target.value)}
            rows={4}
          />
        </label>
        <div className="quiz-share-actions" role="group" aria-label="פעולות שיתוף">
          <button
            type="button"
            className="quiz-share-btn"
            data-tooltip="שיתוף התוצאה"
            aria-label="שיתוף התוצאה"
            onClick={() => onShare(nativeSharing ? 'native' : 'copy-result')}
          >
            <QuizShareIcon name="share" />
          </button>
          <a
            className="quiz-share-btn"
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            data-tooltip="שיתוף בוואטסאפ"
            aria-label="שיתוף בוואטסאפ"
            onClick={() => trackQuizEvent('quiz_result_shared', { quizId: quiz.id, resultId: personality.id, method: 'whatsapp' })}
          >
            <QuizShareIcon name="whatsapp" />
          </a>
          <button
            type="button"
            className="quiz-share-btn"
            data-tooltip="העתקת קישור לשאלון"
            aria-label="העתקת קישור לשאלון"
            onClick={() => onShare('copy-quiz')}
          >
            <QuizShareIcon name="copy" />
          </button>
          <button
            type="button"
            className="quiz-share-btn"
            data-tooltip="הורדת כרטיס התוצאה"
            aria-label="הורדת כרטיס התוצאה כתמונה"
            onClick={onDownload}
          >
            <QuizShareIcon name="download" />
          </button>
          <button
            type="button"
            className="quiz-share-btn"
            data-tooltip="ביצוע השאלון מחדש"
            aria-label="ביצוע השאלון מחדש"
            onClick={onRestart}
          >
            <QuizShareIcon name="restart" />
          </button>
        </div>
        <p className="share-status" role="status">{shareStatus || downloadStatus}</p>
      </section>
    </div>
  );
}

function PublicResult({ quiz, personality }) {
  const research = quiz.resultPresentation?.variant === 'research';
  return (
    <article className="wrap quiz-page quiz-public-result">
      <nav className="news-breadcrumb" aria-label="מיקום באתר">
        <a href="/">בית לחמוס</a>
        <span aria-hidden="true">/</span>
        <a href="/quizzes">שאלוני אישיות</a>
        <span aria-hidden="true">/</span>
        <a href={`/quizzes/${quiz.slug}`}>{quiz.title}</a>
      </nav>
      <div className="quiz-result-hero">
        <span className="eyebrow green">{quiz.publicResultEyebrow || 'טיפוס אישיות'}</span>
        <h1>{personality.title}</h1>
        {quiz.resultPresentation?.showSummary !== false && (
          <p className="quiz-result-summary">{personality.summary}</p>
        )}
        <QuizImage
          src={personality.image}
          alt={personality.imageAlt}
          className="quiz-result-image"
          loading="eager"
        />
      </div>
      {research ? <ResearchFindings quiz={quiz} personality={personality} /> : (
        <>
          <section className="quiz-result-section">
            {personality.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
          <section className="quiz-result-section">
            <h2>{quiz.publicStrengthsTitle || 'נקודות החוזקה'}</h2>
            <ul>{personality.strengths.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
          <section className="quiz-result-section">
            <h2>נקודות שכדאי לשים לב אליהן</h2>
            <ul>{personality.challenges.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
          <section className="quiz-quote quiz-result-section">
            <h2>{quiz.publicQuoteTitle || 'המשפט שמסכם את הגישה'}</h2>
            <blockquote>{personality.quote}</blockquote>
          </section>
        </>
      )}
      <a className="button" href={`/quizzes/${quiz.slug}`}>{quiz.publicResultCta || 'ומה יצא לכם?'}</a>
    </article>
  );
}

export default function QuizzesPage({ pathname, menuOpen, menuRef }) {
  const route = parseQuizPath(pathname);
  let body = null;
  if (route.kind === 'index') body = <Landing />;
  else if (route.kind === 'quiz') body = <QuizExperience quiz={route.quiz} />;
  else if (route.kind === 'public-result') body = <PublicResult quiz={route.quiz} personality={route.personality} />;
  else if (route.kind === 'missing-result') {
    body = (
      <Missing
        title="התוצאה לא נמצאה"
        body="עמוד התוצאה שחיפשתם אינו זמין. אפשר לעבור לשאלון ולבחור מחדש."
        href={`/quizzes/${route.quiz.slug}`}
        label="לשאלון האישיות"
      />
    );
  } else {
    body = (
      <Missing
        title="השאלון לא נמצא"
        body="השאלון שחיפשתם אינו זמין כרגע."
        href="/quizzes"
        label="לכל שאלוני האישיות"
      />
    );
  }

  return (
    <>
      <a className="skip" href="#main">דילוג לתוכן</a>
      <SiteHeader {...{ menuOpen, menuRef }} />
      <main id="main">{body}</main>
      <SiteFooter />
    </>
  );
}
