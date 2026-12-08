const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, text, failure } = require('./common/mcp-client');
const fs = require('node:fs/promises');
const path = require('node:path');
const mcp = setup();

const name = process.env.HM_TEST_EXAMPLE;
test('List examples', async () => {
    const r = await mcp.json('list_system_as_code_examples');
    assert.ok(r && typeof r === 'object' && Object.keys(r).length);
});
test('Retrieve example YAML', { skip: !name }, async () => {
    const r = await mcp.call('get_system_as_code_example', { name });
    assert.notEqual(r.isError, true);
    assert.ok(text(r).trim());
});
test('Copy example and prevent overwrite', { skip: !name }, async () => {
    const r = await mcp.json('use_system_as_code_example', { name });
    assert.equal(path.dirname(r.filePath), mcp.workspace);
    assert.ok((await fs.readFile(r.filePath, 'utf8')).trim());
    failure(await mcp.call('use_system_as_code_example', { name }));
});
