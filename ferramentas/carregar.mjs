import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ler = arquivo => readFileSync(path.join(RAIZ, arquivo), 'utf8').replace(/\r\n/g, '\n');
export const existe = arquivo => existsSync(path.join(RAIZ, arquivo));

export function carregar() {
    const contexto = vm.createContext({ console });
    const rodar = (arquivo, sufixo = '') => vm.runInContext(ler(arquivo) + sufixo, contexto, { filename: arquivo });
    for (const f of ['js/nucleo.js', 'js/markdown.js', 'js/territorio.js', 'js/procura.js', 'js/viagem.js', 'js/geometria.js', 'js/planta.js', 'js/lua.js', 'js/dentro-quais.js']) rodar(f);
    for (const f of readdirSync(path.join(RAIZ, 'dados')).filter(n => n.endsWith('.js')).sort()) rodar(`dados/${f}`);
    if (existe('dados/ruas')) for (const f of readdirSync(path.join(RAIZ, 'dados/ruas')).filter(n => n.endsWith('.js')).sort()) rodar(`dados/ruas/${f}`);
    rodar('locais.js', '\n;Aedros.REINOS = REINOS; Aedros.LIGACOES = LIGACOES;');
    return contexto.Aedros;
}
