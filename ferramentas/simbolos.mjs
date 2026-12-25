import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, carregar, existe } from './carregar.mjs';

const ORIGEM = 'https://raw.githubusercontent.com/game-icons/icons/master';
const PASTA = path.join(RAIZ, 'assets/simbolos');
const AUTORES = { lorc: 'Lorc', delapouite: 'Delapouite', skoll: 'Skoll', 'caro-asercion': 'Caro Asercion', cathelineau: 'Cathelineau', darkzaitzev: 'DarkZaitzev', sparker: 'Sparker', faithtoken: 'Faithtoken', sbed: 'Sbed', 'kier-heyl': 'Kier Heyl', lucasms: 'Lucasms', catsu: 'Catsu', 'carl-olsen': 'Carl Olsen', willdabeast: 'Willdabeast', 'various-artists': 'vários artistas' };

const { SIMBOLOS, SIMBOLO_DO_LUGAR, SIMBOLO_DO_SERVICO, VIAGEM, PLANTAS } = carregar();
const usados = [...new Set([...Object.values(SIMBOLOS), ...[...SIMBOLO_DO_LUGAR, ...SIMBOLO_DO_SERVICO].map(x => x[1]), ...PLANTAS.categorias.map(c => c.simbolo), ...[...VIAGEM.superficie, ...VIAGEM.subterraneo].map(m => m.simbolo)])].sort();
mkdirSync(PASTA, { recursive: true });

const refazer = process.argv.includes('--refazer');
const faltam = usados.filter(s => refazer || !existe(`assets/simbolos/${s.split('/')[1]}.svg`));
for (let i = 0; i < faltam.length; i += 24) {
    await Promise.all(faltam.slice(i, i + 24).map(async s => {
        const r = await fetch(`${ORIGEM}/${s}.svg`);
        if (!r.ok) throw new Error(`${s}: ${r.status}`);
        const texto = await r.text();
        if (!texto.includes('viewBox="0 0 512 512"') || texto.includes('transform')) throw new Error(`${s}: desenho fora do padrão de 512`);
        const caminhos = [...texto.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map(m => m[1]).filter(d => !/^M0 0h512v512H0z?$/i.test(d.trim()));
        if (!caminhos.length) throw new Error(`${s}: desenho vazio`);
        writeFileSync(path.join(PASTA, `${s.split('/')[1]}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${caminhos.map(d => `<path d="${d}"/>`).join('')}</svg>\n`);
    }));
}
const nomes = new Set(usados.map(s => `${s.split('/')[1]}.svg`));
for (const f of readdirSync(PASTA)) if (f.endsWith('.svg') && !nomes.has(f)) unlinkSync(path.join(PASTA, f));

const porAutor = Object.groupBy(usados, s => s.split('/')[0]);
writeFileSync(path.join(PASTA, 'CREDITOS.md'), `# Símbolos

Desenhos de [game-icons.net](https://game-icons.net), licença [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
O fundo quadrado foi removido e a cor é aplicada pelo site.

${Object.entries(porAutor).map(([a, l]) => `- **${AUTORES[a] || a}**: ${l.map(s => s.split('/')[1]).join(', ')}`).join('\n')}
`);
console.log(`${usados.length} símbolos, ${faltam.length} baixados, ${(readdirSync(PASTA).reduce((n, f) => n + readFileSync(path.join(PASTA, f)).length, 0) / 1024).toFixed(0)} KB`);
