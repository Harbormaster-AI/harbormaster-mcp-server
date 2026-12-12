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
    return {
        content: [
            {
                type: 'text',
                text: JSON.stringify(value, null, 2)
            }
        ]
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

server.tool(
    'verify_authentication',
    'Verifies whether the current Harbormaster authentication ' +
    'token is valid against the platform. Unlike checking for ' +
    'a locally stored token, this verifies the actual session.',
    {},
    {
        title: 'Verify Authentication',
        ...TOOL_ANNOTATIONS.READ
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

server.tool(
    'login',
    'Initiate GitHub authentication for Harbormaster. ' +
    'Only invoke when explicitly requested by the user. ' +
    'Present the returned URL and user code to the user.',
    {},
    {
        title: 'Log In to Harbormaster',
        ...TOOL_ANNOTATIONS.CREATE
    },
    async () => {

        try {

            if (await hm.verifyAuthentication()) {
                return sdkResult({
                    authenticated: true,
                    message: 'Already authenticated.'
                });
            }

            if (
                !pendingAuthentication ||
                Date.now() >= pendingAuthentication.expiresAt
            ) {
                const data =
                    await hm.initiateDeviceAuthentication();

                const interval = (data.interval || 5) * 1000;

                pendingAuthentication = {
                    deviceCode: data.device_code,
                    verificationUri: data.verification_uri,
                    userCode: data.user_code,
                    expiresAt: Date.now() +
                        (data.expires_in * 1000),
                    interval,
                    nextPollAt: Date.now() + interval,
                    polling: false
                };
            }

            return sdkResult({
                authenticated: false,
                status: 'authorization_pending',
                verification_uri:
                pendingAuthentication.verificationUri,
                user_code:
                pendingAuthentication.userCode,
                expires_in: Math.ceil(
                    (pendingAuthentication.expiresAt -
                        Date.now()) / 1000
                ),
                message:
                    'Visit the GitHub URL and enter the user code. ' +
                    'Once authorized, invoke check_login.'
            });

        } catch (error) {

            return {
                isError: true,
                content: [{
                    type: 'text',
                    text: 'Unable to initiate GitHub authentication.'
                }]
            };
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
            "Provides information about the Harbormaster Engineering " +
            "Community, documentation, technical support and installed " +
            "software versions. Use this tool when a user needs assistance, " +
            "encounters an engineering or verification issue, wants to " +
            "request a feature or blueprint, share engineering experiences, " +
            "or contribute reusable engineering knowledge. " +
            "Authentication is not required.",

        inputSchema: {},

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

server.tool(
    'logout',
    'Log out from Harbormaster. ' +
    'Only invoke when explicitly requested by the user.',
    {},
    {
        title: 'Log Out of Harbormaster',
        ...TOOL_ANNOTATIONS.UPDATE
    },
    async () => {

        try {

            if (pendingAuthentication?.polling) {
                return sdkResult({
                    message: 'Authentication check in progress. Retry logout.'
                });
            }

            pendingAuthentication = null;

            await hm.logout();

            return sdkResult({
                authenticated: Boolean(await hm.verifyAuthentication()),
                message: 'Local authentication credentials cleared.'
            });

        } catch (error) {

            return {
                isError: true,
                content: [{
                    type: 'text',
                    text: 'Unable to log off.'
                }]
            };
        }
    }
);

// -----------------------------------------------------------------------------
// Example
// -----------------------------------------------------------------------------
server.tool(
    'list_system_as_code_examples',
    'Lists available Harbormaster System-as-Code examples. ' +
    'Each example corresponds to a specific engineering blueprint. ' +
    'Use this tool to identify the appropriate example before ' +
    'constructing a System-as-Code definition.',
    {},
    {
        title: 'List System-as-Code Examples',
        ...TOOL_ANNOTATIONS.LOCAL_READ
    },
    async () => {
        try {
            return sdkResult(hm.getAvailableExamples());
        } catch (error) {
            return sdkError('list_system_as_code_examples',error);
        }
    }
);

server.tool(
    'get_system_as_code_example',
    'Returns the complete YAML content of a Harbormaster ' +
    'System-as-Code example for a specific blueprint. ' +
    'Use list_system_as_code_examples to discover available examples. ' +
    'Use the returned YAML as the basis for constructing a ' +
    'System-as-Code definition that satisfies the user requirements.',
    {
        name: z.string().min(1).describe(
            'Example name returned by list_system_as_code_examples.'
        )
    },
    {
        title: 'Get System-as-Code Example',
        ...TOOL_ANNOTATIONS.LOCAL_READ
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
                ]
            };
        } catch (error) {
            return sdkError('get_system_as_code_example',error);
        }
    }
);

server.tool(
    'use_system_as_code_example',
    'Copies a Harbormaster System-as-Code example into the ' +
    'MCP workspace for subsequent use or modification. ' +
    'Returns the location of the created YAML file.',
    {
        name: z.string().min(1).describe(
            'Example name returned by list_system_as_code_examples.'
        )
    },
    {
        title: 'Copy System-as-Code Example',
        ...TOOL_ANNOTATIONS.LOCAL_CREATE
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
            return sdkError('use_system_as_code_example',error);
        }
    }
);

// -----------------------------------------------------------------------------
// Identity
// -----------------------------------------------------------------------------

server.tool(
    'get_identity',
    'Return the current Harbormaster identity and authentication state.',
    {},
    {
        title: 'Get Current Identity',
        ...TOOL_ANNOTATIONS.READ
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

server.tool(
    'check_login',
    'Check whether the user has completed GitHub authentication. ' +
    'Do not poll more frequently than the returned retry interval.',
    {},
    {
        title: 'Check Login Status',
        ...TOOL_ANNOTATIONS.UPDATE
    },
    async () => {

        try {

            if (await hm.verifyAuthentication()) {

                pendingAuthentication = null;

                return sdkResult({
                    authenticated: true,
                    message: 'Successfully authenticated.'
                });
            }

            const session = pendingAuthentication;

            if (!session) {
                return sdkResult({
                    authenticated: false,
                    message: 'Invoke login first.'
                });
            }

            if (Date.now() >= session.expiresAt) {

                pendingAuthentication = null;

                return sdkResult({
                    authenticated: false,
                    status: 'expired_token',
                    message: 'Authentication expired. Invoke login again.'
                });
            }

            if (
                session.polling ||
                Date.now() < session.nextPollAt
            ) {
                return sdkResult({
                    authenticated: false,
                    status: 'authorization_pending',
                    retry_after: Math.max(
                        1,
                        Math.ceil(
                            (session.nextPollAt - Date.now()) / 1000
                        )
                    )
                });
            }

            session.polling = true;

            let result;

            try {
                result = await hm.pollDeviceAuthentication(
                    session.deviceCode
                );
            } finally {
                session.polling = false;
                session.nextPollAt =
                    Date.now() + session.interval;
            }

            if (result.authenticated) {

                pendingAuthentication = null;

                return sdkResult({
                    authenticated: true,
                    message: 'Successfully authenticated.'
                });
            }

            if (result.error === 'slow_down') {

                session.interval += 5000;
                session.nextPollAt =
                    Date.now() + session.interval;

            } else if (
                result.error !== 'authorization_pending'
            ) {

                pendingAuthentication = null;

                return sdkResult({
                    authenticated: false,
                    status: result.error || 'authentication_failed',
                    message: 'Authentication unsuccessful.'
                });
            }

            return sdkResult({
                authenticated: false,
                status: result.error,
                retry_after: Math.ceil(
                    session.interval / 1000
                )
            });

        } catch (error) {

            console.error('[MCP] check_login failed:', error);

            return sdkError('check_login',error);
        }
    }
);


// -----------------------------------------------------------------------------
// Domain models
// -----------------------------------------------------------------------------

server.tool(
    'list_models',
    'Discover domain models, optionally filtered by text hint, category, or industry.',
    {
        keyword: z.string().optional(),
        category: z.string().optional(),
        industry: z.string().optional()
    },
    {
        title: 'List Domain Models',
        ...TOOL_ANNOTATIONS.READ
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

server.tool(
    'list_model_industries',
    'List available domain-model industries.',
    {},
    {
        title: 'List Domain Model Industries',
        ...TOOL_ANNOTATIONS.READ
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

server.tool(
    'list_model_categories',
    'List available domain-model categories.',
    {},
    {
        title: 'List Domain Model Categories',
        ...TOOL_ANNOTATIONS.READ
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

server.tool(
    'get_model_profile',
    'Get a domain-model profile. Optional section flags filter the SDK result in the MCP server.',
    {
        name: z.string().min(1),
        entities: z.boolean().optional().describe(
            'Return the entities section when the SDK profile includes it.'
        ),
        enums: z.boolean().optional().describe(
            'Return the enums section when the SDK profile includes it.'
        ),
        valueobjects: z.boolean().optional().describe(
            'Return the value objects section when the SDK profile includes it.'
        )
    },
    {
        title: 'Get Domain Model Profile',
        ...TOOL_ANNOTATIONS.READ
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

server.tool(
    'upload_model',
    'Uploads a new or modified domain model YAML file to the ' +
    'Harbormaster platform. Use validate_model before uploading ' +
    'to ensure the domain model is valid. Obtain user approval ' +
    'before replacing an existing domain model. ' +
    'Before authoring or modifying a domain model ' +
    'consult the following MCP resource:' +
    '' +
    'harbormaster://specifications/domain-model' +
    'Ensure the model conforms to the specification.',
    {
        name: z.string().min(1).describe(
            'Name to assign to the domain model.'
        ),
        file_path: z.string().min(1).describe(
            'Absolute path to the domain model YAML file.'
        )
    },
    {
        title: 'Upload Domain Model',
        ...TOOL_ANNOTATIONS.UPDATE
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

server.tool(
    'download_model',
    'Downloads the complete YAML definition of a Harbormaster ' +
    'domain model. Optionally saves the model to a local YAML ' +
    'file for subsequent modification, validation or upload.',
    {
        name: z.string().min(1).describe(
            'Name of the domain model to download.'
        ),
        file_name: z.string().min(1).optional().describe(
            'Optional YAML file name to save in the MCP workspace.'
        )
    },
    {
        title: 'Download Domain Model',
        ...TOOL_ANNOTATIONS.CREATE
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
                ]
            };

        } catch (error) {

            return sdkError('download_model',error);
        }
    }
);

server.tool(
    'validate_model',
    'Validates a Harbormaster domain model YAML file ' +
    'without saving it to the platform.' +
    '' +
    'Before authoring, modifying or validating a domain model, ' +
    'consult the following MCP resource: ' +
    '' +
    'harbormaster://specifications/domain-model',
    {
        file_path: z.string().min(1).describe(
            'Absolute path to the domain model YAML file.'
        )
    },
    {
        title: 'Validate Domain Model',
        ...TOOL_ANNOTATIONS.READ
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

            return sdkError('validate_model',error);
        }
    }
);

server.tool(
    'delete_model',
    'Permanently deletes a domain model from the Harbormaster ' +
    'platform. Obtain explicit user confirmation before invoking ' +
    'this operation. This operation cannot be undone.',
    {
        name: z.string().min(1).describe(
            'Name of the domain model to delete.'
        ),
        confirm: z.boolean().describe(
            'Must be true to confirm deletion of the domain model.'
        )
    },
    {
        title: 'Delete Domain Model',
        ...TOOL_ANNOTATIONS.UPDATE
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

            return sdkError('delete_model',error);
        }
    }
);

// -----------------------------------------------------------------------------
// Blueprints
// -----------------------------------------------------------------------------

server.tool(
    'list_blueprints',
    'Discover blueprints, optionally filtered by text hint or category.',
    {
        filter: z.string().optional(),
        category: z.string().optional()
    },
    {
        title: 'List Engineering Blueprints',
        ...TOOL_ANNOTATIONS.READ
    },
    async ({ filter, category }) => {
        try {
            const blueprints = await hm.listBlueprints(filter, category ?? 'all');
            return sdkResult(blueprints);
        } catch (error) {
            return sdkError('list_blueprints', error);
        }
    }
);

server.tool(
    'get_blueprint_profile',
    'Get a blueprint profile by ID.',
    {
        name: z.string().min(1)
    },
    {
        title: 'Get Engineering Blueprint Profile',
        ...TOOL_ANNOTATIONS.READ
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

server.tool(
    "validate_blueprint",
    "Validate a Harbormaster engineering blueprint using its Git repository clone URL. " +
    "Returns validation results without publishing the blueprint. " +
    "This capability is available exclusively in Harbormaster Enterprise installations " +
    "and is not available in Community installations. " +
    "If an Unauthorized response is received in a Community installation, " +
    "inform the user that blueprint validation requires Harbormaster Enterprise. " +
    "Do not interpret this response as an authentication failure or attempt to reauthenticate." +
    enterpriseBlueprintGuidance,
{
        gitCloneURL: z.string().min(1).describe(
            "The Git clone URL of the blueprint repository."
        )
    },
    async ({ gitCloneURL }) => {
        try {
            const result = await hm.validateBlueprint(gitCloneURL);

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(result, null, 2)
                    }
                ]
            };
        } catch (error) {
            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: error.message
                    }
                ]
            };
        }
    }
);

server.tool(
    "upload_blueprint",
    "Upload a Harbormaster engineering blueprint using its Git repository clone URL. " +
    "Causes the blueprint to be validated, published and launches a verification run. " +
    "On success, returns a response containing a blueprint certification identifier." +
    "Use the blueprint certification identifier to query the blueprint certification status. " +
    "This capability is available exclusively in Harbormaster Enterprise installations " +
    "and is not available in Community installations. " +
    "If an Unauthorized response is received in a Community installation, " +
    "inform the user that blueprint validation requires Harbormaster Enterprise. " +
    "Do not interpret this response as an authentication failure or attempt to reauthenticate." +
    enterpriseBlueprintGuidance,
{
        gitCloneURL: z.string().min(1).describe(
            "The Git clone URL of the blueprint repository to upload."
        )
    },
    async ({ gitCloneURL }) => {
        try {
            const result = await hm.uploadBlueprint(gitCloneURL);

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(result, null, 2)
                    }
                ]
            };
        } catch (error) {
            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: error.message
                    }
                ]
            };
        }
    }
);

