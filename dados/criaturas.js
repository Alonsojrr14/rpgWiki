(function () {
    const L1 = 'livros/livro-01-o-nada-e-o-panteao.md';
    const L3 = 'livros/livro-03-seculos-silenciosos.md';
    const L4 = 'livros/livro-04-guerra-esquecida.md';
    const L6 = 'livros/livro-06-era-da-redencao.md';
    const L7 = 'livros/livro-07-saga-das-duplicatas.md';
    const BAIXO = 'livros/apendice-mundo-de-baixo.md';

    const criatura = (natureza, id, nome, epiteto, resumo, { habitat, ficha = [], ...extra } = {}) => ({
        id, nome, epiteto, natureza, resumo, ...(habitat && { habitat }), ...extra,
        etiquetas: [natureza],
        ficha: [...(habitat ? [['Onde vive', habitat]] : []), ...ficha]
    });
    const gente = (id, como, inverso) => ({ com: `personagem/${id}`, como, inverso });
    const lugar = (chave, como, inverso) => ({ com: chave, como, inverso });

    Aedros.registrar('criatura', [
        criatura('Fera', 'anhanga', 'Anhangá', 'O cervo branco dos druidas',
            'Cervo branco de olhos vermelhos, sagrado para os druidas e criado por Tyriër. Um bando deles criou Timonthe Norha.', {
                aliases: ['Anhangás'], habitat: 'Bosques e florestas',
                ficha: [['Aparência', 'Cervo branco de olhos vermelhos'], ['Saber', 'Conhecimento druídico, que o líder do bando passou a Timonthe']],
                trechos: [
                    { titulo: 'Os Anhangás e o druida', doc: 'Livros - Deuses/tyrier.md', secao: 'os-anhangas-e-o-druida' },
                    { titulo: 'O corpo do mundo', doc: L1, secao: 'capitulo-2-tyrier-e-o-corpo-do-mundo' }
                ],
                relacoes: [{ com: 'deus/tyrier', como: 'Criadora', inverso: 'Criatura sagrada' }]
            }),
        criatura('Fera', 'bisao-voador', 'Bisão voador', 'A montaria das travessias aéreas',
            'Montados nele, os protagonistas da Era da Redenção cruzaram o continente pelo ar. No fim da campanha, Lathliss ganhou um.', {
                mencoes: ['Bisão voador', 'bisão'],
                ficha: [['Travessia', 'Da casa de Sauron ao litoral e ao deserto, na Sessão 11'], ['Presente', 'Lorian deixou um para Lathliss, com um cachimbo para Garruck, a Chastiefol e o stormbreaker']],
                trechos: [{ titulo: 'A travessia', doc: L6, secao: 'capitulo-16-o-diabo-dos-espinhos-sessao-11' }],
                relacoes: [gente('lathliss', 'Quem o recebeu de presente', 'Montaria')]
            }),
        criatura('Fera', 'besouro-de-fogo', 'Besouro de fogo', 'O brilho do Licor Luminoso',
            'Besouro com uma glândula luminosa, que faz brilhar o licor servido na Espadas e Javalis.', {
                aliases: ['Besouro de Fogo'],
                relacoes: [{ com: 'item/licor-luminoso', como: 'Bebida feita com a glândula dele', inverso: 'Ingrediente' }]
            }),

        criatura('Construto', 'gorila-mecanico', 'Gorila mecânico', 'O companheiro de Norki',
            'Construto de Norki Teiko. Entrou com ele na batalha de 1652 e, 84 anos depois, ainda o carregava.', {
                aliases: ['gorila mecânico'], habitat: 'Porão da oficina de Norki',
                ficha: [['Em 1652', 'Levou Norki nas costas até Edward'], ['Em 1736', 'Religado por Norki, colocou-o na montaria e trouxe o baú de equipamentos no mar']],
                trechos: [{ titulo: 'A colina', doc: L4, secao: 'capitulo-6-a-colina-1652-ec' }]
            }),
        criatura('Construto', 'hipogrifo-mecanico', 'Hipogrifo mecânico', 'As três montarias da oficina',
            'Norki tinha três. O grupo voltou montado neles para Surass e pousou diante do portão de trás.', {
                mencoes: ['Hipogrifo mecânico', 'hipogrifos mecânicos'], habitat: 'Oficina de Norki',
                ficha: [['Quantos', 'Três'], ['Fonte', 'Sessão 1']],
                relacoes: [gente('norki-teiko', 'Dono', 'Montarias mecânicas')]
            }),
        criatura('Construto', 'pegaso-mecanico', 'Pégaso mecânico', 'A montaria de Norki',
            'Fica no porão da oficina de Norki. O gorila mecânico o colocou nela, e os dois voaram para Surass.', {
                mencoes: ['Pégaso mecânico'], habitat: 'Porão da oficina de Norki',
                ficha: [['Fonte', 'Sessão 1']],
                relacoes: [gente('norki-teiko', 'Dono', 'Montaria mecânica')]
            }),
        criatura('Construto', 'servos-mecanicos-de-edward', 'Servos mecânicos de Edward', 'Máquinas contra a guarda de Surass',
            'Lutaram por Edward na batalha de 1652, atrapalhando os guardas de Surass enquanto ele os feria.', {
                mencoes: ['Servos mecânicos de Edward'],
                ficha: [['Fonte', 'A narrativa da batalha final']],
                relacoes: [gente('edward-talbot', 'Senhor', 'Servos')]
            }),

        criatura('Povo', 'experimentos-de-edward', 'Experimentos de Edward', 'Os que desceram para o mundo de baixo',
            'Gente sequestrada em Haubergeron, a quem Edward juntou partes de animais, monstros e outras raças. Os que sobraram vivem no subterrâneo.', {
                mencoes: ['Experimentos de Edward', 'experimentos de Edward', 'experimentos de Talbot'],
                habitat: 'O mundo de baixo',
                ficha: [
                    ['Origem', 'Haubergeron'],
                    ['Descida', ['Primeira onda, depois de 1652 EC: pequenas vilas', 'Segunda onda, depois de 1739 EC: cidades']],
                    ['Por que desceram', 'Muitos acharam que a população não os aceitaria'],
                    ['Costumes', ['✦ Escolhem o próprio sobrenome, quase sempre a parte do corpo que mais chama atenção', '✦ Não dizem o nome de Edward: dizem o Costureiro']]
                ],
                trechos: [
                    { titulo: 'Quem era Edward', doc: L4, secao: 'capitulo-12-quem-era-edward' },
                    { titulo: 'Quem vive no mundo de baixo', doc: BAIXO, secao: 'quem-vive-la' }
                ],
                relacoes: [
                    gente('edward-talbot', 'Quem os fez', 'Experimentos'),
                    lugar('reino/haubergeron', 'Origem', 'Gente sequestrada daqui')
                ]
            }),
        criatura('Monstro', 'horda-de-hibridos', 'Horda de híbridos', 'O exército que Edward levou à colina',
            'Híbridos mutantes feitos por Edward, que lutaram ao lado dele e de Eilimoor em 1652, com mortos-vivos e gigantes.', {
                mencoes: ['Horda de híbridos', 'horda de híbridos', 'híbridos mutantes'],
                ficha: [
                    ['Na batalha', ['Marchou com o exército real de Eilimoor', 'Olivia incendiou boa parte da última leva']],
                    ['Depois', 'Os corpos sumiram da colina com o Wish. Os que sobraram desceram para o subterrâneo']
                ],
                trechos: [{ titulo: 'A colina', doc: L4, secao: 'capitulo-6-a-colina-1652-ec' }],
                relacoes: [
                    gente('edward-talbot', 'Criador', 'Exército'),
                    gente('olivia', 'Quem a incendiou', 'Horda que enfrentou'),
                    { com: 'criatura/experimentos-de-edward', como: 'O que os sobreviventes viraram', inverso: 'Primeira leva' }
                ]
            }),
        criatura('Morto-vivo', 'mortos-vivos-de-edward', 'Mortos-vivos de Edward', 'Os que atendem ao chamado dele',
            'Zumbis que lutaram por Edward em 1652. Cercado, ele ainda chamou uns quinze contra os guerreiros.', {
                mencoes: ['Mortos-vivos de Edward', 'horda de mortos-vivos'],
                ficha: [['Quem os enfrentou', ['Timonthe, em forma de urso', 'Melinda', 'Arthur, a rainha, Merlin e Alasther']], ['Quem os dizimou', 'Olivia']],
                trechos: [{ titulo: 'O cristal e a fogueira', doc: L4, secao: 'capitulo-9-o-cristal-e-a-fogueira' }],
                relacoes: [gente('edward-talbot', 'Quem os comandava', 'Mortos-vivos que comandou')]
            }),
        criatura('Povo', 'homens-rato', 'Homens-rato', 'Experimentos, não licantropos',
            'Viviam nos túneis sob Fowr. Janna, a última sobrevivente, contou que são experimentos comprados por Holkar e não sabem de quem.', {
                aliases: ['homens-rato', 'homem-rato'], habitat: 'Túneis sob Fowr, em Växtz',
                ficha: [
                    ['Conhecidos', ['Jader', 'Janna']],
                    ['Quem os comprou', 'Holkar'], ['Quem os fez', '✦ Edward, em Haubergeron'],
                    ['O que construíram', '✦ O ramo do orfanato, na rede de túneis sob Fowr']
                ],
                trechos: [
                    { titulo: 'Fowr e o sumiço das crianças', doc: L6, secao: 'capitulo-8-fowr-e-o-sumico-das-criancas-sessao-5-e-6' },
                    { titulo: 'Somos experimentos', doc: L6, secao: 'capitulo-9-nao-somos-licantropos-somos-experimentos-sessao-6-e-8' }
                ],
                relacoes: [
                    lugar('local/vaxtz/fowr', 'Onde viviam', 'Viviam sob a vila')
                ]
            }),
        criatura('Monstro', 'licantropos-artificiais', 'Licantropos artificiais', 'O que os segredos de Fowr revelaram',
            'Nome dado aos experimentos que parecem licantropos sem ser. Os homens-rato de Fowr são os que apareceram.', {
                aliases: ['licantropos artificiais'], habitat: 'Växtz',
                ficha: [['Quando vieram à tona', 'Entre 1736 e 1739 EC'], ['Quem os fez', 'Os próprios não sabem dizer']],
                trechos: [{ titulo: 'Era da Redenção', doc: 'LORE.md', secao: '12-era-da-redencao-1736-a-1739-ec' }],
                relacoes: [
                    { com: 'criatura/homens-rato', como: 'O caso conhecido', inverso: 'Como ficaram conhecidos' },
                    lugar('reino/vaxtz', 'Onde apareceram', 'Experimentos descobertos aqui')
                ]
            }),
        criatura('Monstro', 'lobisomem', 'Lobisomem', 'A maldição que alcançou Helinoor',
            'Helinoor virou uma sem saber, enquanto Erebor falava de ataques de lobos. Os companheiros tiveram de lutar contra ela no litoral.', {
                mencoes: ['Lobisomem', 'lobisomem'],
                ficha: [['Quem foi', 'Helinoor'], ['Cura', 'Solaris desceu no litoral e a curou'], ['Sinais', 'Ataques de lobos perto de Erebor, que Timonthe investigou']],
                trechos: [{ titulo: 'O lobisomem no litoral', doc: L6, secao: 'capitulo-15-o-lobisomem-no-litoral-sessao-11' }],
                relacoes: [
                    gente('helinoor', 'Quem se transformou', 'Transformação sofrida'),
                    { com: 'deus/solaris', como: 'Quem a curou', inverso: 'Mal que curou em Helinoor' },
                    lugar('local/montehara/erebor', 'Onde houve ataques de lobos', 'Rumor de lobos')
                ]
            }),

        criatura('Monstro', 'diabo-dos-espinhos', 'Diabo dos Espinhos', 'A batalha no ar',
            'Atacou os protagonistas em pleno voo, quando cruzavam o continente montados no bisão.', {
                ficha: [['Onde apareceu', 'No ar, entre o litoral e o deserto'], ['Quem o enfrentou', 'Os protagonistas da Era da Redenção']],
                trechos: [{ titulo: 'O Diabo dos Espinhos', doc: L6, secao: 'capitulo-16-o-diabo-dos-espinhos-sessao-11' }],
                relacoes: [{ com: 'criatura/bisao-voador', como: 'Montaria do grupo na luta', inverso: 'Atacou a travessia' }]
            }),
        criatura('Monstro', 'grick', 'Grick', 'O monstro na areia',
            'Atacou o grupo na travessia a pé do deserto, no caminho do sul para Edimos.', {
                habitat: 'Deserto perto de Edimos', ficha: [['Fonte', 'Sessão 11']],
                trechos: [{ titulo: 'Pelo deserto', doc: L6, secao: 'capitulo-16-o-diabo-dos-espinhos-sessao-11' }],
                relacoes: [lugar('reino/edimos', 'Reino mais próximo', 'Monstro do deserto em volta')]
            }),
        criatura('Monstro', 'diabrete', 'Diabrete', 'Os que Shenzi chamou',
            'Dois deles, com um cão, atenderam ao chamado de Shenzi quando ele se voltou contra o grupo na saída da caverna do urso.', {
                mencoes: ['Diabrete', 'diabrete', 'diabretes'],
                ficha: [['Fonte', 'Sessão 8']],
                relacoes: [gente('shenzi', 'Quem os chamou', 'Aliados na traição')]
            }),
        criatura('Monstro', 'criatura-do-trato', 'Criatura do trato', 'Vidas em troca de som',
            'Ofereceu a Carlisle Al-Ghul, em Surass, magia para a filha surda ouvir por pouco tempo. O preço é uma vida de cada vez.', {
                mencoes: ['Criatura do trato'],
                ficha: [['O trato', 'Cada vítima dá a Lis um pouco de audição'], ['Se for desfeito', 'Ela vem cobrar'], ['Identidade', '✦ Um diabo camaleônico de Venatus, o segundo inferno']],
                trechos: [{ titulo: 'O assassino de Surass', doc: L6, secao: 'capitulo-18-o-assassino-de-surass-sessao-20' }],
                relacoes: [gente('carlisle-al-ghul', 'Quem fez o trato', 'Com quem fez o trato'), gente('lis', 'Quem recebe a audição', 'Origem da audição emprestada')]
            }),

        criatura('Espírito', 'espantalho-da-colheita', 'Espantalho da Colheita', 'O espírito da colheita que azedou',
            'Espírito agrário corrompido que tomou o milharal de Hollowfield, onde é sempre entardecer. Só cede a fogo e a ataques sagrados.', {
                habitat: 'Milharal de Hollowfield, em Ager',
                ficha: [['Habilidades', ['Terror do Milharal', 'Garras de Palha Ardente', 'Reconstituir-se']], ['Fraquezas', ['Fogo', 'Ataques sagrados']], ['Vítima', 'Kael, encontrado ferido e preso por cipós']],
                trechos: [{ titulo: 'Ecos no milharal', doc: L7, secao: 'capitulo-14-ecos-no-milharal' }],
                relacoes: [
                    lugar('local/ager/hollowfield', 'Onde vive', 'Criatura do milharal'),
                    gente('kael', 'Quem ele prendeu', 'Quem o prendeu')
                ]
            }),
        criatura('Espírito', 'espectro-de-urso', 'Espectro de urso', 'Os três da terceira sala',
            'Três deles guardavam a caverna da Shinju do Urso, depois da porta de pedra que só se abre com força.', {
                aliases: ['espectros de urso'], habitat: 'A caverna do urso, na floresta a caminho de Montehara',
                ficha: [['Quantos', 'Três'], ['Fonte', 'Sessão 8']],
                relacoes: [{ com: 'item/shinju-do-urso', como: 'O que guardavam', inverso: 'Guardiões' }]
            }),
        criatura('Espírito', 'fantasma-da-casa-na-floresta', 'Fantasma da casa na floresta', 'A mãe que esperava o filho',
            'O fantasma de uma mãe, numa casa na floresta. O filho pediu ajuda ao grupo na Espadas e Javalis e sumiu quando a porta se abriu.', {
                habitat: 'Uma casa na floresta, perto de Surass',
                ficha: [
                    ['Poder', 'Quem falha no teste de CD 13 fica amedrontado e pode envelhecer dezenas de anos'],
                    ['Fim', 'Uma figura flutuante de capa e capuz roxos trouxe o filho, e os dois se desfizeram abraçados'],
                    ['Fonte', 'Quest da criança']
                ],
                relacoes: [lugar('reino/surass', 'Onde o menino pediu ajuda', 'História da taverna')]
            }),

        criatura('Povo', 'povo-do-mar', 'Povo do mar', 'Os aliados de Norki no fundo do mar',
            'Liderado por Murcus, vive entre arrecifes e fala aquan. Guiou o grupo até a caverna onde estava o baú da profecia.', {
                aliases: ['povo do mar'], habitat: 'Fundo do mar, entre arrecifes e cavernas',
                ficha: [['Líder', 'Murcus'], ['Língua', 'Aquan'], ['Senha', '"Ammia Tonaaz", com o nome de Norki']],
                trechos: [{ titulo: 'A descida ao mar', doc: L6, secao: 'capitulo-2-a-verdade-de-hendrick-sessao-2' }],
                relacoes: [gente('norki-teiko', 'Aliança', 'Aliados')]
            }),
        criatura('Povo', 'bullywug', 'Bullywug', 'Os guardas da caverna submersa',
            'Povo que só fala a própria língua. Dois atacaram o grupo na água, a caminho do baú da profecia.', {
                aliases: ['Bullywugs'], habitat: 'Caverna submersa',
                ficha: [['Língua', 'Bullywug'], ['Armas', 'Lança'], ['Espólio', 'Bexiga, que serve de balão ou vira odre'], ['Fonte', 'Sessões 2, 6 e 7']]
            }),
        criatura('Povo', 'kenku', 'Kenku', 'O rugido de ogro na oficina',
            'Três deles invadiram a oficina de Norki com uma figura encapuzada e imitaram o som de um ogro.', {
                aliases: ['Kenkus', 'kenkus'],
                ficha: [['Habilidade', 'Imitar sons. Notar o truque pede Intuição CD 14'], ['Espólio', 'Penas, que viram caneta ou flecha'], ['Fonte', 'Sessões 1 e 6']],
                relacoes: [gente('norki-teiko', 'Oficina invadida', 'Invasores da oficina')]
            }),
        criatura('Povo', 'gnoll', 'Gnolls', 'Os caçadores de tesouro',
            'Shenzi, o gnoll cheio de cicatrizes, pediu ajuda ao grupo na floresta a caminho de Montehara e depois o traiu pela shinju.', {
                mencoes: ['Gnoll', 'Gnolls', 'gnoll', 'gnolls'],
                ficha: [['Conhecidos', ['Shenzi', 'Banzai', 'Ed']], ['Fonte', 'Sessão 8']],
                trechos: [{ titulo: 'Shenzi', doc: L6, secao: 'capitulo-11-shenzi-sessao-8' }],
                relacoes: [gente('shenzi', 'Um deles', 'Povo'), gente('banzai', 'Um deles', 'Povo')]
            }),
        criatura('Povo', 'orcs', 'Orcs', 'O povo de Haubergeron',
            'Povo do reino de Haubergeron, onde manda quem toma o poder. Foram orcs que escravizaram crianças na mina de Koryng.', {
                mencoes: ['Orcs', 'orcs', 'Orc', 'orc'], habitat: 'Haubergeron',
                ficha: [
                    ['Conhecidos', ['Holkar', 'Holgar Korgul', 'Varok Dranosh']],
                    ['Lei', '✦ Quem toma, tem'],
                    ['Hoje', '✦ Os acampamentos orcs de Haubergeron não existem mais']
                ],
                trechos: [
                    { titulo: 'Haubergeron e a lei do machado', doc: L3, secao: 'capitulo-7-haubergeron-e-a-lei-do-machado-900-ec' },
                    { titulo: 'A mina de Koryng', doc: L6, secao: 'capitulo-5-a-mina-de-koryng-sessao-4' }
                ],
                relacoes: [
                    lugar('reino/haubergeron', 'Reino', 'Povo'),
                    gente('varok-dranosh', 'Rei', 'Povo que governava'),
                    gente('holkar', 'Um deles', 'Povo'),
                    gente('holgar-korgul', 'Um deles', 'Povo')
                ]
            }),
        criatura('Povo', 'anoes', 'Anões', 'O reino escondido na montanha',
            'Vivem em Doherimm, dentro de Montehara, sob o rei Garruck. ✦ Recusam-se a forjar uma arma sem forjar antes uma ferramenta.', {
                mencoes: ['Anões', 'anões', 'anão', 'anã'], habitat: 'Doherimm, em Montehara',
                ficha: [['Rei na Era da Redenção', 'Garruck'], ['Divindade', 'Bessemer'], ['Cidade', '✦ Doherimm, fundada por volta de 300 EC']],
                trechos: [
                    { titulo: 'Doherimm e as primeiras forjas', doc: L3, secao: 'capitulo-2-doherimm-e-as-primeiras-forjas-300-ec' },
                    { titulo: 'O reino sob a montanha', doc: L6, secao: 'capitulo-12-montehara-e-o-reino-sob-a-montanha-sessao-9' }
                ],
                relacoes: [
                    lugar('local/montehara/doherimm', 'Cidade', 'Povo'),
                    gente('garruck', 'Rei', 'Povo que governa'),
                    { com: 'deus/bessemer', como: 'Divindade', inverso: 'Povo devoto' }
                ]
            }),
        criatura('Povo', 'draconatos', 'Draconatos', 'O povo de Aurora',
            'Dragões bípedes e humanoides. São o povo principal de Aurora, reino das irmãs Dromoka e Elira.', {
                mencoes: ['Draconatos', 'Draconato', 'draconatos', 'draconato', 'draconata'], habitat: 'Aurora',
                ficha: [['Conhecidos', 'Lathliss'], ['Governo', 'As rainhas irmãs Dromoka e Elira']],
                trechos: [{ titulo: 'O norte que ninguém queria', doc: L3, secao: 'capitulo-11-o-norte-que-ninguem-queria-1250-a-1350-ec' }],
                relacoes: [lugar('reino/aurora', 'Reino', 'Povo principal'), gente('lathliss', 'Um deles', 'Povo')]
            }),
        criatura('Povo', 'dragoes-brancos', 'Dragões brancos', 'As rainhas que assumem forma humana',
            'Dromoka e Elira, as irmãs que reinam juntas em Aurora, são dragoas brancas e assumem forma humana.', {
                aliases: ['dragoas brancas', 'dragoa branca'], habitat: 'Aurora',
                ficha: [['Conhecidas', ['Dromoka', 'Elira']], ['Habilidade', 'Assumir forma humana'], ['Descendência', 'Lathliss, draconato, é filho de Dromoka']],
                trechos: [{ titulo: 'O norte que ninguém queria', doc: L3, secao: 'capitulo-11-o-norte-que-ninguem-queria-1250-a-1350-ec' }],
                relacoes: [
                    gente('dromoka', 'Uma delas', 'Natureza'),
                    gente('elira', 'Uma delas', 'Natureza'),
                    lugar('reino/aurora', 'Reino que governam', 'Rainhas')
                ]
            }),
        criatura('Povo', 'povo-feerico', 'Povo feérico', 'Os vizinhos do outro plano',
            'As fadas do plano feérico, de Titânia e Morgana. Uma rainha das fadas é a mãe de Khaleesi, e o amor dela por Arthur Heith acabou em guerra.', {
                mencoes: ['Povo feérico', 'povo feérico', 'fadas', 'cortes feéricas'], habitat: 'Plano feérico',
                ficha: [['Nomes conhecidos', ['Titânia', 'Morgana']], ['Pactos', '✦ Hospitalidade, passagem e silêncio com os reinos mortais, desde cerca de 1400 EC'], ['Riqueza', 'O minério feérico']],
                trechos: [
                    { titulo: 'As cortes feéricas', doc: L3, secao: 'capitulo-12-as-cortes-feericas-e-os-primeiros-pactos-1400-ec' },
                    { titulo: 'O rei e a rainha das fadas', doc: L4, secao: 'capitulo-1-o-rei-e-a-rainha-das-fadas' }
                ],
                relacoes: [
                    gente('titania', 'Corte', 'Povo'), gente('morgana', 'Corte', 'Povo'), gente('rainha-das-fadas', 'Rainha', 'Povo'),
                    gente('khaleesi', 'Filha de uma rainha delas', 'Povo da mãe'),
                    { com: 'item/minerio-feerico', como: 'Riqueza do plano', inverso: 'Povo do plano de origem' }
                ]
            }),
        criatura('Povo', 'elfos', 'Elfos', 'Emily, Norki e o sangue élfico',
            'Emily é uma elfa druida. Norki Teiko é meio-elfo, e a orelha de elfo só aparece quando ele tira o chapéu.', {
                mencoes: ['Elfos', 'elfos', 'elfo', 'elfa', 'elfas'],
                ficha: [['Conhecidos', ['Emily, elfa druida', 'Norki Teiko, meio-elfo']]],
                relacoes: [gente('emily', 'Uma deles', 'Povo'), gente('norki-teiko', 'Meio-elfo', 'Povo de sangue')]
            }),
        criatura('Povo', 'grungs', 'Grungs', 'Os homens-sapo sem terra conhecida',
            '✦ Homens-sapo vistos de raro em raro por quem viaja. Nenhum dos 26 reinos tem população conhecida deles.', {
                aliases: ['Grung'],
                ficha: [['População', '✦ Nenhuma conhecida, só indivíduos avulsos'], ['Origem', '✦ O Plano da Água. Passam um por vez, pelos poços fundos']],
                trechos: [{ titulo: 'O mundo', doc: 'LORE.md', secao: '1-o-mundo' }]
            }),
        criatura('Povo', 'halflings', 'Halflings', 'Os cervejeiros da Festim',
            'Produzem e consomem a Cerveja Festim, que sustenta um aventureiro por um dia. O Bode Anão não os envenena.', {
                aliases: ['Halfling'],
                relacoes: [
                    { com: 'item/cerveja-festim', como: 'Cerveja que produzem', inverso: 'Quem produz' },
                    { com: 'item/bode-anao', como: 'Bebida que toleram', inverso: 'Quem tolera, além dos anões' }
                ]
            }),
        criatura('Povo', 'goblins', 'Goblins', 'Os fregueses do Bico de Abutre',
            'Bebem Bico de Abutre na primeira refeição do dia, como fazem também orcs e ogros.', {
                aliases: ['Goblin'],
                relacoes: [{ com: 'item/bico-de-abutre', como: 'Bebida do povo', inverso: 'Quem bebe' }]
            }),
        criatura('Povo', 'gigantes-da-montanha', 'Gigantes da montanha', 'Os donos do melhor hidromel',
            'Fazem o Hidromel das Montanhas com temperos da região. São os únicos que o bebem sempre sem ficar viciados.', {
                aliases: ['gigantes da montanha'],
                relacoes: [{ com: 'item/hidromel-das-montanhas', como: 'Hidromel que fazem', inverso: 'Quem faz' }]
            }),
        criatura('Povo', 'sereias', 'Sereias', 'As mensageiras de Kyrion',
            'Conta-se que são as mensageiras de Kyrion e que ele mora num palácio de coral no fundo do mar.', {
                mencoes: ['Sereias', 'sereias'], habitat: 'O mar, segundo as lendas',
                trechos: [{ titulo: 'O palácio de coral', doc: 'Livros - Deuses/kyrion.md', secao: 'o-palacio-de-coral' }],
                relacoes: [{ com: 'deus/kyrion', como: 'Senhor, segundo a lenda', inverso: 'Mensageiras, segundo a lenda' }]
            })
    ]);
})();
