import { supabase } from '../lib/supabase';

export const FAIL_XP_PENALTY = -50;

/**
 * Mirrors server-side `handle_new_result_xp` grading point rules:
 * - Failed test (`result_status === 'fail'`): -50 XP negative penalty
 * - Passed test: +50 base XP + 10 XP per mark scored + merit bonus (>=90%: +50, >=75%: +25, >=50%: +15)
 */
export const calculateEarnedXp = (
  marksObtained: number,
  percentage: number,
  resultStatus: string
): number => {
  if (resultStatus === 'fail') {
    return FAIL_XP_PENALTY;
  }

  const marks = Number(marksObtained) || 0;
  const pct = Number(percentage) || 0;
  const meritBonus = pct >= 90 ? 50 : pct >= 75 ? 25 : pct >= 50 ? 15 : 0;

  return 50 + Math.round(marks * 10) + meritBonus;
};

/**
 * Deletes server-side daily quest attempt/answer/result data for the signed-in student
 * whenever all allowed reattempts (`max_attempts`) for that Daily Bite have been used.
 */
export const cleanupFinishedDailyQuestsForStudent = async (): Promise<void> => {
  try {
    const { error } = await supabase.rpc('cleanup_finished_daily_quests');
    if (error) {
      // Safe no-op if SQL cleanup RPC hasn't been installed yet
      console.debug('Daily quest cleanup RPC notice:', error.message);
    }
  } catch (err) {
    console.debug('Daily quest cleanup exception:', err);
  }
};
