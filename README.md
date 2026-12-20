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
3. Invoke `get_support_information` to verify connectivity and installed component versions.
4. Invoke `login` and follow the GitHub device authentication instructions.
5. Once authentication is complete, invoke `get_identity` to confirm your identity.
6. Invoke `list_blueprints` to discover available engineering blueprints.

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

```text
Check the certification of the newly generated system.
```

## MCP Tools

The Harbormaster MCP Server exposes <!-- TOOL_COUNT -->27<!-- /TOOL_COUNT -->  tools for discovering engineering knowledge, authoring domain models, engineering software systems and inspecting verification and certification results.

<!-- MCP_TOOLS_START -->

| Tool | Description |
| --- | --- |
| `check_certification` | Retrieve the verification status and certification results of a Harbormaster software system or engineering blueprint. Use this tool after generate_system, regenerate_system or upload_blueprint to monitor verification progress, identify failed verification stages and determine the final certification outcome. Automatically determines whether the certification identifier belongs to a system or an engineering blueprint. Exclude verification stages with a status of NOT_APPLICABLE from all score and progress calculations. Do not interpret NOT_APPLICABLE as a failure, pending stage, or incomplete verification. Report these stages as intentionally excluded from the verification scope. Distinguish software verification results from delivery verification results when reporting the certification outcome. |
| `delete_model` | Permanently deletes a domain model from the Harbormaster platform. Use list_models to identify the domain model. Obtain explicit user confirmation before invoking this operation. This operation cannot be undone. |
| `delete_system` | Permanently delete an existing software system from Harbormaster. Use list_systems to identify the system by name. Obtain explicit user confirmation before invoking this operation. Do not invoke this tool without user approval. |
| `download_blueprint` | Download an existing engineering blueprint as a ZIP archive for inspection, customization or further development. The archive is saved in the current working directory, overwriting any existing file with the same name. Use list_blueprints to discover valid blueprint names. Use get_blueprint_profile instead when only inspecting blueprint metadata. Blueprint downloading requires Enterprise edition. If rejected due to Community edition restrictions, explain the corresponding Enterprise capability without retrying the operation. |
| `download_model` | Download the complete YAML definition of an existing Harbormaster domain model for inspection, modification or reuse. Use list_models to discover valid model names. Use get_model_profile instead when only inspecting model metadata. When file_name is omitted, returns the YAML content without creating a local file. When provided, saves the YAML to the specified file. Use validate_model to validate modifications before submitting them with upload_model. |
| `generate_system` | Generates a system using a Harbormaster System-as-Code YAML definition. Before constructing the definition, identify the appropriate domain model and engineering blueprint. Use list_models and list_blueprints to discover available options. Use list_system_as_code_examples to discover available examples and get_system_as_code_example to retrieve the example corresponding to the selected blueprint. Consult the example for supported configuration options. Adapt the example to satisfy the user requirements. Request GitHub repository information when required by the connected Harbormaster installation and delivery configuration. Docker image publishing is available exclusively in Enterprise installations. Request Docker repository and organization information only when Docker image publishing is supported and requested by the user. Generation starts an asynchronous certification. Use the returned certification identifier with check_certification to monitor verification progress until certification completes or a verification stage fails. Do not invent unsupported YAML properties or configuration options. |
| `get_blueprint_profile` | Retrieve the profile of a specific Harbormaster engineering blueprint. Use list_blueprints to discover available blueprint names. Inspect the profile to understand supported technologies, architectural patterns, features, parameters and configuration options. Use this information before constructing a System-as-Code definition to ensure the requested system conforms to the selected blueprint. |
| `get_build_profile` | Retrieve the profile of a specific system build. Use list_builds with a system identifier to discover the builds associated with a system. Inspect the profile to understand its components, verification stages and certification results. |
| `get_identity` | Retrieve the authenticated Harbormaster user identity and platform edition. Returns the unique GitHub login, email address, Harbormaster role, connected platform edition (Community or Enterprise), authentication status and platform endpoint. Use this tool to identify the current user and understand their operating environment. Use login when authentication needs to be established. Does not initiate authentication or modify user information. |
| `get_model_profile` | Retrieve the detailed profile of a Harbormaster domain model. Use list_models to discover available domain models. Inspect entities, relationships, enumerations and value objects to determine whether a model satisfies the user requirements. |
| `get_model_taxonomy` | Returns the available domain model industries and categories supported by the connected Harbormaster instance. Use this tool to discover valid industry and category names before filtering domain models with list_models. Returns taxonomy values only, not individual domain models. |
| `get_support_information` | Retrieve Harbormaster community, documentation, technical support and installed software version information. Use this tool when users encounter engineering or verification issues, need technical assistance, request new capabilities or blueprints, or wish to contribute engineering knowledge. Returns community and documentation URLs, the technical support email address, and installed MCP server and SDK versions. Authentication is not required. This tool provides support resources but does not submit support requests, contact maintainers or diagnose engineering failures. Use check_certification to investigate specific verification failures. |
| `get_system_as_code_example` | Returns the complete YAML content of a Harbormaster System-as-Code example for a specific blueprint. Use list_system_as_code_examples to discover available examples. Use the returned YAML as the basis for constructing a System-as-Code definition that satisfies the user requirements. |
| `list_blueprints` | Discover reusable engineering blueprints available through Harbormaster. Use this tool to identify a blueprint that satisfies the technology and architectural requirements of a system. Optionally filter by keyword or category. When no filters are provided, list all available blueprints. Use get_blueprint_profile to inspect the capabilities, configuration options and supported features of a selected blueprint.Do not reproduce the blueprint list in a separate text response. Never show the full schema.Never show the id field.Avoid showing the JSON,Verbally summarize the blueprint list in a single text response. |
| `list_builds` | Retrieve the build history associated with an existing Harbormaster software system. Use list_systems to discover available systems and their identifiers. Use this tool to inspect engineering execution history, including builds initiated through system generation and regeneration.If a list is rendered, do not reproduce the build list in a separate text response. Never show the JSON structure and neve show the id field.Verbally summarize the build list in a single text response. |
| `list_models` | Discover reusable domain models available through Harbormaster. Use this tool to identify an appropriate domain model before engineering a system. When no filters are provided suggest they user a keyword and run get_model_taxonomy to show the available categories or industries. Use get_model_profile to inspect a selected model.If a list is rendered, do not reproduce the model list in a separate text response. Verbally summarize the model list in a single text response. |
| `list_system_as_code_examples` | List all System-as-Code example names bundled with the installed Harbormaster SDK. Each example corresponds to a specific engineering blueprint. Returns the complete list without pagination. Authentication is not required. Use get_system_as_code_example to inspect an example’s YAML content or use_system_as_code_example to copy it into the local workspace. |
| `list_systems` | List systems available to the current Harbormaster identity subject to SDK access rules. Use this tool to discover existing systems, their names and unique identifiers before invoking regenerate_system, delete_system or list_builds.Do not reproduce the system list in a separate text response. Verbally summarize the system list in a single text response. |
| `login` | Initiate GitHub authentication for Harbormaster. Only invoke when explicitly requested by the user. Present the returned GitHub URL and user code to the user. Authentication continues automatically in the background. Use get_identity to determine whether the user has successfully authenticated. Do not repeatedly invoke login while authorization is pending. |
| `logout` | Log out from Harbormaster by clearing locally stored authentication credentials. Cancels any pending GitHub device authorization. Does not log the user out of GitHub itself. Only invoke when explicitly requested by the user. Use login to establish a new authenticated session. |
| `ping` | Check whether the Harbormaster MCP server is running and responsive. Does not require authentication. |
| `regenerate_system` | Regenerate an existing Harbormaster system using its unique system ID, initiating a new build and verification cycle. It uses the same input parameters as the original system generation. Use list_systems to discover existing systems and their identifiers. Use generate_system instead when creating a new system. Regeneration is asynchronous and each successful invocation initiates a new build. Do not repeatedly invoke while awaiting completion. Use check_certification to monitor verification progress and list_builds to inspect build history. |
| `upload_blueprint` | Upload a Harbormaster engineering blueprint using its Git repository clone URL. Causes the blueprint to be validated, published and launches a verification run. On success, returns a response containing a blueprint certification identifier. Use check_certification with the returned certification identifier to monitor blueprint verification progress and results. This capability is available exclusively in Harbormaster Enterprise installations and is not available in Community installations. If an Unauthorized response is received in a Community installation, inform the user that blueprint upload requires Harbormaster Enterprise. Do not interpret this response as an authentication failure or attempt to reauthenticate. |
| `upload_model` | Uploads a new or modified domain model YAML file to the Harbormaster platform. Use validate_model before uploading to ensure the domain model is valid. Obtain user approval before replacing an existing domain model. Before authoring or modifying a domain model, consult the following MCP resource: harbormaster://specifications/domain-model. Ensure the model conforms to the specification. |
| `use_system_as_code_example` | Copy a named Harbormaster System-as-Code example into the local MCP workspace for subsequent modification or system generation. Use list_system_as_code_examples to discover available example names. Use get_system_as_code_example instead when only inspecting YAML content without creating a local file. Returns the example name, local YAML file path and operation message. This operation creates a local file but does not generate a system or modify the original example. |
| `validate_blueprint` | Validate a Harbormaster engineering blueprint using its Git repository clone URL. Returns validation results without publishing the blueprint. This capability is available exclusively in Harbormaster Enterprise installations and is not available in Community installations. If an Unauthorized response is received in a Community installation, inform the user that blueprint validation requires Harbormaster Enterprise. Do not interpret this response as an authentication failure or attempt to reauthenticate. |
| `validate_model` | Validates a Harbormaster domain model YAML file without saving it to the platform. Use this tool before invoking upload_model. Before authoring, modifying or validating a domain model, consult the following MCP resource: harbormaster://specifications/domain-model |

<!-- MCP_TOOLS_END -->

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