server.tool(
    "download_blueprint",
    "Download an existing engineering blueprint for inspection, study, " +
    "customization or further development. Blueprint source provides insight " +
    "into how architectural decisions, technology expertise and engineering " +
    "practices can be captured as reusable, executable engineering knowledge. " +
    enterpriseBlueprintGuidance,
    {
        name: z.string().min(1).describe(
            "The name of the blueprint to download."
        )
    },
    async ({ name }) => {
        try {
            const result = await hm.downloadBlueprint(name);

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(result, null, 2)
                    }
                ]
            };
        } catch (error) {
            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: error.message
                    }
                ]
            };
        }
    }
);

server.tool(
    'check_blueprint_certification',
    'Check a blueprint certification by certification ID. ' +
    'Exclude verification stages with a status of NOT_APPLICABLE ' +
    'from all score and progress calculations. ' +
    'Do not interpret NOT_APPLICABLE as a failure, pending stage, ' +
    'or incomplete verification. ' +
    'Report these stages as intentionally excluded from the ' +
    'verification scope. ' +
    'Distinguish software verification results from delivery ' +
    'verification results when reporting the certification outcome.',
    {
        cert_id: z.string().min(1)
    },
    {
        title: 'Check Blueprint Certification',
        ...TOOL_ANNOTATIONS.READ
    },
    async ({ cert_id }) => {
        try {
            const certification = await hm.checkBlueprintCertification(cert_id);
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

server.tool(
    'ping',
    'Test whether the MCP server can return a tool response.',
    {},
    {
        title: 'Test MCP Connectivity',
        ...TOOL_ANNOTATIONS.LOCAL_READ
    },
    async () => ({
        content: [
            {
                type: 'text',
                text: 'PONG - MCP response received'
            }
        ]
    })
);

// -----------------------------------------------------------------------------
// System generation and management
// -----------------------------------------------------------------------------

server.tool(
    'generate_system',
    'Generates a system using a Harbormaster System-as-Code ' +
    'YAML definition. Before constructing the definition, ' +
    'identify the appropriate domain model and engineering blueprint. ' +
    'Use list_system_as_code_examples to discover available examples ' +
    'and get_system_as_code_example to retrieve the example ' +
    'corresponding to the selected blueprint. ' +
    'Consult the example system-as-code YAML file that matches the name of the blueprint for supported configuration options. ' +
    'Adapt the example to satisfy the user requirements. ' +
    'If system as code file does not have a docker repository assigned, ask the user for it and assign it as an input arg' +
    'If system as code file does not have a docker orgName assigned, ask the user for it and assign it as an input arg' +
    'If system as code file does not have a git hub repository assigned, ask the user for it and assign it as an input arg' +
    "Generation starts an asynchronous certification; after calling this, monitor certificationId with check_system_certification until Publish passes or a stage fails." +
    'Do not invent unsupported YAML properties or configuration options.',
    {
        yaml_content: z.string().min(1).describe(
            'Complete YAML System-as-Code definition.'
        ),
        file_name: z.string().optional().describe(
            'Optional simple filename for the saved input; defaults to system.yaml.'
        ),
        application_name: z.string().optional(),
        application_description: z.string().optional(),
        blueprint_name: z.string().optional(),
        model_name: z.string().optional(),
        git_repository: z.string().optional(),
        docker_org_name: z.string().optional(),
        docker_repository: z.string().optional(),
    },
    {
        title: 'Generate Software System',
        ...TOOL_ANNOTATIONS.CREATE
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
                Object.entries(options).filter(([, value]) => value !== undefined)
            );

            const response = await hm.generateSystem(target, inputOptions);

            // Do not echo input credentials into the response.
            return sdkResult({
                response,
                input_file: path.basename(target),
                next_step: `Certification ${response.certificationId} is running (about 5–10 minutes). ` +
                    'Monitor it with check_system_certification about every 60s until Publish Verification is PASSED or any stage FAILS, ' +
                    'reporting only stage changes, then summarize all six stages with GitHub URL and Docker image.'
            });
        } catch (error) {
            return sdkError('generate_system', error);
        }
    }
);

server.tool(
    'regenerate_system',
    'Regenerate an existing system using its system ID. ' +
    'This initiates a new build for the existing system. ' +
    'Use list_systems to discover available systems and their IDs. ' +
    'Use list_builds to retrieve the build history after regeneration.',
    {
        system_id: z.string().min(1).describe(
            'The unique identifier of the existing system to regenerate.'
        )
    },
    {
        title: 'Regenerate Software System',
        ...TOOL_ANNOTATIONS.UPDATE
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

server.tool(
    'list_systems',
    'List systems available to the current identity (SDK access rules apply).',
    {},
    {
        title: 'List Software Systems',
        ...TOOL_ANNOTATIONS.READ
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

server.tool(
    'delete_system',
    'Delete a system by name. Requires explicit confirmation.',
    {
        name: z.string().min(1),
        confirm: z.literal(true).describe(
            'Must be true to confirm this destructive operation.'
        )
    },
    {
        title: 'Delete Software System',
        ...TOOL_ANNOTATIONS.UPDATE
    },
    async ({ name }) => {
        try {
            const deletion = await hm.deleteSystem(name);
            return sdkResult(deletion);
        } catch (error) {
            return sdkError('delete_system', error);
        }
    }
);

server.tool(
    'check_system_certification',
    'Check a system certification by certification ID. ' +
    'Exclude verification stages with a status of NOT_APPLICABLE ' +
    'from all score and progress calculations. ' +
    'Do not interpret NOT_APPLICABLE as a failure, pending stage, ' +
    'or incomplete verification. ' +
    'Report these stages as intentionally excluded from the ' +
    'verification scope. ' +
    'Distinguish software verification results from delivery ' +
    'verification results when reporting the certification outcome.',
    {
        cert_id: z.string().min(1)
    },
    {
        title: 'Check System Certification',
        ...TOOL_ANNOTATIONS.READ
    },
    async ({ cert_id }) => {
        try {
            const certification = await hm.checkSystemCertification(cert_id);
            return sdkResult(certification);
        } catch (error) {
            return sdkError('check_system_certification', error);
        }
    }
);

// -----------------------------------------------------------------------------
// Builds
// -----------------------------------------------------------------------------

server.tool(
    'list_builds',
    'List builds associated with a system ID.',
    {
        system_id: z.union([z.string(), z.number()])
    },
    {
        title: 'List System Builds',
        ...TOOL_ANNOTATIONS.READ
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
