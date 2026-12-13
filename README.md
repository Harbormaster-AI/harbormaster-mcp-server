# Harbormaster MCP Server

**Architecture-driven software engineering for AI assistants.**

Harbormaster brings System-as-Code engineering automation into MCP-compatible AI environments. It enables developers to design, generate, verify and deliver complete software systems using reusable engineering blueprints and domain models.

Rather than relying exclusively on AI-generated source code, Harbormaster applies explicit engineering knowledge to produce repeatable, verifiable software outcomes.

[Harbormaster website](https://harbormaster.net) · [Harbormaster platform](https://platform.harbormaster.net) · [Model Context Protocol](https://modelcontextprotocol.io)

## How it works

```mermaid
flowchart TD
    A[Claude Desktop / MCP client] --> B[Harbormaster MCP Server]
    B --> C[Harbormaster SDK]
    C --> D[Harbormaster Platform]
    E[Domain Model] --> G[System-as-Code compilation]
    F[Engineering Blueprint] --> G
    D --> G
    G --> H[Automated Verification]
    H --> I[Software Delivery]
```

- **Domain models** describe business entities, relationships, value objects and enumerations independently of implementation technology.
- **Engineering blueprints** encapsulate reusable architecture, implementation patterns and technology-specific engineering knowledge.
- **System-as-Code** expresses the selected model, blueprint and system configuration in YAML.
- **Verification** evaluates generated outcomes through automated engineering checks, builds, tests and applicable runtime and delivery checks.

## Supported engineering blueprints

| Blueprint | Technology |
| --- | --- |
| Spring Boot 3.5 | Java |
| Spring Boot 4.0 | Java |
| ASP.NET 10 | C# / .NET |
| Golang | Go |
| Apollo GraphQL | GraphQL |
| Angular 22 | TypeScript |

Use `list_blueprints` to discover the current catalog and `get_blueprint_profile` to inspect a blueprint's capabilities and configuration.

## Install in Claude Desktop

The Harbormaster MCP server is distributed as a self-contained MCP Bundle (`.mcpb`). No separate npm installation is required for this distribution.

1. Obtain `harbormaster-mcp-server.mcpb` listed above.
2. Open the bundle with Claude Desktop and approve installation. Alternatively, use the desktop extension installation controls in Claude Desktop settings.
3. Configure optional Docker Hub credentials if needed for container delivery.
4. Start a conversation with Claude and ask to log in to Harbormaster.
5. Follow the GitHub device authorization instructions returned by the server.

Claude Desktop runtime testing has passed. Availability in the public Claude directory is subject to publication and approval.

## Example prompts

```text
Show me the available Harbormaster engineering blueprints.
```

```text
Find a banking domain model and show me its entities and relationships.
```

```text
Help me create and validate a domain model for an inventory management system.
```

```text
Generate a banking backend using Spring Boot 4.0. Inspect the blueprint
and System-as-Code example first, then monitor certification progress.
```

```text
List my systems and show the build history for a selected system.
```

## MCP tools

The server exposes 25 active tools. Tool annotations describe read-only behavior, destructive operations, idempotency and external interactions to compatible MCP clients.

### Authentication and connectivity

| Tool | Purpose |
| --- | --- |
| `login` | Initiate GitHub device authentication. |
| `check_login` | Check or complete pending authentication. |
| `logout` | Clear local authentication credentials. |
| `verify_authentication` | Verify the current session against the platform. |
| `get_identity` | Retrieve current identity and authentication state. |
| `ping` | Test MCP server connectivity. |

### System-as-Code examples

| Tool | Purpose |
| --- | --- |
| `list_system_as_code_examples` | Discover bundled blueprint-specific examples. |
| `get_system_as_code_example` | Retrieve an example's YAML content. |
| `use_system_as_code_example` | Copy an example into the local workspace. |

### Domain models

| Tool | Purpose |
| --- | --- |
| `list_models` | Discover models by keyword, category or industry. |
| `list_model_industries` | List model industries. |
| `list_model_categories` | List model categories. |
| `get_model_profile` | Inspect a model, optionally filtering its sections. |
| `validate_model` | Validate a local YAML model against platform rules. |
| `upload_model` | Upload a new or modified model. |
| `download_model` | Retrieve model YAML and optionally save it locally. |
| `delete_model` | Permanently delete a model with confirmation. |

### Engineering blueprints

| Tool | Purpose |
| --- | --- |
| `list_blueprints` | Discover engineering blueprints. |
| `get_blueprint_profile` | Inspect blueprint capabilities and configuration. |

### System generation and lifecycle

| Tool | Purpose |
| --- | --- |
| `generate_system` | Generate a system from System-as-Code YAML and initiate asynchronous certification. |
| `regenerate_system` | Initiate a new build for an existing system. |
| `list_systems` | List systems accessible to the current identity. |
| `delete_system` | Delete a system with confirmation. |
| `check_system_certification` | Retrieve certification progress and results. |
| `list_builds` | Retrieve system build history. |

## MCP resources

The server exposes authoring specifications as MCP resources:

| Resource URI | Purpose |
| --- | --- |
| `harbormaster://specifications/system-as-code` | System-as-Code YAML syntax and authoring rules. |
| `harbormaster://specifications/domain-model` | Domain model YAML syntax and authoring rules. |

AI clients should consult these specifications and the selected blueprint profile before constructing or modifying engineering definitions.

## Verification and delivery

System generation starts an asynchronous certification process. Use `check_system_certification` to monitor progress. Depending on the blueprint and selected configuration, verification can include pre-build checks, compilation, testing, runtime checks, container delivery and source publication.

A generated system is not necessarily a successfully verified or delivered system. Inspect the certification results to determine the actual outcome.

## Configuration

| Environment variable | Purpose |
| --- | --- |
| `PLATFORM_URL` | Platform endpoint; use `https://platform.harbormaster.net` for production. |

The server creates workspace directories for inputs and downloads. Some tools read user-selected local files, save YAML files locally, or transmit model and system definitions to the Harbormaster platform.

## Development

For developers working from the source repository, use Node.js and npm. Node.js 22 has been used during development.

```sh
npm install
npm run verify
```

Launch the server with MCP Inspector:

```sh
npx @modelcontextprotocol/inspector node src/index.js
```

Build the desktop distribution:

```sh
npm run bundle
```

The bundle includes the server, runtime dependencies, specifications and desktop extension manifest. Inspect the final archive for private configuration and credentials before distributing it.

### Manual MCP client configuration

For local development with a compatible stdio MCP client, adapt the following configuration to your installation path:

```json
{
  "mcpServers": {
    "harbormaster": {
      "command": "node",
      "args": ["/absolute/path/to/harbormaster-mcp-server/src/index.js"],
      "env": {
        "PLATFORM_URL": "https://platform.harbormaster.net"
      }
    }
  }
}
```

The exact configuration format depends on the client. npm publication of the MCP server is not required for Claude Desktop bundle installation.

## Security and privacy

- Authentication uses GitHub device authorization. Never share device codes or access tokens with untrusted parties.
- Keep Docker and Git provider credentials out of source control, examples and logs. Prefer protected client configuration and least-privilege credentials.
- Review the data and files selected for upload, validation or generation before invoking tools that communicate with the platform.
- Model replacement and deletion require careful review; destructive operations should be explicitly approved by the user.
- MCP annotations are advisory metadata, not an authorization boundary. Platform access controls and tool-side safeguards remain necessary.

## Harbormaster Enterprise

Harbormaster Enterprise extends the capabilities of the MCP server with a comprehensive engineering platform designed for enterprises, systems integrators, and software delivery organizations.

### Enterprise Capabilities

- **Engineering Blueprint Authoring** — Capture proprietary engineering knowledge, architectural patterns, technology standards, and implementation practices as reusable blueprints.
- **Private Blueprint Libraries** — Maintain organization-specific engineering blueprints that enforce internal architecture and technology standards.
- **Enterprise Domain Model Libraries** — Capture, manage, and reuse business domain knowledge across applications, projects, and lines of business.
- **Architecture Governance** — Establish consistent engineering standards and enforce architectural decisions through automated system generation and verification.
- **Automated Verification and Certification** — Validate generated systems through static analysis, security scanning, compilation, testing, runtime verification, and delivery verification.
- **Application Modernization** — Accelerate legacy application modernization and technology migration through reusable engineering blueprints.
- **Engineering Accelerators** — Combine industry domain models with engineering blueprints to accelerate software delivery.
- **Architecture Intelligence** — Gain visibility into engineering assets, architectural decisions, technology adoption, and engineering economics.
- **Automated Software Delivery** — Streamline application packaging, containerization, source code publication, and infrastructure provisioning.
- **AI-Driven Engineering** — Equip AI assistants with reusable, organization-approved engineering knowledge rather than relying exclusively on developer-authored prompts and context.

### From AI-Assisted Coding to Architecture-Driven Engineering

Harbormaster Enterprise enables organizations to establish a reusable engineering substrate through which developers and AI assistants can consistently materialize software systems according to enterprise-defined architectural intent.

Capture engineering knowledge once. Apply it repeatedly. Verify the outcomes.

### Learn More

Visit [Harbormaster](https://harbormaster.net) to explore enterprise capabilities, engineering automation, partnership opportunities, and enterprise adoption programs.

## Support

Visit [harbormaster.net](https://harbormaster.net) for product information. For repository-specific questions or defects, use GitHub Issues if enabled. Include the server version, client version and sanitized diagnostic information; never include credentials.

---

**Harbormaster — System-as-Code engineering automation.**

## Engineering Community & Support

Join the [Harbormaster Engineering Community](https://github.com/Harbormaster-AI/community/discussions)
to receive technical assistance, share engineering experiences,
request new capabilities and contribute reusable engineering knowledge.

- [Ask the Community](https://github.com/Harbormaster-AI/community/discussions)
- [Report a Defect or Request a Capability](https://github.com/Harbormaster-AI/community/issues/new/choose)
- [Documentation](https://www.harbormaster.net)


=======================================

[![Harbormaster MCP Server MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/Harbormaster-AI/harbormaster-mcp-server/badges/card.svg)](https://glama.ai/mcp/servers/Harbormaster-AI/harbormaster-mcp-server)

[![Harbormaster MCP Server MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/Harbormaster-AI/harbormaster-mcp-server/badges/score.svg)](https://glama.ai/mcp/servers/Harbormaster-AI/harbormaster-mcp-server)

[[![TDQS](https://tdqs.dev/reports/wxepcqwwy9/badge.svg)](https://tdqs.dev/reports/wxepcqwwy9)]([![TDQS](https://tdqs.dev/reports/y6aie68h1g/badge.svg)](https://tdqs.dev/reports/y6aie68h1g))
