(function () {
    const G = 'livros/glossario.md';
    const L2 = 'livros/livro-02-viajantes-e-cristais.md';
    const L4 = 'livros/livro-04-guerra-esquecida.md';
    const L5 = 'livros/livro-05-reinado-perdido.md';
    const L6 = 'livros/livro-06-era-da-redencao.md';
    const L7 = 'livros/livro-07-saga-das-duplicatas.md';
    const L8 = 'livros/livro-08-acervo.md';
    const CHASTIEFOL = 'livros/apendice-chastiefol.md';
    const INTERLUDIO = 'livros/interludio-gemeas-do-ponto-de-fuga.md';
    const SURASS = { com: 'reino/surass', como: 'Onde se vende' };

    const item = (categoria, id, nome, epiteto, resumo, extra = {}) =>
        ({ id, nome, epiteto, categoria, resumo, ...extra, etiquetas: [categoria, ...(extra.etiquetas || [])] });

    const cristal = (cor, dominio, resumo, extra = {}) => item('Cristal', `cristal-${cor.toLowerCase()}`, `Cristal ${cor}`, `Cristal de Montehara: ${dominio.toLowerCase()}`, resumo, {
        ficha: [['Domínio', dominio], ['Origem', 'Montehara, 0 EC'], ...(extra.ficha || [])],
        trechos: [...(extra.trechos || []), { titulo: 'Os cinco cristais', doc: L2, secao: 'capitulo-7-montehara-e-os-cinco-cristais-0-ec' }],
        relacoes: [{ com: 'conceito/cristais-de-montehara', como: 'Conjunto', inverso: 'Cristal' }, { com: 'reino/montehara', como: 'Origem', inverso: 'Cristal' }]
    });

    const deLoja = (loja, categoria, id, nome, epiteto, resumo, preco, ficha = []) => item(categoria, id, nome, epiteto, resumo, {
        onde: `${loja}, em Surass`, ficha: [['Preço', preco], ...ficha, ['Onde comprar', loja]], relacoes: [SURASS]
    });
    const ingrediente = (id, nome, resumo, preco) =>
        deLoja('Yılan Nặng', 'Poção e ingrediente', id, nome, 'Ingrediente da loja de poções Yılan Nặng', resumo, preco);
    const bebida = (id, nome, epiteto, resumo, preco, teste, ficha = []) =>
        deLoja('Taverna Espadas e Javalis', 'Bebida', id, nome, epiteto, resumo, preco, [['Teste de Fortitude', teste], ...ficha]);

    const pedra = (raridade, nome, forma, efeito, extra = {}) => {
        const id = `pedra-de-${Aedros.slug(nome)}`;
        return item('Pedra mágica', id, `Pedra de ${nome}`, `Pedra mágica ${raridade.toLowerCase()} do mercado de Surass`, `${forma} que ${efeito}.`, {
            raridade, onde: 'Mercado de Surass',
            ficha: [['Raridade', raridade], ['Forma', forma], ...(extra.uso ? [['Uso', extra.uso]] : [])],
            relacoes: [SURASS]
        });
    };
    const UMA_VEZ = 'Uma vez antes de um descanso longo';
    const resistencia = (nome, forma, dano) => pedra('Incomum', `Resistência ${nome}`, forma, `dá resistência a dano ${dano}`);

    Aedros.registrar('item', [
        cristal('Vermelho', 'Imortalidade e sofrimento', 'Guarda a essência de Ananya, presa por Kaila em 913 antes da Era Comum. Montehara se ergueu sobre ele.', {
            ficha: [['Guarda', 'A essência de Ananya'], ['Princípio', 'A dor pode ancorar um feitiço']],
            trechos: [
                { titulo: 'Como Ananya foi presa', doc: L2, secao: 'capitulo-4-a-traicao-descoberta-913-ec' },
                { titulo: 'O sofrimento como âncora', doc: L2, secao: 'capitulo-6-o-sofrimento-como-ancora-870-ec' }
            ]
        }),
        cristal('Roxo', 'Mente', 'Um dos cinco cristais que nasceram com Montehara. O domínio dele é a mente.'),
        cristal('Azul', 'Necromancia', 'Um dos cinco cristais que nasceram com Montehara. O domínio dele é a necromancia.'),
        cristal('Cinza', 'Água', 'Um dos cinco cristais que nasceram com Montehara. Existe, mas nunca entrou em cena.', { ficha: [['Situação', 'Existe e nunca entrou em cena']] }),
        cristal('Preto', 'Vida', 'Um dos cinco cristais que nasceram com Montehara. Existe, mas nunca entrou em cena.', { ficha: [['Situação', 'Existe e nunca entrou em cena']] }),
        item('Cristal', 'coracao-de-bessemer', 'Coração de Bessemer', 'O cristal que passou por três peitos',
            'O cristal roxo que Edward criou e que o regenerava em 1652. Aurora o cravou em Olivia e, fora do tempo, ele o pôs no peito da filha recém-nascida.', {
                ficha: [
                    ['Cor', 'Roxo'],
                    ['Origem', 'Criado por Edward Talbot. Não é um dos cinco cristais de Montehara'],
                    ['Efeito', 'Regenera quem o carrega'],
                    ['Quem carregou', ['Edward Talbot', 'Olivia', 'Bessemer']]
                ],
                trechos: [
                    { titulo: 'O Coração e a filactéria', doc: INTERLUDIO, secao: 'capitulo-3-o-coracao-e-a-filacteria' },
                    { titulo: 'O cristal na colina', doc: L4, secao: 'capitulo-9-o-cristal-e-a-fogueira' }
                ],
                relacoes: [
                    { com: 'deus/bessemer', como: 'Portadora', inverso: 'Cristal no peito' }
                ]
            }),
        item('Cristal', 'cristal-de-josh', 'Cristal de Josh', 'A voz no peito de Emma',
            'Marceline transformou Josh Rosfield neste cristal para salvar a vida dele. Fica acoplado ao peito de Emma e faz a magia dele emanar nela.', {
                ficha: [['Efeito', 'Emma consegue conjurar certos feitiços'], ['Preço', 'Quando Josh se materializa como espectro, gasta um pouco da energia de Emma']],
                trechos: [{ titulo: 'Emma e a voz no cristal', doc: L7, secao: 'capitulo-10-emma-e-a-voz-no-cristal' }],
                relacoes: [
                    { com: 'personagem/josh-rosfield', como: 'Quem está nele', inverso: 'Cristal em que vive' },
                    { com: 'personagem/emma', como: 'Portadora', inverso: 'Cristal no peito' }
                ]
            }),
        item('Cristal', 'minerio-feerico', 'Minério feérico', 'O segredo da riqueza de Surass',
            'Cristal abundante no plano feérico que não existe no mundo mortal. Só a linhagem de Khaleesi tem acesso a ele, e foi o que reergueu Surass.', {
                aliases: ['minério feérico', 'minério do plano feérico'], onde: 'Plano feérico',
                ficha: [['Origem', 'Plano feérico'], ['Quem tem acesso', 'A linhagem de Khaleesi'], ['Onde se vê', ['O brasão de Surass, na praça do castelo', 'O gancho do capitão Hendrick', 'O portão da caverna onde estava o baú da profecia']]],
                trechos: [{ titulo: 'A coroação e o minério', doc: L5, secao: 'capitulo-4-a-coroacao-e-o-minerio-feerico-1691-ec' }],
                relacoes: [{ com: 'reino/surass', como: 'Quem exporta', inverso: 'Minério' }]
            }),
        item('Cristal', 'cristal-matter', 'Cristal Matter', 'O poder ancestral de Rosalith',
            'Alimentava a magia de Rosalith. A biografia de Josh Rosfield o chama de presente dos fundadores de Aedros, Giliath e Amuriah.', {
                ficha: [['Fonte', 'A biografia de Josh Rosfield, no acervo']],
                relacoes: [{ com: 'local/montehara/rosalith', como: 'Onde ficava', inverso: 'Cristal' }]
            }),

        item('Arma', 'chastiefol', 'Chastiefol', 'A lança de Solaris',
            'Lança sagrada que assume muitas formas e evolui com quem a carrega. Solaris a entregou a Helinoor em sonho, e ela caiu sobre o peito da campeã.', {
                aliases: ['lança de Solaris'],
                ficha: [
                    ['Portadores', ['Helinoor', 'Endrick']],
                    ['Formas', 'Nove, mais a décima; destravam conforme o portador cresce'],
                    ['Trocar de forma', 'Ação bônus, 3 vezes até o amanhecer; voltar para a lança não gasta'],
                    ['Alcance como lança', '6/30 metros, com o modificador de conjuração'],
                    ['Redoma de Solaris', 'A oitava forma: barreira que cura e segura magias'],
                    ['Décima configuração', 'Fusão Espiritual: o portador absorve a lança e a funde com o próprio espírito']
                ],
                trechos: [
                    { titulo: 'O sonho de luz', doc: L6, secao: 'capitulo-4-chastiefol-sessao-3' },
                    { titulo: 'Como ela funciona', doc: CHASTIEFOL, secao: 'como-ela-funciona' },
                    { titulo: 'As nove formas', doc: CHASTIEFOL, secao: 'as-nove-formas' },
                    { titulo: 'A décima configuração', doc: L7, secao: 'capitulo-8-endrick-e-a-decima-configuracao' },
                    { titulo: 'No livro de Solaris', doc: 'Livros - Deuses/solaris.md', secao: 'a-lanca-chastiefol' }
                ],
                relacoes: [{ com: 'deus/solaris', como: 'Divindade', inverso: 'Lança' }]
            }),
        item('Arma', 'espada-de-laxus', 'Espada de Laxus', 'O presente do deus da tempestade',
            'Arma que Laxus jogou a Ezio num sonho. Vira adaga ou espada, conforme a vontade de quem a usa, e pode somar dano elétrico ao golpe.', {
                ficha: [
                    ['Forma de adaga', '1d4 + Força + 2 mágico; se acertar, a ação bônus soma 1d6 elétrico'],
                    ['Forma de espada', '1d6 + Força + 2 mágico'],
                    ['Trocar de forma', 'Ação bônus'],
                    ['Fonte', 'Sessões 6 e 7; os números são os da Sessão 7']
                ],
                relacoes: [
                    { com: 'deus/laxus', como: 'Quem a deu', inverso: 'Arma dada a um mortal' },
                    { com: 'personagem/ezio', como: 'Portador', inverso: 'Arma' }
                ]
            }),
        item('Arma', 'espada-necrotica', 'Espada necrótica', 'A lâmina de aura negra de Edward',
            'Espada que Edward cobriu de aura negra com o próprio sangue na batalha de 1652. A ferida que ela abre não se cura.', {
                mencoes: ['Espada necrótica', 'espada necrótica'],
                ficha: [
                    ['Efeito', 'Ferida de aura necrótica, que só termina com a morte de Edward'],
                    ['Matou', ['Adalind Evans', 'Melinda']],
                    ['Feriu', ['Norki Teiko, que perdeu o movimento das pernas', 'Timonthe Norha']]
                ],
                trechos: [{ titulo: 'A ferida de Norki', doc: L4, secao: 'capitulo-7-norki-filho-me-desculpe' }],
                relacoes: [
                    { com: 'personagem/edward-talbot', como: 'Quem a empunhou', inverso: 'Arma' },
                    { com: 'personagem/norki-teiko', como: 'Ferido por ela', inverso: 'Arma que o feriu' }
                ]
            }),
        item('Arma', 'espada-alquimica-de-ishtar', 'Espada alquímica de Ishtar', 'A lâmina que bebe poções',
            'Tem guarda e cabo mecânicos. Um frasco encaixado no pomo passa para a lâmina o que há na poção: com veneno, ela fica verde.', {
                ficha: [['Usada contra', 'Edward, na batalha de 1652'], ['Fonte', 'A narrativa da batalha final']],
                relacoes: [{ com: 'personagem/ishtar', como: 'Quem a fez', inverso: 'Espada' }]
            }),
        item('Arma', 'espingarda-de-marceline', 'Espingarda de Marceline', 'A arma que Emma absorve',
            'Criada por Marceline. Emma pode absorvê-la no modo de combate Fúria da mamãe, que desperta quando uma voz amiga grita por socorro.', {
                mencoes: ['Espingarda de Marceline', 'espingarda criada por Marceline'],
                ficha: [['Quando é usada', 'No modo Fúria da mamãe, ao ouvir "EMMA, SOCORRO"']],
                trechos: [{ titulo: 'O manual de Emma', doc: L8, secao: 'capitulo-2-guia-do-usuario-manual-do-projeto-m01-emma' }],
                relacoes: [
                    { com: 'personagem/marceline-abadeer', como: 'Criadora', inverso: 'Arma que criou' },
                    { com: 'personagem/emma', como: 'Quem a absorve', inverso: 'Arma de combate' }
                ]
            }),
        item('Arma', 'espada-de-absorcao', 'Espada de absorção', 'A lâmina que guarda a magia recebida',
            'Absorve parte do que é lançado contra ela. ✦ São duas espadas com o mesmo nome: a da Eremita Artesão guarda a magia, e a da Q\'Zarafet é a versão simples e barata.', {
                aliases: ['Espada de Absorção'], onde: "Eremita Artesão e Q'Zarafet, em Surass",
                ficha: [
                    ['Na Eremita Artesão', '1.800 po, 5 kg; 2d6 + 4 da magia absorvida, 3 vezes por descanso longo'],
                    ["Na Q'Zarafet", '100 po; 1/3 de dano referente ao que for aplicado']
                ],
                relacoes: [SURASS]
            }),
        item('Arma', 'presa-amaldicoada-de-rato', 'Presa amaldiçoada de rato', 'A adaga que passa licantropia',
            'Presa tirada de um homem-rato que serve de adaga. O primeiro humanoide atingido pode ser amaldiçoado com a licantropia de rato.', {
                ficha: [['Teste', 'Constituição CD 11 para resistir à maldição'], ['Limite', 'Perde a propriedade ao atingir um humanoide, passe ou não a maldição'], ['Fonte', 'Sessão 6']],
                relacoes: [{ com: 'criatura/homens-rato', como: 'De onde vem', inverso: 'Espólio' }]
            }),
        deLoja("Q'Zarafet", 'Arma', 'flechas-com-ponta-de-prata', 'Flechas com ponta de prata', "Munição da Q'Zarafet", 'Flechas da loja para guerreiros de Surass. Somam 1 ao dano.', '5 moedas de bronze', [['Efeito', '+1 de dano']]),

        deLoja("Q'Zarafet", 'Armadura', 'armadura-de-bronze', 'Armadura de bronze', "Armadura da Q'Zarafet", 'Armadura da loja para guerreiros de Surass. Soma 1 de escudo.', '50 moedas de ouro', [['Efeito', '+1 de escudo']]),
        deLoja("Q'Zarafet", 'Armadura', 'bota-de-couro', 'Bota de couro', "Calçado da Q'Zarafet", 'Bota da loja para guerreiros de Surass. Quem a usa soma 1 na iniciativa.', '10 moedas de ouro', [['Efeito', '+1 de iniciativa']]),
        item('Armadura', 'elmo-de-respiracao', 'Elmo de respiração', 'O fôlego que Norki emprestou',
            'Norki deu um a cada membro do grupo para descer ao povo do mar. Mostra o ar que resta e só liga dentro d\'água, com alguém usando.', {
                ficha: [['Efeito', 'Permite respirar embaixo d\'água'], ['Recarga', 'Luz solar'], ['Fonte', 'Sessão 2']],
                relacoes: [{ com: 'personagem/norki-teiko', como: 'Quem o forneceu', inverso: 'Equipamento' }]
            }),

        item('Artefato', 'nucleo-arcano', 'Núcleo Arcano', 'O que mantém Emma ligada',
            'A fonte de energia de Emma. Leva quartzo do terceiro inferno e a filactéria do coração de Marceline, vínculo direto com a criadora.', {
                ficha: [
                    ['Componentes', ['Quartzo do terceiro inferno', 'Filactéria do coração de Marceline']],
                    ['Recarga', 'Luz solar e energia natural'],
                    ['Emergência', 'Recitar "Aetherius Replens" junto a uma fonte mágica'],
                    ['Risco', 'Campos de antimagia e o uso de várias habilidades avançadas ao mesmo tempo']
                ],
                trechos: [{ titulo: 'O manual de Emma', doc: L8, secao: 'capitulo-2-guia-do-usuario-manual-do-projeto-m01-emma' }],
                relacoes: [
                    { com: 'personagem/emma', como: 'Portadora', inverso: 'Fonte de energia' },
                    { com: 'personagem/marceline-abadeer', como: 'Criadora', inverso: 'Artefato que criou' },
                    { com: 'conceito/filacteria', como: 'Componente', inverso: 'Onde está hoje' }
                ]
            }),
        item('Artefato', 'maca-da-imortalidade', 'Maçã da Imortalidade', 'A fruta que pôs peso a mais na balança',
            'Sebastian e Ananya a consumiram em segredo de Kaila, que tinha criado o feitiço da imortalidade. O castigo dela é a origem das duplicatas.', {
                ficha: [['Quando', '915 antes da Era Comum'], ['Quem comeu', ['Sebastian', 'Ananya']], ['Consequência', 'As faces dos dois reaparecem em outras pessoas ao longo dos séculos']],
                trechos: [
                    { titulo: 'A Maçã e o feitiço', doc: L2, secao: 'capitulo-3-a-maca-e-o-feitico-da-imortalidade-915-ec' },
                    { titulo: 'O contrapeso', doc: L2, secao: 'o-contrapeso-onde-as-duplicatas-comecam' }
                ],
                relacoes: [
                    { com: 'personagem/kaila', como: 'Criadora do feitiço', inverso: 'Obra' },
                    { com: 'personagem/sebastian', como: 'Quem comeu', inverso: 'O que o fez imortal' },
                    { com: 'personagem/ananya', como: 'Quem comeu', inverso: 'O que a fez imortal' },
                    { com: 'conceito/duplicatas', como: 'Consequência', inverso: 'Causa' }
                ]
            }),
        item('Artefato', 'profecia-de-khaleesi', 'Profecia de Khaleesi', 'O texto que só o sangue certo lê',
            'Profecia antiga do mundo das fadas: o sangue de Khaleesi faz coisas extraordinárias, e os descendentes herdam parte disso.', {
                mencoes: ['Profecia de Khaleesi', 'profecia sobre Khaleesi'],
                ficha: [
                    ['Quem lê', 'Só quem tem sangue real e feérico. Cada parte só pode ser lida pela raça a que pertence'],
                    ['Resistência', 'Indestrutível'],
                    ['Primeira parte', 'Num baú guardado numa caverna no fundo do mar'],
                    ['Segunda parte', 'Recuperada em Edimos, a pedido do rei de Surass'],
                    ['Fonte', 'Sessões 1 a 3 e 11']
                ],
                trechos: [
                    { titulo: 'O segredo do rei', doc: L4, secao: 'capitulo-1-o-rei-e-a-rainha-das-fadas' },
                    { titulo: 'Em Edimos', doc: L6, secao: 'capitulo-17-edimos-sessao-11' }
                ],
                relacoes: [
                    { com: 'personagem/khaleesi', como: 'De quem fala', inverso: 'Profecia' },
                    { com: 'personagem/ezequiel', como: 'Quem a leu', inverso: 'Profecia da família' },
                    { com: 'reino/edimos', como: 'Onde estava a segunda parte', inverso: 'Profecia' }
                ]
            }),
        item('Artefato', 'chave-da-profecia', 'Chave da profecia', 'A chave que mostra o escondido',
            'Veio com o baú do fundo do mar. Quando se aponta a ela um certo vidro, a mesma magia do monóculo de Marceline, aparece o que está escondido.', {
                ficha: [['Quem descobriu o uso', 'Norki'], ['Fonte', 'Sessão 3']],
                relacoes: [
                    { com: 'item/profecia-de-khaleesi', como: 'O que ajudou a decifrar', inverso: 'Chave' },
                    { com: 'item/monoculo', como: 'Mesma magia', inverso: 'Mesma magia' }
                ]
            }),
        item('Artefato', 'monoculo', 'Monóculo de Marceline', 'O marca-página que vê marcas ocultas',
            'Era o marca-página do livro que Norki deu a Marceline. Revela marcas que ninguém mais enxerga.', {
                ficha: [['O que já revelou', ['A marca na moeda verdadeira, na caverna do baú', 'As patas numeradas no piso da caverna do urso']], ['Fonte', 'Sessões 2, 3 e 8']],
                relacoes: [
                    { com: 'personagem/marceline-abadeer', como: 'Portadora', inverso: 'Monóculo' },
                    { com: 'personagem/norki-teiko', como: 'Quem o deu', inverso: 'Presente a Marceline' }
                ]
            }),
        item('Artefato', 'farois', 'Faróis', 'As pedras que encurtam o continente',
            'Pedras de localização que Lorian Prime instalou pelo continente depois da última calamidade. Encaixadas no bracelete, levam ao destino.', {
                ficha: [['Como se usa', 'Encaixar a pedra no bracelete leva ao lugar onde está o farol dela'], ['Quem instalou', 'Lorian Prime']],
                trechos: [
                    { titulo: 'No glossário', doc: G, termo: 'Faróis' },
                    { titulo: 'Um continente em reconstrução', doc: L7, secao: 'capitulo-7-um-continente-em-reconstrucao' }
                ],
                relacoes: [{ com: 'item/bracelete-dos-farois', como: 'O que ativa', inverso: 'O que encaixa nele' }]
            }),
        item('Artefato', 'bracelete-dos-farois', 'Bracelete dos faróis', 'O encaixe do teletransporte',
            'Os protagonistas da Saga das Duplicatas receberam um cada. Com uma pedra de localização encaixada, teletransporta quem o usa.', {
                ficha: [['Quem recebeu', 'Os protagonistas da Saga das Duplicatas']],
                trechos: [{ titulo: 'Continente e missões', doc: 'LORE.md', secao: '132-continente-e-missoes' }]
            }),
        item('Artefato', 'espelho-de-aurora', 'Espelho da caverna de Aurora', 'Entrar e sair de novo',
            'Zoe mandou o grupo entrar nele e sair outra vez. Do outro lado estava Surass, com a visão de tudo o que deveria ter acontecido.', {
                onde: 'Uma caverna em Aurora',
                ficha: [['Quando', 'Pouco antes do Ragnarok']],
                trechos: [{ titulo: 'Ragnarok', doc: L6, secao: 'capitulo-20-ragnarok-sessao-final-pt-1-e-pt-2' }],
                relacoes: [
                    { com: 'reino/aurora', como: 'Onde fica', inverso: 'Espelho' },
                    { com: 'personagem/zoe-hurt', como: 'Quem mandou atravessar', inverso: 'Espelho que indicou' }
                ]
            }),
        deLoja("Q'Zarafet", 'Artefato', 'ampulheta-de-chronos', 'Ampulheta de Chronos', "A peça mais cara da Q'Zarafet", "O artigo mais caro da tabela da Q'Zarafet. ✦ Virada, desfaz os últimos seis segundos para quem a segura. Funciona uma vez, e a areia não volta.", '200 moedas de ouro'),

        item('Livro', 'livro-do-destino', 'Livro do Destino', 'Onde o futuro pode ser reescrito',
            'Guardado por Desty. Quem alcança o Ponto de Fuga pode, em raros momentos, escrever nele o que será.', {
                onde: 'Ponto de Fuga',
                ficha: [['Guardiã', 'Desty'], ['Quem escreveu nele', ['Edward Talbot, sem saber das consequências', 'Os protagonistas da Saga das Duplicatas']]],
                trechos: [
                    { titulo: 'O futuro escrito', doc: L7, secao: 'capitulo-15-o-ponto-de-fuga-e-o-livro-do-destino' },
                    { titulo: 'O rei que quis reescrever o destino', doc: 'Livros - Deuses/desty.md', secao: 'o-rei-que-quis-reescrever-o-destino' }
                ],
                relacoes: [
                    { com: 'deus/desty', como: 'Guardiã', inverso: 'Livro que guarda' },
                    { com: 'conceito/ponto-de-fuga', como: 'Onde se escreve', inverso: 'O que se escreve nele' }
                ]
            }),
        item('Livro', 'grimorio-de-merlin', 'Grimório de Merlin', 'A herança entregue na colina',
            'Merlin o entregou a Olivia pouco antes de conjurar Wish e morrer.', {
                aliases: ['grimório de Merlin'],
                ficha: [['Dono', 'Merlin'], ['Herdeira', 'Olivia'], ['Quando mudou de mãos', '1652 EC, no fim da batalha']],
                trechos: [{ titulo: 'O feitiço que apagou o mundo', doc: L4, secao: 'capitulo-11-o-feitico-que-apagou-o-mundo' }]
            }),
        item('Livro', 'guia-do-conhecimento-da-alquimia', 'Guia do conhecimento da alquimia', 'O caderno cifrado do velho viajante',
            'Livro de um velho alquimista, dado a Norki quando a vila o expulsou. Traz receitas, mapas e páginas em código que levam semanas para se ler.', {
                ficha: [['Autor', 'Um velho viajante alquimista'], ['Conteúdo', ['Receitas e anotações de anos', 'Mapas para bibliotecas esquecidas', 'Códigos, enigmas e páginas codificadas', 'As descobertas que Norki anotou nas páginas em branco']]],
                trechos: [{ titulo: 'Os Viajantes na clandestinidade', doc: 'livros/livro-03-seculos-silenciosos.md', secao: 'capitulo-10-os-viajantes-na-clandestinidade-1200-ec' }],
                relacoes: [{ com: 'personagem/norki-teiko', como: 'Dono', inverso: 'Livro de alquimia' }]
            }),
        item('Livro', 'livro-das-shinjus-de-balthazar', 'Livro das shinjus de Balthazar', 'A obra que não está na estante',
            'Livro da Biblioteca de Surass sobre as shinjus de Balthazar. Alasther o entrega a quem pedir ajuda a Norki.', {
                mencoes: ['Livro das shinjus de Balthazar', 'shinjus de Balthazar'], onde: 'Biblioteca de Surass',
                ficha: [['Como conseguir', 'Pedir ajuda a Norki; Alasther entrega o livro']],
                relacoes: [
                    { com: 'reino/surass', como: 'Onde está', inverso: 'Livro da biblioteca' },
                    { com: 'personagem/alasther', como: 'Quem o entrega', inverso: 'Livro que guarda' },
                    { com: 'conceito/shinjus', como: 'Assunto', inverso: 'Livro sobre elas' }
                ]
            }),
        item('Livro', 'diario-de-marceline', 'Diário de Marceline', 'A criação de Emma vista por dentro',
            'Marceline anota, entre janeiro e outubro de 1740, a tentativa de salvar Emily e o nascimento de Emma.', {
                onde: 'Acervo',
                ficha: [['Autoria', 'Marceline'], ['Entradas', '01/01 a 20/10 de 1740 EC'], ['Leitura', '[Abrir no acervo](acervo.html#diario-de-marceline)']],
                trechos: [{ titulo: 'No acervo', doc: L8, secao: 'capitulo-1-diario-de-marceline' }],
                relacoes: [
                    { com: 'personagem/marceline-abadeer', como: 'Autora', inverso: 'Obra' },
                    { com: 'personagem/emma', como: 'De quem trata', inverso: 'Relato da criação' }
                ]
            }),
        item('Livro', 'manual-do-projeto-m01', 'Manual do Projeto M01', 'O guia do usuário de Emma',
            'Manual técnico que Marceline escreveu sobre Emma, com comandos, manutenção, segurança e solução de problemas.', {
                aliases: ['Guia do Usuário: Manual do Projeto M01'], onde: 'Acervo',
                ficha: [['Autoria', 'Marceline Abadeer'], ['Leitura', '[Abrir no acervo](acervo.html#guia-do-usuario-manual-do-projeto-m01)']],
                trechos: [{ titulo: 'No acervo', doc: L8, secao: 'capitulo-2-guia-do-usuario-manual-do-projeto-m01-emma' }],
                relacoes: [
                    { com: 'personagem/marceline-abadeer', como: 'Autora', inverso: 'Obra' },
                    { com: 'personagem/emma', como: 'De quem trata', inverso: 'Manual' }
                ]
            }),

        item('Objeto', 'moeda-da-ordem', 'Moeda da Ordem', 'O convite que não tem entregador',
            '✦ A Ordem da Flor de Lis convoca com uma moeda e uma carta, que aparecem entre as coisas de cada um. Em 1736 as moedas vieram pela coruja de Z.', {
                ficha: [
                    ['Em 1736', 'Cinco moedas estranhas, uma para cada um, com uma carta e uma pena que flutua e mostra o caminho'],
                    ['O que abriram', 'A dungeon com a estátua de Carlisle Al-Ghul'],
                    ['Hoje', '✦ A moeda e a carta aparecem sem entregador']
                ],
                trechos: [
                    { titulo: 'A dungeon das moedas', doc: L6, secao: 'capitulo-6-a-dungeon-das-moedas-sessao-4' },
                    { titulo: 'Uma geração depois', doc: 'LORE.md', secao: '137-uma-geracao-depois' }
                ],
                relacoes: [{ com: 'personagem/zoe-hurt', como: 'Quem enviou as de 1736', inverso: 'Moedas que enviou' }]
            }),
        item('Objeto', 'carta-que-se-apaga', 'Carta que se apaga', 'Cinco segundos para ler',
            'Uma criança a entregou ao grupo em Surass. Assinada por Z, some cinco segundos depois de lida e manda procurar Sauron em Montehara.', {
                ficha: [['Assinatura', 'Z, que é Zoe Hurt'], ['Por que some', '✦ É psiônica: Zoe planta a mensagem em quem lê, e o papel nunca teve nada escrito']],
                trechos: [{ titulo: 'A carta que some', doc: L6, secao: 'capitulo-3-surass-ez-e-a-carta-que-some-sessao-3' }],
                relacoes: [{ com: 'personagem/zoe-hurt', como: 'Autora', inverso: 'Carta que escreveu' }]
            }),
        item('Objeto', 'saquinho-de-murcus', 'Saquinho de Murcus', 'O sal que mostra a profecia',
            'Murcus o entregou ao grupo com uma pedra talhada em aquan, que Norki leu e sorriu. ✦ No saquinho havia sal de leitura: dissolvido em água do mar, mostra a parte da profecia escrita para o povo do mar.', {
                ficha: [['Veio com', 'Uma pedra talhada em aquan'], ['Quem recolheu', 'Norki'], ['Conteúdo', '✦ Sal de leitura']],
                trechos: [{ titulo: 'No fundo do mar', doc: L6, secao: 'capitulo-2-a-verdade-de-hendrick-sessao-2' }],
                relacoes: [{ com: 'personagem/murcus', como: 'Quem o deu', inverso: 'Presente ao grupo' }]
            }),
        item('Objeto', 'gancho-de-hendrick', 'Gancho de Hendrick', 'A mão que a guerra levou',
            'O capitão usa um gancho feito do cristal famoso de Surass. Edward cortou o pulso esquerdo dele na batalha de 1652.', {
                ficha: [['Material', 'O cristal que enriqueceu Surass'], ['Fonte', 'Sessão 1 e a narrativa da batalha final']],
                relacoes: [
                    { com: 'personagem/hendrick', como: 'Dono', inverso: 'Gancho' },
                    { com: 'item/minerio-feerico', como: 'Material', inverso: 'Objeto feito dele' }
                ]
            }),
        item('Objeto', 'cesta-de-koryng', 'Cesta de frutas de Koryng', 'O agradecimento das sete crianças',
            'A moça da taverna a deu ao grupo que trouxe as crianças de volta da mina. ✦ Hoje está num prego alto atrás do balcão.', {
                onde: 'Taverna A Cesta, em Koryng',
                ficha: [['Quem deu', '✦ Wilma Bosc'], ['O que batizou', '✦ A taverna, que passou a se chamar A Cesta']],
                trechos: [{ titulo: 'A mina de Koryng', doc: L6, secao: 'capitulo-5-a-mina-de-koryng-sessao-4' }],
                relacoes: [{ com: 'local/surass/koryng', como: 'Onde está', inverso: 'Lembrança' }]
            }),

        ingrediente('sangue-de-yuan-ti', 'Sangue de Yuan-Ti', 'Um dos ingredientes mais caros da Yılan Nặng, ao lado do pó de fada e abaixo só do sangue de unicórnio.', '10 moedas de prata'),
        ingrediente('sangue-de-unicornio', 'Sangue de unicórnio', 'A Yılan Nặng só anuncia o que foi retirado com consentimento. É o ingrediente mais caro da loja.', '15 moedas de prata'),
        ingrediente('po-de-fada', 'Pó de fada', 'Ingrediente de poções vendido na Yılan Nặng pelo mesmo preço do sangue de Yuan-Ti.', '10 moedas de prata'),
        ingrediente('espinhos-de-grell', 'Espinhos de Grell', 'Ingrediente de poções vendido na Yılan Nặng pelo mesmo preço do veneno de cobra.', '5 moedas de bronze'),
        item('Poção e ingrediente', 'uvas-magicas', 'Uvas mágicas', 'O que tingiu Timonthe de roxo',
            'Eram a comida preferida de Timonthe quando vivia com os Anhangás. Mudaram a cor dos cabelos e dos olhos dele.', {
                mencoes: ['Uvas mágicas', 'uvas mágicas'],
                ficha: [['Efeito', 'Cabelos roxos e olhos lilases'], ['Onde cresciam', 'Na floresta dos Anhangás']],
                trechos: [{ titulo: 'Os Anhangás e o druida', doc: 'Livros - Deuses/tyrier.md', secao: 'os-anhangas-e-o-druida' }],
                relacoes: [
                    { com: 'personagem/timonthe-norha', como: 'Quem comeu', inverso: 'O que lhe deu a cor' },
                    { com: 'criatura/anhanga', como: 'Onde vivia o bando', inverso: 'Alimento na floresta deles' }
                ]
            }),

        bebida('aguardente', 'Aguardente', 'A que varia com a região', 'Dá coragem contra a dor e tira quase todo o resto: Inteligência, Destreza, Sabedoria, ataque e magia.', 'Galão 4 pp, caneca 8 pc', 'CD 16, até 22 conforme a região e o modo de fazer', [
            ['Bêbado', '-2 em INT, CHA, DEX, SAB e ataque; +2 em testes de CON contra a dor; 30% de falha de magia arcana'],
            ['Muito bêbado', '-4 em INT, CHA, DEX e SAB; -6 no ataque; +4 em testes de CON contra a dor; 80% de falha de magia arcana']
        ]),
        bebida('baba-de-druida', 'Baba de Druida', 'Dois copos para alucinar', 'Bebida caseira viscosa, amarelada e amarga. Conta-se que quatro copos deixam ver o futuro próximo.', '5 pp na taverna, 1 pp onde é feita', 'CD 15', [
            ['Efeito', 'Alucina com dois copos'], ['Receita', 'Três cogumelos, uma erva amarga e água fervida']
        ]),
        bebida('bico-de-abutre', 'Bico de Abutre', 'A primeira refeição dos goblinoides', 'Fraca e saborosa para goblins, orcs e ogros. O hálito que deixa custa 1d6 de Carisma por um dia inteiro.', '5 pc', 'CD 15', [
            ['Efeito', '-1d6 de Carisma por um dia'], ['Receita', 'Bagaço de frutas, unha de ogro e penas de aves']
        ]),
        bebida('bode-anao', 'Bode Anão', 'Destilado servido em chifre', 'Mais forte que absinto e servido em chifre de bode da montanha. Age como veneno em quem não for anão ou halfling.', '6 po', 'CD 10', [
            ['Efeito', 'Veneno para outras raças que não a anã e os halflings']
        ]),
        bebida('cerveja-de-taverna', 'Cerveja de taverna', 'A caneca de todo dia', 'A bebida mais fraca com regra de embriaguez própria. O teste vai de CD 13 a 15, conforme o tipo.', 'Galão 2 pp, caneca 4 pc', 'CD 13, até 15 conforme o tipo', [
            ['Bêbado', '-1 em INT, DEX, SAB e ataque; +1 em testes de CON contra a dor; 20% de falha de magia arcana'],
            ['Muito bêbado', '-3 em INT, CHA, SAB e ataque; -4 em DEX; +2 em testes de CON contra a dor; 70% de falha de magia arcana']
        ]),
        bebida('cerveja-festim', 'Cerveja Festim', 'Um dia de comida num copo', 'Cerveja dos halflings que sustenta um aventureiro por um dia inteiro e o deixa pesado pelas três horas seguintes.', '3 po na taverna, 2 po onde é feita', 'CD 15', [
            ['Efeito', 'Vale as refeições de um dia; -2 em todos os testes por 3 horas'], ['Receita', 'Muita cevada e folhas retiradas de treants']
        ]),
        bebida('hidromel-das-montanhas', 'Hidromel das Montanhas', 'O melhor já feito, e vicia', 'Hidromel de gigantes da montanha, com temperos da região. Quem não é gigante e bebe sempre acaba viciado.', '4 po', 'CD 15', [
            ['Vício', 'Três canecas por dia; sem elas, penalidade em tarefas de concentração e -2 nas jogadas de proteção']
        ]),
        bebida('licor-luminoso', 'Licor Luminoso', 'O copo que brilha', 'Licor de frutas, ervas e temperos com a glândula de um besouro de fogo. O brilho tem a cor da fruta usada.', '2 po na taverna, 1 po onde é feito', 'CD 15', [
            ['Receita', 'Licor comum com a glândula luminosa de um besouro de fogo']
        ]),
        bebida('morto-vivo', 'Morto-Vivo', 'Vinho para não sentir nada', 'Vinho caro e sem sabor que apaga a dor e a sensação de calor e frio por seis horas.', '15 po', 'CD 17', [
            ['Efeito', '+2 contra dor, temperaturas extremas e desmaio, por 6 horas'], ['Receita', 'Três cogumelos, duas ervas e um dente de carniçal']
        ]),
        bebida('pata-de-lobo', 'Pata de Lobo', 'A que tira o sono', 'Bebida escura e amarga que mantém a pessoa acordada por horas e cobra o dobro do sono depois.', '5 po', 'CD 10', [
            ['Efeito', '+4 em atividades físicas e algumas mentais; depois, dormir o dobro ou sofrer penalidade equivalente no dia seguinte'],
            ['Receita', 'Uma planta negra de ilhas tropicais, um destilado e uma pata de lobo']
        ]),
        bebida('touro-louco', 'Touro Louco', 'Fúria em caneca', 'Cerveja de cereal escuro de cavernas, usada em campos de batalha. Dá fúria e pode virar quem bebe contra os amigos. Quase nenhuma taverna serve; a Espadas e Javalis é a exceção.', '10 po', 'CD 10', [
            ['Efeito', '+2 em ataque e dano, -2 na CA, por 3 ou 4 horas'],
            ['Risco', '30% de chance de desmaio com menos de 12 de Constituição; no fim da luta, um teste para não atacar os aliados'],
            ['Receita', 'Cereal escuro e dois tipos de cogumelo']
        ]),
        item('Bebida', 'vinho-de-mago', 'Vinho de Mago', 'Descanso que custa as magias do dia',
            'Acalma e dá bom sono a quem usa magia, mas faz esquecer as magias memorizadas no dia. É bebido na véspera de grandes rituais.', {
                onde: 'Venturielli e a Taverna Espadas e Javalis, em Surass',
                ficha: [
                    ['Preço', '5 po a garrafa, 2 po a safra de toque desconhecido, em Venturielli'], ['Teste de Fortitude', 'CD 10 para quem usa magia, 15 para os outros'],
                    ['Efeito', 'Esquece as magias do dia; +2 em rituais e na criação de itens mágicos no dia seguinte'],
                    ['Receita', 'Maçãs ou uvas de pés afetados por magia e duas ervas mágicas']
                ],
                relacoes: [{ com: 'reino/venturielli', como: 'Onde se faz', inverso: 'Vinho' }, SURASS]
            }),

        pedra('Incomum', 'Compreender Idiomas', 'Prisma de luz azul', 'permite compreender todas as línguas faladas'),
        pedra('Incomum', 'Visão Noturna', 'Prisma roxo profundo', 'dá visão no escuro até 60 pés ou dobra a que já existe'),
        pedra('Lendária', 'Forma Etérea', 'Cilindro prateado brilhante', 'torna etéreo quem o usa por uma hora', { uso: UMA_VEZ }),
        pedra('Muito rara', 'Ação Livre', 'Losango azul cerúleo', 'flutua em torno da cabeça e impede que terreno ou magia reduzam a velocidade, paralisem ou restrinjam'),
        pedra('Rara', 'Forma Gasosa', 'Pedra marrom', 'dá forma gasosa por uma hora ao usuário e a até 200 libras de equipamento', { uso: UMA_VEZ }),
        pedra('Rara', 'Levitação', 'Elipsoide cor de lavanda', 'permite levitar à vontade'),
        pedra('Comum', 'Luz', 'Esfera amarela', 'lança luz a um comando, como o truque'),
        pedra('Muito rara', 'Proteção à Vida', 'Retângulo preto', 'gira e protege contra ataques que drenem vida ou reduzam o máximo de pontos de vida'),
        pedra('Muito rara', 'Resistência à Magia', 'Esfera clara', 'gira em torno da cabeça e dá vantagem nos testes de resistência contra magias e efeitos mágicos'),
        pedra('Muito rara', 'Polimorfo', 'Pedra arco-íris', 'permite mudar de forma por até uma hora', { uso: UMA_VEZ }),
        pedra('Incomum', 'Vitalidade', 'Pastilha cor de bronze', 'dá 2d4 + 2 pontos de vida temporários por uma hora', { uso: UMA_VEZ }),
        pedra('Rara', 'Respirar na Água', 'Pedra verde-azulada', 'permite respirar na água à vontade'),
        pedra('Rara', 'Andar na Água', 'Losango amarelo pálido', 'permite andar sobre a água à vontade'),
        resistencia('a Ácido', 'Prisma hexagonal laranja crepitante', 'ácido'),
        resistencia('à Concussão', 'Esfera púrpura', 'por concussão'),
        resistencia('ao Frio', 'Floco de neve branco cintilante', 'por frio'),
        resistencia('ao Fogo', 'Estrela vermelha pulsante', 'por fogo'),
        resistencia('à Força', 'Prisma triangular azul crepitante', 'por força'),
        resistencia('a Relâmpago', 'Haste prateada', 'por relâmpago'),
        resistencia('à Necrose', 'Esfera negra', 'necrótico'),
        resistencia('à Perfuração', 'Prisma empoeirado', 'por perfuração'),
        resistencia('a Veneno', 'Esfera verde', 'de veneno'),
        resistencia('Psíquica', 'Pedra clara', 'psíquico'),
        resistencia('Radiante', 'Estrela branca brilhante', 'radiante'),
        resistencia('ao Corte', 'Prisma magenta', 'cortante'),
        resistencia('ao Trovão', 'Pedra ônix', 'por trovão')
    ]);
})();
