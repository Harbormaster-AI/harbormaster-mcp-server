const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, text, failure } = require('./common/mcp-client');
const fs = require('node:fs/promises');
const path = require('node:path');
const mcp = setup();

test('Reject unconfirmed model deletion', async () => {
    const r = await mcp.json('delete_model', { name: 'mcp-test-never-delete', confirm: false });
    assert.equal(r.success, false);
    assert.match(r.message, /not confirmed/i);
});
test('Reject unconfirmed system deletion', async () => {
    let r;
    try { r = await mcp.call('delete_system', { name: 'mcp-test-never-delete', confirm: false }); }
    catch (e) { assert.equal(e.code, -32602); return; }
    failure(r);
});
test('Reject generation path traversal', async () => {
    failure(await mcp.call('generate_system', { yaml_content: 'test: true', file_name: '../system.yaml' }), /simple file name/i);
});
test('Reject generation invalid extension', async () => {
    failure(await mcp.call('generate_system', { yaml_content: 'test: true', file_name: 'system.txt' }), /must end/i);
});
test('Reject invalid example name', async () => {
    failure(await mcp.call('use_system_as_code_example', { name: '../example' }), /invalid example name/i);
});
test('Reject missing validation file', async () => {
    failure(await mcp.call('validate_model', { file_path: path.join(mcp.workspace, 'missing.yaml') }), /file not found/i);
});
