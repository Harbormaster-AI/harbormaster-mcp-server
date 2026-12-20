
const fs = require("node:fs");
const path = require("node:path");

const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { StdioClientTransport } = require("@modelcontextprotocol/sdk/client/stdio.js");

const rootDir = path.resolve(__dirname, "..");

function escapeMarkdown(value) {
    return String(value ?? "")
        .trim()
        .replace(/\r?\n/g, " ")
        .replace(/\|/g, "\\|");
}

function generateToolTable(tools) {

    const lines = [
        "| Tool | Description |",
        "| --- | --- |"
    ];

    const sortedTools = [...tools].sort(
        (a, b) => a.name.localeCompare(b.name)
    );

    for (const tool of sortedTools) {
        lines.push(
            `| \`${tool.name}\` | ${escapeMarkdown(tool.description)} |`
        );
    }

    return lines.join("\n");
}

async function main() {

    const client = new Client({
        name: "harbormaster-readme-generator",
        version: "1.0.0"
    });

    const transport = new StdioClientTransport({
        command: process.execPath,
        args: [path.join(rootDir, "src", "index.js")],
        cwd: rootDir
    });

    try {

        await client.connect(transport);

        const tools = [];
        let cursor;

        do {

            const result = await client.listTools(
                cursor ? { cursor } : {}
            );

            tools.push(...result.tools);

            cursor = result.nextCursor;

        } while (cursor);

        const count = tools.length;

        if (count === 0) {
            throw new Error("No registered MCP tools found.");
        }

        console.log(`Registered MCP tools: ${count}`);

        const readmePath = path.join(rootDir, "README.md");

        const readme = fs.readFileSync(readmePath, "utf8");

        const eol = readme.includes("\r\n") ? "\r\n" : "\n";

        let updated = readme;

        // Synchronize all tool count references.

        const countPattern =
            /<!-- TOOL_COUNT -->\s*\d+\s*<!-- \/TOOL_COUNT -->/g;

        if (!countPattern.test(updated)) {
            throw new Error("README tool count marker not found.");
        }

        updated = updated.replace(
            countPattern,
            `<!-- TOOL_COUNT -->${count}<!-- /TOOL_COUNT -->`
        );

        // Synchronize the available tools table.

        const toolsPattern =
            /<!-- MCP_TOOLS_START -->[\s\S]*?<!-- MCP_TOOLS_END -->/g;

        if (!toolsPattern.test(updated)) {
            throw new Error("README MCP tools section not found.");
        }

        const toolTable = generateToolTable(tools)
            .replace(/\n/g, eol);

        const toolsSection = [
            "<!-- MCP_TOOLS_START -->",
            "",
            toolTable,
            "",
            "<!-- MCP_TOOLS_END -->"
        ].join(eol);

        updated = updated.replace(
            toolsPattern,
            () => toolsSection
        );

        // Update README only when necessary.

        if (updated !== readme) {

            fs.writeFileSync(readmePath, updated, "utf8");

            console.log("README.md updated successfully.");

        } else {

            console.log("README.md is already synchronized.");

        }

        console.log("\nRegistered tools:");

        for (const tool of tools) {
            console.log(`  ${tool.name}`);
        }

    } finally {

        await client.close();

    }
}

main().catch(error => {

    console.error("README synchronization failed:", error);

    process.exitCode = 1;

});
