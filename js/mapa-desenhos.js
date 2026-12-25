(function () {
    const A = window.Aedros;
    const PAREDE = '#ead9b5';
    const SOMBRA = '#bda679';
    const TELHA = '#b8472e';
    const TELHA_ESCURA = '#8c321f';
    const PEDRA = '#b9b3a4';

    const casa = (x, y, l, a, telha = TELHA) => `<path fill="${PAREDE}" d="M${x} ${y}v${-a}h${l}v${a}z"/><path fill="${telha}" d="M${x - 1.2} ${y - a}l${l / 2 + 1.2} ${-a * .85}l${l / 2 + 1.2} ${a * .85}z"/>`;
    const torre = (x, y, l, a, telha = TELHA_ESCURA) => `<path fill="${SOMBRA}" d="M${x} ${y}v${-a}h${l}v${a}z"/><path fill="${telha}" d="M${x - 1} ${y - a}l${l / 2 + 1} ${-l * 1.15}l${l / 2 + 1} ${l * 1.15}z"/>`;
    const porta = (x, y, l, a) => `<path fill="#3a2614" stroke="none" d="M${x} ${y}v${-a}a${l / 2} ${l / 2} 0 0 1 ${l} 0v${a}z"/>`;

    A.DESENHOS = {
        capital: `${torre(-5, 1, 10, 12)}<path fill="${PAREDE}" d="M-12 7V-2.6h3v1.8h3v-1.8h3v1.8h6v-1.8h3v1.8h3v-1.8h3V7z"/>${torre(-14.5, 7, 6, 12, TELHA)}${torre(8.5, 7, 6, 12, TELHA)}${porta(-2.4, 7, 4.8, 3.4)}<path d="M0-22.5v-5"/><path fill="#ffcb58" d="M0-27.5l6 1.8-6 1.8z"/>`,
        cidade: `${torre(-2.5, 1, 5, 9)}${casa(-10, 5, 8, 5)}${casa(2, 5, 8, 5.5, TELHA_ESCURA)}${casa(-4, 7, 8, 5)}`,
        vila: `${casa(-9, 4, 7, 4.4, TELHA_ESCURA)}${casa(1.5, 4, 7.5, 4.6)}${casa(-4, 7, 7, 4.4)}`,
        aldeia: `${casa(-7, 5, 6.5, 4)}${casa(1, 6, 6, 3.6, '#a5813f')}`,
        distrito: `${casa(-8, 6, 7, 5, '#4a6f96')}${casa(0, 6, 7.5, 6, '#365676')}`,
        ruina: `<path fill="${PEDRA}" d="M-9 6V-3l2-1.5V-7l3 2.4V6zM-1 6v-5.6l2-1 1.4 1V6zM5 6V-6h3.4l1 3V6z"/><path fill="${PEDRA}" d="M-11 6h22v2h-22z"/>`,
        minas: `<path fill="#7d6b58" d="M-11 7L-5-4 0-8 6-3 11 7z"/><path fill="#17100a" d="M-4 7V1.5a4 4 0 0 1 8 0V7z"/><path stroke="#d9a04a" stroke-width="1.6" d="M-4.6 7V.6h9.2V7"/>`,
        santuario: `<path fill="${PAREDE}" d="M-9 6V-1H9v7z"/><path fill="#e2b04a" d="M-6-1a6 6.5 0 0 1 12 0z"/><path d="M0-7.4v-4M-1.6-9.8h3.2"/>${porta(-1.8, 6, 3.6, 2.6)}`,
        posto: `<path fill="${SOMBRA}" d="M-4 7l1-13h6l1 13z"/><path fill="${PAREDE}" d="M-5.4-6v-4h2.4v1.5h2v-1.5h2v1.5h2v-1.5h2.4v4z"/>${porta(-1.4, 7, 2.8, 2.4)}`,
        fazenda: `${casa(-8, 6, 9, 5, '#9c3d2a')}<path stroke="#e8c04c" stroke-width="1.6" d="M4 6v-6M6.6 6v-7M9.2 6v-6"/>`,
        passagem: `<path fill="${PEDRA}" d="M-9 7V-6H9V7H4.4V1.6a4.4 4.4 0 0 0-8.8 0V7z"/>`,
        baixo: `<path fill="#3b2a3c" d="M-15 8C-15-6-8-14 0-14S15-6 15 8z"/><path fill="#ffb347" stroke="#ffe0a0" stroke-width=".8" d="M-9.5 8C-9.5-2-5-7.5 0-7.5S9.5-2 9.5 8z"/><g stroke-width=".7">${casa(-7, 8, 5, 3.6, '#5a2c45')}${casa(2, 8, 5, 3.6, '#5a2c45')}${casa(-2.6, 8, 5.2, 5, '#7a3550')}</g>`,
        toca: `<path fill="#3b2a3c" d="M-9 6C-9-3-5-8 0-8S9-3 9 6z"/><path fill="#ffb347" stroke="#ffe0a0" stroke-width=".7" d="M-4.6 6C-4.6 0-2.4-3 0-3S4.6 0 4.6 6z"/>`,
        barco: `<path stroke="#3a2614" stroke-width="1.4" d="M0 2V-13"/><path fill="#fff3d6" d="M1.2-12C7-9 8.4-4 7.6-.4H1.2z"/><path fill="#e9cf9a" d="M-1.2-9.5C-5-7-6.4-3.6-6-.4h4.8z"/><path fill="#8a4f26" d="M-9.4 1.4H9.8C9 5 6.6 7 3.6 7h-7.4C-6.8 7-8.8 5-9.4 1.4z"/>`,
        boca: `<ellipse cx="0" cy="3" rx="8.4" ry="5" fill="${PEDRA}"/><ellipse cx="0" cy="2" rx="5.8" ry="3.1" fill="#0b0810"/><path stroke="#e2a94f" stroke-width="1.5" d="M-2.3 4V-9M2.3 4V-9M-2.3-6.4h4.6M-2.3-3.2h4.6M-2.3 0h4.6"/>`
    };

    const POR_TIPO = [[/capital|principal|fortaleza/i, 'capital'], [/ruína|perdida/i, 'ruina'], [/minas|subterrâneo|anão/i, 'minas'], [/distrito|bairro|colônia/i, 'distrito'],
        [/cidade/i, 'cidade'], [/vila/i, 'vila'], [/aldeia/i, 'aldeia'], [/santuário/i, 'santuario'], [/posto/i, 'posto'], [/fazenda/i, 'fazenda'], [/passagem/i, 'passagem'], [/./, 'aldeia']];
    A.desenhoDoTipo = tipo => POR_TIPO.find(([re]) => re.test(tipo))[1];
    A.desenhosDoMapa = () => Object.entries(A.DESENHOS).map(([id, d]) => `<g id="d-${id}" stroke="#1d130a" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" fill="none">${d}</g>`).join('');
    A.desenho = nome => `<svg class="desenho" viewBox="-16 -29 32 40" aria-hidden="true"><g stroke="#1d130a" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" fill="none">${A.DESENHOS[nome]}</g></svg>`;
})();
