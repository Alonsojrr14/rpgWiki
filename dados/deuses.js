(function () {
    const deus = (id, nome, epiteto, dominios, resumo, simbolos, cores, extra = {}) => ({
        id, nome, epiteto, dominios, resumo,
        etiquetas: dominios,
        ficha: [['Domínios', dominios.join(', ')], ['Símbolos', simbolos], ['Cores', cores], ...(extra.ficha || [])],
        trechos: [
            { titulo: 'Origem e criação', doc: `Livros - Deuses/${id}.md`, secao: extra.origem || 'origem-e-criacao' },
            { titulo: 'Culto, lugares e seguidores', doc: `Livros - Deuses/${id}.md`, secao: 'culto-lugares-e-seguidores' }
        ],
        ...(extra.aliases && { aliases: extra.aliases }),
        ...(extra.relacoes && { relacoes: extra.relacoes })
    });

    Aedros.registrar('deus', [
        deus('desty', 'Desty', 'Deusa do destino, do tempo e das profecias', ['Destino', 'Tempo', 'Profecia'],
            'A primeira a surgir do Nada e quem convocou o panteão. Antes de ascender chamava-se Dalila, filha de Mia e James.',
            'Fuso e roca, manto infinito, Livro do Destino', 'Prata, cinza, branco e azul pálido',
            { aliases: ['Dalila', 'Dalila Moira'], ficha: [['Nome mortal', 'Dalila']], relacoes: [
                { com: 'deus/orm', como: 'Mãe', inverso: 'Filha' }
            ] }),
        deus('lecas', 'Lecas', 'Deusa da justiça, da ordem e do equilíbrio', ['Justiça', 'Ordem', 'Equilíbrio'],
            'Existe desde o Nada, ao lado de Desty, e só se manifesta quando há o que equilibrar.',
            'Balança, espada da justiça, venda nos olhos', 'Branco, prata e azul escuro'),
        deus('tyrier', 'Tyriër', 'Deusa da terra e da natureza', ['Terra', 'Natureza', 'Animais'],
            'Moldou o mundo sob os pés dos vivos e soprou vida nos primeiros animais. A Shinju da Hydra é ligada a ela.',
            'Montanha, árvore enraizada, cervo, lobo, semente', 'Verde, marrom, branco da neve e lilás'),
        deus('laxus', 'Laxus', 'Deus dos céus, dos raios e das tempestades', ['Céus', 'Raios', 'Tempestades'],
            'Ergueu a abóbada que separa o mundo do caos. O primeiro raio que cortou a escuridão foi a voz dele.',
            'Raio, nuvem, torre alta, moinho de vento', 'Cinza de tempestade, branco do relâmpago, azul claro'),
        deus('kyrion', 'Kyrion', 'Deus dos mares e das águas', ['Mares', 'Rios', 'Navegação'],
            'Encheu os leitos que Tyriër preparou. Os reinos portuários vivem sob o signo dele.',
            'Onda, tridente, concha, coral, âncora', 'Azul profundo, verde-água e branco da espuma'),
        deus('solaris', 'Solaris', 'Deus do sol, da luz e da conquista', ['Sol', 'Luz', 'Conquista'],
            'Trouxe o dia e, com ele, o crescimento das plantas e a coragem. A lança Chastiefol é dele.',
            'Disco solar, lança, trigo dourado, leão', 'Dourado, amarelo e laranja'),
        deus('serenity', 'Serenity', 'Deusa da lua, da noite e dos segredos', ['Lua', 'Noite', 'Segredos'],
            'Ergueu a lua para que o mundo pudesse descansar e esconder o que não deve ser visto ao sol.',
            'Lua, manto escuro, coruja, flor noturna', 'Prata, branco pálido e negro'),
        deus('rowan', 'Rowan', 'Deus da guerra e da destruição', ['Guerra', 'Destruição'],
            'Não criou a maldade, criou a prova. Não escolhe lado: escolhe que haja luta.',
            'Espada, escudo quebrado, lobo de guerra', 'Vermelho, ferro e negro'),
        deus('bessemer', 'Bessemer', 'Deusa da forja e das armas', ['Forja', 'Armas', 'Ofício'],
            'Forjou as primeiras ferramentas na criação do mundo e só nasceu séculos depois, gêmea de Marceline.',
            'Martelo, bigorna, fogo da forja, espada, arado', 'Laranja do fogo, cinza do metal, vermelho da brasa',
            { relacoes: [{ com: 'deus/desty', como: 'Mãe', inverso: 'Filha' }] }),
        deus('wisz', 'Wisz', 'Deusa da sabedoria, da estratégia e da tática', ['Sabedoria', 'Estratégia'],
            'Ensina a vencer sem desperdiçar sangue: quando atacar, quando recuar, como fazer de um exército uma mente só.',
            'Livro aberto, mapa, tabuleiro, coruja, lâmpada', 'Azul escuro, branco e dourado discreto'),
        deus('pahrs', 'Pahrs', 'Deusa da festa, do vinho e do amor', ['Festa', 'Vinho', 'Amor'],
            'Trouxe ao mundo a celebração, o prazer compartilhado e o laço que une as almas.',
            'Taça de vinho, uva, música, dança', 'Vermelho do vinho, dourado do trigo'),
        deus('orm', 'Örm', 'Deusa do submundo, do fogo e dos mortos', ['Submundo', 'Fogo', 'Mortos'],
            'Guarda o ciclo da vida e da morte. Antes de ascender chamava-se Mia, a órfã que Ezio adotou.',
            'Chama da vela, pira funerária, caveira, umbral, espiral', 'Preto, laranja do fogo, branco dos ossos',
            { aliases: ['Mia'], ficha: [['Nome mortal', 'Mia']] }),
        deus('elrond', 'Elrond', 'Deus mensageiro, da verdade e dos contratos', ['Mensagem', 'Verdade', 'Contratos'],
            'Garante que a palavra dada seja ouvida e cumprida. Na era do Multiverso chamava-se Verus.',
            'Pena, pergaminho, anel de pacto, asas de mensageiro', 'Branco do pergaminho, prata e azul claro',
            { aliases: ['Verus'], origem: 'origem-o-surgimento-na-nova-realidade' })
    ]);
})();
