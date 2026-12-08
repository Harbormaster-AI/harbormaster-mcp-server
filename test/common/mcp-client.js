const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
const { before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

function setup() {
    let client, transport, workspace;
    before(async () => {
        workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'hm-mcp-test-'));
        transport = new StdioClientTransport({
            command: process.execPath,
            args: [path.resolve(process.env.HM_MCP_ENTRY || 'src/index.js')],
            env: { ...process.env, HM_CLI: 'false', HM_MCP_WORKSPACE: workspace }
        });
        client = new Client({ name: 'hm-mcp-test', version: '1.0.0' });
        await client.connect(transport);
    });
    after(async () => {
        try { if (client) await client.close(); else if (transport) await transport.close(); }
        finally { if (workspace) await fs.rm(workspace, { recursive: true, force: true }); }
    });
    return {
        get client() { return client; },
        get workspace() { return workspace; },
        call: (name, args = {}) => client.callTool({ name, arguments: args }),
        async json(name, args = {}) { return json(await this.call(name, args)); }
    };
}
function text(response) {
    return response.content.filter(x => x.type === 'text').map(x => x.text).join('\n');
}
function json(response) {
    assert.notEqual(response.isError, true, text(response));
    return JSON.parse(text(response));
}
function failure(response, pattern) {
    assert.equal(response.isError, true);
    if (pattern) assert.match(text(response), pattern);
}
module.exports = { setup, text, json, failure };
