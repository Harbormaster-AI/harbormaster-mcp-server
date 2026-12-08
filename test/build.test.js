const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, text, failure } = require('./common/mcp-client');
const fs = require('node:fs/promises');
const path = require('node:path');
const mcp = setup();

test('List builds', { skip: !process.env.HM_TEST_SYSTEM_ID }, async () => {
    const r = await mcp.json('list_builds', { system_id: process.env.HM_TEST_SYSTEM_ID });
    assert.ok(Array.isArray(r));
});
