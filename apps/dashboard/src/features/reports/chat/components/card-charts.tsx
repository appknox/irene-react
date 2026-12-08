import { useEffect, useState, type RefObject } from 'react';

import {
  AkCarousel,
  AkCarouselContent,
  AkCarouselDots,
  AkCarouselItem,
  type AkCarouselApi,
} from '@irene/ui/ak-carousel';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiReportPreviewChart } from '@irene/api/services/report';

import { CardChart } from '@/features/reports/chat/components/card-chart';
import { chartTitle } from '@/features/reports/report-view/chart/chart-title';

interface CardChartsProps {
  charts: ApiReportPreviewChart[];
  /** The chart in view, from 0. */
  selected: number;
  onSelect: (index: number) => void;
  /** Holds the chart in view, so Download chart saves the one the reader sees. */
  chartRef: RefObject<HTMLDivElement | null>;
}

/**
 * A report's charts in the chat card. One chart is drawn as it is; several
 * slide one at a time (dragged, swiped, or with the arrow keys), with the
 * chart's name above and a dot for each below, the one in view filled, so the
 * card keeps its height however many charts the report draws.
 *
 * @param props.charts - The charts with rows to draw.
 * @param props.selected - The chart in view.
 * @param props.onSelect - Receives the chart that slides into view.
 * @param props.chartRef - Set on the chart in view.
 */
export function CardCharts({ charts, selected, onSelect, chartRef }: Readonly<CardChartsProps>) {
  const [api, setApi] = useState<AkCarouselApi>();

  /* The carousel says which slide is in view; the card keeps it, for its download. */
  useEffect(() => {
    if (!api) {
      return;
    }

    const select = () => onSelect(api.selectedScrollSnap());

    api.on('select', select);

    return () => {
      api.off('select', select);
    };
  }, [api, onSelect]);

  if (charts.length === 1) {
    const [chart] = charts;

    return (
      <div ref={chartRef} className="p-4" data-test-report-card-chart>
        <CardChart
          chart={chart.chart}
          rows={chart.data}
          columns={chart.columns}
          previous={chart.previous}
          compare={chart.compare}
        />
      </div>
    );
  }

  const current = charts[selected] ?? charts[0];

  return (
    <AkCarousel
      setApi={setApi}
      aria-label={akMT('reportModule.chat.chartSlides')}
      className="pt-3 pb-3"
      data-test-report-card-charts
    >
      <AkTypography
        variant="body2"
        fontWeight="medium"
        className="truncate px-4"
        aria-live="polite"
        data-test-report-card-chart-title
      >
        {current.title || chartTitle(current.chart, current.columns)}
      </AkTypography>

      <AkCarouselContent>
        {charts.map((chart, index) => (
          <AkCarouselItem key={chart.id} aria-hidden={index !== selected || undefined}>
            <div
              ref={index === selected ? chartRef : undefined}
              className="p-4"
              data-test-report-card-chart
            >
              <CardChart
                chart={chart.chart}
                rows={chart.data}
                columns={chart.columns}
                previous={chart.previous}
                compare={chart.compare}
              />
            </div>
          </AkCarouselItem>
        ))}
      </AkCarouselContent>

      <AkCarouselDots label={(position) => akMT('reportModule.chat.goToChart', { position })} />
    </AkCarousel>
  );
}
