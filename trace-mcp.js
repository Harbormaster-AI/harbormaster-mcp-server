
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const logFile = path.join(__dirname, 'mcp-wire.log');

fs.writeFileSync(logFile, '=== MCP wire trace started ===\n');

const child = spawn(
    process.execPath,
    [path.join(__dirname, 'src', 'index.js')],
    { stdio: ['pipe', 'pipe', 'inherit'] }
);

process.stdin.on('data', chunk => {
    fs.appendFileSync(
        logFile,
        '\n>>> INSPECTOR TO SERVER\n' + chunk.toString()
    );
    child.stdin.write(chunk);
});

child.stdout.on('data', chunk => {
    fs.appendFileSync(
        logFile,
        '\n<<< SERVER TO INSPECTOR\n' + chunk.toString()
    );
    process.stdout.write(chunk);
});

child.on('error', error => {
    fs.appendFileSync(logFile, '\nPROXY ERROR: ' + error.stack);
});

child.on('exit', code => {
    fs.appendFileSync(logFile, '\nSERVER EXIT: ' + code + '\n');
    process.exitCode = code ?? 0;
});

process.on('SIGINT', () => child.kill('SIGINT'));
process.on('SIGTERM', () => child.kill('SIGTERM'));
