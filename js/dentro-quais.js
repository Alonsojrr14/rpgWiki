// Em quais lugares dá para entrar no 3D, e que sala cada um abre. Só regras: quem levanta a sala é js/dentro-salas.js.
// Lugar que o texto põe na rua, no pátio ou debaixo de lona fica de fora, e sala de corte, templo e banho só entra se combinar com o texto.
(function (raiz) {
    const A = raiz.Aedros;
    const SALAS = [
        [/^(Taverna|Cervejaria)$/, 'taverna'], [/^Estalagem$/, 'taverna', { cama: true }], [/^Restaurante$/, 'taverna', { toalha: true }], [/^Casa de jogo$/, 'taverna', { jogo: true }],
        [/^(Ferraria|Forja)$/, 'forja'], [/^(Armeiro|Loja de guerreiros)$/, 'forja', { armas: true }],
        [/^(Boticário|Ervanaria|Alquimista|Loja mágica|Loja de poções)$/, 'botica'],
        [/^(Livraria|Biblioteca)$/, 'biblioteca'], [/^(Arquivo|Cartório|Registro|Cartógrafo)$/, 'biblioteca', { papel: true }],
        [/^Padaria$/, 'padaria'], [/^Açougue$/, 'padaria', { carne: true }], [/^Peixaria$/, 'padaria', { peixe: true }],
        [/^Carpintaria$/, 'oficina'], [/^Luthier$/, 'oficina', { alaudes: true }], [/^(Armazém|Depósito)$/, 'armazem'], [/^(Mina|Mina abandonada)$/, 'mina'],
        [/^Empório$/, 'loja', { tem: ['potes', 'caixas', 'garrafas'] }], [/^Penhores$/, 'loja', { tem: ['joias', 'vasos', 'livros'] }], [/^Alfaiataria$/, 'loja', { tem: ['rolos', 'chapeus', 'rolos'], roupa: true }],
        [/^Tecelagem$/, 'loja', { tem: ['rolos'], tear: true }], [/^Sapataria$/, 'loja', { tem: ['botas'] }], [/^Selaria$/, 'loja', { tem: ['botas', 'rolos', 'caixas'] }], [/^Chapelaria$/, 'loja', { tem: ['chapeus'] }],
        [/^Joalheria$/, 'loja', { tem: ['joias'] }], [/^Velas$/, 'loja', { tem: ['velas', 'potes'], luzes: true }], [/^Vidraria$/, 'loja', { tem: ['garrafas', 'vasos'] }]
    ];
    const FEITAS = {
        'gawic/gawic/templo-de-laxus': ['laxus', { deus: 'laxus' }],
        'surass/koryng/entrada-da-flor-de-lis': ['flor-de-lis', {}],
        'gawic/gawic/casa-de-ezio': ['salao', { musica: true }],
        'haubergeron/haubergeron/salao-do-machado': ['salao', { circulo: true }],
        'lasthope/lasthope/templo-de-desty': ['templo', { deus: 'desty', cor: '#6d4fa8' }],
        'lasthope/lasthope/grande-templo-de-wisz': ['wisz', { deus: 'wisz' }],
        'lasthope/lasthope/torres-do-ceu': ['torre', {}],
        'montehara/erebor/taverna-pe-do-gigante': ['pe-do-gigante', {}],
        'surass/cais-velho/taverna-casa-do-bill': ['casa-do-bill', {}],
        'surass/surass/taverna-espadas-e-javalis': ['espadas-e-javalis', {}],
        'surass/surass/casa-do-parlamento': ['parlamento', { deus: 'lecas' }],
        'edimos/edimos/boca-dos-portais': ['portais', {}],
        'persoutez/persoutez/arena-maior': ['arena', {}],
        'salar/salar/os-bem-guardados': ['sal', {}],
        'gawic/gawic/casa-dos-fieis-contratos': ['templo', { deus: 'elrond', cor: '#8a6a24', mesa: true }],
        'surass/surass/templo-do-mar-aberto': ['templo', { deus: 'kyrion', cor: '#1f7f8f' }],
        'thalassa/thalassa/templo-da-mare': ['templo', { deus: 'kyrion', cor: '#1f7f8f', grande: true, agua: true }],
        'rysengard/rysengard/casa-das-lamparinas': ['templo', { deus: 'orm', cor: '#6b2f3a', lamparinas: true }],
        'ambare/ambare/a-fornalha-comum': ['templo', { deus: 'bessemer', cor: '#8f3f1d', fornalha: true }],
        'ambare/ambare/banhos-da-quarta-boca': ['banho', { tanques: 3 }],
        'surass/surass/banhos-do-arco': ['banho', { tanques: 6 }],
        'lasthope/lasthope/banhos-da-terceira-agua': ['banho', { tanques: 3 }]
    };
    // Salas a que se chega por dentro de outra: o caminho leva um pedaço a mais.
    const ANEXAS = A.SALAS_ANEXAS = {
        'surass/koryng/entrada-da-flor-de-lis/patio': { sala: 'patio', op: {}, nome: 'O pátio da árvore', sub: 'Ordem da Flor de Lis', desc: 'Do lado de fora da sede há um pátio com uma árvore gigante. Ela serve de transporte para as classes que conseguem andar pelas árvores: a passagem é uma rachadura no tronco, de onde sai luz. Dois bancos ficam ao redor do tronco, e as escadas sobem para uma galeria de onde se vê o pátio inteiro.', volta: 'Voltar ao salão' },
        'surass/koryng/entrada-da-flor-de-lis/quarto-de-emma': { sala: 'emma', op: {}, nome: 'O quarto de Emma', sub: 'Ordem da Flor de Lis', tipo: 'Dormitório', desc: 'Ezio mandou Emma para a Ordem quando a magia de Josh começou a sair por ela. Este é o dormitório dela na sede, com a porta para a galeria do pátio.', volta: 'Voltar à galeria', para: 'surass/koryng/entrada-da-flor-de-lis/patio&em=quarto-de-emma' }
    };
    const NA_RUA = /ar livre|céu aberto|sem parede|sem teto|caçamba|emborcad|lona estendida|barraca|beira da estrada|telheiro|debaixo de telha|\bpátios?\b|tabuleiro|carrinho|carrocinha|de porta em porta|passarela|não tem (porta|balcão|parede|mesa)|submers|flutua/i;
    const RUINA = /^(Ruína|Cidade perdida)$/;

    // caminho: reino/localidade/lugar. l: o lugar, com tipo, nome e desc. Devolve { sala, op } ou null.
    A.salaDe = (caminho, l, tipoDaLocalidade) => {
        if (ANEXAS[caminho]) return ANEXAS[caminho];
        const feita = FEITAS[caminho];
        if (feita) return { sala: feita[0], op: feita[1] };
        if (RUINA.test(tipoDaLocalidade || '') || NA_RUA.test(`${l.nome} ${l.desc}`)) return null;
        const s = SALAS.find(([re]) => re.test(l.tipo));
        return s ? { sala: s[1], op: { ...s[2], vazia: l.tipo === 'Mina abandonada' } } : null;
    };
    A.SALAS_FEITAS = Object.keys(FEITAS);
    A.urlDeDentro = caminho => `por-dentro.html?lugar=${caminho}`;
})(typeof window === 'undefined' ? globalThis : window);
