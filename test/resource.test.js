const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, text, failure } = require('./common/mcp-client');
const fs = require('node:fs/promises');
const path = require('node:path');
const mcp = setup();

const uris = ['harbormaster://specifications/system-as-code', 'harbormaster://specifications/domain-model'];
test('Resource discovery', async () => {
    const { resources } = await mcp.client.listResources();
    for (const uri of uris) assert.ok(resources.some(r => r.uri === uri), uri);
});
for (const uri of uris) test('Read ' + uri, async () => {
    const { contents } = await mcp.client.readResource({ uri });
    assert.ok(contents.length);
    assert.equal(contents[0].uri, uri);
    assert.equal(contents[0].mimeType, 'text/markdown');
    assert.ok(contents[0].text?.trim());
});
