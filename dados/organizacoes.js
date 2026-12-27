(function () {
    const GLOSSARIO = 'livros/glossario.md';
    const LIVRO = {
        2: 'livros/livro-02-viajantes-e-cristais.md',
        3: 'livros/livro-03-seculos-silenciosos.md',
        4: 'livros/livro-04-guerra-esquecida.md',
        5: 'livros/livro-05-reinado-perdido.md',
        6: 'livros/livro-06-era-da-redencao.md',
        7: 'livros/livro-07-saga-das-duplicatas.md',
        baixo: 'livros/apendice-mundo-de-baixo.md'
    };
    const glossario = termo => ({ titulo: 'No glossário', doc: GLOSSARIO, termo });
    const noLivro = (titulo, livro, secao) => ({ titulo, doc: LIVRO[livro], secao });

    const o = (id, nome, natureza, epiteto, resumo, extra = {}) => ({
        id, nome, natureza, epiteto, resumo, etiquetas: [natureza], ...extra
    });
    const governo = (id, nome, reino, epiteto, resumo, ficha, extra = {}) =>
        o(id, nome, 'Governo', epiteto, resumo, { reino: `reino/${reino}`, ficha, ...extra });

    Aedros.registrar('organizacao', [
        o('ordem-da-flor-de-lis', 'Ordem da Flor de Lis', 'Ordem', 'Onde a magia incomum se reúne',
            'Acolhe seres de magia fora do comum e é liderada por Adalind Evans II em 1746. Chega-se à sede por entradas escondidas pelo continente.', {
                aliases: ['Flor de Lis'],
                ficha: [['Liderança', 'Adalind Evans II'], ['Entrada conhecida', 'Na face norte do Monte Koryng, em Surass, do lado oposto à mina'], ['Pátio', 'Do lado de fora da sede, com uma árvore gigante que serve de transporte para as classes que conseguem andar pelas árvores. A passagem é uma rachadura no tronco, de onde sai luz. Tem dois bancos ao redor do tronco e escadas para uma galeria de onde se vê o pátio'], ['Convocação', 'Hoje a moeda e a carta aparecem entre as coisas de cada um, sem entregador']],
                trechos: [glossario('Ordem da Flor de Lis'), noLivro('A reunião urgente', 7, 'capitulo-12-a-ordem-da-flor-de-lis')]
            }),
        o('ordem-de-paladinos-de-solaris', 'Ordem de paladinos de Solaris', 'Ordem', 'Os paladinos que saem de Rysengard',
            'Ordem para a qual Helinoor recruta pelo mundo. Parte de Rysengard, o reino mais devoto de Örm, mas serve a Solaris.', {
                reino: 'reino/rysengard',
                ficha: [['Sede', '✦ Rysengard'], ['Devoção', '✦ Solaris']],
                relacoes: [{ com: 'deus/solaris', como: 'Deus a quem serve', inverso: 'Ordem devota' }]
            }),
        o('liga-das-sombras', 'Liga das Sombras', 'Irmandade', 'Ladrões que guardam segredos',
            'Irmandade de ladrões fundada por Carlisle Al-Ghul e definida pelo sigilo. Treina crianças, cobra por trabalho e protege as famílias dos seus.', {
                ficha: [['Fundação', 'Por volta de 1100 EC'], ['Fundador', 'Carlisle Al-Ghul'], ['Liderança na Era da Redenção', 'Adalind Evans II'], ['Obra', 'A rede de túneis sob Fowr']],
                trechos: [glossario('Liga das Sombras'), noLivro('A fundação', 3, 'capitulo-9-carlisle-al-ghul-e-a-liga-das-sombras-1100-ec'), noLivro('Os túneis de Fowr', 6, 'os-tuneis-mapeados-ate-o-fim')]
            }),
        o('os-onze', 'Os onze da Guerra Esquecida', 'Companhia', 'Os que atenderam ao chamado do rei',
            'Os onze guerreiros reunidos por Arthur Heith contra Edward. Quem sobreviveu à colina está entre os poucos que ainda lembram a guerra.', {
                aliases: ['onze guerreiros'],
                ficha: [['Reunidos por', 'Arthur Heith'], ['Mortos na colina', ['Adalind Evans', 'Melinda', 'Ishtar', 'Merlin']], ['Sobreviventes', ['Zoe Hurt', 'Aurora Astrid', 'Norki Teiko', 'Olivia', 'Timonthe Norha', 'Hendrick', 'Alasther']]],
                trechos: [noLivro('Os onze', 4, 'capitulo-4-os-onze-que-atenderam-ao-chamado')]
            }),
        o('casa-heith', 'Casa Heith', 'Casa', 'A linhagem do trono de Surass',
            'Família que consolidou o trono de Surass e fez do porto uma potência comercial. Da linhagem descendem Örm, Desty, Bessemer e Marceline.', {
                reino: 'reino/surass', aliases: ['casa Heith'],
                ficha: [['Reis', ['Arthur Heith', 'Arthur Heith II', 'Ezequiel']], ['Segredo', 'O sangue feérico e o minério que só a linhagem alcança']],
                trechos: [noLivro('A casa Heith e a paz vigiada', 3, 'capitulo-13-a-casa-heith-e-a-paz-vigiada-1500-a-1650-ec'), { titulo: 'A linhagem', doc: GLOSSARIO, secao: 'a-linhagem-de-arthur-heith-ao-panteao' }],
                relacoes: [
                    { com: 'deus/orm', como: 'Descendente', inverso: 'Família mortal' },
                    { com: 'deus/desty', como: 'Descendente', inverso: 'Família mortal' },
                    { com: 'deus/bessemer', como: 'Descendente', inverso: 'Família mortal' },
                    { com: 'personagem/marceline-abadeer', como: 'Descendente', inverso: 'Família da bisavó' }
                ]
            }),
        o('cla-korgul', 'Clã Korgul', 'Casa', 'O clã que se opôs ao rei orc',
            'Clã de Holgar Korgul em Haubergeron. Vive em Korgulvar e fez oposição declarada a Varok Dranosh sem ser punido por isso.', {
                reino: 'reino/haubergeron', aliases: ['clã Korgul'],
                ficha: [['Sede', '✦ Korgulvar'], ['Ofício', 'Forja']]
            }),
        o('viajantes', 'Viajantes', 'Povo', 'Os bruxos que não podem se reunir',
            'Ramo dissidente dos bruxos, criador da magia do viajante. Condenados a nunca mais se reunir, passaram a ocupar corpos alheios para se encontrar.', {
                ficha: [['Origem', '1200 anos antes da Era Comum'], ['Maldição', 'Nunca mais poder se reunir'], ['Magias', ['Magia do viajante', 'Técnicas de passageiros', 'Magia do sofrimento']]],
                trechos: [glossario('Viajantes'), noLivro('A maldição', 2, 'capitulo-5-a-maldicao-dos-viajantes-910-ec'), noLivro('Na clandestinidade', 3, 'capitulo-10-os-viajantes-na-clandestinidade-1200-ec')],
                relacoes: [
                    { com: 'organizacao/bruxos', como: 'Origem, e quem os amaldiçoou', inverso: 'Ramo dissidente, que amaldiçoaram' },
                    { com: 'item/cristal-vermelho', como: 'Fizeram a primeira visita', inverso: 'Primeiros visitantes' }
                ]
            }),
        o('bruxos', 'Bruxos', 'Povo', 'A tradição de onde saíram os Viajantes',
            'Tradição mágica anterior à Era Comum. A ruptura com os Viajantes foi doutrinária, e foram as bruxas que lançaram a maldição sobre eles.', {
                aliases: ['bruxos', 'bruxas'],
                ficha: [['Época', 'Antes da Era Comum']],
                trechos: [noLivro('O ramo que se separou', 2, 'capitulo-1-o-ramo-que-se-separou-1200-ec')]
            }),
        o('cortes-feericas', 'Cortes feéricas', 'Povo', 'Os vizinhos do outro plano',
            'Governam o plano feérico, com o qual os reinos mortais firmaram pactos por volta de 1400 EC. Foi ali que Khaleesi ficou a salvo durante a guerra.', {
                mencoes: ['Cortes feéricas'],
                ficha: [['Lugar', 'O plano feérico'], ['Riqueza', 'Um minério que não existe do lado mortal'], ['Pactos', 'Hospitalidade, passagem e silêncio']],
                trechos: [noLivro('Os primeiros pactos', 3, 'capitulo-12-as-cortes-feericas-e-os-primeiros-pactos-1400-ec')],
                relacoes: [{ com: 'deus/elrond', como: 'Fiador dos pactos', inverso: 'Firmaram pactos sob sua fiança' }]
            }),
        o('anoes-de-montehara', 'Reino anão de Montehara', 'Povo', 'Os que entraram na montanha',
            'Reino escondido dentro de Montehara, com a primeira cidade em Doherimm. Cultua Bessemer e, na Era da Redenção, tem Garruck como rei.', {
                reino: 'reino/montehara', aliases: ['reino anão', 'anões de Doherimm'],
                ficha: [['Sede', 'Doherimm'], ['Fundação', 'Por volta de 300 EC'], ['Costume', 'Nunca forjar uma arma sem forjar antes uma ferramenta']],
                trechos: [noLivro('Doherimm e as primeiras forjas', 3, 'capitulo-2-doherimm-e-as-primeiras-forjas-300-ec'), noLivro('O reino sob a montanha', 6, 'capitulo-12-montehara-e-o-reino-sob-a-montanha-sessao-9')],
                relacoes: [{ com: 'deus/bessemer', como: 'Deusa que cultuam', inverso: 'Povo devoto' }]
            }),
        o('experimentos-de-haubergeron', 'Experimentos de Haubergeron', 'Povo', 'A gente que Edward costurou',
            'Gente sequestrada que Edward juntou a partes de animais, monstros e outras raças. Os sobreviventes e descendentes povoaram o mundo de baixo.', {
                aliases: ['experimentos de Haubergeron'],
                ficha: [['Primeira onda', 'Desceu depois de 1652 EC e fundou vilas'], ['Segunda onda', 'Desceu depois de 1739 EC e fez delas cidades'], ['Como chamam Edward', '✦ O Costureiro']],
                trechos: [noLivro('Quem vive lá', 'baixo', 'quem-vive-la'), noLivro('Como se vive embaixo', 'baixo', 'como-se-vive-embaixo')]
            }),
        o('culto-de-marceline', 'Culto de Marceline', 'Culto', 'Os que acendem balões às 20:02',
            'Depois do sacrifício de Marceline, o povo passou a rezar todo mês pela volta dela. Uma geração depois, o culto se dividiu.', {
                aliases: ['culto de Marceline'],
                ficha: [['Rito', 'Preces às 16:27 e balões acesos às 20:02'], ['Lugar', 'Estátuas e templos erguidos para a deusa'], ['Hoje', '✦ Dividido, porque o Multiverso virou mito']],
                trechos: [noLivro('O ritual dos balões', 7, 'capitulo-6-o-ritual-dos-baloes')]
            }),
        governo('parlamento', 'Parlamento', 'surass', 'O provisório que ficou',
            'Criado em 1652 para administrar Surass enquanto Khaleesi não tinha idade. Tornou-se permanente e criou Arthur II.',
            [['Fundação', '1652 EC'], ['Primeira tarefa', 'Regular comida, água e racionamento'], ['Padroeira simbólica', 'Lecas']], {
                trechos: [glossario('Parlamento'), noLivro('Um trono vazio', 5, 'capitulo-1-uma-menina-de-doze-anos-e-um-trono-vazio-1652-ec')],
                relacoes: [
                    { com: 'deus/lecas', como: 'Padroeira simbólica', inverso: 'Instituição sob seu símbolo' },
                    { com: 'organizacao/casa-heith', como: 'Família por quem governou', inverso: 'Governou em seu nome' }
                ]
            }),
        governo('corte-de-eilimoor', 'Corte de Eilimoor', 'eilimoor', 'A que nunca admitiu o próprio papel',
            'Corte antiga e protocolar. Apoiou Edward na Guerra Esquecida e sobreviveu a ela sem reconhecer o que fez.',
            [['Rei em 1652', 'Escanor'], ['Parentesco', '✦ As famílias fundadoras são as mesmas de Surass']], {
                trechos: [noLivro('A que saiu de casa', 3, 'capitulo-5-eilimoor-a-que-saiu-de-casa-720-ec')],
                relacoes: [{ com: 'organizacao/casa-heith', como: 'Rival e parente', inverso: 'Rival e parente' }]
            }),
        governo('conselho-das-sete-fornalhas', 'Conselho das Sete Fornalhas', 'ambare', 'O governo de quem mantém o fogo',
            'Reúne as famílias que mantêm as grandes fundições de Ambare. Preside quem tem a fornalha mais antiga ainda acesa, não a mais rica.',
            [['Presidência', 'Orbara Vend, mestra de pesos'], ['Crime punido com exílio', 'Apagar a Fornalha Comum']]),
        governo('casas-ferreiras-de-von-born', 'Casas ferreiras de Von Born', 'von-born', 'Governo por antiguidade de bigorna',
            'Mandam em Von Born pela idade da bigorna. Uma casa decai quando não tem quem toque o martelo, e o nome passa a quem assumir a forja.',
            [['Critério', 'Antiguidade de bigorna']], { aliases: ['casas ferreiras'] }),
        governo('mestres-de-galeria', 'Mestres de galeria', 'rysengard', 'Um voto para cada veio aberto',
            'Governam Rysengard, um por veio aberto. Decidem dentro da mina, nunca na superfície.',
            [['Sede', 'Casa das Galerias, dentro da mina']], { aliases: ['mestres de galeria'] }),
        governo('assembleia-de-safra', 'Assembleia de safra', 'ager', 'Quem planta vota',
            'Governa Ager. O voto de cada um vale na proporção do que entrega ao silo comum.',
            [['Voto', 'Proporcional ao grão entregue']]),
        governo('familias-de-vinhedo', 'Famílias de vinhedo', 'venturielli', 'O governo que se resolve no jantar',
            'Mandam em Venturielli e decidem em jantar, não em conselho. A maior mesa manda.',
            [['Onde decidem', 'Mesa da Colheita']], { aliases: ['famílias de vinhedo'] }),
        governo('colegio-de-escribas', 'Colégio de escribas', 'zigwa', 'Os que pesam, medem e registram',
            'Governa Zigwa, terra de pesos, medidas e registros de safra. Responde ao maior templo de Wisz fora de Lasthope.',
            [['Devoção', 'Wisz']], { relacoes: [{ com: 'deus/wisz', como: 'Deusa a quem responde', inverso: 'Colégio devoto' }] }),
        governo('guilda-dos-barqueiros', 'Guilda dos barqueiros', 'potamis', 'Os donos do pedágio do rio',
            'Governa Pótamis e arrenda, ano a ano, o direito de cobrar pedágio.',
            [['Fonte de poder', 'O pedágio, arrendado a cada ano']]),
        governo('capitania-de-thalassa', 'Capitania de Thalassa', 'thalassa', 'O mando de quem voltou do mar aberto',
            'Eleita entre os comandantes de longo curso. Só vota quem já cruzou o mar aberto e voltou.',
            [['Quem vota', 'Quem cruzou o mar aberto e voltou']]),
        governo('mestres-de-carreira', 'Mestres de carreira', 'agnath', 'Um voto por rampa ativa',
            'Governam Agnath, o reino dos estaleiros. Cada carreira ativa, a rampa onde se monta um casco, vale um voto.',
            [['Voto', 'Um por carreira ativa']]),
        governo('juizes-de-arena', 'Juízes de arena', 'persoutez', 'Competidores que não podem mais apostar',
            'Governam Persoutéz. São escolhidos entre competidores aposentados e proibidos de apostar pelo resto da vida.',
            [['Proibição', 'Apostar, pelo resto da vida']]),
        governo('ordem-da-frota', 'Ordem da frota', 'hikaan', 'A sorte decide quem sai primeiro',
            'Rege Hikåån por sorteio a cada temporada. Quem fura a ordem perde o direito de sair no ano seguinte.',
            [['Escolha', 'Sorteio a cada temporada']]),
        governo('donos-de-ancoradouro', 'Donos de ancoradouro', 'kahayopan', 'Onde a lei é o contrato registrado',
            'Mandam em Kahayopan, porto sem trono. A lei é o contrato registrado.',
            [['Lei', 'O contrato registrado']], { aliases: ['donos de ancoradouro'] }),
        governo('conselho-dos-niveis', 'Conselho dos níveis', 'edimos', 'O fundo manda em todos',
            'Governa a cidade-cratera de Edimos. Cada patamar manda no próprio, e o fundo manda em todos.',
            [['Divisão', 'Um patamar da cratera para cada mando']]),
        governo('guarda-do-poco', 'Guarda do poço', 'waddis', 'O único cargo levado a sério',
            'Governa Waddis, parada das caravanas no deserto. O cargo é vitalício.',
            [['Mandato', 'Vitalício']]),
        governo('casas-de-sal', 'Casas de sal', 'salar', 'As herdeiras da crosta branca',
            'Dividem a crosta de Salar em lotes hereditários e governam o reino que vive de extrair sal.',
            [['Posse', 'Lotes hereditários']]),
        governo('corporacao-de-guias', 'Corporação de guias', 'chammonix', 'O reino que nunca deixou de ser corporação',
            'Governa Chammonix, nascida para manter abertos os caminhos do minério no inverno. Responde por toda decisão de montanha.',
            [['Sede', 'Casa dos Guias'], ['Eleição', 'Vota quem tem subidas registradas']], {
                aliases: ['corporação de guias'],
                trechos: [noLivro('O norte que ninguém queria', 3, 'capitulo-11-o-norte-que-ninguem-queria-1250-a-1350-ec')]
            }),
        governo('comando-de-guarnicao', 'Comando de guarnição', 'argus', 'Escala de vigília no lugar de corte',
            'Governa Argus, a fortaleza do extremo norte, em rodízio. Não há corte: há escala de vigília.',
            [['Mandato', 'Rotativo']]),
        governo('mesa-dos-sete', 'Mesa dos Sete', 'haubergeron', 'Sete sorteados sob Haubergeron',
            'Decide por Primeira Descida, cidade do mundo de baixo. É sorteada todo ano, para que ninguém mande sozinho.',
            [['Cidade', '✦ Primeira Descida'], ['Escolha', '✦ Sorteio anual']], {
                trechos: [noLivro('Primeira Descida', 'baixo', 'primeira-descida-sob-haubergeron')],
                relacoes: [{ com: 'organizacao/experimentos-de-haubergeron', como: 'Povo que governa', inverso: 'Governo de Primeira Descida' }]
            }),
        o('colegio-de-observadores-do-ceu', 'Colégio de observadores do céu', 'Colégio', 'Astronomia e luto no mesmo ofício',
            'Cuida da observação do céu e dos enterros em Aurora, abaixo do trono das rainhas Dromoka e Elira.', {
                reino: 'reino/aurora',
                ficha: [['Ofícios', 'Observação e enterros'], ['Responde a', 'Dromoka e Elira']],
                relacoes: [
                    { com: 'personagem/dromoka', como: 'Rainha a quem responde', inverso: 'Colégio sob seu trono' },
                    { com: 'personagem/elira', como: 'Rainha a quem responde', inverso: 'Colégio sob seu trono' }
                ]
            }),
        o('colegio-dos-astrologos', 'Colégio dos Astrólogos', 'Colégio', 'As torres que vigiam o céu da capital',
            'Responde pelas cinco torres de observação de Lasthope e recebe os registros do céu do norte.', {
                reino: 'reino/lasthope', aliases: ['Colégio de Lasthope'],
                ficha: [['Reitor', '✦ Amaro Quintz'], ['Sede', 'Lasthope']]
            })
    ]);
})();
