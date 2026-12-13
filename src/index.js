#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { z } = require('zod');
const packageInfo = require('../package.json');

const server = new McpServer({
    name: 'harbormaster-mcp-server',
    version: packageInfo.version
});


const TOOL_ANNOTATIONS = Object.freeze({
    READ: Object.freeze({
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true
    }),
    LOCAL_READ: Object.freeze({
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
    }),
    CREATE: Object.freeze({
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true
    }),
    LOCAL_CREATE: Object.freeze({
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false
    }),
    UPDATE: Object.freeze({
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: true
    }),
});
const enterpriseBlueprintGuidance =
    "This capability is available in Harbormaster Enterprise installations. " +
    "Community installations provide access to Harbormaster's published " +
    "engineering blueprints, while Enterprise installations enable organizations " +
    "and subject matter experts to capture, validate, publish and reuse " +
    "their own engineering knowledge. " +
    "If this operation is rejected because the connected installation is " +
    "Community, explain the edition restriction and educate the user about " +
    "the opportunity to transform existing reference architectures, sample " +
    "applications, framework expertise and engineering best practices into " +
    "reusable engineering blueprints. " +
    "Encourage interested users to explore blueprint authoring and contribution " +
    "opportunities at https://www.harbormaster.net. " +
    "Keep the explanation educational, relevant to the user's engineering " +
    "interests, and free of sales pressure. " +
    "Do not attempt to reauthenticate or retry an operation when the " +
    "restriction is known to be edition-related.";

let pendingAuthentication = null;
let hm;

const RESOURCE_DIR = path.resolve(
    __dirname,
    '..',
    'resources'
);

try {
    hm = require('@system-as-code/sdk');
} catch (error) {
    console.error(
        'Unable to load @system-as-code/sdk. Install dependencies before starting this server.'
    );
    console.error(error.message);
    process.exit(1);
}
console.error('[HM] Working directory:', process.cwd());
console.error('[HM] Server directory:', __dirname);
console.error('[HM] SDK location:', require.resolve('@system-as-code/sdk'));
console.error('[HM] User home:', os.homedir());
console.error('[HM] Profile:', process.env.HARBORMASTER_PROFILE || 'default');
console.error('[HM] Platform URL:', process.env.PLATFORM_URL);
console.error('[HM] SDK endpoint:', hm.endpoint());

const MCP_VERSION = require('../package.json').version;
const SDK_VERSION = require('@system-as-code/sdk/package.json').version;

console.error("[HM] MCP version:", MCP_VERSION);
console.error("[HM] SDK version:", SDK_VERSION);

const WORKSPACE = path.resolve(
    process.env.HM_MCP_WORKSPACE ||
    path.join(os.homedir(), '.harbormaster-mcp')
);

const INPUT_DIR = path.join(WORKSPACE, 'inputs');
const DOWNLOAD_DIR = path.join(WORKSPACE, 'downloads');

fs.mkdirSync(INPUT_DIR, { recursive: true });
fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });

function applyProfileFilters(profile, flags) {
    if (!profile || typeof profile !== 'object') return profile;

    const output = Array.isArray(profile) ? [...profile] : { ...profile };

    const requested = ['entities', 'enums', 'valueobjects']
        .filter(key => flags[key]);

    if (!requested.length) return output;

    const normalized = {
        entities: ['entities', 'entity'],
        enums: ['enums', 'enum'],
        valueobjects: [
            'valueobjects',
            'value_objects',
            'value-objects',
            'valueObjects'
        ]
    };

    const selected = {};

    for (const key of requested) {
        for (const alias of normalized[key]) {
            if (Object.prototype.hasOwnProperty.call(output, alias)) {
                selected[alias] = output[alias];
            }
        }
    }

    const metadataKeys = [
        'id',
        'name',
        'title',
        'description',
        'category',
        'industry',
        'version'
    ];

    for (const key of metadataKeys) {
        if (Object.prototype.hasOwnProperty.call(output, key)) {
            selected[key] = output[key];
        }
    }

    return Object.keys(selected).length >
    metadataKeys.filter(key => key in output).length
        ? selected
        : output;
}

function safeName(value, label) {
    if (typeof value !== 'string' || !value.trim()) {
        throw new Error(`${label} must be a non-empty string.`);
    }

    if (
        value.includes('/') ||
        value.includes('\\') ||
        value === '.' ||
        value === '..'
    ) {
        throw new Error(`${label} must be a simple file name, not a path.`);
    }

    return value;
}

function sdkError(toolName, error) {

    const message = error?.message || String(error);

    console.error(
        `[${toolName}] SDK error: ${message}`
    );

    return {
        isError: true,
        content: [
            {
                type: 'text',
                text: message
            }
        ]
    };
}

function sdkResult(value) {

    const structuredContent =
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value)
            ? value
            : { result: value ?? null };

    return {
        content: [
            {
                type: 'text',
                text: JSON.stringify(value ?? null, null, 2)
            }
        ],
        structuredContent
    };
}

// -----------------------------------------------------------------------------
// Resource Registration
// -----------------------------------------------------------------------------
server.registerResource(
    "system-as-code-specification",
    "harbormaster://specifications/system-as-code",
    {
        title: "Harbormaster System-as-Code Specification",
        description: "Structure, syntax and authoring rules for Harbormaster System-as-Code YAML files.",
        mimeType: "text/markdown"
    },
    async (uri) => ({
        contents: [
            {
                uri: uri.href,
                mimeType: "text/markdown",
                text: await fs.promises.readFile(
                    path.join(
                        RESOURCE_DIR,
                        "system-as-code-specification.md"
                    ),
                    "utf8"
                )
            }
        ]
    })
);

server.registerResource(
    "domain-model-specification",
    "harbormaster://specifications/domain-model",
    {
        title: "Harbormaster Domain Model Specification",
        description: "Structure, syntax and authoring rules for Harbormaster domain model YAML files.",
        mimeType: "text/markdown"
    },
    async (uri) => ({
        contents: [
            {
                uri: uri.href,
                mimeType: "text/markdown",
                text: await fs.promises.readFile(
                    path.join(
                        RESOURCE_DIR,
                        "domain-model-specification.md"
                    ),
                    "utf8"
                )
            }
        ]
    })
);

// -----------------------------------------------------------------------------
// Login
// -----------------------------------------------------------------------------

