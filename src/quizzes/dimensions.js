/** Default dimensions for the relationship quiz. Never use Hebrew labels as keys. */
export const PRIMARY_DIMENSIONS = [
  'containment',
  'flexibility',
  'assertiveness',
  'spontaneity',
  'practical',
  'creativity',
];

export const SUPPLEMENTARY_DIMENSIONS = ['lavaLamp'];

export const ALL_DIMENSIONS = [...PRIMARY_DIMENSIONS, ...SUPPLEMENTARY_DIMENSIONS];

export const DIMENSION_LABELS = {
  containment: 'הכלה רגשית',
  flexibility: 'גמישות מחשבתית',
  assertiveness: 'אסרטיביות',
  spontaneity: 'ספונטניות',
  practical: 'חשיבה פרקטית',
  creativity: 'יצירתיות זוגית',
  lavaLamp: 'מדד התלות במנורת לבה',
  rationality: 'חשיבה רציונלית',
  emotionality: 'הובלה רגשית',
  empathy: 'אמפתיה',
  intuition: 'אינטואיציה',
  impulsivity: 'ספונטניות החלטית',
  overthinking: 'חשיבת יתר',
  rationalization: 'רציונליזציה',
  pragmatism: 'פרגמטיות',
  avoidance: 'צמצום נזקים',
  pigeonApplause: 'מדד הנכונות למחוא כפיים ליונים',
};

export function getQuizPrimaryDimensions(quiz) {
  return quiz?.primaryDimensions || PRIMARY_DIMENSIONS;
}

export function getQuizMeterDimensions(quiz) {
  return quiz?.meterDimensions || getQuizPrimaryDimensions(quiz);
}

export function getQuizSupplementaryDimensions(quiz) {
  return quiz?.supplementaryDimensions ?? (quiz?.primaryDimensions ? [] : SUPPLEMENTARY_DIMENSIONS);
}

export function getQuizAllDimensions(quiz) {
  return [...getQuizPrimaryDimensions(quiz), ...getQuizSupplementaryDimensions(quiz)];
}

export function getQuizDimensionLabels(quiz) {
  return { ...DIMENSION_LABELS, ...(quiz?.dimensionLabels || {}) };
}

export function emptyScoreVector(dimensions = ALL_DIMENSIONS) {
  return Object.fromEntries(dimensions.map((id) => [id, 0]));
}
