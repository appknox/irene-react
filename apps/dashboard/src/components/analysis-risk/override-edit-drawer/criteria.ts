import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

/**
 * Names the rule an overridden severity is applied under.
 *
 * @param criteria - The rule, absent where none is held.
 * @returns The rule's name, empty where none is held or it is not one of ours.
 */
export const getOverrideCriteriaText = (criteria: string | null) => {
  switch (criteria) {
    case ENUMS.ANALYSIS_OVERRIDE_CRITERIA.CURRENT_FILE:
      return akMT('currentFileOnly');

    case ENUMS.ANALYSIS_OVERRIDE_CRITERIA.ALL_FUTURE_UPLOAD:
      return akMT('allFutureAnalyses');

    default:
      return '';
  }
};
