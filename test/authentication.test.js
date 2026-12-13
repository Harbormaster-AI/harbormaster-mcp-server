const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, text, failure } = require('./common/mcp-client');
const fs = require('node:fs/promises');
const path = require('node:path');
const mcp = setup();


test('Get identity', async () => {
    const r = await mcp.json('get_identity');
    assert.equal(typeof r.authenticated, 'boolean');
    assert.ok('identity' in r && 'endpoint' in r);
});
