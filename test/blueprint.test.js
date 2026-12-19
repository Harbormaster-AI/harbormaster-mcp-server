const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, text, failure } = require('./common/mcp-client');
const fs = require('node:fs/promises');
const path = require('node:path');
const mcp = setup();

test('Blueprint list', async () => {
    const result = await mcp.json('list_blueprints');
    assert.ok(Array.isArray(result) && result.length > 0);
    for (const b of result) {
        assert.ok(b.identity.id, 'Blueprint identifier missing');
        assert.ok(b.identity.name, 'Blueprint name missing');
    }
});
test('Blueprint list - Filtered', async () => {
    const result = await mcp.json('list_blueprints', { filter: 'ASP.NET' });
    assert.ok(Array.isArray(result) && result.length > 0);
    for (const b of result) assert.match(b.identity.name + ' ' + b.id, /ASP\.NET/i);
});
test('Blueprint profile - Existent', async () => {
    const result = await mcp.json('get_blueprint_profile', { name: 'ASP.NET-10' });
    assert.match(JSON.stringify(result), /Certification/i);
});
test('Blueprint profile - Non-existent', async () => {
    failure(await mcp.call('get_blueprint_profile', { name: 'foo' }), /No profile found for foo/i);
});
test('Blueprint profile - Schema', async () => {
    const { tools } = await mcp.client.listTools();
    const tool = tools.find(t => t.name === 'get_blueprint_profile');
    assert.ok(tool);
    assert.equal(tool.inputSchema.properties.name.type, 'string');
    assert.ok(tool.inputSchema.required.includes('name'));
});

test('Validate blueprint - Unauthorized in Community mode', async () => {
    const result = await mcp.json('validate_blueprint', {
        gitCloneURL: 'https://github.com/Harbormaster-AI/test.git'
    });

    assert.match(String(result.errMessages), /Unauthorized/i);
});

test('Upload blueprint - Unauthorized in Community mode', async () => {
    const result = await mcp.json('upload_blueprint', {
        gitCloneURL: 'https://github.com/Harbormaster-AI/test.git'
    });

    assert.match(String(result.errMessages), /Unauthorized/i);
});

test('Download blueprint - Unauthorized in Community mode', async () => {
    const result = await mcp.json('download_blueprint', {
        name: 'Spring Boot 4.0'
    });

    assert.match(String(result.errMessages), /Unauthorized/i);
});