server.registerTool(
    'verify_authentication',
    {
        title: 'Verify Authentication',

        description:
            'Verifies whether the current Harbormaster authentication ' +
            'token is valid against the platform. Unlike checking for ' +
            'a locally stored token, this verifies the actual session.',

        inputSchema: {},

        outputSchema: {
            authenticated: z.boolean().describe(
                'Whether the current Harbormaster session is authenticated.'
            ),
            endpoint: z.string().describe(
                'URL of the connected Harbormaster platform instance.'
            )
        },

        annotations: TOOL_ANNOTATIONS.READ
    },
    async () => {
        try {
            const authenticated = await hm.verifyAuthentication();

            return sdkResult({
                authenticated: authenticated,
                endpoint: hm.endpoint()
            });

        } catch (error) {
            return sdkError('verify_authentication', error);
        }
    }
);

server.registerTool(
    'login',
    {
        title: 'Log In to Harbormaster',

        description:
            'Initiate GitHub authentication for Harbormaster. ' +
            'Only invoke when explicitly requested by the user. ' +
            'Present the returned GitHub URL and user code to the user. ' +
            'Authentication continues automatically in the background. ' +
            'Use verify_authentication to determine whether the user ' +
            'has successfully authenticated. ' +
            'Do not repeatedly invoke login while authorization is pending.',

        inputSchema: {},

        outputSchema: {
            authenticated: z.boolean().describe(
                'Whether authentication has been successfully established.'
            ),
            status: z.literal('authorization_pending').optional().describe(
                'Indicates that GitHub device authorization is pending.'
            ),
            verification_uri: z.string().optional().describe(
                'GitHub URL where the user completes device authorization.'
            ),
            user_code: z.string().optional().describe(
                'Device authorization code the user must enter on GitHub.'
            ),
            expires_in: z.number().optional().describe(
                'Number of seconds before the device authorization expires.'
            ),
            message: z.string().describe(
                'Authentication outcome or instructions for completing authorization.'
            )
        },

        annotations: TOOL_ANNOTATIONS.CREATE
    },
    async () => {
        try {
            if (await hm.verifyAuthentication()) {
                return sdkResult({
                    authenticated: true,
                    message: 'Already authenticated.'
                });
            }

            if (!pendingAuthentication) {

                const data = await hm.initiateDeviceAuthentication();

                const controller = new AbortController();

                const session = {
                    verificationUri: data.verification_uri,
                    userCode: data.user_code,
                    expiresAt: Date.now() + (data.expires_in * 1000),
                    controller
                };

                pendingAuthentication = session;

                // Delegate authentication polling to the SDK.
                // Do not await completion within the MCP tool.
                session.completion = hm.awaitDeviceAuthentication(data, {
                    signal: controller.signal
                }).then(() => {
                        console.error(
                            '[MCP] GitHub authentication completed.'
                        );
                    })
                    .catch(() => {
                        if (!controller.signal.aborted) {
                            console.error(
                                '[MCP] GitHub authentication unsuccessful.'
                            );
                        }
                    })
                    .finally(() => {
                        if (pendingAuthentication === session) {
                            pendingAuthentication = null;
                        }
                    });
            }

            return sdkResult({
                authenticated: false,
                status: 'authorization_pending',
                verification_uri:
                pendingAuthentication.verificationUri,
                user_code:
                pendingAuthentication.userCode,
                expires_in: Math.max(
                    0,
                    Math.ceil(
                        (pendingAuthentication.expiresAt - Date.now()) / 1000
                    )
                ),
                message:
                    'Visit the GitHub URL and enter the user code. ' +
                    'Authentication continues automatically. ' +
                    'Use verify_authentication to confirm authentication.'
            });

        } catch (error) {
            return sdkError('login', error);
        }
    }
);

// -----------------------------------------------------------------------------
// support information
// -----------------------------------------------------------------------------

server.registerTool(
    "get_support_information",
    {
        title: "Harbormaster Support Information",

        description:
            'Retrieve Harbormaster community, documentation, technical support ' +
            'and installed software version information. ' +
            'Use this tool when users encounter engineering or verification issues, ' +
            'need technical assistance, request new capabilities or blueprints, ' +
            'or wish to contribute engineering knowledge. ' +
            'Returns community and documentation URLs, the technical support ' +
            'email address, and installed MCP server and SDK versions. ' +
            'Authentication is not required. ' +
            'This tool provides support resources but does not submit support ' +
            'requests, contact maintainers or diagnose engineering failures. ' +
            'Use check_system_certification or check_blueprint_certification ' +
            'to investigate specific verification failures.',
        inputSchema: {},

        outputSchema: {
            community: z.object({
                url: z.string().describe(
                    "URL of the Harbormaster Engineering Community."
                ),
                description: z.string().describe(
                    "Purpose of the community and available participation opportunities."
                )
            }).describe(
                "Engineering community information."
            ),

            documentation: z.object({
                url: z.string().describe(
                    "URL of the official Harbormaster website and documentation."
                )
            }).describe(
                "Official documentation resources."
            ),

            support: z.object({
                email: z.string().describe(
                    "Email address for Harbormaster technical support."
                )
            }).describe(
                "Technical support contact information."
            ),

            diagnostics: z.object({
                mcpVersion: z.string().describe(
                    "Installed version of the Harbormaster MCP server."
                ),
                sdkVersion: z.string().describe(
                    "Installed version of the Harbormaster SDK."
                )
            }).describe(
                "Installed software versions for troubleshooting and diagnostics."
            )
        },

        annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false
        }
    },
    async () => {

        const supportInformation = {
            community: {
                url: "https://github.com/Harbormaster-AI/community/discussions",
                description:
                    "Ask questions, share experiences and participate " +
                    "in the Harbormaster Engineering Community."
            },
            documentation: {
                url: "https://www.harbormaster.net"
            },
            support: {
                email: "support@harbormaster.net"
            },
            diagnostics: {
                mcpVersion: MCP_VERSION,
                sdkVersion: SDK_VERSION
            }
        };

        return sdkResult(supportInformation);
    }
);

// -----------------------------------------------------------------------------
// Logout
// -----------------------------------------------------------------------------

server.registerTool(
    'logout',
    {
        title: 'Log Out of Harbormaster',

        description:
            'Log out from Harbormaster by clearing locally stored ' +
            'authentication credentials. ' +
            'Cancels any pending GitHub device authorization. ' +
            'Does not log the user out of GitHub itself. ' +
            'Only invoke when explicitly requested by the user. ' +
            'Use login to establish a new authenticated session.',

        inputSchema: {},

        outputSchema: {
            authenticated: z.boolean().describe(
                'Authentication status after clearing local credentials.'
            ),
            message: z.string().describe(
                'Outcome of the logout operation.'
            )
        },

        annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            idempotentHint: true,
            openWorldHint: false
        }
    },
    async () => {
        try {
            const session = pendingAuthentication;

            if (session) {
                session.controller.abort();

                // Wait for any outstanding authentication request
                // to finish before clearing credentials.
                await session.completion;
            }

            pendingAuthentication = null;

            await hm.logout();

            return sdkResult({
                authenticated: false,
                message: 'Local authentication credentials cleared.'
            });

        } catch (error) {
            return sdkError('logout', error);
        }
    }
);

