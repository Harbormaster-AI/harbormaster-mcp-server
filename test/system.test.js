const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, text, failure } = require('./common/mcp-client');
const fs = require('node:fs/promises');
const path = require('node:path');
const mcp = setup();

test('List systems', async () => {
    assert.ok(Array.isArray(await mcp.json('list_systems')));
});
test('Check certification', { skip: !process.env.HM_TEST_CERT_ID }, async () => {
    const r = await mcp.json('check_system_certification', { cert_id: process.env.HM_TEST_CERT_ID });
    assert.ok(r && typeof r === 'object');
});
test('Regenerate system - Non-existent', async () => {
    failure(
        await mcp.call('regenerate_system', {
            system_id: '10'
        }),
        /failed|not found|does not exist|invalid/i
    );
});