import test from 'node:test';
import assert from 'node:assert/strict';
import { extractGoogleDocText } from './driveDocsApi';

test('extractGoogleDocText flattens paragraphs and tables cleanly', () => {
  const parsed = extractGoogleDocText({
    documentId: 'doc-123',
    title: 'Sector 09 Asset Spec',
    body: {
      content: [
        {
          paragraph: {
            elements: [{ textRun: { content: 'Modular Kitbash Rules\n' } }],
          },
        },
        {
          table: {
            tableRows: [
              {
                tableCells: [
                  { content: [{ paragraph: { elements: [{ textRun: { content: 'Piece' } }] } }] },
                  { content: [{ paragraph: { elements: [{ textRun: { content: 'Tris' } }] } }] },
                ],
              },
              {
                tableCells: [
                  { content: [{ paragraph: { elements: [{ textRun: { content: 'BunkerWall' } }] } }] },
                  { content: [{ paragraph: { elements: [{ textRun: { content: '240' } }] } }] },
                ],
              },
            ],
          },
        },
      ],
    },
  });

  assert.equal(parsed.documentId, 'doc-123');
  assert.equal(parsed.title, 'Sector 09 Asset Spec');
  assert.equal(
    parsed.bodyText,
    'Modular Kitbash Rules\nPiece | Tris\nBunkerWall | 240',
  );
});
