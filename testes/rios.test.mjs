import assert from 'node:assert/strict';
import test from 'node:test';
import { carregar } from '../ferramentas/carregar.mjs';

const A = carregar();

test('os rios do mapa cabem nele, têm largura e engrossam até a foz', () => {
    assert.ok(A.RIOS.length >= 20);
    for (const rio of A.RIOS) {
        assert.ok(rio.length > 10);
        for (const [x, y, w] of rio) assert.ok(x > -5 && x < A.MAPA.largura + 5 && y > -5 && y < A.MAPA.altura + 5 && w > 0 && w < 3, `${x}, ${y}, ${w}`);
        assert.ok(rio.at(-1)[2] > rio[0][2]);
        for (let i = 1; i < rio.length; i++) assert.ok(A.geometria.dist(rio[i], rio[i - 1]) < 3.5, 'rio com salto');
    }
});
