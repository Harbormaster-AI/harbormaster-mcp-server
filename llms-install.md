# Harbormaster MCP Server — Automated Installation

## Package

- Name: Harbormaster
- npm package: `@system-as-code/mcp-server`
- Transport: stdio
- Repository: https://github.com/Harbormaster-AI/harbormaster-mcp-server
- Platform: https://www.harbormaster.net

## Installation Instructions for AI Agents

Install and configure Harbormaster using the publicly published npm package.

Do not clone the repository, build the server from source, install the SDK separately, or use a Claude Desktop MCP bundle.

Add the following entry to the host's MCP server configuration, preserving all existing server entries:

```json
{
    "mcpServers": {
        "harbormaster": {
            "command": "npx",
            "args": [
                "-y",
                "@system-as-code/mcp-server@latest"
            ]
        }
    }
}
```

If the host requires a platform-specific command launcher, adapt the launcher while preserving the npm package and arguments.

Do not use absolute filesystem paths or require a global npm installation.

## Connection Verification

After configuring the server:

1. Establish the MCP connection.
2. Invoke `get_support_information` to verify connectivity and report the MCP Server and SDK versions.
3. Invoke `ping` to verify server responsiveness.
4. Invoke `login` to initiate GitHub device authentication.
5. Present the authentication URL and device code to the user.
6. Allow the user to complete authentication.
7. Invoke `get_identity` to confirm successful authentication.
8. Invoke `list_blueprints` to verify access to the engineering blueprint marketplace.

Authentication requires user participation. Do not request GitHub passwords or personal access tokens.

## Successful Installation Criteria

Installation is successful when:

- The server establishes an MCP connection.
- MCP tools are discoverable.
- Server and SDK versions are reported.
- The user successfully authenticates.
- Available engineering blueprints are returned.

No software system needs to be generated to verify installation.