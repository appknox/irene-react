import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { FileEndpoints, FileService } from '@irene/api/services/file';
import { buildFile } from '@tests/factories';
import { buildAPITestURL, server } from '@tests/server';

const detailUrl = (id: string) => buildAPITestURL(FileEndpoints.detail(id));

describe('FileService.getFile', () => {
  it('returns the file the server answers with', async () => {
    const file = buildFile({ id: 7 });

    server.use(http.get(detailUrl('7'), () => HttpResponse.json(file)));

    await expect(FileService.getFile(7)).resolves.toEqual(file);
  });
});
