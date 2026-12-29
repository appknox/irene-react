import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { getOverrideCriteriaText } from '@/components/analysis-risk/override-edit-drawer/criteria';

describe('naming the rule an override is applied under', () => {
  it('names the rule that covers only the open file', () => {
    expect(getOverrideCriteriaText(ENUMS.ANALYSIS_OVERRIDE_CRITERIA.CURRENT_FILE)).toBe(
      akMT('currentFileOnly')
    );
  });

  it('names the rule that covers every later upload', () => {
    expect(getOverrideCriteriaText(ENUMS.ANALYSIS_OVERRIDE_CRITERIA.ALL_FUTURE_UPLOAD)).toBe(
      akMT('allFutureAnalyses')
    );
  });

  it('names nothing where no rule is held', () => {
    expect(getOverrideCriteriaText(null)).toBe('');
    expect(getOverrideCriteriaText('something-else')).toBe('');
  });
});