// -----------------------------------------------------------------------------
// Example
// -----------------------------------------------------------------------------
server.registerTool(
    'list_system_as_code_examples',
    {
        title: 'List System-as-Code Examples',

        description:
            'List all System-as-Code example names bundled with the installed ' +
            'Harbormaster SDK. Each example corresponds to a specific engineering ' +
            'blueprint. Returns the complete list without pagination. ' +
            'Authentication is not required. ' +
            'Use get_system_as_code_example to inspect an example’s YAML content ' +
            'or use_system_as_code_example to copy it into the local workspace.',

        inputSchema: {},

        outputSchema: {
            result: z.array(
                z.string().describe(
                    'Example name accepted by get_system_as_code_example ' +
                    'and use_system_as_code_example.'
                )
            ).describe(
                'Available System-as-Code example names.'
            )
        },

        annotations: TOOL_ANNOTATIONS.LOCAL_READ
    },
    async () => {
        try {
            return sdkResult(hm.getAvailableExamples());
        } catch (error) {
            return sdkError('list_system_as_code_examples', error);
        }
    }
);

server.registerTool(
    'get_system_as_code_example',
    {
        title: 'Get System-as-Code Example',

        description:
            'Returns the complete YAML content of a Harbormaster ' +
            'System-as-Code example for a specific blueprint. ' +
            'Use list_system_as_code_examples to discover available examples. ' +
            'Use the returned YAML as the basis for constructing a ' +
            'System-as-Code definition that satisfies the user requirements.',

        inputSchema: {
            name: z.string().min(1).describe(
                'Example name returned by list_system_as_code_examples.'
            )
        },

        outputSchema: {
            yaml_content: z.string().describe(
                'Complete System-as-Code example in YAML format, ' +
                'including blueprint-specific configuration options ' +
                'and supported properties.'
            )
        },

        annotations: TOOL_ANNOTATIONS.LOCAL_READ
    },
    async ({ name }) => {
        try {
            const content = hm.getExample(name);

            return {
                content: [
                    {
                        type: 'text',
                        text: content
                    }
                ],
                structuredContent: {
                    yaml_content: content
                }
            };
        } catch (error) {
            return sdkError('get_system_as_code_example', error);
        }
    }
);
server.registerTool(
    'use_system_as_code_example',
    {
        title: 'Copy System-as-Code Example',

        description:
            'Copy a named Harbormaster System-as-Code example into the local MCP ' +
            'workspace for subsequent modification or system generation. ' +
            'Use list_system_as_code_examples to discover available example names. ' +
            'Use get_system_as_code_example instead when only inspecting YAML content ' +
            'without creating a local file. ' +
            'Returns the example name, local YAML file path and operation message. ' +
            'This operation creates a local file but does not generate a system ' +
            'or modify the original example.',

        inputSchema: {
            name: z.string().min(1).describe(
                'Example name returned by list_system_as_code_examples.'
            )
        },

        outputSchema: {
            name: z.string().describe(
                'Name of the copied System-as-Code example, ' +
                'without the YAML file extension.'
            ),
            filePath: z.string().describe(
                'Path to the created YAML file within the MCP workspace. ' +
                'Use this file for subsequent inspection or modification.'
            ),
            message: z.string().describe(
                'Confirmation that the example was successfully copied.'
            )
        },

        annotations: TOOL_ANNOTATIONS.LOCAL_CREATE
    },
    async ({ name }) => {
        try {
            const exampleName = name.replace(/\.yml$/, "");

            if (!/^[a-zA-Z0-9_-]+$/.test(exampleName)) {
                throw new Error("Invalid example name.");
            }

            const content = hm.getExample(exampleName);

            fs.mkdirSync(WORKSPACE, { recursive: true });

            const filePath = path.join(
                WORKSPACE,
                exampleName + ".yml"
            );

            fs.writeFileSync(filePath, content, {
                encoding: 'utf8',
                flag: 'wx'
            });

            return sdkResult({
                name: exampleName,
                filePath: filePath,
                message: "System-as-Code example copied successfully."
            });

        } catch (error) {
            return sdkError('use_system_as_code_example', error);
        }
    }
);

// -----------------------------------------------------------------------------
// Identity
// -----------------------------------------------------------------------------

server.registerTool(
    'get_identity',
    {
        title: 'Get Current Identity',

        description:
            'Retrieve the authenticated Harbormaster user identity and platform ' +
            'edition. Returns the unique GitHub login, email address, Harbormaster ' +
            'role, connected platform edition (Community or Enterprise), ' +
            'authentication status and platform endpoint. ' +
            'Use this tool to identify the current user and understand their ' +
            'operating environment. ' +
            'Use verify_authentication instead when only checking session validity. ' +
            'Use login when authentication needs to be established. ' +
            'Does not initiate authentication or modify user information.',

        inputSchema: {},

        outputSchema: {
            authenticated: z.boolean().describe(
                'Whether the current Harbormaster session is authenticated.'
            ),
            identity: z.unknown().nullable().describe(
                'Current authenticated user identity returned by the SDK. ' +
                'Null when unauthenticated or identity retrieval fails.'
            ),
            endpoint: z.string().nullable().describe(
                'URL of the connected Harbormaster platform instance. ' +
                'Null when the endpoint cannot be determined.'
            )
        },

        annotations: TOOL_ANNOTATIONS.READ
    },
    async () => {
        try {
            const authenticated = await hm.verifyAuthentication();

            let identity = null;

            if (authenticated && typeof hm.userInfo === 'function') {
                try {
                    identity = await hm.userInfo();
                } catch (error) {
                    console.error('[get_identity] Identity retrieval failed.');
                }
            }

            let endpoint = null;

            if (typeof hm.endpoint === 'function') {
                try {
                    endpoint = await hm.endpoint();
                } catch {
                    // Endpoint may not be exported by every SDK version.
                }
            }

            return sdkResult({
                authenticated: Boolean(authenticated),
                identity,
                endpoint
            });

        } catch (error) {
            return sdkError('get_identity', error);
        }
    }
);

// -----------------------------------------------------------------------------
// Domain models
// -----------------------------------------------------------------------------

