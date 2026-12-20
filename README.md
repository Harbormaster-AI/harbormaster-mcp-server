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

## Installation via npm

The Harbormaster MCP Server is distributed as a public npm package:

[@system-as-code/mcp-server](https://www.npmjs.com/package/@system-as-code/mcp-server)

### Prerequisites

- Node.js 22 or later
- npm and npx
- An MCP-compatible AI development environment
- A GitHub account for Harbormaster authentication

### Standard MCP Configuration

Add the following configuration to your MCP-compatible client:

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

The server is downloaded and launched automatically using npx. No global npm installation, repository cloning, manual SDK installation, or absolute filesystem paths are required.

### Installation in Cline

1. Open Cline in Visual Studio Code.
2. Open the MCP Servers configuration.
3. Add the Harbormaster server using the configuration above.
4. Save the configuration and establish the server connection.
5. Invoke `get_support_information` to verify connectivity and installed component versions.
6. Invoke `login` and follow the GitHub device authentication instructions.
7. Once authentication is complete, invoke `get_identity` to confirm your identity.
8. Invoke `list_blueprints` to discover available engineering blueprints.

No Harbormaster API key is required in the MCP server configuration.

### Claude Desktop

Claude Desktop users may alternatively install Harbormaster using the downloadable MCP bundle (`.mcpb`), as described in the following section.

https://github.com/Harbormaster-AI/harbormaster-mcp-server/releases/latest/download/harbormaster.mcpb

## Install in Claude Desktop

The Harbormaster MCP server is distributed as a self-contained MCP Bundle (`.mcpb`). No separate npm installation is required for this distribution.

1. Obtain `harbormaster-mcp-server.mcpb` listed above.
2. Open the bundle with Claude Desktop and approve the installation. Alternatively, use the desktop extension installation controls in Claude Desktop settings.
3. Start a conversation with Claude and ask to log in to Harbormaster.
4. Follow the GitHub device authorization instructions returned by the server.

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

## MCP Tools

The Harbormaster MCP Server exposes 27 tools for discovering engineering knowledge, authoring domain models, engineering software systems and inspecting verification and certification results.

### Authentication and connectivity

| Tool | Purpose |
| --- | --- |
| `login` | Initiate GitHub device authentication. Authentication continues automatically in the background. |
| `logout` | Clear local authentication credentials and cancel pending authentication. |
| `get_identity` | Retrieve current identity, authentication state and platform endpoint. |
| `ping` | Test MCP server connectivity without requiring authentication. |

### Support and diagnostics

| Tool | Purpose |
| --- | --- |
| `get_support_information` | Retrieve community resources, documentation, technical support contact information and installed MCP Server and SDK versions. |

### System-as-Code examples

| Tool | Purpose |
| --- | --- |
| `list_system_as_code_examples` | Discover bundled blueprint-specific System-as-Code examples. |
| `get_system_as_code_example` | Retrieve the complete YAML content of a selected example. |
| `use_system_as_code_example` | Copy an example into the local MCP workspace for modification or system generation. |

### Domain models

| Tool | Purpose |
| --- | --- |
| `list_models` | Discover reusable domain models by keyword, category or industry. |
| `get_model_taxonomy` | Retrieve supported domain model industries and categories. |
| `get_model_profile` | Inspect a domain model, including its entities, relationships, enumerations and value objects. |
| `validate_model` | Validate a local domain model YAML file against platform rules without saving it to the platform. |
| `upload_model` | Upload a new or modified domain model. |
| `download_model` | Retrieve the complete domain model YAML and optionally save it to the local MCP workspace. |
| `delete_model` | Permanently delete a domain model with explicit user confirmation. |

### Engineering blueprints

| Tool | Purpose | Edition |
| --- | --- | --- |
| `list_blueprints` | Discover engineering blueprints by keyword or category. | All |
| `get_blueprint_profile` | Inspect blueprint technologies, architectural patterns, features, parameters and configuration options. | All |
| `validate_blueprint` | Validate an engineering blueprint using its Git repository clone URL without publishing it. | Enterprise |
| `upload_blueprint` | Validate and publish an engineering blueprint from a Git repository and initiate asynchronous verification. | Enterprise |
| `download_blueprint` | Download an engineering blueprint as a ZIP archive for inspection, customization or further development. | Enterprise |

### System generation and lifecycle

| Tool | Purpose |
| --- | --- |
| `generate_system` | Engineer a software system from a System-as-Code YAML definition and initiate asynchronous certification. |
| `regenerate_system` | Initiate a new engineering and verification cycle for an existing software system. |
| `list_systems` | Discover software systems accessible to the current authenticated identity. |
| `delete_system` | Permanently delete a software system with explicit user confirmation. |

### Builds and certification

| Tool | Purpose |
| --- | --- |
| `list_builds` | Retrieve the engineering execution and build history associated with an existing software system. |
| `get_build_profile` | Inspect a specific build, including execution status, verification stages, certification results and delivery information. |
| `check_certification` | Retrieve verification progress and certification results for a software system or engineering blueprint. Automatically determines the certification type. |

## MCP Resources

The Harbormaster MCP Server exposes authoring specifications and interactive MCP application resources.

### Authoring specifications

These resources provide authoritative guidance for constructing valid Harbormaster YAML definitions.

| Resource URI | Purpose |
| --- | --- |
| `harbormaster://specifications/system-as-code` | System-as-Code YAML structure, syntax and authoring rules. |
| `harbormaster://specifications/domain-model` | Domain model YAML structure, syntax and authoring rules. |

AI assistants should consult the appropriate specification before authoring or modifying a System-as-Code or domain model definition.


## Platform Editions

The Harbormaster MCP Server supports both Community and Enterprise installations using the same MCP tool interface.

Enterprise-specific capabilities include engineering blueprint validation, publication and download, as well as Docker image publishing.

Availability is determined by the connected Harbormaster platform instance and the authenticated user's permissions.

Use `get_identity` to inspect the current authentication state and connected platform environment.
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
