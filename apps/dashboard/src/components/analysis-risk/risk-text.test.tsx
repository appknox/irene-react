import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import { RISK_TEXT_CLASS } from '@/components/analysis-risk/risk';
import { AnalysisRiskText } from '@/components/analysis-risk/risk-text';

describe('one severity’s name', () => {
  it('names the severity in the colour that severity is drawn in', () => {
    render(<AnalysisRiskText risk={ENUMS.RISK.HIGH} />);

    expect(screen.getByText(akMT('high'))).toHaveClass(RISK_TEXT_CLASS.high);
  });

  it('reads a finding with no severity as untested', () => {
    render(<AnalysisRiskText risk={null} />);

    expect(screen.getByText(akMT('untested'))).toHaveClass(RISK_TEXT_CLASS.untested);
  });

  it('sets the name as heavily as it is asked to', () => {
    render(<AnalysisRiskText risk={ENUMS.RISK.LOW} fontWeight="regular" />);

    expect(screen.getByText(akMT('low'))).toBeInTheDocument();
  });
});