server.registerTool(
    'list_models',
    {
        title: 'List Domain Models',

        description:
            'Discover reusable domain models available through Harbormaster. ' +
            'Use this tool to identify an appropriate domain model before ' +
            'engineering a system. Optionally filter by keyword, category, ' +
            'or industry. When no filters are provided, list all available ' +
            'domain models. Use get_model_profile to inspect a selected model.',

        inputSchema: {
            keyword: z.string().optional().describe(
                'Search keyword used to discover relevant domain models.'
            ),
            category: z.string().optional().describe(
                'Domain model category. Use list_model_categories to discover ' +
                'valid values. Defaults to all categories.'
            ),
            industry: z.string().optional().describe(
                'Domain model industry. Use list_model_industries to discover ' +
                'valid values. Defaults to all industries.'
            )
        },

        outputSchema: {
            result: z.array(
                z.record(z.string(), z.unknown()).describe(
                    'Domain model metadata returned by Harbormaster. ' +
                    'Use the model name with get_model_profile to retrieve ' +
                    'its detailed domain structure.'
                )
            ).describe(
                'Collection of available domain models matching the ' +
                'specified keyword, category and industry filters.'
            )
        },

        annotations: TOOL_ANNOTATIONS.READ
    },
    async ({ keyword, category, industry }) => {
        try {
            const models = await hm.listModels(
                keyword,
                category ?? 'all',
                industry ?? 'all'
            );

            return sdkResult(models);

        } catch (error) {
            return sdkError('list_models', error);
        }
    }
);

server.registerTool(
    'list_model_industries',
    {
        title: 'List Domain Model Industries',

        description:
            'List available domain model industries supported by Harbormaster. ' +
            'Use this tool to discover valid industry names before ' +
            'filtering domain models with list_models.',

        inputSchema: {},

        outputSchema: {
            result: z.array(
                z.string().describe(
                    'Name of a supported domain model industry.'
                )
            ).describe(
                'Collection of available domain model industry names.'
            )
        },

        annotations: TOOL_ANNOTATIONS.READ
    },
    async () => {
        try {
            const industries = await hm.modelIndustries();

            return sdkResult(industries);

        } catch (error) {
            return sdkError('list_model_industries', error);
        }
    }
);

server.registerTool(
    'list_model_categories',
    {
        title: 'List Domain Model Categories',

        description:
            'List the domain-model categories available on the connected ' +
            'Harbormaster instance. ' +
            'Use the returned category values when filtering domain models ' +
            'with list_models. ' +
            'Use list_model_industries instead when filtering by industry. ' +
            'Returns category names, not individual domain models. ' +
            'New categories may be added to Harbormaster instances over time. ' +
            'Available categories may vary between Harbormaster instances.',
        inputSchema: {},

        outputSchema: {
            result: z.array(
                z.string().describe(
                    'Category name accepted by the category parameter ' +
                    'of list_models.'
                )
            ).describe(
                'Available category classifications for domain models.'
            )
        },

        annotations: TOOL_ANNOTATIONS.READ
    },
    async () => {
        try {
            const categories = await hm.modelCategories();
            return sdkResult(categories);
        } catch (error) {
            return sdkError('list_model_categories', error);
        }
    }
);

