import {
  AkDrawer,
  AkDrawerBody,
  AkDrawerContent,
  AkDrawerHeader,
  AkDrawerTrigger,
} from '@irene/ui/ak-drawer';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';

import { SAMPLE_ACTIVE_INDEX, SAMPLE_ROLE, SAMPLE_STEPS } from '../utils/sample-steps';
import { StepsTable } from './steps-table';

const NOTES = [
  'dastAutomation.loginScenarioSample.note1',
  'dastAutomation.loginScenarioSample.note2',
  'dastAutomation.loginScenarioSample.note3',
  'dastAutomation.loginScenarioSample.note4',
  'dastAutomation.loginScenarioSample.note5',
  'dastAutomation.loginScenarioSample.note6',
] as const;

interface LoginSampleDrawerProps {
  projectId: string;
  scenarioId: number;
}

/**
 * A worked login a reader can copy, and the notes that explain it.
 *
 * The example is the screen's own table, drawn read-only, so a reader sees the
 * controls they will fill in rather than a separate rendering of them.
 *
 * @param props.projectId - The project the scenario belongs to.
 * @param props.scenarioId - The scenario the example is shown beside.
 */
export function LoginSampleDrawer({ projectId, scenarioId }: Readonly<LoginSampleDrawerProps>) {
  return (
    <AkDrawer>
      <AkDrawerTrigger asChild>
        <AkButton data-test-scenario-v2-sample-open>{akMT('dastAutomation.viewSample')}</AkButton>
      </AkDrawerTrigger>

      <AkDrawerContent className="w-237.5" data-test-scenario-v2-sample>
        <AkDrawerHeader
          title={akMT('dastAutomation.viewSample')}
          closeLabel={akMT('close')}
          className="px-3.5"
        />

        <AkDrawerBody noGutter className="flex flex-col gap-5.25 p-7">
          <StepsTable
            isReadOnly
            isFirstRole
            isLastRole
            activeSampleIndex={SAMPLE_ACTIVE_INDEX}
            projectId={projectId}
            scenarioId={scenarioId}
            platform={null}
            role={SAMPLE_ROLE}
            steps={SAMPLE_STEPS}
            errors={new Map()}
            editedKeys={new Set()}
            deleteReason=""
            onStepsChange={() => undefined}
            onClearError={() => undefined}
          />

          <div className="flex flex-col gap-2.5" data-test-scenario-v2-sample-notes>
            <AkTypography variant="body1" fontWeight="bold" className="mb-3.5">
              {akMT('note')}
            </AkTypography>

            <ol className="list-decimal pl-4.5">
              {NOTES.map((note) => (
                <li key={note} className="mb-1 last:mb-0">
                  <AkTypography variant="body2">{akMT(note)}</AkTypography>
                </li>
              ))}
            </ol>
          </div>
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}
