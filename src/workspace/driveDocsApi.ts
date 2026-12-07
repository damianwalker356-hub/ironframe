export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
}

export interface GoogleDocContent {
  documentId: string;
  title: string;
  bodyText: string;
}

interface DocsParagraphElement {
  textRun?: { content?: string };
}

interface DocsStructuralElement {
  paragraph?: { elements?: DocsParagraphElement[] };
  table?: {
    tableRows?: Array<{
      tableCells?: Array<{
        content?: DocsStructuralElement[];
      }>;
    }>;
  };
}

export interface DocsApiResponse {
  documentId: string;
  title?: string;
  body?: {
    content?: DocsStructuralElement[];
  };
}

/**
 * Pure parser extracting plain readable text from Google Docs v1 JSON structure.
 */
export function extractGoogleDocText(doc: DocsApiResponse): GoogleDocContent {
  const lines: string[] = [];

  const walk = (elements?: DocsStructuralElement[]) => {
    if (!elements) return;
    for (const el of elements) {
      if (el.paragraph?.elements) {
        let line = '';
        for (const run of el.paragraph.elements) {
          if (run.textRun?.content) {
            line += run.textRun.content;
          }
        }
        if (line.trim().length > 0) {
          lines.push(line.replace(/\n+$/, ''));
        }
      } else if (el.table?.tableRows) {
        for (const row of el.table.tableRows) {
          const cells = (row.tableCells ?? []).map((cell) => {
            const parts: string[] = [];
            for (const c of cell.content ?? []) {
              if (c.paragraph?.elements) {
                parts.push(
                  c.paragraph.elements
                    .map((e) => e.textRun?.content ?? '')
                    .join('')
                    .trim(),
                );
              }
            }
            return parts.join(' ');
          });
          lines.push(cells.join(' | '));
        }
      }
    }
  };

  walk(doc.body?.content);

  return {
    documentId: doc.documentId,
    title: doc.title ?? 'Untitled Document',
    bodyText: lines.join('\n'),
  };
}

export async function listDriveFiles(
  accessToken: string,
  query = '',
): Promise<DriveFileSummary[]> {
  const qParts = ['trashed = false'];
  if (query.trim().length > 0) {
    const escaped = query.trim().replace(/'/g, "\\'");
    qParts.push(`name contains '${escaped}'`);
  }
  const params = new URLSearchParams({
    pageSize: '25',
    fields: 'files(id,name,mimeType,modifiedTime,size)',
    orderBy: 'modifiedTime desc',
    q: qParts.join(' and '),
  });
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Drive API error (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return data.files ?? [];
}

export async function readDriveFileText(
  accessToken: string,
  file: DriveFileSummary,
): Promise<{ title: string; text: string }> {
  if (file.mimeType === 'application/vnd.google-apps.document') {
    const res = await fetch(`https://docs.googleapis.com/v1/documents/${encodeURIComponent(file.id)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Docs API error (${res.status}): ${await res.text()}`);
    }
    const doc = (await res.json()) as DocsApiResponse;
    const parsed = extractGoogleDocText(doc);
    return { title: parsed.title, text: parsed.bodyText };
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!res.ok) {
    throw new Error(`Drive download error (${res.status}): ${await res.text()}`);
  }
  const text = await res.text();
  return { title: file.name, text };
}

export async function createEngineBuildPlanDoc(
  accessToken: string,
  title: string,
  bodyContent: string,
): Promise<{ documentId: string; title: string }> {
  const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });
  if (!createRes.ok) {
    throw new Error(`Docs create error (${createRes.status}): ${await createRes.text()}`);
  }
  const created = (await createRes.json()) as { documentId: string; title: string };

  const updateRes = await fetch(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(created.documentId)}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: 1 },
              text: bodyContent,
            },
          },
        ],
      }),
    },
  );
  if (!updateRes.ok) {
    throw new Error(`Docs write error (${updateRes.status}): ${await updateRes.text()}`);
  }

  return created;
}

export async function uploadZipToDrive(
  accessToken: string,
  fileName: string,
  zipBlob: Blob,
): Promise<DriveFileSummary> {
  const metadata = {
    name: fileName,
    mimeType: 'application/zip',
  };
  const boundary = 'ironframe_drive_multipart_boundary';
  const metaPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/zip\r\n\r\n`;
  const endPart = `\r\n--${boundary}--`;
  const bodyBlob = new Blob([metaPart, zipBlob, endPart]);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: bodyBlob,
    },
  );
  if (!res.ok) {
    throw new Error(`Drive upload error (${res.status}): ${await res.text()}`);
  }
  return (await res.json()) as DriveFileSummary;
}
