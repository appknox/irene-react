import { useState, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';

import { AddScenarioModal } from './add-scenario-modal';

interface ScenarioSectionProps {
  title: ReactNode;
  adding?: boolean;
  onAdd: (name: string, isActive: boolean) => void;
  children: ReactNode;
}

/**
 * The frame both scenario generations are drawn in: the heading, the way in,
 * and whichever table the generation keeps.
 *
 * @param props.title - What this generation of scenarios is called.
 * @param props.adding - Whether an add is in flight.
 * @param props.onAdd - Called with the name and whether the new scenario starts active.
 * @param props.children - The generation's own table.
 */
export function ScenarioSection({
  title,
  adding,
  onAdd,
  children,
}: Readonly<ScenarioSectionProps>) {
  const [isAdding, setIsAdding] = useState(false);

  return (
    <div className="flex w-full flex-col gap-3.5">
      <div className="flex w-full justify-between gap-1.75">
        <div className="flex max-w-175 flex-col">
          <AkTypography fontWeight="bold" gutterBottom>
            {title}
          </AkTypography>

          <AkTypography variant="body2" color="textSecondary" gutterBottom>
            {akMT('dastAutomation.scenarioListDesc')}
          </AkTypography>
        </div>

        <AkButton
          variant="outlined"
          className="min-w-27.5"
          onClick={() => setIsAdding(true)}
          data-test-dast-automation-add-scenario-button
        >
          {akMT('dastAutomation.addScenario')}
        </AkButton>
      </div>

      {children}

      <AddScenarioModal
        open={isAdding}
        saving={adding}
        onClose={() => setIsAdding(false)}
        onAdd={(name, isActive) => {
          onAdd(name, isActive);
          setIsAdding(false);
        }}
      />
    </div>
  );
}
