import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  AkCarousel,
  AkCarouselContent,
  AkCarouselDots,
  AkCarouselItem,
  AkCarouselNext,
  AkCarouselPrevious,
} from '@irene/ui/ak-carousel';

import { AkTypography } from '@irene/ui/ak-typography';
import { StorySection } from '@irene/ui/story-layout';

const SLIDES = [
  { title: 'Findings by severity', body: 'Critical and high findings across every app.' },
  { title: 'Findings over time', body: 'How the open findings have moved build by build.' },
  { title: 'Apps by risk', body: 'The apps with the most open findings first.' },
  { title: 'Fixed findings', body: 'What was resolved since the last scan.' },
];

const meta = {
  title: 'Components/AkCarousel',
  component: AkCarousel,
  tags: ['autodocs'],
  argTypes: {
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
  },
  args: { orientation: 'horizontal', 'aria-label': 'Charts' },
} satisfies Meta<typeof AkCarousel>;

export default meta;

type Story = StoryObj<typeof meta>;

/** One card per slide, sized so the frame has something to clip. */
function _Slides() {
  return (
    <AkCarouselContent>
      {SLIDES.map((slide) => (
        <AkCarouselItem key={slide.title}>
          <div className="flex h-40 flex-col justify-center gap-2 rounded-sm border border-border p-5">
            <AkTypography variant="h6">{slide.title}</AkTypography>

            <AkTypography variant="body2" color="textSecondary">
              {slide.body}
            </AkTypography>
          </div>
        </AkCarouselItem>
      ))}
    </AkCarouselContent>
  );
}

/** Previous and Next either side of the dots, under the slides, as the chat card places them. */
export const Playground: Story = {
  render: (args) => (
    <AkCarousel {...args} className="w-120">
      <_Slides />

      <div className="mt-3 flex items-center justify-between">
        <AkCarouselPrevious aria-label="Previous chart" />

        <AkCarouselDots label={(position) => `Show chart ${position}`} />

        <AkCarouselNext aria-label="Next chart" />
      </div>
    </AkCarousel>
  ),
};

/** The dots alone, which is all a carousel needs when the slides are swiped or dragged. */
export const DotsOnly: Story = {
  name: 'Dots only',
  render: (args) => (
    <StorySection title="dots" className="w-120">
      <AkCarousel {...args} className="w-full">
        <_Slides />

        <AkCarouselDots className="mt-3" label={(position) => `Show chart ${position}`} />
      </AkCarousel>
    </StorySection>
  ),
};

/** The slides wrap round, so Previous and Next never disable. */
export const Looping: Story = {
  render: (args) => (
    <AkCarousel {...args} opts={{ loop: true }} className="w-120">
      <_Slides />

      <div className="mt-3 flex items-center justify-center gap-3">
        <AkCarouselPrevious aria-label="Previous chart" />

        <AkCarouselNext aria-label="Next chart" />
      </div>
    </AkCarousel>
  ),
};
