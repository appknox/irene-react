import type { Meta, StoryObj } from '@storybook/react-vite';

import { ENUMS } from '@irene/enums';

import {
  AkProjectCard,
  AkProjectCardField,
  AkProjectCardHeader,
  AkProjectCardRow,
  AkProjectCardScanStatus,
  AkProjectCardSection,
  AkProjectCardTags,
} from '@irene/ui/ak-project-card';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { StorySection } from '@irene/ui/story-layout';

const meta = {
  title: 'Components/AkProjectCard',
  component: AkProjectCard,
  tags: ['autodocs'],
  args: { children: null },
} satisfies Meta<typeof AkProjectCard>;

export default meta;

type Story = StoryObj<typeof meta>;

const menu = (
  <AkIconButton size="small" aria-label="Actions">
    <AkIcon name="material-symbols:more-vert" className="size-5" />
  </AkIconButton>
);

/** The parts composed as the project listing composes them. */
export const Composed: Story = {
  render: () => (
    <StorySection title="Composed">
      <div className="w-80">
        <AkProjectCard href="#">
          <AkProjectCardHeader
            title="MFVA"
            subtitle="com.appknox.mfva"
            subtitleTitle="com.appknox.mfva"
            action={menu}
          />

          <AkProjectCardRow divided={false}>
            <AkProjectCardField label="File ID" value="206361" />

            <AkPlatformIcon platform={ENUMS.PLATFORM.ANDROID} />
          </AkProjectCardRow>

          <AkProjectCardRow>
            <AkProjectCardField label="Version" value="1.1.1" />

            <AkProjectCardField label="Version Code" value="26" />
          </AkProjectCardRow>

          <AkProjectCardRow className="px-4.25">
            <div className="flex items-center gap-1.75">
              <AkProjectCardScanStatus label="Static" state="done" />

              <AkProjectCardScanStatus label="Dynamic" state="pending" />

              <AkProjectCardScanStatus label="API" state="requested" />
            </div>

            <AkIcon name="material-symbols:event" className="size-5.25 text-foreground" />
          </AkProjectCardRow>

          <AkProjectCardSection className="flex flex-1 items-center justify-center p-6">
            <AkTypography variant="body2">the findings chart goes here</AkTypography>
          </AkProjectCardSection>

          <AkProjectCardTags
            label="Tags"
            tags={[
              { id: 1, name: 'payments' },
              { id: 2, name: 'retail' },
            ]}
            emptyMessage="No Tags Available"
          />
        </AkProjectCard>
      </div>
    </StorySection>
  ),
};

/** An app with no icon, no tags and a version still being read. */
export const Sparse: Story = {
  render: () => (
    <StorySection title="Sparse">
      <div className="w-80">
        <AkProjectCard>
          <AkProjectCardHeader title="An app" subtitle="com.example.app" />

          <AkProjectCardRow divided={false}>
            <AkProjectCardField label="Version" value="" isPending />

            <AkPlatformIcon platform={ENUMS.PLATFORM.IOS} />
          </AkProjectCardRow>

          <AkProjectCardTags label="Tags" tags={[]} emptyMessage="No Tags Available" />
        </AkProjectCard>
      </div>
    </StorySection>
  ),
};

/** Each state a scan is read in. */
export const ScanStates: Story = {
  render: () => (
    <StorySection title="Scan states">
      <div className="flex items-center gap-4">
        <AkProjectCardScanStatus label="Done" state="done" />

        <AkProjectCardScanStatus label="Pending" state="pending" />

        <AkProjectCardScanStatus label="Requested" state="requested" />
      </div>
    </StorySection>
  ),
};
