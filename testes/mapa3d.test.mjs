import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { RAIZ, ler } from '../ferramentas/carregar.mjs';

// A oficina do mapa em 3D roda num Web Worker. Aqui ela roda num contexto vazio, com as mesmas ordens.
function oficina() {
    const caixa = { atob, console, importScripts: (...l) => l.forEach(f => vm.runInContext(ler(`js/${f}`.replace(/^js\/\.\.\//, '')), caixa, { filename: f })) };
    caixa.self = caixa;
    caixa.globalThis = caixa;
    vm.createContext(caixa);
    vm.runInContext(ler('js/mapa3d-oficina.js'), caixa, { filename: 'mapa3d-oficina.js' });
    return { A: caixa.Aedros, pedir: (tarefa, dados) => { let r; caixa.postMessage = m => { r = m; }; caixa.onmessage({ data: { id: 1, tarefa, ...dados } }); if (r.erro) throw new Error(r.erro); return r.pronto; } };
}
const O = oficina(), A = O.A, F = A.FORMA_3D, T = A.TERRITORIOS;
const tipos = {};
vm.runInNewContext(ler('js/mapa-desenhos.js'), { window: { Aedros: tipos } });
const lugares = Object.entries(T.reinos).flatMap(([s, r]) => Object.entries(r.locais).map(([id, l]) => ({ chave: `local/${s}/${id}`, nome: id, x: l[0], y: l[1], desenho: tipos.desenhoDoTipo(A.MAPA_REINOS.reinos[s].locais[id][0]) })));
const cima = O.pedir('superficie', { lugares });

test('mapa em 3D: toda localidade fica em terra e no lugar em que o mapa a põe', () => {
    assert.equal(cima.lugares.length, lugares.length);
    for (const l of cima.lugares) {
        assert.ok(F.em(cima.sd, l.x, l.y) > 0, `${l.chave} no mar`);
        assert.ok(l.r > .5 && Number.isFinite(l.h), `${l.chave} sem chão`);
        if (!(l.chave in F.SUSPENSOS)) assert.ok(Math.abs(F.em(cima.H, l.x, l.y) - l.h) < 2.5, `${l.chave} fora da altura do chão`);
    }
});

test('Edimos fica pendurada dentro da cratera, em alturas diferentes, com o vão por baixo', () => {
    const daqui = cima.lugares.filter(l => l.chave in F.SUSPENSOS), K = F.CRATERA;
    assert.equal(daqui.length, Object.keys(F.SUSPENSOS).length);
    for (const l of daqui) {
        assert.ok(F.vao(l.x, l.y) > 0, `${l.chave} fora do vão`);
        assert.ok(l.h < K.borda && l.h > K.fundo + 20, `${l.chave} encostada no fundo ou acima da borda`);
    }
    assert.ok(new Set(daqui.map(l => l.h)).size >= 10);
    for (const l of cima.lugares) if (l.chave.startsWith('local/edimos/') && !(l.chave in F.SUSPENSOS)) assert.ok(F.vao(l.x, l.y) <= 0, `${l.chave} está no ar sem plataforma`);
    // O arquivo pronto e o contorno do mapa comum saem da mesma ferramenta: mudou um lugar, rode node ferramentas/edimos-3d.mjs.
    const caixa = { Aedros: {} };
    vm.runInNewContext(ler('gerado/edimos-tabuleiros.js'), caixa);
    const { TABULEIROS, VAO } = caixa.Aedros, volta = l => l.reduce((n, _, i) => i % 2 ? n : n + l[i] * l[(i + 3) % l.length] - l[(i + 2) % l.length] * l[i + 1], 0) / 2;
    assert.deepEqual([...VAO.beira], [...K.beira]);
    assert.deepEqual(Object.keys(TABULEIROS).sort(), Object.keys(F.SUSPENSOS).sort());
    for (const l of daqui) {
        const t = TABULEIROS[l.chave];
        assert.ok(Math.abs(t.r - l.r) < .01, `${l.chave} mudou de tamanho: refaça edimos.gz`);
        assert.ok(t.beira.reduce((n, a) => n + volta(a), 0) < -1000, `${l.chave} com plataforma aberta`);
    }
    assert.ok(statSync(`${RAIZ}/assets/mapa/3d/edimos.gz`).size < 2.6 * 1024 * 1024);
    assert.ok(statSync(`${RAIZ}/assets/mapa/edimos.webp`).size < 400 * 1024);
});

test('mapa em 3D: rio nenhum sobe, e as serras são as mais altas', () => {
    assert.equal(cima.leitos.length, A.RIOS.length);
    for (const leito of cima.leitos) for (let i = 1; i < leito.length; i++) assert.ok(leito[i][3] <= leito[i - 1][3] + 1e-6, 'rio subindo');
    const serras = A.SUBTERRANEO.marcos.filter(m => m.tipo === 'serra' && !m.embaixo && m.grande);
    assert.ok(serras.length);
    for (const m of serras) {
        let alto = 0;
        for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) alto = Math.max(alto, F.em(cima.H, m.xy[0] + x, m.xy[1] + y));
        assert.ok(alto > 4, `${m.nome} está baixa: ${alto.toFixed(1)}`);
    }
});

test('mapa em 3D: povoado, vila e capital viram cidade com casas, ruas e lugares com nome', () => {
    for (const [s, r] of Object.entries(T.reinos).filter((_, i) => i % 6 === 0)) {
        const chave = `local/${s}/${Object.keys(r.locais)[s === Object.keys(T.reinos)[0] ? 0 : 4]}`, l = cima.lugares.find(x => x.chave === chave), c = O.pedir('cidade', { chave, r: l.r });
        assert.ok(c.casas.idx.length > 300 && c.vias.length && c.pinos.length, chave);
        assert.ok(c.casas.pos.every(Number.isFinite), `${chave} com casa torta`);
        assert.ok(!JSON.stringify([c.vias.map(v => v.nome), c.pinos.map(p => p.nome), c.portoes.map(p => p.nome)]).includes('undefined'), `${chave} com nome vazio`);
    }
});

test('mapa em 3D: cada construção é um sólido fechado, virado para fora, e todo tipo de lugar tem a sua', () => {
    const O = A.obras3D;
    for (const nome of O.OBRAS) for (const feitio of ['barro', 'taipa', 'fundo']) {
        const m = O.provar(nome, feitio), p = m.pos;
        let volume = 0;
        for (let i = 0; i < m.idx.length; i += 3) {
            const [a, b, c] = [m.idx[i] * 3, m.idx[i + 1] * 3, m.idx[i + 2] * 3];
            volume += (p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])) / 6;
        }
        assert.ok(volume > 10, `${nome} de ${feitio} está do avesso`);
        assert.ok(m.idx.length / 3 < 2000 && p.every(Number.isFinite), `${nome} de ${feitio} pesada ou torta`);
    }
    for (const [tipo, obra] of [['Templo de Örm', 'templo'], ['Farol', 'farol'], ['Arena', 'arena'], ['Cemitério', 'cemiterio'], ['Estaleiro', 'estaleiro'], ['Fortificação', 'forte'], ['Mercado', 'mercado'], ['Mina', 'mina'], ['Banho', 'banho']]) assert.equal(O.deQue(tipo)[0], obra, tipo);
});

test('mapa em 3D: todo lugar habitado tem vida, e ninguém atravessa casa, rio ou mar', () => {
    const escolher = A.caminhosDaCidade, dentro = A.geometria.dentro, vistos = { barcos: 0, bichos: 0 };
    let planta;
    A.caminhosDaCidade = (p, ...mais) => { planta = p; return escolher(p, ...mais); };
    // Uma de cada: capital, porto, rio, aldeia, vila rural, neve ou serra, e as de baixo.
    const chaves = ['local/surass/surass', 'local/potamis/potamis', 'local/ager/hollowfield', 'local/ager/fonte-do-trigo', 'local/ager/sol-nascente', 'local/aurora/aurora', 'local/venturielli/ermida-da-vinha', 'baixo/nove-quilhas'];
    for (const chave of chaves) {
        const l = cima.lugares.find(x => x.chave === chave) || { r: 7 }, { rotas, parados, bichos, barcos } = O.pedir('cidade', { chave, r: l.r }).vida;
        assert.ok(rotas.length, `${chave}: ninguém na rua`);
        vistos.barcos += barcos.length; vistos.bichos += bichos.length;
        const emCasa = q => planta.casas.some(k => Math.hypot(k.c[0] - q[0], k.c[1] - q[1]) < 30 && dentro(k.p, q)), noMar = q => planta.aguas.some(a => dentro(a, q));
        let fora = 0, total = 0;
        for (const r of [...rotas, ...barcos]) {
            assert.ok(r.linha.every(Number.isFinite) && r.fim > 5, `${chave}: caminho torto`);
            for (let i = 3; i < r.linha.length; i += 24) {
                const q = [r.linha[i], r.linha[i + 1]];
                assert.ok(r.linha[i + 2] > r.linha[i - 1], `${chave}: caminho parado`);
                total++;
                if (r.classe !== 'agua') fora += emCasa(q) || r.classe !== 'pier' && noMar(q) ? 1 : 0;
                else assert.ok(r.porte > 5 ? noMar(q) : true, `${chave}: barco em terra`);
            }
        }
        // Um ponto em cima da linha da praia cai para qualquer lado no arredondamento.
        assert.ok(fora <= total * .005, `${chave}: ${fora} de ${total} pontos fora da rua`);
        for (const q of [...parados, ...bichos]) assert.ok(q.every(Number.isFinite), chave);
        for (const q of bichos) assert.ok(!emCasa(q) && !noMar(q), `${chave}: bicho fora do pasto`);
    }
    A.caminhosDaCidade = escolher;
    assert.ok(vistos.barcos > 5 && vistos.bichos > 50);
    for (const [r, id] of [['montehara', 'rosalith'], ['von-born', 'casa-extinta-de-volkarn']]) {
        const chave = `local/${r}/${id}`, v = O.pedir('cidade', { chave, r: cima.lugares.find(x => x.chave === chave).r }).vida;
        assert.ok(['rotas', 'parados', 'fumos', 'bichos'].every(k => !v[k].length), `${chave} caiu: não tem quem viva lá`);
    }
});

test('mapa em 3D: mora na seção Beta e não entra no mapa nem nos planos', () => {
    assert.match(ler('js/casca.js'), /\['Beta', \[\s*\['mapa-3d\.html'/);
    for (const p of ['mapa.html', 'planos.html']) assert.doesNotMatch(ler(p), /mapa3d|mapa-3d|tres\.js/, p);
    for (const f of ['pagina-mapa-3d.js', 'mapa3d-cena.js', 'mapa3d-mundo.js', 'mapa3d-cidade.js', 'mapa3d-oficina.js', 'mapa3d-obras.js', 'mapa3d-vida.js', 'mapa3d-edimos.js', 'mapa3d-suspensa.js']) for (const [, caminho] of ler(`js/${f}`).matchAll(/'((?:\.\.\/)?(?:assets|js|gerado|dados)\/[\w./-]+\.\w+)'/g)) assert.ok(existsSync(`${RAIZ}/${caminho.replace('../', '')}`), `${f}: ${caminho}`);
});

test('mapa em 3D: cabe no celular', () => {
    const peso = l => l.reduce((n, f) => n + statSync(`${RAIZ}/${f}`).size, 0) / 1024;
    assert.ok(peso(['assets/mapa/3d/chao-p.webp', 'gerado/relevo-3d.js']) < 500);
    assert.ok(peso(['assets/tres/tres.js']) < 700);
    assert.ok(readFileSync(`${RAIZ}/assets/tres/LICENSE`, 'utf8').includes('MIT'));
});
