import test from 'node:test';
import assert from 'node:assert/strict';
import { CPP_ENGINE_KIT_FILES } from './cppEngineKit';
import { ROBLOX_KIT_FILES } from './robloxEngineKit';
import { buildZipBlob } from './zipBuilder';

test('buildZipBlob packages both C++20 and Roblox Luau kits with valid PKZIP signatures', async () => {
  for (const [prefix, files] of [
    ['ironframe-engine', CPP_ENGINE_KIT_FILES],
    ['ironframe-roblox-luau', ROBLOX_KIT_FILES],
  ] as const) {
    const blob = buildZipBlob(
      files.map((f) => ({ path: `${prefix}/${f.path}`, content: f.content })),
    );
    const buf = new Uint8Array(await blob.arrayBuffer());
    assert.equal(buf[0], 0x50);
    assert.equal(buf[1], 0x4b);
    assert.equal(buf[2], 0x03);
    assert.equal(buf[3], 0x04);

    const eocdOffset = buf.length - 22;
    assert.equal(buf[eocdOffset], 0x50);
    assert.equal(buf[eocdOffset + 1], 0x4b);
    assert.equal(buf[eocdOffset + 2], 0x05);
    assert.equal(buf[eocdOffset + 3], 0x06);

    const view = new DataView(buf.buffer);
    const entryCount = view.getUint16(eocdOffset + 8, true);
    assert.equal(entryCount, files.length);
  }
});
