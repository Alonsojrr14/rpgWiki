(function (raiz) {
    const A = raiz.Aedros;
    const MES = 29.530588853;
    const LUA_NOVA = Date.UTC(2000, 0, 6, 18, 14) / 864e5;

    A.idadeDaLua = (quando = new Date()) => (((quando / 864e5 - LUA_NOVA) / MES) % 1 + 1) % 1;
    A.faseDaLua = idade => A.LUA.fases[Math.round(idade * 8) % 8];
    A.contornoDaLua = (idade, raio, [cx, cy] = [0, 0], torto = () => 0) => {
        const cresce = idade < .5;
        const claro = (1 - Math.cos(idade * 2 * Math.PI)) / 2;
        if (claro < .02) return [];
        const lado = cresce ? -1 : 1, n = 40;
        const limbo = Array.from({ length: n + 1 }, (_, i) => {
            const a = -Math.PI / 2 + i / n * Math.PI, r = raio * (1 + torto(a + (cresce ? 9 : 0)));
            return [cx + lado * Math.cos(a) * r, cy + Math.sin(a) * r];
        });
        const sombra = Array.from({ length: n - 1 }, (_, i) => {
            const a = Math.PI / 2 - (i + 1) / n * Math.PI, r = raio * (1 + torto(a + 4));
            return [cx - lado * Math.cos(a) * r * (2 * claro - 1), cy + Math.sin(a) * r];
        });
        return [...limbo, ...sombra];
    };
    A.desenhoDaLua = idade => {
        const p = A.contornoDaLua(idade, 9);
        return `<svg class="lua" viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9"/>${p.length ? `<path d="M${p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}Z"/>` : ''}</svg>`;
    };

    A.pintarIlhaDaLua = (tela, idade, imagens) => {
        const { centro, raio } = A.LUA.ilha, meio = tela.width / 2, e = meio / 30;
        const torto = a => Math.sin(a * 5) * .018 + Math.sin(a * 9 + 1) * .013;
        const c = tela.getContext('2d');
        c.clearRect(0, 0, tela.width, tela.height);
        c.drawImage(imagens.mar, 0, 0, tela.width, tela.height);
        const pontos = A.contornoDaLua(idade, raio * e, [meio, meio], torto);
        if (!pontos.length) return centro;
        const forma = new Path2D(`M${pontos.map(p => p.join(' ')).join('L')}Z`);
        const aneis = document.createElement('canvas');
        aneis.width = aneis.height = tela.width;
        const a = aneis.getContext('2d');
        a.lineJoin = 'round';
        for (const [longe, alfa] of [[11, .3], [7.4, .45], [3.8, .75]]) {
            for (const [modo, larg] of [['destination-out', longe * 2 + .7], ['source-over', longe * 2 + .7], ['destination-out', longe * 2 - .1]]) {
                a.globalCompositeOperation = modo;
                a.strokeStyle = `rgba(178, 226, 232, ${modo === 'source-over' ? alfa : 1})`;
                a.lineWidth = larg * e;
                a.stroke(forma);
            }
        }
        a.globalCompositeOperation = 'destination-out';
        a.fill(forma);
        c.drawImage(aneis, 0, 0);
        c.save();
        c.clip(forma);
        c.drawImage(imagens.terra, meio - raio * e * 1.06, meio - raio * e * 1.06, raio * e * 2.12, raio * e * 2.12);
        c.strokeStyle = '#d8cf9a99';
        c.lineWidth = 1.5 * e;
        c.stroke(forma);
        c.restore();
        c.strokeStyle = '#2f3018';
        c.lineWidth = .42 * e;
        c.stroke(forma);
        return pontos.length ? [centro[0] + (idade < .5 ? -1 : 1) * raio * (1 - Math.min(1, (1 - Math.cos(idade * 2 * Math.PI)) / 2)) * .85, centro[1]] : centro;
    };
})(typeof window === 'undefined' ? globalThis : window);
