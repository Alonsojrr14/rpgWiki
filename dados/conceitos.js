(function () {
    const G = 'livros/glossario.md';
    const PLANOS = 'livros/apendice-planos.md';
    const c = (id, nome, tema, epiteto, resumo, termo, extra = {}) =>
        ({ id, nome, tema, epiteto, resumo, etiquetas: [tema], trechos: [{ titulo: 'No glossário', doc: G, termo }], ...extra });

    Aedros.registrar('conceito', [
        c('era-comum', 'Era Comum', 'O mundo', 'O calendário do continente', 'O ano zero é a formação de Montehara e o nascimento dos cristais. O presente vem depois de 1746 EC.', 'EC (Era Comum)', { mencoes: ['Era Comum'] }),
        c('moon-island', 'Moon Island', 'O mundo', 'A ilha onde Sebastian foi preso', 'Ilha no canto noroeste do mapa, fora dos 26 reinos. Muda de forma com a lua: está inteira na lua cheia e some na lua nova. O povo de lá tem a habilidade de se transformar em um único animal. Kaila prendeu Sebastian ali em 913 antes da Era Comum.', '', {
            aliases: ['Ilha da Lua'],
            ficha: [['Onde fica', '[Canto noroeste do mapa](mapa.html?lugar=moon-island)'], ['Forma', 'A da lua daquela noite: [inteira na cheia](mapa.html?lugar=moon-island&lua=cheia), [nenhuma na nova](mapa.html?lugar=moon-island&lua=nova)'], ['Povo', 'Tem a habilidade de se transformar em um único animal'], ['Quem foi preso nela', 'Sebastian'], ['Condição', 'Lá ele não pode morrer nem sair'], ['Em aberto', 'Se ele ainda está na ilha']],
            trechos: [{ titulo: 'A traição descoberta', doc: 'livros/livro-02-viajantes-e-cristais.md', secao: 'capitulo-4-a-traicao-descoberta-913-ec' }],
            relacoes: [{ com: 'personagem/sebastian', como: 'Prisioneiro', inverso: 'Prisão' }, { com: 'personagem/kaila', como: 'Quem a fez de prisão', inverso: 'Onde prendeu Sebastian' }]
        }),
        c('ponto-de-fuga', 'Ponto de Fuga', 'Tempo e destino', 'O lugar sem tempo nem espaço', 'Onde as gêmeas nasceram, onde a Saga das Duplicatas terminou e onde se escreve no Livro do Destino.', 'Ponto de Fuga'),
        c('os-caminhos', 'Os Caminhos', 'Tempo e destino', 'As auroras que atravessam tudo', 'Os fios por onde tudo o que acontece vai de um instante ao outro. Não são um lugar: atravessam todos os domínios e o Multiverso. Desty os tece, Edward a conheceu quando os estudava, e Marceline se desfez neles.', '', {
            mencoes: ['Os Caminhos'], ficha: [['No mapa', '[Mapa dos planos](planos.html?plano=os-caminhos)'], ['Onde ficam', 'Em lugar nenhum: passam por todos'], ['Quem os guarda', 'Desty, que mora na [Casa do Tear](planos.html?plano=a-casa-do-tear)'], ['Como se veem', 'Auroras, sobre um chão de areia'], ['Quem entra', '✦ Quem já esteve fora do tempo, ou vai pela mão de quem esteve. Ver, qualquer um aprende']],
            trechos: [{ titulo: 'O que são', doc: PLANOS, secao: 'os-caminhos' }],
            relacoes: [{ com: 'deus/desty', como: 'Guardiã', inverso: 'O que ela guarda' }, { com: 'personagem/edward-talbot', como: 'Quem os estudava', inverso: 'O que estudava' }, { com: 'personagem/lorian', como: 'Quem tirou deles um portal', inverso: 'De onde tirou o portal' }, { com: 'personagem/marceline-abadeer', como: 'Quem se desfez neles', inverso: 'No que se desfez' }]
        }),
        c('paradoxo-do-ponto-de-fuga', 'Paradoxo do Ponto de Fuga', 'Tempo e destino', 'Nascer fora do tempo', 'Quem nasce fora do tempo pode existir antes de ter nascido. É por isso que Bessemer forja na criação do mundo.', 'Paradoxo do Ponto de Fuga'),
        c('duplicatas', 'Duplicatas', 'Tempo e destino', 'O contrapeso do universo', 'Um mecanismo de equilíbrio nascido da imortalidade de Sebastian e Ananya: os mesmos rostos reaparecem ao longo dos séculos.', 'Duplicatas', { mencoes: ['Duplicatas', 'duplicatas'] }),
        c('coexistencia', 'Coexistência de versões', 'Tempo e destino', 'Encontrar a si mesmo', 'Enquanto houve viagem no tempo e Multiverso, a mesma pessoa podia ocupar a mesma cena que outra versão de si.', 'Coexistência de versões'),
        c('multiverso', 'Multiverso', 'Tempo e destino', 'O que deixou de existir', 'Existiu até o fim da Saga das Duplicatas. Os protagonistas reescreveram o destino e a realidade passou a ser única.', 'Multiverso', {
            ficha: [['Planos materiais', 'Eram muitos e não conversavam entre si. Hoje há um só'], ['Os outros planos', 'Os mesmos para todos os mundos, e continuam'], ['No mapa', '[Era do Multiverso](planos.html?era=multiverso) e [Realidade Única](planos.html)']],
            trechos: [{ titulo: 'Como era', doc: PLANOS, secao: 'como-era-a-era-do-multiverso' }, { titulo: 'Como é', doc: PLANOS, secao: 'como-e-a-realidade-unica' }]
        }),
        c('plano-feerico', 'Plano Feérico', 'O mundo', 'O espelho vivo de Aedros', 'A terra de Titânia e Morgana, onde Khaleesi ficou a salvo e de onde vem o minério feérico. Era o mesmo para todos os mundos.', '', {
            aliases: ['plano feérico'], ficha: [['No mapa', '[Mapa dos planos](planos.html?plano=plano-feerico)']], trechos: [{ titulo: 'O plano', doc: PLANOS, secao: 'plano-feerico' }]
        }),
        c('plano-de-caronte', 'Plano de Caronte', 'O mundo', 'Do outro lado da morte', '✦ A casa do barqueiro das Lágrimas de Örm: um altar, celas ocupadas e uma parede que só se abre com música. É anterior à Saga das Duplicatas e continua aberto.', '', {
            aliases: ['plano de Caronte'], ficha: [['No mapa', '[Mapa dos planos](planos.html?plano=plano-de-caronte)'], ['Pista', 'Siga a maré'], ['Nas celas', '✦ Quem pulou do barco e não aceitou terminar a travessia']], trechos: [{ titulo: 'O plano', doc: PLANOS, secao: 'plano-de-caronte' }, { titulo: 'Na Saga', doc: 'livros/livro-07-saga-das-duplicatas.md', secao: 'capitulo-13-o-plano-de-caronte' }]
        }),
        c('nove-infernos', 'Nove Infernos', 'O mundo', 'As camadas embaixo do submundo', 'Os 9 Infernos de Talewdbardot, no domínio de Örm: de Pyrrhos, a guerra, até Finis, onde a alma deixa de ser alguém.', '', {
            aliases: ['nove infernos', '9 Infernos'], ficha: [['No mapa', '[Mapa dos planos](planos.html?plano=pyrrhos)'], ['Camadas', ['Pyrrhos', 'Venatus', 'Mendacium', 'Inferna', 'Fornacium', 'Glaciara', 'Ferrovia', 'Frigus', 'Finis']], ['Por que o nome', '✦ Edward fez o primeiro mapa deles, descendo vivo, e assinou Talewdbardot']], trechos: [{ titulo: 'Os nove', doc: PLANOS, secao: 'os-nove-infernos' }]
        }),
        c('shinjus', 'Shinjus', 'Magia', 'Poderes ligados à profecia', 'São 58, entre primárias, secundárias e lendárias, mais um bloco pré-histórico e o Unicórnio.', 'Shinjus', { mencoes: ['Shinjus', 'shinjus'] }),
        c('cristais-de-montehara', 'Cristais de Montehara', 'Magia', 'Cinco cristais do ano zero', 'Vermelho, Roxo, Azul, Cinza e Preto nasceram com a montanha. Os dois últimos nunca entraram em cena.', 'Cristais de Montehara'),
        c('filacteria', 'Filactéria', 'Magia', 'O que mantém Marceline viva', 'Edward a colocou no coração da filha recém-nascida. Séculos de história depois, compõe o Núcleo Arcano de Emma.', 'Filactéria', { aliases: ['filactéria'] }),
        c('ascensao', 'Ascensão', 'Deuses e ascensão', 'De mortal a divindade', 'Quem ascende troca de nome, e o nome mortal sai de circulação.', 'Ascensão', { mencoes: ['Ascensão'] })
    ]);
})();
