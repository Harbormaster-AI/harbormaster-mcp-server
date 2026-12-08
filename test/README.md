# Harbormaster MCP test suites

Copy `test/` into the MCP project. Run from its root with the installed MCP SDK and Node.js 22+. These tests start the real stdio server; no additional test framework is required.

- All suites: `node --test test/*.test.js` (or enumerate files if your shell does not expand globs).
- One suite: `node --test test/blueprint.test.js`.
- Set `HM_MCP_ENTRY` if the entry point is not `bin/hm-mcp.js`.
- Use an isolated authenticated SDK profile (e.g. `HARBORMASTER_PROFILE` if supported by your SDK). The temporary workspace does not isolate credentials.
- Optional fixtures: `HM_TEST_MODEL`, `HM_TEST_EXAMPLE`, `HM_TEST_SYSTEM_ID`, `HM_TEST_CERT_ID`. Fixture-dependent tests skip when unset.

## Scope and limitations

24 active tools and two resources are discovered. No real generation, upload, deletion, logon or logoff is intentionally performed. Security tests submit invalid inputs only; run against a test environment, not production. Full mutation and OAuth lifecycle tests require controlled fixtures/mocks and are not included. Profile filtering and credential-redaction tests also require confirmed response contracts or mocks.

Based on the supplied v0.2.0 server and CLI tests. SDK result shapes and exact error messages are assumptions where not shown; adjust assertions to the actual SDK contract. Model validation currently checks only that a result is returned, not that validation succeeded. Example retrieval checks nonempty text, not YAML semantics. Fix the server's `sdkError(error)` calls to pass the tool name and error, remove the stray `F` in check_logon, and correct the reference to disabled get_blueprint_options. Some negative tests are expected to expose the error-handling defect. Syntax checked only; live execution not performed.
