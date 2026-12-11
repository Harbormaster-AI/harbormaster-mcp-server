const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, text, failure } = require('./common/mcp-client');
const fs = require('node:fs/promises');
const path = require('node:path');
const mcp = setup();

test('MCP ping', async () => {
    const r = await mcp.call('ping');
    assert.notEqual(r.isError, true);
    assert.equal(text(r), 'PONG - MCP response received');
});
test('Server identity', () => {
    const identity = mcp.client.getServerVersion();
    assert.equal(identity.name, 'harbormaster-mcp-server');
    assert.ok(identity.version);
});
test('Discover all 29 active tools and schemas', async () => {
    const expected = (
        'ping verify_authentication login logout check_login get_identity ' +
        'list_system_as_code_examples get_system_as_code_example use_system_as_code_example list_models list_model_industries ' +
        'list_model_categories get_model_profile upload_model download_model validate_model delete_model list_blueprints ' +
        'get_blueprint_profile generate_system regenerate_system list_systems delete_system check_system_certification ' +
        'list_builds upload_blueprint download_blueprint validate_blueprint check_blueprint_certification'
    ).split(' ');

    const { tools } = await mcp.client.listTools();

    assert.equal(tools.length, expected.length);
    assert.deepEqual(tools.map(x => x.name).sort(), expected.sort());

    for (const tool of tools) {
        assert.ok(tool.description?.trim(), tool.name);
        assert.equal(tool.inputSchema.type, 'object', tool.name);
    }
});