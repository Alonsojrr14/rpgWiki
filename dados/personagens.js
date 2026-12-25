(function () {
    const GLOSSARIO = 'livros/glossario.md';
    const FICHAS = 'Personagens - Guerreiros da guerra esquecida/';
    const LIVRO = {
        2: 'livros/livro-02-viajantes-e-cristais.md',
        3: 'livros/livro-03-seculos-silenciosos.md',
        4: 'livros/livro-04-guerra-esquecida.md',
        5: 'livros/livro-05-reinado-perdido.md',
        6: 'livros/livro-06-era-da-redencao.md',
        7: 'livros/livro-07-saga-das-duplicatas.md',
        8: 'livros/livro-08-acervo.md',
        interludio: 'livros/interludio-gemeas-do-ponto-de-fuga.md'
    };
    const ANTES = 'Antes da Era Comum';
    const SECULOS = 'Séculos Silenciosos';
    const GUERRA = 'Guerra Esquecida';
    const REINADO = 'Reinado Perdido';
    const REDENCAO = 'Era da Redenção';
    const SAGA = 'Saga das Duplicatas';

    const linha = termo => ({ titulo: 'Em uma linha', doc: GLOSSARIO, termo });
    const completa = arquivo => ({ titulo: 'História completa', doc: FICHAS + arquivo, simples: true });
    const noLivro = (titulo, livro, secao) => ({ titulo, doc: LIVRO[livro], secao });
    const entreOsOnze = termo => ({ titulo: 'Entre os onze', doc: LIVRO[4], termo });

    const par = (com, como, inverso) => ({ com, como, inverso });
    const gente = (id, como, inverso) => par(`personagem/${id}`, como, inverso);
    const deus = (id, como, inverso) => par(`deus/${id}`, como, inverso);
    const item = (id, como, inverso) => par(`item/${id}`, como, inverso);
    const criatura = (id, como, inverso) => par(`criatura/${id}`, como, inverso);
    const grupo = (id, como = 'Faz parte', inverso = 'Integrante') => par(`organizacao/${id}`, como, inverso);
    const ONZE = grupo('os-onze');

    const p = (id, nome, epiteto, papel, eras, resumo, { raca, oficio, ficha = [], ...extra } = {}) => ({
        id, nome, epiteto, papel, eras, resumo,
        ...(raca && { raca }),
        ...(oficio && { oficio }),
        etiquetas: [papel, ...eras],
        ficha: [...(raca ? [['Raça', raca]] : []), ...(oficio ? [['Ofício', oficio]] : []), ...ficha],
        ...extra
    });

    const guerraEsquecida = [
        p('zoe-hurt', 'Zoe Hurt', 'A psiônica que assina "Z"', 'Protagonista', [GUERRA, REDENCAO],
            'Atendeu ao chamado do rei no lugar da avó doente. Sobreviveu à colina de 1652 e, na Era da Redenção, ajuda de longe com cartas assinadas "Z".', {
                oficio: 'Psiônica', reino: 'reino/surass',
                ficha: [['Idade', '18 anos na guerra'], ['Família', ['Avó, a Sra. Hurt', 'Zenon, irmão um ano mais velho', 'Pais mortos numa emboscada de Edward']], ['Companheiro', 'Aysha, a coruja'], ['Destino', 'Sobreviveu à guerra e seguiu ativa, sem se apresentar']],
                trechos: [linha('Zoe Hurt'), completa('zoe hurt'), noLivro('A biografia no acervo', 8, 'capitulo-3-zoe-hurt')],
                relacoes: [ONZE, gente('zenon-hurt', 'Irmão', 'Irmã'), gente('sra-hurt', 'Avó', 'Neta'), gente('aysha', 'Coruja e confidente', 'Companheira'), gente('edward-talbot', 'Assassino de seus pais', 'Vingou os pais contra ele'), deus('desty', 'Aprendeu com ela o que é destino', 'Ensinou que destino é tecido')]
            }),
        p('adalind-evans', 'Adalind Evans', 'A ladra que preferia ser chamada de Evans', 'Protagonista', [GUERRA],
            'Entrou na Liga aos 11 anos para sustentar a mãe doente e os irmãos. Arqueira furtiva e persuasiva, morreu na colina atravessada pela espada de Edward.', {
                oficio: 'Ladra', aliases: ['Evans'],
                ficha: [['Idade', '18 anos'], ['Arma', 'Arco e flecha'], ['Família', ['Adam, irmão gêmeo', 'Evan, irmão mais velho', 'Mãe doente e pai morto na guerra']], ['Destino', 'Morta na batalha final de 1652 EC']],
                trechos: [entreOsOnze('Adalind "Evans"'), completa('adalind evans')],
                relacoes: [ONZE, grupo('liga-das-sombras', 'Treinada por ela', 'Treinou dos 11 aos 18 anos'), gente('adam', 'Irmão gêmeo', 'Irmã gêmea'), gente('aurora-astrid', 'Dupla de luta', 'Dupla de luta'), gente('edward-talbot', 'Quem a matou', 'Morta por ele')]
            }),
        p('aurora-astrid', 'Aurora Astrid', 'A guerreira rúnica que arrancou o cristal', 'Protagonista', [GUERRA, REINADO],
            'Filha de uma família de monges, perdeu a melhor amiga num ataque. Arrancou o cristal do peito de Edward e o cravou em Olivia.', {
                oficio: 'Guerreira rúnica', reino: 'reino/surass',
                ficha: [['Idade', '18 anos na guerra'], ['Origem', 'Um templo perto de um rio'], ['Família', 'Pais e três irmãos mais novos'], ['Companheiro', 'Ajax, o cavalo'], ['Destino', 'Sobreviveu e virou dona de armas em Surass']],
                trechos: [linha('Aurora Astrid'), completa('aurora astrid')],
                relacoes: [ONZE, gente('ajax', 'Cavalo', 'Quem o monta'), gente('olivia', 'Salvou com o cristal', 'Quem a trouxe de volta'), gente('edward-talbot', 'Mandou destruir sua casa', 'Arrancou o cristal dele')]
            }),
        p('norki-teiko', 'Norki Teiko', 'O alquimista da cadeira de rodas', 'Protagonista', [GUERRA, REDENCAO],
            'Edward o tinha como filho, mas ele escolheu Surass. A ferida necrótica que levou na colina paralisou suas pernas. Na Era da Redenção, ajuda o rei Ezequiel.', {
                raca: 'Meio-elfo', oficio: 'Alquimista', reino: 'reino/surass', aliases: ['Norki'],
                ficha: [['Origem', 'Uma vila simples, que deixou para seguir os mapas do seu guia'], ['Família', 'Mãe humana e pai elfo, que foi embora quando ele nasceu'], ['Companheiro', 'O gorila mecânico'], ['Destino', 'Sobreviveu com as pernas paralisadas']],
                trechos: [linha('Norki Teiko'), completa('norki teiko'), noLivro('Diante de Edward', 4, 'capitulo-7-norki-filho-me-desculpe')],
                relacoes: [ONZE, gente('velho-viajante', 'Mestre de alquimia', 'Aprendiz'), gente('edward-talbot', 'Pai de criação', 'Filho de criação'), gente('murcus', 'Aliada', 'Aliado'), gente('marceline-abadeer', 'Herdou seu livro de alquimia', 'Deu a ela seu livro de alquimia'), gente('ezequiel', 'Rei a quem serve', 'Alquimista de confiança'), criatura('gorila-mecanico', 'Companheiro mecânico', 'Dono')]
            }),
        p('olivia', 'Olivia', 'A maga que ardeu e voltou', 'Protagonista', [GUERRA, REDENCAO, SAGA],
            'Recebeu a bola de fogo destinada a Zoe e foi incinerada. Voltou pelo cristal, dizimou a horda de Edward e herdou o grimório de Merlin.', {
                oficio: 'Maga', reino: 'reino/surass',
                ficha: [['Idade', '17 anos na guerra'], ['Família', 'Uma família de magos, de quem quase nada se sabe'], ['Destino', 'Sacrificou-se de novo em 1739 EC. Ficou no corpo de Bessemer e, ao fim da Saga, voltou ao próprio']],
                trechos: [linha('Olivia'), completa('Olivia'), noLivro('O cristal e a fogueira', 4, 'capitulo-9-o-cristal-e-a-fogueira')],
                relacoes: [ONZE, gente('zoe-hurt', 'Salvou da bola de fogo', 'Quem a salvou do fogo'), item('grimorio-de-merlin', 'Herdou', 'Herdeira'), item('coracao-de-bessemer', 'Voltou à vida por ele', 'Revivida por ele'), deus('bessemer', 'Esteve no corpo dela', 'Esteve em seu corpo')]
            }),
        p('timonthe-norha', 'Timonthe Norha', 'O druida criado pelos Anhangás', 'Protagonista', [GUERRA, REDENCAO],
            'Fugiu do pai caçador aos 7 anos e cresceu entre os Anhangás. Lutou na colina como urso e, na Era da Redenção, juntou-se ao grupo em Erebor.', {
                oficio: 'Druida', reino: 'reino/surass', aliases: ['Timonthe'],
                ficha: [['Aparência', 'Cabelos roxos e olhos lilás, por causa de uvas mágicas'], ['Família', 'Mãe morta quando ele tinha 5 anos, pai caçador de animais mágicos'], ['Forma', 'Urso e águia gigante'], ['Destino', 'Sobreviveu e toca a taverna Espadas e Javalis, em Surass']],
                trechos: [entreOsOnze('Timonthe Norha'), completa('Timonthe Norha'), noLivro('Formas e Cores', 6, 'capitulo-13-formas-e-cores-sessao-10')],
                relacoes: [ONZE, criatura('anhanga', 'Família de criação', 'Criado pelo bando'), gente('melinda', 'Companheira de batalha', 'Companheiro de batalha')]
            }),
        p('melinda', 'Melinda', 'A guerreira de duas espadas', 'Protagonista', [GUERRA],
            'Lutou com uma espada em cada mão ao lado de Timonthe na batalha final, onde Edward a matou pelas costas.', {
                oficio: 'Guerreira',
                ficha: [['Arma', 'Duas espadas'], ['Destino', 'Morta na batalha final de 1652 EC']],
                trechos: [entreOsOnze('Melinda')],
                relacoes: [ONZE, gente('edward-talbot', 'Quem a matou', 'Morta por ele')]
            }),
        p('ishtar', 'Ishtar', 'A curandeira dos onze', 'Protagonista', [GUERRA],
            'Tentou, sem conseguir, fechar a ferida necrótica de Norki. Foi a última que Edward matou antes de cair.', {
                oficio: 'Curandeira',
                ficha: [['Arma', 'Espada com mecanismo que absorve frascos de alquimia'], ['Destino', 'Morta na batalha final de 1652 EC']],
                trechos: [entreOsOnze('Ishtar')],
                relacoes: [ONZE, gente('norki-teiko', 'Tentou curar', 'Tentou curá-lo'), gente('edward-talbot', 'Quem a matou', 'Morta por ele')]
            }),
        p('hendrick', 'Hendrick', 'De comandante de campo a capitão pirata', 'Protagonista', [GUERRA, REDENCAO],
            'Organizou quem socorria quem na colina. Depois virou pirata, e é na cabine do navio dele que o grupo da Era da Redenção ouve a história da guerra.', {
                oficio: 'Capitão de navio', aliases: ['Atreus Endrick'],
                ficha: [['Nome verdadeiro', 'Atreus Endrick, que quase ninguém conhece'], ['Aparência', 'Usa um gancho de cristal. Edward cortou seu pulso esquerdo na colina'], ['Destino', 'Sobreviveu e fez vida no mar']],
                trechos: [linha('Hendrick'), noLivro('A verdade de Hendrick', 6, 'capitulo-2-a-verdade-de-hendrick-sessao-2')],
                relacoes: [ONZE, gente('norki-teiko', 'Salvou da decapitação', 'Um dos que o salvaram')]
            }),
        p('alasther', 'Alasther', 'O aprendiz que virou Alaster Crowley', 'Protagonista', [GUERRA, REINADO],
            'Monge que virou aprendiz de Merlin e um dos onze. Sobreviveu, virou bibliotecário de Surass com o nome de Alaster Crowley e escreveu os livros assinados por A.A. Wolff.', {
                oficio: 'Bibliotecário e autor', reino: 'reino/surass', aliases: ['Alaster Crowley', 'A.A. Wolff'],
                ficha: [['Nome que adotou', 'Alaster Crowley'], ['Pseudônimo', 'A.A. Wolff'], ['Obras', ['*Zoe Hurt*', '*Josh Rosfield*']], ['Como lutava', 'De mãos vazias, com a magia nas mãos ✦'], ['Destino', 'Passou o resto da vida entre livros, em Surass']],
                trechos: [linha('Alasther'), noLivro('O que foi feito dos que sobraram', 4, 'capitulo-13-o-que-foi-feito-dos-que-sobraram')],
                relacoes: [ONZE, gente('josh-rosfield', 'Biografou', 'Biógrafo'), gente('zoe-hurt', 'Lutou ao lado e biografou', 'Companheiro de guerra e biógrafo')]
            }),
        p('merlin', 'Merlin', 'O mago que apagou a guerra', 'Protagonista', [GUERRA],
            'O mago mais poderoso do continente, mestre de Edward e de Alasther. Matou o antigo aprendiz e se sacrificou com Wish para esconder o objetivo da guerra.', {
                oficio: 'Mago mestre',
                ficha: [['Última magia', '*Wish*'], ['Destino', 'Sacrificou-se na colina, em 1652 EC']],
                trechos: [linha('Merlin'), noLivro('O feitiço que apagou o mundo', 4, 'capitulo-11-o-feitico-que-apagou-o-mundo')],
                relacoes: [ONZE, gente('alasther', 'Aprendiz', 'Mestre'), gente('edward-talbot', 'Antigo aprendiz, que matou', 'Mestre, que o matou'), item('grimorio-de-merlin', 'Grimório', 'Primeiro dono')]
            }),
        p('edward-talbot', 'Edward Talbot', 'O melhor amigo que traiu o rei', 'Antagonista', [GUERRA, REDENCAO],
            'Aprendiz de Merlin e pai das gêmeas. Buscou poder para salvar seus três amores, e o poder o enlouqueceu. É o antagonista das duas guerras.', {
                raca: 'Humano', oficio: 'Mago e alquimista', reino: 'reino/eilimoor', aliases: ['Edward', 'Talbot', 'Talewdbardot'],
                ficha: [['Origem', '✦ Segundo filho do rei de Eilimoor'], ['Outro nome', 'Talewdbardot, anagrama de Edward Talbot'], ['Três amores', 'Desty, Arthur Heith e Khaleesi'], ['Experimentos', 'Juntou gente sequestrada a partes de animais e monstros, em Haubergeron'], ['Destino', 'Morto por Merlin em 1652 EC. Volta como ameaça e é enfrentado de novo em 1739 EC']],
                trechos: [linha('Edward Talbot'), noLivro('Quem era Edward', 4, 'capitulo-12-quem-era-edward'), noLivro('Os três amores', 'interludio', 'capitulo-1-os-tres-amores-de-edward'), noLivro('O abraço na filha', 6, 'eu-sinto-muito-por-tudo-que-eu-vou-fazer-filha')],
                relacoes: [deus('desty', 'Amada', 'Amado'), deus('bessemer', 'Filha', 'Pai'), gente('marceline-abadeer', 'Filha', 'Pai'), gente('arthur-heith', 'Melhor amigo, que traiu e matou', 'Melhor amigo, que o traiu e matou'), gente('khaleesi', 'Jurou proteger e sequestrou', 'Quem a sequestrou'), gente('escanor', 'Aliado na guerra', 'Aliado na guerra'), item('coracao-de-bessemer', 'Criou e carregou no peito', 'Quem o criou'), item('livro-do-destino', 'Escreveu nele', 'Escreveu nele'), grupo('experimentos-de-haubergeron', 'Criação', 'Criador')]
            }),
        p('escanor', 'Escanor', 'O rei de Eilimoor na batalha final', 'Antagonista', [GUERRA],
            'Rei de Eilimoor em 1652. Lutou na colina ao lado de Edward e queria ver o reino conhecido por todo o continente.', {
                oficio: 'Rei', reino: 'reino/eilimoor',
                ficha: [['Lado na guerra', 'Eilimoor, com Edward'], ['Destino', 'Merlin prometeu fazê-lo desistir da guerra']],
                trechos: [noLivro('A colina', 4, 'capitulo-6-a-colina-1652-ec')],
                relacoes: [grupo('corte-de-eilimoor', 'Corte', 'Rei em 1652')]
            }),
        p('zenon-hurt', 'Zenon Hurt', 'O irmão de Zoe', 'Coadjuvante', [GUERRA],
            'Um ano mais velho que Zoe, também psiônico. Quando pequeno, implicava com a irmã e foi alvo da primeira manifestação dos poderes dela.', {
                oficio: 'Psiônico', aliases: ['Zenon'],
                ficha: [['Família', 'Neto da Sra. Hurt e irmão de Zoe'], ['Nome', 'Significa "o que vive"']],
                trechos: [completa('zoe hurt')],
                relacoes: [gente('sra-hurt', 'Avó', 'Neto')]
            }),
        p('sra-hurt', 'Sra. Hurt', 'A avó que devia ao rei', 'Coadjuvante', [GUERRA],
            'Psiônica, criou os netos Zoe e Zenon e ensinou os dois a se defender. Serviu ao rei por uma dívida antiga até adoecer.', {
                oficio: 'Psiônica', reino: 'reino/surass',
                ficha: [['Família', 'Avó de Zoe e de Zenon'], ['Dívida', 'Antiga, com o rei, e parecia nunca ter fim']],
                trechos: [completa('zoe hurt')],
                relacoes: [gente('arthur-heith', 'Rei a quem devia', 'Servia por uma dívida')]
            }),
        p('aysha', 'Aysha', 'A coruja que vive', 'Coadjuvante', [GUERRA, REDENCAO],
            'Zoe a encontrou filhote, ferida sob uma árvore, e cuidou dela. Na Era da Redenção, é ela quem entrega ao grupo a carta e as cinco moedas.', {
                raca: 'Coruja',
                ficha: [['Nome', 'Significa "a que vive"'], ['Companheiro', 'Zoe Hurt']],
                trechos: [noLivro('A dungeon das moedas', 6, 'capitulo-6-a-dungeon-das-moedas-sessao-4')]
            }),
        p('ajax', 'Ajax', 'O cavalo de Aurora Astrid', 'Coadjuvante', [GUERRA],
            'Cavalo selvagem que vivia perto do templo. Aurora Astrid foi atrás dele todas as manhãs até conseguir montar, e o mantém livre.', {
                raca: 'Cavalo',
                ficha: [['Companheiro', 'Aurora Astrid'], ['Armadura', 'Tem uma, que não usa sempre']],
                trechos: [completa('aurora astrid')]
            }),
        p('velho-viajante', 'Velho viajante', 'O alquimista que falava sozinho', 'Coadjuvante', [GUERRA],
            'Vendedor de poções malvisto na vila de Norki. Ensinou alquimia ao menino e, ao ser expulso, deixou com ele o Guia do conhecimento da alquimia.', {
                oficio: 'Alquimista', aliases: ['velho viajante'],
                ficha: [['Legado', '*Guia do conhecimento da alquimia*, cheio de mapas, códigos e enigmas'], ['Destino', 'A vila de Norki exigiu a sua partida']],
                trechos: [completa('norki teiko'), noLivro('Os Viajantes na clandestinidade', 3, 'capitulo-10-os-viajantes-na-clandestinidade-1200-ec')]
            })
    ];

    const casaHeith = [
        p('arthur-heith', 'Arthur Heith', 'O rei que amou a rainha das fadas', 'Realeza', [SECULOS, GUERRA],
            'Rei autoritário de Surass, mudou ao se apaixonar pela rainha das fadas. Reuniu os onze e morreu na colina pela mão do melhor amigo.', {
                oficio: 'Rei', reino: 'reino/surass', aliases: ['Arthur I'],
                mencoes: ['Arthur Heith', 'Arthur I', 'rei Arthur', 'Rei **Arthur**', '**Arthur**'],
                ficha: [['Família', ['Khaleesi, filha', 'Arthur II e Mia, netos', 'Ezequiel, bisneto']], ['Destino', 'Morto por Edward na batalha final de 1652 EC']],
                trechos: [noLivro('O rei e a rainha das fadas', 4, 'capitulo-1-o-rei-e-a-rainha-das-fadas'), noLivro('A queda dos reis', 4, 'capitulo-8-a-queda-dos-reis')],
                relacoes: [gente('rainha-das-fadas', 'Amada e rainha', 'Amado e rei'), gente('khaleesi', 'Filha', 'Pai'), grupo('casa-heith', 'Casa', 'Rei de Surass'), grupo('os-onze', 'Reuniu', 'Rei que os reuniu')]
            }),
        p('rainha-das-fadas', 'Rainha das fadas', 'A que tem um nome impronunciável', 'Realeza', [SECULOS, GUERRA],
            'Mãe de Khaleesi. Nenhum ser não feérico consegue pronunciar o nome dela. Morreu na colina ao lado de Arthur Heith.', {
                raca: 'Fada', oficio: 'Rainha', aliases: ['rainha das fadas', 'princesa das fadas'],
                ficha: [['Origem', 'O plano feérico'], ['Família', 'Khaleesi, filha'], ['Destino', 'Morta por Edward na batalha final de 1652 EC']],
                trechos: [noLivro('O rei e a rainha das fadas', 4, 'capitulo-1-o-rei-e-a-rainha-das-fadas')],
                relacoes: [gente('khaleesi', 'Filha', 'Mãe'), gente('edward-talbot', 'Quem a matou', 'Morta por ele'), grupo('cortes-feericas', 'Povo', 'Antiga rainha')]
            }),
        p('khaleesi', 'Khaleesi', 'A princesa que motivou a guerra', 'Realeza', [GUERRA, REINADO],
            'Filha de Arthur Heith com a rainha das fadas. Recusou o trono aos vinte anos, voltou com um filho e revelou o minério feérico que reergueu Surass.', {
                raca: 'Sangue feérico', oficio: 'Princesa', reino: 'reino/surass', aliases: ['Kha'],
                ficha: [['Idade', '12 anos ao fim da guerra'], ['Família', ['Arthur Heith e a rainha das fadas, pais', 'Arthur II e Mia, filhos', 'Dalila, neta', 'Marceline e Bessemer, bisnetas']], ['Pai dos filhos', 'Disse só que Arthur II era filho de um rei. É mistério em aberto'], ['Destino', 'Onde esteve nos anos sumidos é mistério em aberto']],
                trechos: [noLivro('A recusa', 5, 'capitulo-2-a-recusa-1660-ec'), noLivro('O bebê sem pai', 5, 'capitulo-3-o-bebe-sem-pai-1671-ec')],
                relacoes: [gente('arthur-heith-ii', 'Filho', 'Mãe'), deus('orm', 'Filha', 'Mãe'), deus('desty', 'Neta', 'Avó'), gente('titania', 'Abrigou-a no plano feérico', 'Abrigada com ela'), gente('morgana', 'Abrigou-a no plano feérico', 'Abrigada com ela'), grupo('casa-heith', 'Casa', 'Princesa')]
            }),
        p('arthur-heith-ii', 'Arthur Heith II', 'O rei criado pelo Parlamento', 'Realeza', [REINADO],
            'Filho de Khaleesi, entregue bebê ao Parlamento. Com o minério feérico, fez de Surass uma potência. Foi achado morto ao lado da cama do filho.', {
                raca: 'Sangue feérico', oficio: 'Rei', reino: 'reino/surass', aliases: ['Arthur II'],
                ficha: [['Reinado', 'De 1691 a 1733 EC'], ['Família', ['Khaleesi, mãe', 'Mia, irmã', 'Diana, esposa', 'Ezequiel, filho']], ['Pai', 'Mistério em aberto'], ['Destino', 'Morto em 1733 EC, aos 62 anos. Quem o matou é mistério em aberto']],
                trechos: [noLivro('A coroação e o minério feérico', 5, 'capitulo-4-a-coroacao-e-o-minerio-feerico-1691-ec'), noLivro('O quarto ao amanhecer', 5, 'capitulo-7-o-quarto-ao-amanhecer-1733-ec')],
                relacoes: [gente('diana', 'Esposa', 'Marido'), gente('ezequiel', 'Filho', 'Pai'), deus('orm', 'Irmã', 'Irmão'), grupo('parlamento', 'Quem o criou', 'Criado por ele'), grupo('casa-heith', 'Casa', 'Rei de Surass')]
            }),
        p('diana', 'Diana', 'A plebeia que virou rainha', 'Realeza', [REINADO],
            'Plebeia por quem Arthur II se apaixonou. Casaram em 1702, contra a tradição, e morreram juntos em 1733.', {
                reino: 'reino/surass',
                ficha: [['Origem', 'Plebeia'], ['Família', ['Arthur II, marido', 'Ezequiel, filho']], ['Destino', 'Morta em 1733 EC. Quem a matou é mistério em aberto']],
                trechos: [noLivro('Diana', 5, 'capitulo-5-diana-1702-ec')],
                relacoes: [gente('ezequiel', 'Filho', 'Mãe'), grupo('casa-heith', 'Casa', 'Rainha')]
            }),
        p('ezequiel', 'Ezequiel', 'O rei Ez de Surass', 'Realeza', [REINADO, REDENCAO],
            'Filho de Arthur II e Diana. Encontrou os pais mortos ao lado da cama aos 27 anos. É ele quem envia o grupo da Era da Redenção atrás da profecia.', {
                raca: 'Sangue feérico', oficio: 'Rei', reino: 'reino/surass', aliases: ['Ez'],
                ficha: [['Nascimento', '1706 EC'], ['Família', ['Arthur II e Diana, pais', 'Khaleesi, avó', 'Mia, tia']], ['Dom', 'Consegue ler a profecia, que exige sangue real e feérico']],
                trechos: [linha('Ezequiel (Ez)'), noLivro('O reino que restou', 5, 'capitulo-8-o-reino-que-restou-1735-ec')],
                relacoes: [gente('khaleesi', 'Avó', 'Neto'), deus('orm', 'Tia', 'Sobrinho'), grupo('casa-heith', 'Casa', 'Rei de Surass')]
            })
    ];

    const redencao = [
        p('lorian', 'Lorian', 'O que existe em muitas cópias', 'Protagonista', [REDENCAO, SAGA],
            'Protagonista da Era da Redenção. Ao saltar no Ponto de Fuga passou a existir em vários tempos. Lorian Prime é o que a Saga das Duplicatas encontra.', {
                aliases: ['Lorian Prime'],
                ficha: [['Família', 'Amber, uma das filhas'], ['Obra', 'Os faróis de teletransporte espalhados pelo continente'], ['Destino', 'Seguiu viajando, sem reino, corte ou cargo']],
                trechos: [noLivro('Um continente em reconstrução', 7, 'capitulo-7-um-continente-em-reconstrucao')],
                relacoes: [gente('amber', 'Filha', 'Pai'), gente('lathliss', 'Companheiro de viagem', 'Companheiro de viagem')]
            }),
        p('marceline-abadeer', 'Marceline Abadeer', 'A que foi Deusa do Multiverso', 'Protagonista', [REDENCAO, SAGA],
            'Filha de Desty e Edward, nasceu doente no Ponto de Fuga, dada por morta, e viveu por uma filactéria. Ascendeu a Deusa do Multiverso, que não existe mais, e criou Emma.', {
                aliases: ['Marceline'],
                ficha: [['Família', ['Desty e Edward, pais', 'Bessemer, irmã gêmea', 'Örm e James, avós', 'Khaleesi, bisavó']], ['Origem', 'Nascida no Ponto de Fuga'], ['Obra', ['Emma, o Projeto M01', 'Diário de 1740 EC', 'Manual do Projeto M01']], ['Destino', 'Viva ao fim da Saga. Uma geração depois, está desaparecida']],
                trechos: [noLivro('O parto fora do tempo', 'interludio', 'capitulo-2-o-parto-fora-do-tempo'), noLivro('O Diário', 7, 'capitulo-1-o-diario-1740-ec'), noLivro('O sacrifício', 7, 'capitulo-5-o-sacrificio')],
                relacoes: [deus('desty', 'Mãe', 'Filha'), deus('bessemer', 'Irmã gêmea', 'Irmã gêmea'), deus('orm', 'Avó, a quem chama de vovó', 'Neta'), gente('james', 'Avô', 'Neta'), gente('emma', 'Criação', 'Criadora'), gente('emily', 'Tentou salvar', 'Quem tentou salvá-la'), gente('josh-rosfield', 'Salvou, transformando em cristal', 'Quem o salvou'), item('shinju-da-hydra', 'Replicou a magia', 'Replicou sua magia'), grupo('culto-de-marceline', 'Culto', 'Deusa cultuada')]
            }),
        p('ezio', 'Ezio', 'O rei de Gawic', 'Protagonista', [REDENCAO, SAGA],
            'Protagonista da Era da Redenção. Voltou da campanha espalhando a palavra de Laxus por Gawic, ergueu um templo para ele com a ajuda dos fiéis e só depois virou rei. Adotou Mia quando ela era criança e, já rei, com ela adulta, amaldiçoou James por engravidá-la, num feitiço que apagou da memória dele o próprio ato.', {
                oficio: 'Rei', reino: 'reino/gawic',
                ficha: [['Família', ['O pai, rei de Gawic antes dele', 'Mia, filha adotiva']], ['Coroa', 'Virou rei depois do pai, quando já tinha voltado da campanha da Redenção'], ['Fé', 'Laxus, a quem ergueu um templo em Gawic'], ['Arma', 'A espada de Laxus, que muda de adaga para espada'], ['Não confundir com', 'Ezequiel, o Ez, rei de Surass']],
                trechos: [linha('Ezio'), noLivro('Ezio volta para casa', 6, 'ezio-volta-para-casa'), noLivro('A maldição de Ezio', 7, 'por-que-ele-nao-sabia-a-maldicao-de-ezio')],
                relacoes: [deus('orm', 'Filha adotiva', 'Pai adotivo'), deus('laxus', 'Deu-lhe uma espada; é o deus que ele segue', 'Levou o culto a Gawic e ergueu um templo'), gente('endrick', 'Paladino e aprendiz', 'Rei e mestre'), gente('james', 'Amaldiçoou', 'Quem o amaldiçoou'), grupo('ordem-da-flor-de-lis', 'Convocou com urgência', 'Rei que a convocou')]
            }),
        p('helinoor', 'Helinoor', 'A campeã de Solaris', 'Protagonista', [REDENCAO, SAGA],
            'Paladina criada em Rysengard e portadora original da Chastiefol. Virou lobisomem sem saber e foi curada por Solaris no litoral.', {
                oficio: 'Paladina', reino: 'reino/rysengard',
                ficha: [['Origem', 'Criada em Rysengard'], ['Arma', 'Chastiefol, a lança de Solaris'], ['Maldição', 'Licantropia, curada por Solaris'], ['Depois da campanha', 'Treinou Endrick até a décima configuração da lança']],
                trechos: [noLivro('Chastiefol', 6, 'capitulo-4-chastiefol-sessao-3'), noLivro('O lobisomem no litoral', 6, 'capitulo-15-o-lobisomem-no-litoral-sessao-11')],
                relacoes: [item('chastiefol', 'Lança', 'Portadora original'), deus('solaris', 'Deus que a escolheu e curou', 'Campeã'), gente('endrick', 'Aprendiz', 'Mestra na lança'), grupo('ordem-de-paladinos-de-solaris', 'Recruta para ela', 'Paladina que recruta')]
            }),
        p('lathliss', 'Lathliss', 'O filho da rainha dragoa', 'Protagonista', [REDENCAO],
            'Draconato nascido em Aurora, filho da rainha Dromoka. Terminou a campanha sem corte nem cargo e seguiu viajando com Lorian.', {
                raca: 'Draconato', reino: 'reino/aurora',
                ficha: [['Origem', 'Aurora'], ['Família', ['Dromoka, mãe', 'Elira, tia']], ['Destino', 'Seguiu na estrada com Lorian']],
                trechos: [linha('Lathliss')],
                relacoes: [gente('dromoka', 'Mãe', 'Filho'), gente('elira', 'Tia', 'Sobrinho')]
            }),
        p('garruck', 'Garruck', 'O rei sob a montanha', 'Protagonista', [REDENCAO],
            'Rei do reino anão escondido em Montehara. Contou ao grupo o que sabia das shinjus, recebeu uma visão de Tyriër e firmou aliança.', {
                raca: 'Anão', oficio: 'Rei', reino: 'reino/montehara',
                ficha: [['Sede', 'Doherimm']],
                trechos: [noLivro('O reino sob a montanha', 6, 'capitulo-12-montehara-e-o-reino-sob-a-montanha-sessao-9')],
                relacoes: [deus('tyrier', 'Deu-lhe uma visão', 'Recebeu sua visão'), grupo('anoes-de-montehara', 'Povo', 'Rei')]
            }),
        p('adalind-evans-ii', 'Adalind Evans II', 'A líder da Liga e da Flor de Lis', 'Aliado', [REDENCAO, SAGA],
            'Neta de Adam, foi criada para herdar a Liga das Sombras. Em 1746 lidera também a Ordem da Flor de Lis.', {
                oficio: 'Líder da Liga das Sombras',
                ficha: [['Família', ['Adam, avô', 'Adalind Evans, irmã gêmea do avô']], ['Lidera', ['Liga das Sombras', 'Ordem da Flor de Lis']]],
                trechos: [linha('Adalind Evans II'), noLivro('A neta de Adam', 6, 'capitulo-7-a-neta-de-adam-sessao-5')],
                relacoes: [gente('adam', 'Avô', 'Neta'), gente('adalind-evans', 'Irmã gêmea do avô', 'Neta do irmão gêmeo'), gente('marco', 'Agente de confiança', 'Líder'), gente('maia', 'Amiga', 'Amiga'), grupo('liga-das-sombras', 'Lidera', 'Líder na Era da Redenção'), grupo('ordem-da-flor-de-lis', 'Lidera', 'Líder')]
            }),
        p('adam', 'Adam Evans', 'O gêmeo que seguiu os passos da irmã', 'Aliado', [GUERRA, REINADO],
            'Irmão gêmeo de Adalind Evans. Depois que ela morreu na colina, treinou até liderar a Liga das Sombras e preparou a neta para o posto.', {
                oficio: 'Líder da Liga das Sombras', mencoes: ['Adam Evans', '**Adam**', 'neta de Adam', 'Neta de Adam'],
                ficha: [['Família', ['Adalind Evans, irmã gêmea', 'Evan, irmão mais velho', 'Reiner, filho', 'Adalind Evans II, neta']], ['Destino', 'Viveu até os 84 anos']],
                trechos: [noLivro('A neta de Adam', 6, 'capitulo-7-a-neta-de-adam-sessao-5')],
                relacoes: [grupo('liga-das-sombras', 'Liderou', 'Líder depois da guerra')]
            }),
        p('marco', 'Marco, da Liga das Sombras', 'O infiltrado do orfanato', 'Aliado', [REDENCAO],
            'Um dos melhores agentes de Adalind Evans II. Entrou como órfão em Fowr para investigar o sumiço de crianças e depois seguiu em missão para Gawic.', {
                oficio: 'Agente da Liga das Sombras', reino: 'reino/vaxtz', mencoes: ['Marco, da Liga das Sombras', '**Marco**'],
                ficha: [['Disfarce', 'Órfão vindo de Växtz'], ['Destino', 'Reencontrado a salvo']],
                trechos: [noLivro('Fowr e o sumiço das crianças', 6, 'capitulo-8-fowr-e-o-sumico-das-criancas-sessao-5-e-6')],
                relacoes: [grupo('liga-das-sombras', 'Agente', 'Agente')]
            }),
        p('maia', 'Maia', 'A dona do Bardo Adormecido', 'Coadjuvante', [REDENCAO],
            'Dona da taverna Bardo Adormecido, em Fowr, e amiga de Adalind Evans II. Ajudou o grupo na busca por Marco.', {
                oficio: 'Taverneira', reino: 'reino/vaxtz', ficha: [['Lugar', 'Taverna Bardo Adormecido, em Fowr']]
            }),
        p('holkar', 'Holkar', 'O orc da shinju de rinoceronte', 'Antagonista', [REDENCAO],
            'Escravizava crianças na mina de Koryng e comprou os homens-rato. Invoca a própria armadura com a shinju de rinoceronte.', {
                raca: 'Orc',
                ficha: [['Família', 'Holgar Korgul, irmão gêmeo'], ['Poder', 'Shinju de rinoceronte'], ['Lado', 'Aliado de Edward']],
                trechos: [noLivro('A mina de Koryng', 6, 'capitulo-5-a-mina-de-koryng-sessao-4')],
                relacoes: [gente('holgar-korgul', 'Irmão gêmeo', 'Irmão gêmeo'), gente('edward-talbot', 'Aliado', 'Aliado'), criatura('homens-rato', 'Comprou', 'Quem os comprou')]
            }),
        p('holgar-korgul', 'Holgar Korgul', 'O gêmeo que se opôs ao rei orc', 'Aliado', [REDENCAO],
            'Irmão gêmeo de Holkar, com quem o grupo o confunde na casa de Sauron. É inimigo declarado da tirania de Varok Dranosh.', {
                raca: 'Orc', reino: 'reino/haubergeron', aliases: ['Holgar'],
                ficha: [['Família', 'Holkar, irmão gêmeo'], ['Causa', 'Acabar com o reinado de Varok Dranosh']],
                trechos: [noLivro('O irmão gêmeo', 6, 'capitulo-14-o-irmao-gemeo-sessao-11')],
                relacoes: [gente('varok-dranosh', 'Rei a quem se opõe', 'Opositor'), grupo('cla-korgul', 'Clã', 'Membro mais conhecido')]
            }),
        p('varok-dranosh', 'Varok Dranosh', 'O rei orc de Haubergeron', 'Antagonista', [REDENCAO],
            'Governou Haubergeron pela força, com trabalho de prisioneiros. Foram orcs do grupo dele que levaram as crianças de Koryng.', {
                raca: 'Orc', oficio: 'Rei', reino: 'reino/haubergeron',
                ficha: [['Regra de sucessão', 'Quem toma, tem'], ['Os experimentos', '✦ Sabia deles e lucrava: entregava prisioneiros']],
                trechos: [linha('Varok Dranosh'), noLivro('Haubergeron e a lei do machado', 3, 'capitulo-7-haubergeron-e-a-lei-do-machado-900-ec')]
            }),
        p('sauron', 'Sauron', 'O morador que só se alcança voando', 'Aliado', [REDENCAO],
            'É a quem a carta de Z manda procurar em Montehara. Acompanhou o grupo pelo ar até Olivia chamá-lo de volta a Erebor com urgência.', {
                reino: 'reino/montehara',
                ficha: [['Lugar', 'Uma casa acessível apenas por voo']],
                trechos: [noLivro('A casa de Sauron', 6, 'capitulo-14-o-irmao-gemeo-sessao-11'), noLivro('A travessia aérea', 6, 'capitulo-16-o-diabo-dos-espinhos-sessao-11')],
                relacoes: [gente('zoe-hurt', 'Indicou-o ao grupo', 'Indicou ao grupo'), gente('olivia', 'Chamou-o de volta a Erebor', 'Chamou de volta a Erebor')]
            }),
        p('murcus', 'Murcus', 'A líder do povo do mar', 'Aliado', [REDENCAO],
            'Aliada de Norki. Recebeu o grupo no fundo do mar e entregou a pedra talhada em aquan e um saquinho.', {
                raca: 'Povo do mar', oficio: 'Líder',
                ficha: [['Senha da aliança', '*Ammia Tonaaz*']],
                trechos: [linha('Murcus')],
                relacoes: [criatura('povo-do-mar', 'Lidera', 'Líder')]
            }),
        p('thadeus-foster', 'Thadeus Foster', 'O rei do Festival da Colheita', 'Realeza', [REDENCAO],
            'Rei de Växtz, já velho quando recebeu o grupo durante a semana da colheita.', {
                oficio: 'Rei', reino: 'reino/vaxtz',
                ficha: [['Família', ['Maira, rainha', 'Thadeus Foster II, único herdeiro']]],
                trechos: [linha('Thadeus Foster'), noLivro('O Festival da Colheita', 6, 'capitulo-10-o-festival-da-colheita-sessao-7-e-8')]
            }),
        p('jader', 'Jader', 'O homem-rato que fingiu lealdade', 'Coadjuvante', [REDENCAO],
            'Fingiu estar do lado de Holkar até o fim para proteger a irmã, contando que o grupo o derrotaria. A morte dele libertou Janna.', {
                raca: 'Homem-rato', reino: 'reino/vaxtz',
                ficha: [['Família', 'Janna, irmã mais nova'], ['Destino', 'Morto em Fowr']],
                trechos: [noLivro('Somos experimentos', 6, 'capitulo-9-nao-somos-licantropos-somos-experimentos-sessao-6-e-8')],
                relacoes: [gente('janna', 'Irmã mais nova', 'Irmão'), gente('holkar', 'Fingiu lealdade a ele', 'Fingiu lealdade'), criatura('homens-rato', 'Povo', 'O mais forte deles')]
            }),
        p('janna', 'Janna', 'A última dos homens-rato', 'Coadjuvante', [REDENCAO],
            'Irmã mais nova de Jader e única sobrevivente. Revelou que seu povo não era de licantropos verdadeiros, e sim de experimentos comprados por Holkar.', {
                raca: 'Homem-rato', reino: 'reino/vaxtz',
                ficha: [['Família', 'Jader, irmão']],
                trechos: [noLivro('Somos experimentos', 6, 'capitulo-9-nao-somos-licantropos-somos-experimentos-sessao-6-e-8')],
                relacoes: [criatura('homens-rato', 'Povo', 'Última sobrevivente')]
            }),
        p('shenzi', 'Shenzi', 'O gnoll que caçava shinjus', 'Coadjuvante', [REDENCAO],
            'Pediu ajuda ao grupo para libertar o irmão, preso por Varok Dranosh. Na caverna do urso, voltou-se contra quem o ajudou para ficar com as shinjus.', {
                raca: 'Gnoll', oficio: 'Caçador de tesouros',
                ficha: [['Família', 'Um irmão, prisioneiro em Haubergeron'], ['Pedido final', 'Que dissessem ao irmão que não conseguiu salvá-lo']],
                trechos: [noLivro('Shenzi', 6, 'capitulo-11-shenzi-sessao-8')],
                relacoes: [gente('varok-dranosh', 'Prendeu seu irmão', 'Queria libertar o irmão dele'), gente('banzai', 'Parceiro de saque', 'Parceiro de saque'), item('shinju-do-urso', 'Quis tomar para si', 'Quis tomá-la')]
            }),
        p('banzai', 'Banzai', 'O outro gnoll da caverna', 'Coadjuvante', [REDENCAO],
            'Saqueava cavernas com Shenzi, que o apresentou como irmão e depois negou. Morreu nas armadilhas de dardos da caverna do urso.', {
                raca: 'Gnoll', oficio: 'Caçador de tesouros', ficha: [['Destino', 'Morto na primeira sala da caverna do urso']]
            }),
        p('rubeo', 'Rubeo', 'O dono do Pé do Gigante', 'Coadjuvante', [REDENCAO],
            'Taverneiro de Erebor. Na casa dele, onde sempre há apostas, o grupo jogou Formas e Cores com Timonthe.', {
                oficio: 'Taverneiro', reino: 'reino/montehara',
                ficha: [['Lugar', 'Taverna Pé do Gigante, em Erebor']],
                trechos: [noLivro('Formas e Cores', 6, 'capitulo-13-formas-e-cores-sessao-10')]
            }),
        p('lis', 'Lis', 'A menina que voltou a ouvir por instantes', 'Coadjuvante', [SECULOS, REDENCAO],
            'Filha surda de Carlisle Al-Ghul. O pai a dava por morta em público, mas ela estava viva atrás de uma porta secreta da casa.', {
                reino: 'reino/surass', mencoes: ['**Lis**', 'Lis está viva', 'Lis é surda'],
                ficha: [['Família', ['Carlisle, pai', 'Mãe morta']], ['Condição', 'Surda'], ['Destino', '✦ Deixou Surass com o pai. A língua de mãos dos dois é a que a Liga das Sombras usa']],
                trechos: [noLivro('O assassino de Surass', 6, 'capitulo-18-o-assassino-de-surass-sessao-20')]
            }),
        p('sr-henry', 'Sr. Henry', 'O curandeiro que sumiu', 'Coadjuvante', [SECULOS, REDENCAO],
            'Curandeiro querido em Surass. Desapareceu na época dos assassinatos do porto, e todos acharam que só tinha se mudado. ✦ Foi uma das vítimas.', {
                oficio: 'Curandeiro', reino: 'reino/surass',
                trechos: [noLivro('O assassino de Surass', 6, 'capitulo-18-o-assassino-de-surass-sessao-20')]
            }),
        p('amber', 'Amber', 'Uma das filhas de Lorian', 'Coadjuvante', [REDENCAO],
            'Começou a desaparecer quando o grupo estava no submundo, pouco antes da batalha final contra Edward.', {
                ficha: [['Família', 'Lorian, pai']],
                trechos: [linha('Amber'), noLivro('O submundo', 6, 'capitulo-19-o-submundo-sessao-final-pt-1')]
            }),
        p('dromoka', 'Dromoka', 'A rainha da venda preta', 'Realeza', [REDENCAO],
            'Dragoa branca que assume forma humana. Reina em Aurora junto com a irmã Elira e é mãe de Lathliss.', {
                raca: 'Dragoa branca', oficio: 'Rainha', reino: 'reino/aurora',
                ficha: [['Família', ['Elira, irmã', 'Lathliss, filho']], ['Forma humana', 'Cabelo branco prateado curto e venda preta sobre os olhos azul-claros']],
                trechos: [linha('Dromoka')],
                relacoes: [gente('elira', 'Irmã e co-regente', 'Irmã e co-regente')]
            }),
        p('elira', 'Elira', 'A rainha vestida para o combate', 'Realeza', [REDENCAO],
            'Dragoa branca que assume forma humana. Reina em Aurora junto com a irmã Dromoka e aparece atacando na batalha final contra Edward.', {
                raca: 'Dragoa branca', oficio: 'Rainha', reino: 'reino/aurora',
                ficha: [['Família', ['Dromoka, irmã', 'Lathliss, sobrinho']], ['Forma humana', 'Cabelo branco prateado até os ombros, faixa preta na cabeça e roupa gasta de combate']],
                trechos: [linha('Elira')]
            })
    ];

    const duplicatas = [
        p('emma', 'Emma', 'O Projeto M01', 'Protagonista', [SAGA],
            'Constructo criado por Marceline ao tentar salvar Emily. Tem vida e consciência próprias, aptidão druídica e o cristal de Josh no peito.', {
                raca: 'Constructo', aliases: ['M01', 'Projeto M01'],
                ficha: [['Criação', '12 de outubro de 1740 EC'], ['Altura e peso', '1,75 m e 70 kg'], ['Fonte de energia', 'Núcleo Arcano com a filactéria do coração de Marceline'], ['Destino', 'Anda com os amigos de Emily']],
                trechos: [linha('Emma (M01)'), noLivro('Projeto M01', 7, 'capitulo-4-projeto-m01'), noLivro('A voz no cristal', 7, 'capitulo-10-emma-e-a-voz-no-cristal'), noLivro('O manual', 8, 'capitulo-2-guia-do-usuario-manual-do-projeto-m01-emma')],
                relacoes: [gente('emily', 'Origem da sua energia vital', 'Criada a partir dela'), gente('josh-rosfield', 'Cristal em seu peito', 'Quem o carrega'), gente('james', 'Amigo', 'Amiga'), grupo('ordem-da-flor-de-lis', 'Acolhida', 'Acolhida pela Ordem')]
            }),
        p('endrick', 'Endrick', 'O paladino da Fusão Espiritual', 'Protagonista', [SAGA],
            'Paladino que jurou proteger e honrar Ezio. Treinado por Helinoor, destravou a décima configuração da Chastiefol.', {
                oficio: 'Paladino',
                ficha: [['Arma', 'Chastiefol, a lança de Solaris'], ['Juramento', 'Proteger e honrar Ezio']],
                trechos: [noLivro('A décima configuração', 7, 'capitulo-8-endrick-e-a-decima-configuracao')],
                relacoes: [item('chastiefol', 'Lança', 'Portador na Saga das Duplicatas')]
            }),
        p('james', 'James', 'O bardo que não sabia que era pai', 'Protagonista', [SAGA],
            'Tocava para Ezio de vez em quando e assim conheceu Mia. A maldição de Ezio o fez esquecer a relação e a filha, Dalila, que é Desty antes de ascender.', {
                oficio: 'Bardo',
                ficha: [['Família', ['Dalila, filha com Mia', 'Marceline e Bessemer, netas']], ['Maldição', 'Ser teleportado de lugar em lugar e esquecer que amou e teve uma filha']],
                trechos: [linha('James'), noLivro('James, Desty e Dalila', 7, 'capitulo-9-james-desty-e-dalila')],
                relacoes: [deus('orm', 'Amada, quando era Mia', 'Amado, quando ela era Mia'), deus('desty', 'Filha', 'Pai'), deus('bessemer', 'Neta', 'Avô'), grupo('ordem-da-flor-de-lis', 'Acolhido', 'Acolhido pela Ordem')]
            }),
        p('khrogan', 'Khrogan', 'O bárbaro taverneiro', 'Protagonista', [SAGA],
            'Provocou um caos ao tentar controlar a nova arma e se recolheu à própria taverna, em Lasthope, onde ouviu falar do homem que vencia todos os torneios.', {
                oficio: 'Bárbaro', reino: 'reino/lasthope',
                ficha: [['Lugar', 'Taverna em Lasthope']],
                trechos: [noLivro('Khrogan em Lasthope', 7, 'capitulo-11-khrogan-em-lasthope')]
            }),
        p('alain', 'Alain', 'O ladino que terminou rei', 'Protagonista', [SAGA],
            'Ladino e bardo, um dos seis protagonistas da Saga das Duplicatas. Quando o Multiverso deixa de existir, Alain é rei.', {
                oficio: 'Ladino e bardo',
                ficha: [['Destino', 'Rei, ao fim da Saga']],
                trechos: [noLivro('A Realidade Única', 7, 'capitulo-16-epilogo-a-realidade-unica')]
            }),
        p('rudy', 'Rudy', 'O sexto da Saga', 'Protagonista', [SAGA],
            'Completa o grupo de seis protagonistas da Saga das Duplicatas, ao lado de Emma, Endrick, James, Khrogan e Alain.', {
                trechos: [linha('Rudy')]
            }),
        p('josh-rosfield', 'Josh Rosfield', 'O mago que virou cristal', 'Aliado', [SAGA],
            'Segundo filho do rei de Rosalith, viu a cidade cair e partiu atrás de respostas. Marceline o salvou transformando-o no cristal do peito de Emma.', {
                oficio: 'Mago', reino: 'reino/montehara', aliases: ['Josh'],
                ficha: [['Origem', 'Rosalith, cidade de Montehara no passado'], ['Família', ['Elwin, pai', 'Clive, irmão mais velho']], ['Destino', 'Vive como cristal e aprende a se materializar como espectro']],
                trechos: [linha('Josh Rosfield'), noLivro('A biografia no acervo', 8, 'capitulo-4-josh-rosfield')],
                relacoes: [gente('elwin-rosfield', 'Pai', 'Filho'), gente('clive-rosfield', 'Irmão mais velho', 'Irmão mais novo')]
            }),
        p('clive-rosfield', 'Clive Rosfield', 'O herdeiro que derrubou Rosalith', 'Antagonista', [],
            'Irmão mais velho de Josh e favorito do povo. O ataque mágico que derrubou a cidade e matou o rei foi obra dele, atrás de poder.', {
                reino: 'reino/montehara',
                ficha: [['Família', ['Elwin, pai', 'Josh, irmão']], ['Destino', 'Desapareceu depois do ataque'], ['O que Josh acreditou', 'Que o irmão tinha morrido entre chamas e destroços']],
                trechos: [noLivro('Quem derrubou Rosalith', 8, 'capitulo-4-josh-rosfield')],
                relacoes: [gente('elwin-rosfield', 'Pai', 'Filho')]
            }),
        p('elwin-rosfield', 'Elwin Rosfield', 'O último rei de Rosalith', 'Realeza', [],
            'Pai de Josh e de Clive, lembrado pelo governo justo. Morreu lutando no ataque mágico que derrubou Rosalith.', {
                oficio: 'Rei', reino: 'reino/montehara',
                ficha: [['Família', ['Clive, primeiro filho', 'Josh, segundo filho']], ['Destino', 'Morto na queda de Rosalith']],
                trechos: [noLivro('A história de Rosalith', 8, 'capitulo-4-josh-rosfield')]
            }),
        p('emily', 'Emily', 'A elfa da maldição sem cura', 'Coadjuvante', [SAGA],
            'Druida condenada a uma eternidade de sofrimento. Marceline se aproximou dela junto a uma árvore e tentou salvá-la; do ritual nasceu Emma.', {
                raca: 'Elfa', oficio: 'Druida',
                ficha: [['Maldição', 'Uma eternidade de sofrimento'], ['Legado', 'A energia vital que deu origem a Emma']],
                trechos: [linha('Emily'), noLivro('A árvore e a decisão', 7, 'capitulo-2-a-arvore-e-a-decisao')],
                relacoes: [deus('orm', 'Interveio no seu ritual', 'Alma do ritual que tentou impedir')]
            }),
        p('kael', 'Kael', 'O arqueiro perdido no milharal', 'Coadjuvante', [SAGA],
            'Sumiu em Hollowfield ao investigar barulhos à noite. O grupo o encontrou ferido, preso por cipós, perto do Espantalho da Colheita.', {
                oficio: 'Arqueiro',
                ficha: [['Destino', '✦ Sobreviveu, voltou ao norte e passou a dormir com a luz acesa']],
                trechos: [noLivro('Ecos no Milharal', 7, 'capitulo-14-ecos-no-milharal')]
            })
    ];

    const antigos = [
        p('sebastian', 'Sebastian', 'O imortal de Moon Island', 'Coadjuvante', [ANTES],
            'Viajante, noivo de Kaila. Comeu em segredo a Maçã da Imortalidade com Ananya e foi preso em Moon Island, sem poder morrer nem sair.', {
                oficio: 'Viajante',
                ficha: [['Nascimento', '950 anos antes da Era Comum'], ['Condição', 'Imortal'], ['Destino', 'Se ainda está em Moon Island é mistério em aberto']],
                trechos: [noLivro('Sebastian, Kaila e Ananya', 2, 'capitulo-2-sebastian-kaila-e-ananya-950-ec'), noLivro('A traição descoberta', 2, 'capitulo-4-a-traicao-descoberta-913-ec')],
                relacoes: [gente('kaila', 'Noiva, que o aprisionou', 'Noivo, que a traiu'), gente('ananya', 'Amor secreto', 'Amor secreto'), grupo('viajantes')]
            }),
        p('kaila', 'Kaila', 'A bruxa que inventou a imortalidade', 'Coadjuvante', [ANTES],
            'Criou o feitiço da imortalidade. Traída por Sebastian e Ananya, prendeu um numa ilha e a outra num cristal, e daí nasceram as duplicatas.', {
                oficio: 'Bruxa',
                ficha: [['Nascimento', '950 anos antes da Era Comum'], ['Obra', 'O feitiço da imortalidade'], ['Morte', '✦ −913 EC, logo depois de prender os dois']],
                trechos: [noLivro('A Maçã e o Feitiço', 2, 'capitulo-3-a-maca-e-o-feitico-da-imortalidade-915-ec'), noLivro('A traição descoberta', 2, 'capitulo-4-a-traicao-descoberta-913-ec')],
                relacoes: [gente('ananya', 'Petrificou e aprisionou', 'Quem a petrificou'), grupo('viajantes', 'Conta como Viajante', 'Integrante, apesar da formação de bruxa')]
            }),
        p('ananya', 'Ananya', 'A essência presa no Cristal Vermelho', 'Coadjuvante', [ANTES],
            'Bruxa da magia animal que comeu a Maçã da Imortalidade com Sebastian. Kaila a petrificou e guardou a essência dela no Cristal Vermelho.', {
                oficio: 'Bruxa da magia animal',
                ficha: [['Nascimento', '950 anos antes da Era Comum'], ['Condição', 'Imortal'], ['Destino', 'Presa no Cristal Vermelho']],
                trechos: [noLivro('A traição descoberta', 2, 'capitulo-4-a-traicao-descoberta-913-ec'), noLivro('O sofrimento como âncora', 2, 'capitulo-6-o-sofrimento-como-ancora-870-ec')],
                relacoes: [item('cristal-vermelho', 'Prisão', 'Essência presa nele'), grupo('bruxos')]
            }),
        p('carlisle-al-ghul', 'Carlisle Al-Ghul', 'O assassino do porto que fundou a Liga das Sombras', 'Antagonista', [SECULOS, REDENCAO],
            'Em Surass, matava por um trato com uma criatura: cada vida dava à filha surda um pouco de audição. Já velho, fundou uma irmandade de ladrões definida pelo sigilo. Os heróis da Redenção o encontraram numa viagem no tempo.', {
                reino: 'reino/surass', aliases: ['Carlisle', 'Carlisle de Surass'],
                ficha: [['Família', ['Lis, filha', 'Esposa morta']], ['Marca', 'Uma runa triangular nas vítimas'], ['O trato', '✦ Desfeito por volta de 1070 EC. Pai e filha deixaram Surass'], ['Fundação da Liga', 'Por volta de 1100 EC'], ['Lema', '"Nunca seja desonesto, mas saiba guardar seus segredos"']],
                trechos: [linha('Carlisle'), noLivro('O assassino de Surass', 6, 'capitulo-18-o-assassino-de-surass-sessao-20'), noLivro('A Liga das Sombras', 3, 'capitulo-9-carlisle-al-ghul-e-a-liga-das-sombras-1100-ec')],
                relacoes: [gente('lis', 'Filha', 'Pai'), grupo('liga-das-sombras', 'Fundou', 'Fundador')]
            }),
        p('titania', 'Titânia', 'Senhora do plano feérico', 'Aliado', [SECULOS, GUERRA],
            'Aparece nos registros desde os primeiros pactos entre fadas e mortais. Durante a guerra, Khaleesi ficou a salvo ao lado dela e de Morgana.', {
                ficha: [['Lugar', 'O plano feérico']],
                trechos: [noLivro('As cortes feéricas', 3, 'capitulo-12-as-cortes-feericas-e-os-primeiros-pactos-1400-ec')],
                relacoes: [grupo('cortes-feericas', 'Corte', 'Nome dos primeiros registros')]
            }),
        p('morgana', 'Morgana', 'Guardiã no plano feérico', 'Aliado', [SECULOS, GUERRA],
            'Surge com Titânia nos primeiros pactos entre fadas e mortais. As duas abrigaram Khaleesi onde Edward não conseguia alcançá-la.', {
                ficha: [['Lugar', 'O plano feérico']],
                trechos: [noLivro('A guerra fria com Eilimoor', 4, 'capitulo-5-a-guerra-fria-com-eilimoor')],
                relacoes: [grupo('cortes-feericas', 'Corte', 'Nome dos primeiros registros')]
            })
    ];

    Aedros.registrar('personagem', [...guerraEsquecida, ...casaHeith, ...redencao, ...duplicatas, ...antigos]);
})();
