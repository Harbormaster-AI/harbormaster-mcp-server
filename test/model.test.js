const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, text, failure } = require('./common/mcp-client');
const fs = require('node:fs/promises');
const path = require('node:path');
const mcp = setup();

const name = process.env.HM_TEST_MODEL ? process.env.HM_TEST_MODEL : "Banking" ;

const validModelPath = path.join(
    __dirname, 'common', 'samples', 'valid-model.yml'
);

const invalidModelPath = path.join(
    __dirname, 'common', 'samples', 'invalid-model.yml'
);

for (const tool of ['list_models', 'list_model_industries', 'list_model_categories']) {
    test(tool, async () => {
        const r = await mcp.json(tool);
        assert.ok(Array.isArray(r) && r.length > 0);
    });
}
test('Validate valid model', async () => {

    const validation = await mcp.json('validate_model', {
        file_path: validModelPath
    });

    assert.equal(validation.valid, true);
    assert.equal(validation.errorCount, 0);
    assert.deepEqual(validation.errors, []);
});

test('Validate invalid model', async () => {

    const validation = await mcp.json('validate_model', {
        file_path: invalidModelPath
    });

    assert.equal(validation.valid, false);
    assert.ok(validation.errorCount > 0);
    assert.ok(Array.isArray(validation.errors));
    assert.equal(
        validation.errorCount,
        validation.errors.length
    );
});

test('Model profile', async () => {

    assert.ok(name, 'Test model name must be provided.');

    const r = await mcp.json('get_model_profile', {
        name
    });

    assert.ok(r && typeof r === 'object');
    assert.ok(Object.keys(r).length > 0);
});


test('Model download and validate', async () => {

    assert.ok(name, 'Test model name must be provided.');

    const r = await mcp.json('download_model', {
        name,
        file_name: 'model.yaml'
    });

    assert.equal(
        r.filePath,
        path.join(mcp.workspace, 'model.yaml')
    );

    assert.ok(
        (await fs.readFile(r.filePath, 'utf8')).trim()
    );

    const validation = await mcp.json('validate_model', {
        file_path: r.filePath
    });

    assert.equal(validation.valid, true);
    assert.equal(validation.errorCount, 0);
    assert.deepEqual(validation.errors, []);
});