server.registerTool(
    'get_model_profile',
    {
        title: 'Get Domain Model Profile',

        description:
            'Retrieve the detailed profile of a Harbormaster domain model. ' +
            'Use list_models to discover available domain models. ' +
            'Inspect entities, relationships, enumerations and value objects ' +
            'to determine whether a model satisfies the user requirements. ' +
            'Optionally select specific profile sections. When no sections ' +
            'are selected, return the complete domain model profile.',

        inputSchema: {
            name: z.string().min(1).describe(
                'Exact domain model name returned by list_models.'
            ),
            entities: z.boolean().optional().describe(
                'Include the entities section when true.'
            ),
            enums: z.boolean().optional().describe(
                'Include the enumerations section when true.'
            ),
            valueobjects: z.boolean().optional().describe(
                'Include the value objects section when true.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'Domain model profile containing model metadata and the ' +
            'requested sections, including entities, relationships, ' +
            'enumerations and value objects.'
        ),

        annotations: TOOL_ANNOTATIONS.READ
    },
    async ({
               name,
               entities = false,
               enums = false,
               valueobjects = false
           }) => {
        try {
            const profile = await hm.modelProfile(name);

            const filteredProfile = applyProfileFilters(profile, {
                entities,
                enums,
                valueobjects
            });

            return sdkResult(filteredProfile);

        } catch (error) {
            return sdkError('get_model_profile', error);
        }
    }
);

server.registerTool(
    'upload_model',
    {
        title: 'Upload Domain Model',

        description:
            'Uploads a new or modified domain model YAML file to the ' +
            'Harbormaster platform. Use validate_model before uploading ' +
            'to ensure the domain model is valid. Obtain user approval ' +
            'before replacing an existing domain model. ' +
            'Before authoring or modifying a domain model, ' +
            'consult the following MCP resource: ' +
            'harbormaster://specifications/domain-model. ' +
            'Ensure the model conforms to the specification.',

        inputSchema: {
            name: z.string().min(1).describe(
                'Name to assign to the domain model.'
            ),
            file_path: z.string().min(1).describe(
                'Absolute path to the domain model YAML file.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'Domain model upload outcome returned by the ' +
            'Harbormaster platform.'
        ),

        annotations: TOOL_ANNOTATIONS.UPDATE
    },
    async ({ name, file_path }) => {

        try {

            const result = await hm.uploadModel(
                name,
                file_path
            );

            return sdkResult(result);

        } catch (error) {

            return sdkError('upload_model', error);
        }
    }
);

server.registerTool(
    'download_model',
    {
        title: 'Download Domain Model',

        description:
            'Download the complete YAML definition of an existing Harbormaster ' +
            'domain model for inspection, modification or reuse. ' +
            'Use list_models to discover valid model names. ' +
            'Use get_model_profile instead when only inspecting model metadata. ' +
            'When file_name is omitted, returns the YAML content without creating ' +
            'a local file. When provided, saves the YAML to the specified file. ' +
            'Use validate_model to validate modifications before submitting ' +
            'them with upload_model.',

        inputSchema: {
            name: z.string().min(1).describe(
                'Name of the domain model to download.'
            ),
            file_name: z.string().min(1).optional().describe(
                'Optional YAML file name to save in the MCP workspace.'
            )
        },

        outputSchema: {
            name: z.string().describe(
                'Name of the downloaded domain model.'
            ),
            yaml_content: z.string().optional().describe(
                'Complete domain model definition in YAML format. ' +
                'Returned when no file_name is provided.'
            ),
            filePath: z.string().optional().describe(
                'Path to the saved YAML file within the MCP workspace. ' +
                'Returned when file_name is provided.'
            ),
            message: z.string().optional().describe(
                'Confirmation that the domain model was successfully ' +
                'downloaded and saved to a local file.'
            )
        },

        annotations: TOOL_ANNOTATIONS.CREATE
    },
    async ({ name, file_name }) => {

        try {

            const content = await hm.downloadModel(name);

            if (typeof content !== 'string' ||
                content.trim() === '') {

                throw new Error(
                    'No valid domain model YAML returned: ' + name
                );
            }

            if (file_name) {

                fs.mkdirSync(WORKSPACE, { recursive: true });

                if (path.basename(file_name) !== file_name ||
                    !/\.ya?ml$/i.test(file_name)) {

                    throw new Error(
                        'Provide a valid YAML file name without a directory.'
                    );
                }

                const filePath = path.join(
                    WORKSPACE,
                    file_name
                );

                fs.writeFileSync(filePath, content, {
                    encoding: 'utf8',
                    flag: 'wx'
                });

                return sdkResult({
                    message: 'Domain model downloaded successfully.',
                    name: name,
                    filePath: filePath
                });
            }

            return {
                content: [
                    {
                        type: 'text',
                        text: content
                    }
                ],
                structuredContent: {
                    name: name,
                    yaml_content: content
                }
            };

        } catch (error) {

            return sdkError('download_model', error);
        }
    }
);

server.registerTool(
    'validate_model',
    {
        title: 'Validate Domain Model',

        description:
            'Validates a Harbormaster domain model YAML file ' +
            'without saving it to the platform. ' +
            'Use this tool before invoking upload_model. ' +
            'Before authoring, modifying or validating a domain model, ' +
            'consult the following MCP resource: ' +
            'harbormaster://specifications/domain-model',

        inputSchema: {
            file_path: z.string().min(1).describe(
                'Absolute path to the domain model YAML file.'
            )
        },

        outputSchema: {
            valid: z.boolean().describe(
                'Whether the domain model conforms to the ' +
                'Harbormaster domain model specification.'
            ),
            errorCount: z.number().int().nonnegative().describe(
                'Total number of validation errors detected.'
            ),
            errors: z.array(
                z.string().describe(
                    'Description of an individual domain model validation error.'
                )
            ).describe(
                'Validation errors that must be corrected before uploading ' +
                'the domain model. Empty when validation succeeds.'
            )
        },

        annotations: TOOL_ANNOTATIONS.READ
    },
    async ({ file_path }) => {

        try {

            if (!fs.existsSync(file_path)) {
                throw new Error(
                    'File not found: ' + file_path
                );
            }

            const result = await hm.validateModel(file_path);

            return sdkResult(result);

        } catch (error) {

            return sdkError('validate_model', error);
        }
    }
);

server.registerTool(
    'delete_model',
    {
        title: 'Delete Domain Model',

        description:
            'Permanently deletes a domain model from the Harbormaster ' +
            'platform. Use list_models to identify the domain model. ' +
            'Obtain explicit user confirmation before invoking ' +
            'this operation. This operation cannot be undone.',

        inputSchema: {
            name: z.string().min(1).describe(
                'Exact name of the domain model to delete, ' +
                'as returned by list_models.'
            ),
            confirm: z.boolean().describe(
                'Must be true and reflect explicit user approval ' +
                'to delete the domain model.'
            )
        },

        outputSchema: z.object({
            success: z.boolean().describe(
                'Whether the domain model was successfully deleted.'
            ),
            message: z.string().optional().describe(
                'Deletion confirmation or explanation of why ' +
                'the operation was unsuccessful.'
            ),
            name: z.string().optional().describe(
                'Name of the successfully deleted domain model.'
            )
        }).catchall(z.unknown()),

        annotations: TOOL_ANNOTATIONS.UPDATE
    },
    async ({ name, confirm }) => {

        try {

            if (confirm !== true) {
                return sdkResult({
                    success: false,
                    message: 'Model deletion was not confirmed.'
                });
            }

            const result = await hm.deleteModel(name);

            if (result.success === true) {
                return sdkResult({
                    success: true,
                    message: 'Model deleted.',
                    name: name
                });
            }

            return sdkResult(result);

        } catch (error) {

            return sdkError('delete_model', error);
        }
    }
);

// -----------------------------------------------------------------------------
// Blueprints
// -----------------------------------------------------------------------------

server.registerTool(
    'list_blueprints',
    {
        title: 'List Engineering Blueprints',

        description:
            'Discover reusable engineering blueprints available through Harbormaster. ' +
            'Use this tool to identify a blueprint that satisfies the technology ' +
            'and architectural requirements of a system. Optionally filter by ' +
            'keyword or category. When no filters are provided, list all available ' +
            'blueprints. Use get_blueprint_profile to inspect the capabilities, ' +
            'configuration options and supported features of a selected blueprint.',

        inputSchema: {
            filter: z.string().optional().describe(
                'Search keyword used to discover relevant engineering blueprints.'
            ),
            category: z.string().optional().describe(
                'Engineering blueprint category used to narrow the search. ' +
                'Defaults to all categories.'
            )
        },

        outputSchema: {
            result: z.array(
                z.record(z.string(), z.unknown()).describe(
                    'Engineering blueprint metadata returned by Harbormaster. ' +
                    'Use the blueprint name with get_blueprint_profile ' +
                    'to inspect its detailed engineering capabilities.'
                )
            ).describe(
                'Collection of available engineering blueprints matching ' +
                'the specified keyword and category filters.'
            )
        },

        annotations: TOOL_ANNOTATIONS.READ
    },
    async ({ filter, category }) => {
        try {
            const blueprints = await hm.listBlueprints(
                filter,
                category ?? 'all'
            );

            return sdkResult(blueprints);

        } catch (error) {
            return sdkError('list_blueprints', error);
        }
    }
);

server.registerTool(
    'get_blueprint_profile',
    {
        title: 'Get Engineering Blueprint Profile',

        description:
            'Retrieve the profile of a specific Harbormaster engineering blueprint. ' +
            'Use list_blueprints to discover available blueprint names. ' +
            'Inspect the profile to understand supported technologies, architectural ' +
            'patterns, features, parameters and configuration options. ' +
            'Use this information before constructing a System-as-Code definition ' +
            'to ensure the requested system conforms to the selected blueprint.',

        inputSchema: {
            name: z.string().min(1).describe(
                'Exact engineering blueprint name returned by list_blueprints.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'Engineering blueprint profile containing blueprint metadata, ' +
            'supported technologies, architectural patterns, features, ' +
            'parameters and configuration options used when constructing ' +
            'a System-as-Code definition.'
        ),

        annotations: TOOL_ANNOTATIONS.READ
    },
    async ({ name }) => {
        try {
            const profile = await hm.blueprintProfile(name);

            return sdkResult(profile);

        } catch (error) {
            return sdkError('get_blueprint_profile', error);
        }
    }
);

server.registerTool(
    'validate_blueprint',
    {
        title: 'Validate Engineering Blueprint',

        description:
            'Validate a Harbormaster engineering blueprint using its Git repository clone URL. ' +
            'Returns validation results without publishing the blueprint. ' +
            'This capability is available exclusively in Harbormaster Enterprise installations ' +
            'and is not available in Community installations. ' +
            'If an Unauthorized response is received in a Community installation, ' +
            'inform the user that blueprint validation requires Harbormaster Enterprise. ' +
            'Do not interpret this response as an authentication failure or attempt to reauthenticate. ',

        inputSchema: {
            gitCloneURL: z.string().min(1).describe(
                'The Git clone URL of the blueprint repository.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'Engineering blueprint validation results returned by ' +
            'Harbormaster, used to determine whether the blueprint ' +
            'is suitable for publishing through upload_blueprint.'
        ),

        annotations: {
            readOnlyHint: false,
            destructiveHint: true,
            idempotentHint: true,
            openWorldHint: true
        },
    },
    async ({ gitCloneURL }) => {
        try {
            const result = await hm.validateBlueprint(gitCloneURL);

            return sdkResult(result);

        } catch (error) {
            return {
                isError: true,
                content: [
                    {
                        type: 'text',
                        text: error.message
                    }
                ]
            };
        }
    }
);

server.registerTool(
    'upload_blueprint',
    {
        title: 'Upload Engineering Blueprint',

        description:
            'Upload a Harbormaster engineering blueprint using its Git repository clone URL. ' +
            'Causes the blueprint to be validated, published and launches a verification run. ' +
            'On success, returns a response containing a blueprint certification identifier. ' +
            'Use check_blueprint_certification with the returned certification identifier ' +
            'to monitor blueprint verification progress and results. ' +
            'This capability is available exclusively in Harbormaster Enterprise installations ' +
            'and is not available in Community installations. ' +
            'If an Unauthorized response is received in a Community installation, ' +
            'inform the user that blueprint upload requires Harbormaster Enterprise. ' +
            'Do not interpret this response as an authentication failure or attempt to reauthenticate. ',

        inputSchema: {
            gitCloneURL: z.string().min(1).describe(
                'The Git clone URL of the blueprint repository to upload.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'Engineering blueprint upload outcome returned by Harbormaster. ' +
            'On success, contains the blueprint certification identifier ' +
            'required by check_blueprint_certification to monitor verification.'
        ),

        annotations: TOOL_ANNOTATIONS.UPDATE
    },
    async ({ gitCloneURL }) => {
        try {
            const result = await hm.uploadBlueprint(gitCloneURL);

            return sdkResult(result);

        } catch (error) {
            return {
                isError: true,
                content: [
                    {
                        type: 'text',
                        text: error.message
                    }
                ]
            };
        }
    }
);

server.registerTool(
    'download_blueprint',
    {
        title: 'Download Engineering Blueprint',

        description:
            'Download an existing engineering blueprint as a ZIP archive for ' +
            'inspection, customization or further development. ' +
            'The archive is saved in the current working directory, overwriting ' +
            'any existing file with the same name. ' +
            'Use list_blueprints to discover valid blueprint names. ' +
            'Use get_blueprint_profile instead when only inspecting blueprint metadata. ' +
            'Blueprint downloading requires Enterprise edition. ' +
            'If rejected due to Community edition restrictions, explain the ' +
            'corresponding Enterprise capability without retrying the operation.',

        inputSchema: {
            name: z.string().min(1).describe(
                'Exact engineering blueprint name returned by list_blueprints.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'Engineering blueprint download result returned by Harbormaster, ' +
            'providing access to the blueprint source for inspection, ' +
            'customization or further development.'
        ),

        annotations: TOOL_ANNOTATIONS.READ
    },
    async ({ name }) => {
        try {
            const result = await hm.downloadBlueprint(name);

            return sdkResult(result);

        } catch (error) {
            return {
                isError: true,
                content: [
                    {
                        type: 'text',
                        text: error.message
                    }
                ]
            };
        }
    }
);

server.registerTool(
    'check_blueprint_certification',
    {
        title: 'Check Blueprint Certification',

        description:
            'Retrieve the verification status and certification results of ' +
            'an engineering blueprint. Use this tool after upload_blueprint ' +
            'to monitor verification progress and identify failed stages. ' +
            'Check a blueprint certification by certification ID. ' +
            'Exclude verification stages with a status of NOT_APPLICABLE ' +
            'from all score and progress calculations. ' +
            'Do not interpret NOT_APPLICABLE as a failure, pending stage, ' +
            'or incomplete verification. ' +
            'Report these stages as intentionally excluded from the ' +
            'verification scope. ' +
            'Distinguish software verification results from delivery ' +
            'verification results when reporting the certification outcome.',

        inputSchema: {
            cert_id: z.string().min(1).describe(
                'Blueprint certification identifier returned by upload_blueprint. ' +
                'Identifies the verification run whose status and results ' +
                'are being requested.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'Engineering blueprint certification results returned by ' +
            'Harbormaster, including verification stage statuses, ' +
            'progress, scores and diagnostic information used to ' +
            'determine the certification outcome.'
        ),

        annotations: TOOL_ANNOTATIONS.READ
    },
    async ({ cert_id }) => {
        try {
            const certification = await hm.checkBlueprintCertification(
                cert_id
            );

            return sdkResult(certification);

        } catch (error) {
            return sdkError('check_blueprint_certification', error);
        }
    }
);

/*
server.tool(
    'get_blueprint_options',
    'Get the input options available for customizing a blueprint-generated system.' +
    '' +
    'Before authoring or modifying a System-as-Code' +
    'file, consult the following MCP resource:' +
    '' +
    'harbormaster://specifications/system-as-code' +
    ''+
    'Retrieve the selected blueprint profile to' +
    'determine supported parameters, features' +
    'and configuration options.',

    {
        id: z.string().min(1)
    },
    async ({ id }) => {
        try {
            const options = await hm.blueprintOptions(id);
            return sdkResult(options);
        } catch (error) {
            return sdkError('get_blueprint_options', error);
        }
    }
);
*/
// -----------------------------------------------------------------------------
// MCP connectivity test
// -----------------------------------------------------------------------------

server.registerTool(
    'ping',
    {
        title: 'Ping Harbormaster MCP Server',
        description:
            'Check whether the Harbormaster MCP server is running ' +
            'and responsive. Does not require authentication.',
        inputSchema: {},
        outputSchema: {
            result: z.literal('PONG').describe(
                'Confirms that the MCP server is operational.'
            )
        },
        annotations: TOOL_ANNOTATIONS.LOCAL_READ
    },
    async () => {
        return {
            content: [
                {
                    type: 'text',
                    text: 'PONG'
                }
            ],
            structuredContent: {
                result: 'PONG'
            }
        };
    }
);

// -----------------------------------------------------------------------------
// System generation and management
// -----------------------------------------------------------------------------

server.registerTool(
    'generate_system',
    {
        title: 'Generate Software System',

        description:
            'Generates a system using a Harbormaster System-as-Code ' +
            'YAML definition. Before constructing the definition, ' +
            'identify the appropriate domain model and engineering blueprint. ' +
            'Use list_models and list_blueprints to discover available options. ' +
            'Use list_system_as_code_examples to discover available examples ' +
            'and get_system_as_code_example to retrieve the example ' +
            'corresponding to the selected blueprint. ' +
            'Consult the example for supported configuration options. ' +
            'Adapt the example to satisfy the user requirements. ' +
            'Request GitHub repository information when required by the ' +
            'connected Harbormaster installation and delivery configuration. ' +
            'Docker image publishing is available exclusively in Enterprise ' +
            'installations. Request Docker repository and organization ' +
            'information only when Docker image publishing is supported ' +
            'and requested by the user. ' +
            'Generation starts an asynchronous certification. ' +
            'Use the returned certification identifier with ' +
            'check_system_certification to monitor verification progress ' +
            'until certification completes or a verification stage fails. ' +
            'Do not invent unsupported YAML properties or configuration options.',

        inputSchema: {
            yaml_content: z.string().min(1).describe(
                'Complete System-as-Code YAML definition conforming to the ' +
                'Harbormaster System-as-Code specification.'
            ),
            file_name: z.string().optional().describe(
                'Simple filename for the saved YAML input. ' +
                'Defaults to system.yaml.'
            ),
            application_name: z.string().optional().describe(
                'Name to assign to the generated software application.'
            ),
            application_description: z.string().optional().describe(
                'Human-readable description of the application and its purpose.'
            ),
            blueprint_name: z.string().optional().describe(
                'Engineering blueprint name returned by list_blueprints. ' +
                'Determines the technologies and architectural patterns ' +
                'used to engineer the system.'
            ),
            model_name: z.string().optional().describe(
                'Domain model name returned by list_models. ' +
                'Defines the domain structure of the system being engineered.'
            ),
            git_repository: z.string().optional().describe(
                'Target GitHub repository for publishing generated source code, ' +
                'when supported by the connected Harbormaster installation.'
            ),
            docker_org_name: z.string().optional().describe(
                'Docker organization or namespace for publishing the generated ' +
                'container image. Applicable to Enterprise installations.'
            ),
            docker_repository: z.string().optional().describe(
                'Target Docker repository for publishing the generated ' +
                'container image. Applicable to Enterprise installations.'
            )
        },

        outputSchema: {
            response: z.object({
                certificationId: z.string().describe(
                    'Unique system certification identifier. ' +
                    'Pass this value to check_system_certification ' +
                    'as the cert_id parameter to monitor verification.'
                )
            }).catchall(z.unknown()).describe(
                'System generation response returned by Harbormaster, ' +
                'including the certification identifier and additional ' +
                'engineering execution metadata.'
            ),

            input_file: z.string().describe(
                'Filename of the saved System-as-Code YAML definition ' +
                'within the MCP input directory.'
            ),

            next_step: z.string().describe(
                'Instructions for monitoring the asynchronous system ' +
                'certification and reporting verification results.'
            )
        },

        annotations: TOOL_ANNOTATIONS.CREATE
    },
    async ({
               yaml_content,
               file_name = 'system.yaml',
               ...options
           }) => {
        try {
            const file = safeName(file_name, 'file_name');

            if (!/\.ya?ml$/i.test(file)) {
                throw new Error('file_name must end in .yaml or .yml.');
            }

            const target = path.join(
                INPUT_DIR,
                `${Date.now()}-${file}`
            );

            fs.writeFileSync(target, yaml_content, {
                encoding: 'utf8',
                mode: 0o600
            });

            const inputOptions = Object.fromEntries(
                Object.entries(options).filter(
                    ([, value]) => value !== undefined
                )
            );

            const response = await hm.generateSystem(
                target,
                inputOptions
            );

            // Do not echo input credentials into the response.
            return sdkResult({
                response,
                input_file: path.basename(target),
                next_step:
                    `Certification ${response.certificationId} is running (about 5–10 minutes). ` +
                    'Monitor it with check_system_certification about every 60s ' +
                    'until certification completes or any applicable stage fails. ' +
                    'Report only stage changes while verification is running. ' +
                    'Summarize all six verification stages, identifying ' +
                    'NOT_APPLICABLE stages as intentionally excluded. ' +
                    'Include the GitHub URL and Docker image when available.'
            });

        } catch (error) {
            return sdkError('generate_system', error);
        }
    }
);

server.registerTool(
    'regenerate_system',
    {
        title: 'Regenerate Software System',

        description:
            'Regenerate an existing Harbormaster system using its unique system ID, ' +
            'initiating a new build and verification cycle. ' +
            'It uses the same input parameters as the original system generation. ' +
            'Use list_systems to discover existing systems and their identifiers. ' +
            'Use generate_system instead when creating a new system. ' +
            'Regeneration is asynchronous and each successful invocation initiates ' +
            'a new build. Do not repeatedly invoke while awaiting completion. ' +
            'Use check_system_certification to monitor verification progress ' +
            'and list_builds to inspect build history.',

        inputSchema: {
            system_id: z.string().min(1).describe(
                'Unique identifier of the existing system to regenerate, ' +
                'as returned by list_systems.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'System regeneration response returned by Harbormaster, ' +
            'containing the outcome of the request to initiate a new ' +
            'engineering and verification run for the existing system.'
        ),

        annotations: TOOL_ANNOTATIONS.UPDATE
    },
    async ({ system_id }) => {
        try {
            const result = await hm.regenerateSystem(system_id);

            return sdkResult(result);

        } catch (error) {
            return sdkError('regenerate_system', error);
        }
    }
);

server.registerTool(
    'list_systems',
    {
        title: 'List Software Systems',

        description:
            'List systems available to the current Harbormaster identity ' +
            'subject to SDK access rules. Use this tool to discover ' +
            'existing systems, their names and unique identifiers ' +
            'before invoking regenerate_system, delete_system or list_builds.',

        inputSchema: {},

        outputSchema: {
            result: z.array(
                z.record(z.string(), z.unknown()).describe(
                    'Software system metadata returned by Harbormaster, ' +
                    'including the system name and unique identifier.'
                )
            ).describe(
                'Collection of software systems accessible to the ' +
                'currently authenticated Harbormaster identity.'
            )
        },

        annotations: TOOL_ANNOTATIONS.READ
    },
    async () => {
        try {
            const systems = await hm.listSystems();

            return sdkResult(systems);

        } catch (error) {
            return sdkError('list_systems', error);
        }
    }
);

server.registerTool(
    'delete_system',
    {
        title: 'Delete Software System',

        description:
            'Permanently delete an existing software system from Harbormaster. ' +
            'Use list_systems to identify the system by name. ' +
            'Obtain explicit user confirmation before invoking this operation. ' +
            'Do not invoke this tool without user approval.',

        inputSchema: {
            name: z.string().min(1).describe(
                'Exact name of the software system to delete, ' +
                'as returned by list_systems.'
            ),
            confirm: z.literal(true).describe(
                'Must be true and reflect explicit user approval ' +
                'to perform this destructive operation.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'System deletion response returned by Harbormaster, ' +
            'indicating the outcome of the requested deletion operation.'
        ),

        annotations: TOOL_ANNOTATIONS.UPDATE
    },
    async ({ name, confirm }) => {
        try {
            if (confirm !== true) {
                throw new Error(
                    'Explicit confirmation is required to delete a system.'
                );
            }

            const deletion = await hm.deleteSystem(name);

            return sdkResult(deletion);

        } catch (error) {
            return sdkError('delete_system', error);
        }
    }
);

server.registerTool(
    'check_system_certification',
    {
        title: 'Check System Certification',

        description:
            'Retrieve the verification status and certification results of ' +
            'a Harbormaster software system. Use this tool after generate_system ' +
            'to monitor engineering progress, identify failed verification stages ' +
            'and determine the final certification outcome. ' +
            'Check a system certification by certification ID. ' +
            'Exclude verification stages with a status of NOT_APPLICABLE ' +
            'from all score and progress calculations. ' +
            'Do not interpret NOT_APPLICABLE as a failure, pending stage, ' +
            'or incomplete verification. ' +
            'Report these stages as intentionally excluded from the ' +
            'verification scope. ' +
            'Distinguish software verification results from delivery ' +
            'verification results when reporting the certification outcome.',

        inputSchema: {
            cert_id: z.string().min(1).describe(
                'System certification identifier returned in ' +
                'response.certificationId by generate_system. ' +
                'Identifies the engineering and verification run whose ' +
                'status, progress and results are being requested.'
            )
        },

        outputSchema: z.object({}).catchall(z.unknown()).describe(
            'System certification results returned by Harbormaster, ' +
            'including verification stage statuses, progress, scores, ' +
            'diagnostic information and certification outcome. ' +
            'May include generated source repository and container image ' +
            'information when applicable to the delivery configuration.'
        ),

        annotations: TOOL_ANNOTATIONS.READ
    },
    async ({ cert_id }) => {
        try {
            const certification = await hm.checkSystemCertification(
                cert_id
            );

            return sdkResult(certification);

        } catch (error) {
            return sdkError('check_system_certification', error);
        }
    }
);

// -----------------------------------------------------------------------------
// Builds
// -----------------------------------------------------------------------------

server.registerTool(
    'list_builds',
    {
        title: 'List System Builds',

        description:
            'Retrieve the build history associated with an existing ' +
            'Harbormaster software system. Use list_systems to discover ' +
            'available systems and their identifiers. Use this tool to ' +
            'inspect engineering execution history, including builds ' +
            'initiated through system generation and regeneration.',

        inputSchema: {
            system_id: z.union([z.string(), z.number()]).describe(
                'Unique numeric identifier of the software system, ' +
                'as returned by list_systems. Accepts a number or ' +
                'its string representation.'
            )
        },

        outputSchema: {
            result: z.array(
                z.record(z.string(), z.unknown()).describe(
                    'Individual build record containing engineering ' +
                    'execution metadata returned by Harbormaster.'
                )
            ).describe(
                'Collection of build records associated with the ' +
                'specified software system, representing its ' +
                'engineering execution history.'
            )
        },

        annotations: TOOL_ANNOTATIONS.READ
    },
    async ({ system_id }) => {
        try {
            const builds = await hm.listBuilds(system_id);

            return sdkResult(builds);

        } catch (error) {
            return sdkError('list_builds', error);
        }
    }
);

/*
server.tool(
    'download_build',
    'Download a build archive to the MCP workspace downloads directory.',
    {
        system_id: z.union([z.string(), z.number()]),
        build_id: z.union([z.string(), z.number()]),
        file_name: z.string().optional().describe(
            'Optional archive filename; defaults to build-<build_id>.zip.'
        )
    },
    async ({ system_id, build_id, file_name }) => {
        try {
            const name = safeName(
                file_name || `build-${build_id}.zip`,
                'file_name'
            );

            const target = path.join(DOWNLOAD_DIR, name);

            const response = await hm.downloadBuild(
                system_id,
                build_id,
                target
            );

            return sdkResult({
                response,
                download_path: target
            });
        } catch (error) {
            console.error(
                '[download_build] SDK error:',
                error?.stack || error
            );

            return {
                isError: true,
                content: [
                    {
                        type: 'text',
                        text: `${error?.message || String(error)} If downloadBuild fails, verify the installed SDK implementation; some SDK versions may have a promise-resolution defect in this method.`
                    }
                ]
            };
        }
    }
);

server.tool(
    'delete_build',
    'Delete a build by system ID and build ID. Requires explicit confirmation.',
    {
        system_id: z.union([z.string(), z.number()]),
        build_id: z.union([z.string(), z.number()]),
        confirm: z.literal(true).describe(
            'Must be true to confirm this destructive operation.'
        )
    },
    async ({ system_id, build_id }) => {
        try {
            const deletion = await hm.deleteBuild(system_id, build_id);
            return sdkResult(deletion);
        } catch (error) {
            return sdkError('delete_build', error);
        }
    }
);
*/
// -----------------------------------------------------------------------------
// MCP server startup
// -----------------------------------------------------------------------------

server.server.onerror = error => {
    console.error('[MCP SERVER ERROR]', error);
};

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}

main().catch(error => {
    console.error('Harbormaster MCP server failed to start:', error);
    process.exit(1);
});
