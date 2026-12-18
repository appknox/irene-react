import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';

interface RaspSectionPageProps {
  title: string;
  subtitle: string;
}

/**
 * One RASP section before its screen is ported: its heading, and a line saying
 * the screen comes next.
 *
 * @param props.title - The section, as the navigation names it.
 * @param props.subtitle - What the section is for, in a line.
 */
export function RaspSectionPage({ title, subtitle }: Readonly<RaspSectionPageProps>) {
  return (
    <section className="flex flex-col gap-5.25 p-7" data-test-rasp-section-page>
      <div className="flex flex-col gap-1">
        <AkTypography tag="h1" variant="h5" fontWeight="bold" data-test-rasp-section-title>
          {title}
        </AkTypography>

        <AkTypography variant="body2" color="textSecondary" data-test-rasp-section-subtitle>
          {subtitle}
        </AkTypography>
      </div>

      <AkTypography color="textSecondary" data-test-rasp-section-empty>
        {akMT('rasp.screenComesNext')}
      </AkTypography>
    </section>
  );
}
