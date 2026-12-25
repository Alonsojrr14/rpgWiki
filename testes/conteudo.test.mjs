import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verificar } from '../ferramentas/verificar.mjs';

test('dados, links, âncoras e arquivos gerados estão coerentes', () => {
    assert.deepEqual(verificar(), []);
});
