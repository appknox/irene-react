import { useRef, useState } from 'react';

import {
  SBOM_COMPONENT_EXPORT_STATUS,
  type ApiSbomComponentExport,
} from '@irene/api/services/sbom';

import { getApiErrorMessage, unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';
import { useWebsocketRecord } from '@irene/websocket';

import { useExportInventoryComponent } from '@/features/sbom/queries/sbom';

const { PENDING, IN_PROGRESS, COMPLETED } = SBOM_COMPONENT_EXPORT_STATUS;

/** The export being waited for. */
interface ExportRun {
  /** Not known until the request that starts the export is answered. */
  id: string | null;
  /** The exports the websocket finished before then, one of which may be this one. */
  finished: Map<string, ApiSbomComponentExport>;
}

const isRunning = ({ status }: ApiSbomComponentExport) =>
  status === PENDING || status === IN_PROGRESS;

/** Says why the server refused, except for a rate limit, which its countdown tells. */
const sayRefused = unlessRateLimited((error: unknown) =>
  akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'))
);

/** Opens the file of a finished export, or says that it failed. */
function deliver({ status, download_url: url }: ApiSbomComponentExport) {
  if (status === COMPLETED && url) {
    window.open(url, '_blank');
  } else {
    akNotify.error(akMT('sbomModule.componentInventory.exportFailed'));
  }
}

/**
 * Exports the apps of an inventory component to a spreadsheet and opens it.
 *
 * The server builds the file and says over the websocket when it is ready. One
 * export runs at a time, for as long as the component using this stays mounted.
 *
 * @returns Whether an export is running, and what starts one by the component's id.
 */
export function useInventoryExport() {
  const run = useRef<ExportRun | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const request = useExportInventoryComponent();

  const end = () => {
    run.current = null;
    setIsExporting(false);
  };

  const finish = (record: ApiSbomComponentExport) => {
    end();
    deliver(record);
  };

  useWebsocketRecord('sbom-component-export', (record) => {
    const id = String(record.id);

    if (run.current === null || isRunning(record)) {
      return;
    }

    if (run.current.id === null) {
      run.current.finished.set(id, record);
    } else if (run.current.id === id) {
      finish(record);
    }
  });

  const startExport = (componentId: string) => {
    if (run.current !== null) {
      return;
    }

    const started: ExportRun = { id: null, finished: new Map() };

    run.current = started;
    setIsExporting(true);

    /* These callbacks are not called once the page is left, which gives the export up. */
    request.mutate(componentId, {
      onSuccess: (created) => {
        started.id = String(created.id);
        const record = isRunning(created) ? started.finished.get(started.id) : created;

        if (record) {
          finish(record);
        }
      },
      onError: (error) => {
        end();
        sayRefused(error);
      },
    });
  };

  return { isExporting, startExport };
}
