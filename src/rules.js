import { QUESTION_IDS } from './questions.js';

export const RESULT_LEVELS = {
  URGENT: 'urgent',
  GYNECOLOGIST: 'gynecologist',
  GENERAL: 'general',
};

/**
 * Evaluates Step C guidance using the exact rule order:
 * 1. Dizzy/fainted = Yes, OR pain = Severe, OR pad every hour = Yes,
 *    OR pregnant with heavy or unusual bleeding -> "Go to a hospital now"
 * 2. Pregnant, OR heavy or unusual bleeding, OR periods/bleeding mentioned
 *    -> "See a Gynecologist"
 * 3. Otherwise -> "Start with a General Physician or Gynecologist"
 */
export function evaluateRules(answers = {}, keywords = {}) {
  const isDizzy = answers[QUESTION_IDS.DIZZY] === 'Yes';
  const isSeverePain = answers[QUESTION_IDS.PAIN] === 'Severe';
  const isSoakingPad = answers[QUESTION_IDS.PAD_EVERY_HOUR] === 'Yes';
  const isPregnant = answers[QUESTION_IDS.PREGNANT] === 'Yes';
  const isHeavyOrUnusualBleeding =
    answers[QUESTION_IDS.BLEEDING] === 'Heavy or unusual';
  const isPregnantWithHeavyBleeding = isPregnant && isHeavyOrUnusualBleeding;

  // Rule 1: Emergency warning signs
  if (
    isDizzy ||
    isSeverePain ||
    isSoakingPad ||
    isPregnantWithHeavyBleeding
  ) {
    const reasons = [];
    if (isDizzy) {
      reasons.push('feeling dizzy or fainting');
    }
    if (isSeverePain) {
      reasons.push('severe pain');
    }
    if (isSoakingPad) {
      reasons.push('soaking a pad every hour for several hours');
    }
    if (isPregnantWithHeavyBleeding) {
      reasons.push('heavy or unusual bleeding with possible pregnancy');
    }

    const reasonText =
      reasons.length === 1
        ? `Because you reported ${reasons[0]}, please get urgent medical care right away.`
        : `Because you reported ${reasons.join(' and ')}, please get urgent medical care right away.`;

    return {
      rule: 1,
      level: RESULT_LEVELS.URGENT,
      title: 'Go to a hospital now',
      reason: reasonText,
      isUrgent: true,
    };
  }

  // Rule 2: Gynecologist recommended
  const periodsOrBleedingMentioned = Boolean(
    keywords?.periods || keywords?.bleeding
  );

  if (isPregnant || isHeavyOrUnusualBleeding || periodsOrBleedingMentioned) {
    let reason = 'Your symptoms mention periods or bleeding, so a gynecologist is the best doctor to see.';
    if (isPregnant) {
      reason = 'Because you are or could be pregnant, a gynecologist is the right specialist to see.';
    } else if (isHeavyOrUnusualBleeding) {
      reason = 'Heavy or unusual bleeding should be checked by a gynecologist.';
    }

    return {
      rule: 2,
      level: RESULT_LEVELS.GYNECOLOGIST,
      title: 'See a Gynecologist',
      reason,
      isUrgent: false,
    };
  }

  // Rule 3: Default recommendation
  return {
    rule: 3,
    level: RESULT_LEVELS.GENERAL,
    title: 'Start with a General Physician or Gynecologist',
    reason:
      'No urgent warning signs or period-related bleeding were noted, so either doctor can help evaluate this.',
    isUrgent: false,
  };
}
