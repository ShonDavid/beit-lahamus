/**
 * Processing-screen schedule.
 * Sequential mode plays every message in order for the full duration.
 * Reduced motion is handled in CSS (the spinner) and must not drop messages.
 */
export function processingSchedule(quiz) {
  const messages = Array.isArray(quiz?.processingMessages) ? [...quiz.processingMessages] : [];
  if (quiz?.processingMode === 'sequential') {
    const durationMs = quiz.processingDurationMs ?? 4000;
    const stepMs = messages.length > 0 ? Math.round(durationMs / messages.length) : durationMs;
    return {
      mode: 'sequential',
      messages,
      durationMs,
      stepMs,
      frames: messages.map((text, index) => ({ text, atMs: index * stepMs })),
    };
  }
  return {
    mode: 'cycle',
    messages,
    durationMs: 2600,
    stepMs: 700,
  };
}

/** Which sequential message is on screen at elapsedMs. Never skips a frame. */
export function sequentialFrameIndex(schedule, elapsedMs) {
  if (!schedule || schedule.mode !== 'sequential' || schedule.frames.length === 0) return 0;
  const step = schedule.stepMs || 1;
  const index = Math.floor(Math.max(0, elapsedMs) / step);
  return Math.min(schedule.frames.length - 1, index);
}
