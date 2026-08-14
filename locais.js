// Os 26 reinos de Aedros, dados dos cards e dos modais da página de Locais.
// Convenção: ✦ marca informação criada para preencher o mundo; o resto vem do material de mesa.

const REINOS = [
/* ---------------- EIXO DO MINÉRIO ---------------- */
{
    nome: 'Ambare', eixo: 'Minério', deuses: 'Bessemer, Rowan, Örm',
    resumo: 'Fundição do continente: recebe minério bruto e devolve peça pronta.',
    governo: '✦ Conselho das Sete Fornalhas, as famílias que mantêm as grandes fundições. Preside quem tiver a fornalha mais antiga ainda acesa, não a mais rica.',
    economia: 'Não extrai quase nada: compra minério de Rysengard e de Haubergeon e vende barra, lingote e peça acabada para meio continente. O reino mais rico e o menos armado do eixo.',
    povo: '✦ Gente de contrato e de prazo. Um ambarense fecha negócio com a mão suja de fuligem e considera ofensa lavá-la antes.',
    lugares: [
        { nome: 'A Fornalha Comum', tipo: 'Templo de Bessemer', desc: 'Acesa dia e noite desde a fundação. Apagá-la é o pior agouro que um ambarense conhece, e o único crime que o Conselho pune com exílio. ✦' },
        { nome: 'Pátio das Barras', tipo: 'Mercado', desc: 'Onde o metal é pesado e selado. O selo de Ambare vale como garantia em qualquer porto. ✦' }
    ],
    ganchos: [
        'Um lote de barras seladas chegou a Agnath com o miolo oco. O selo é verdadeiro. ✦',
        'A Fornalha Comum apagou por três batidas de coração numa noite sem vento, e ninguém quer falar sobre isso. ✦'
    ]
},
{
    nome: 'Von Born', eixo: 'Minério', deuses: 'Bessemer, Rowan, Örm',
    resumo: 'O reino das famílias de ferreiros, arma os dois lados de qualquer guerra.',
    governo: '✦ As casas ferreiras, por antiguidade de bigorna. Uma casa Von Born decai quando não tem quem toque o martelo, e o nome passa a quem assumir a forja.',
    economia: 'Armas e armaduras. Vende para quem pagar, inclusive para os dois lados de um mesmo conflito, o que lhe rendeu a fama de não ter lado nenhum.',
    povo: '✦ O ofício se herda com o sobrenome. Criança de Von Born aprende a temperar antes de aprender a ler.',
    lugares: [
        { nome: 'Rua das Bigornas', tipo: 'Distrito', desc: 'Trinta e uma forjas em fila, uma por casa viva. As apagadas ficam de porta aberta como memorial. ✦' },
        { nome: 'A Prova', tipo: 'Costume', desc: 'Para herdar o nome, o candidato forja uma lâmina e a quebra na frente de todos: quem não sabe destruir o próprio trabalho não deveria fazê-lo. ✦' }
    ],
    ganchos: [
        'Uma casa extinta há duas gerações voltou a ter fumaça saindo da chaminé. ✦',
        'Encomenda paga em dobro para não perguntar de que lado da fronteira as armas vão parar. ✦'
    ]
},
{
    nome: 'Haubergeon', eixo: 'Minério', deuses: 'Bessemer, Rowan, Örm',
    resumo: 'Reino orc nascido por volta de 900 EC. Sucessão de uma linha só: quem toma, tem.',
    governo: 'Rei **Varok Dranosh** na Era da Redenção. A regra de sucessão é a força, e por desenho o reino é uma máquina de produzir tiranos. **Holgar Korgul** fazia oposição declarada.',
    economia: 'Minério e forja, com trabalho forçado de prisioneiros, foi por um deles, irmão do gnoll **Shenzi**, que a party se envolveu com o reino.',
    povo: 'Clãs orcs que pararam de matar por veios de minério e passaram a matar por quem manda em todos eles.',
    lugares: [
        { nome: 'A Pedra do Machado', tipo: 'Marco', desc: 'Onde o vencedor do primeiro conflito por veios foi coroado. Cada rei novo crava sua arma nela; a pedra está cheia. ✦' },
        { nome: 'Poços de trabalho', tipo: 'Minas', desc: 'Escavações mantidas com prisioneiros. É o ponto onde a política de Haubergeon vira problema dos vizinhos. ✦' }
    ],
    ganchos: [
        'A linhagem de Varok não tem herdeiro declarado, e três capitães já contam os próprios dias. ✦',
        'Um comprador de Ambare quer minério mais barato e não quer saber de onde vem. ✦'
    ]
},
{
    nome: 'Rysengard', eixo: 'Minério', deuses: 'Bessemer, Rowan, Örm',
    resumo: 'O reino mais alto e mais frio do eixo: extrai e manda para fora.',
    governo: '✦ Mestres de galeria, um por veio aberto. Decisão de reino se toma dentro da mina, nunca na superfície.',
    economia: 'Extração pura. Quase nada se transforma ali, o que sai de Rysengard chega bruto em Ambare e volta como ferramenta.',
    povo: '✦ Cavar é entrar no território de Örm. Cada galeria nova é aberta com rito de passagem, e ninguém desce sem dizer em voz alta o nome de um morto.',
    lugares: [
        { nome: 'A Galeria Selada', tipo: 'Mina', desc: 'Fechada com pedra e cera há oito gerações. O registro de por quê se perdeu; o costume de não abrir, não. ✦' },
        { nome: 'Casa das Lamparinas', tipo: 'Templo de Örm', desc: 'Uma lamparina por mineiro que não voltou. Apagam-se todas uma vez por ano, e reacendem-se uma a uma. ✦' }
    ],
    ganchos: [
        'Batidas ritmadas atrás da parede da Galeria Selada, na mesma cadência do martelo de rito. ✦',
        'Um veio novo aponta na direção da Garganta do Diabo, longe demais para ser coincidência. ✦'
    ]
},

/* ---------------- EIXO DA AGRICULTURA ---------------- */
{
    nome: 'Ager', eixo: 'Agricultura', deuses: 'Tyriër, Solaris, Serenity, Wisz',
    resumo: 'O celeiro do continente: campo aberto, sem muro e sem exército.',
    governo: '✦ Assembleia de safra: quem planta vota, na proporção do que entrega ao silo comum.',
    economia: 'A maior produção de grão de Aedros. Sobrevive por ser útil a todos e ameaça a ninguém, em toda guerra registrada, os dois lados garantiram a colheita de Ager.',
    povo: '✦ Cultua Solaris e Tyriër no mesmo altar, ao ar livre, na tradição druídica. Casa com porta trancada é vista com estranheza.',
    lugares: [
        { nome: 'Silo Comum', tipo: 'Instituição', desc: 'Guarda a reserva do reino e mede o voto de cada família. Quem mexe no silo mexe na política. ✦' },
        { nome: 'O Altar sem Teto', tipo: 'Templo', desc: 'Duas pedras, uma voltada ao nascente e outra à sombra: Solaris e Tyriër dividem o mesmo chão. ✦' }
    ],
    ganchos: [
        'A reserva do silo está menor do que os registros dizem, e os registros estão perfeitos. ✦',
        'Um reino vizinho ofereceu guarnição "para proteger a colheita". Ager nunca teve tropa dentro de casa. ✦'
    ]
},
{
    nome: 'Venturielli', eixo: 'Agricultura', deuses: 'Tyriër, Solaris, Serenity, Wisz',
    resumo: 'Vinhedo e festa; abastece as tavernas de Surass e de Last Hope.',
    governo: '✦ As famílias de vinhedo, que se resolvem em jantar e não em conselho. A maior mesa manda.',
    economia: 'Vinho comum em jarra e vinho fino em garrafa. Boa parte do que se bebe no continente sai daqui, inclusive o **Vinho de Mago**, feito de uvas cujos pés foram tocados por magia.',
    povo: '✦ Aqui a agricultura virou celebração: a colheita é festejada com o mesmo peso com que Ager a contabiliza. Reino de Pahrs tanto quanto de Tyriër.',
    lugares: [
        { nome: 'Adega da Encosta', tipo: 'Comércio', desc: 'Vinho comum (jarra) 2 pp · vinho fino (garrafa) 10 po · Vinho de Mago 5 po, para quem sabe o que perde ao bebê-lo.' },
        { nome: 'Pés Tocados', tipo: 'Vinhedo', desc: 'A parcela de videiras afetada por magia, boa ou má, dizem os viticultores, o vinho não distingue. ✦' }
    ],
    ganchos: [
        'Uma safra inteira dos Pés Tocados amadureceu fora de época, na mesma noite. ✦',
        'Um comprador de Last Hope quer a produção de três anos adiantada, e paga em faróis. ✦'
    ]
},
{
    nome: 'Montehara', eixo: 'Agricultura', deuses: 'Tyriër, Solaris, Serenity, Wisz',
    resumo: 'A cadeia dos cristais: sete vilas de montanha, o reino anão por dentro.',
    governo: 'Cada vila tem corte própria, por isso são chamadas de "reinos de Montehara". Sob a montanha, o reino anão escondido, cujo rei na Era da Redenção é **Garruck**.',
    economia: 'Agricultura de terraço nas encostas, forja e pedra por dentro. E os **cristais**: em 0 EC o Vermelho cresceu sob a montanha, e com ele o Roxo (mente), o Azul (necromancia), o Cinza (água) e o Preto (vida).',
    povo: 'Atravessa-se Montehara escalando ou pelos caminhos entre as montanhas. A primeira regra da era antiga vale até hoje: cristal não se explora, cristal se negocia.',
    lugares: [
        { nome: 'Matterhorn · Denali · Eiger · Elbrus · Mönch · Kailash', tipo: 'Vilas', desc: 'Uma por montanha, com casas nas encostas e nos sopés.' },
        { nome: 'Erebor', tipo: 'Vila', desc: 'A das tavernas: onde Timonthe entrou no grupo, onde Holgar Korgul se apoiava e para onde Sauron mandou a mensagem urgente. Foi lá que corriam as notícias dos ataques de lobos, e que Helinoor virou lobisomem sem saber.' },
        { nome: 'Doherimm', tipo: 'Cidade anã', desc: 'Fundada por volta de 300 EC, primeira das forjas. O culto a Bessemer nasceu ali no formato que sobreviveu: uma bigorna, uma chama que não se deixa apagar, e a recusa de forjar arma antes de ferramenta.' },
        { nome: 'Rosalith', tipo: 'Cidade perdida', desc: 'Existiu no passado. O rei, pai de Josh Rosfield, morreu no ataque mágico que a derrubou, e o irmão de Josh desapareceu. Não está no presente.' }
    ],
    ganchos: [
        'A entrada de 1738 rendeu a visão de Tyriër a Garruck e a aliança com os anões, e novas shinjus.',
        'Quem cavou fundo demais nunca voltou; alguém em Mönch anda cavando fundo demais. ✦'
    ]
},
{
    nome: 'Eilimoor', eixo: 'Agricultura', deuses: 'Tyriër, Solaris, Serenity, Wisz',
    resumo: 'O espelho de Surass: cresceu medindo-se com ela por gerações.',
    governo: '✦ Corte antiga e protocolar, que sobreviveu à guerra sem nunca admitir o próprio papel nela.',
    economia: 'Terra farta e exército caro. Foi o lado de **Edward** na Guerra Esquecida, e pagou por isso com um século de isolamento comercial.',
    povo: 'Em 1650 a paz vigiada acabou. A batalha final de 1652 aconteceu numa colina entre Surass e Eilimoor, e depois do feitiço de Merlin, quase ninguém em Eilimoor lembra por quê.',
    lugares: [
        { nome: 'A Colina', tipo: 'Campo de batalha', desc: 'Entre Surass e Eilimoor, ao pôr do sol de 1652. Onde caíram Arthur, a rainha, Adalind Evans, Melinda, Ishtar e Merlin.' },
        { nome: 'Salão das Atas Vazias', tipo: 'Arquivo', desc: 'Os registros da corte para os anos de 1650 a 1652 existem, estão datados e assinados, e não dizem nada. ✦' }
    ],
    ganchos: [
        'Alguém está pagando caro por qualquer documento anterior ao feitiço de Merlin. ✦',
        'Uma família de Eilimoor lembra da guerra e não deveria. ✦'
    ]
},
{
    nome: 'Gawic', eixo: 'Agricultura', deuses: 'Tyriër, Solaris, Serenity, Wisz',
    resumo: 'Reino agrícola que virou reino de comércio. É o reino de Ezio.',
    governo: 'Rei **Ezio**, protagonista da Era da Redenção, o mesmo que treinou **Endrick** e adotou **Mia**. Não confundir com **Ezequiel (Ez)**, rei de Surass.',
    economia: 'Escoa o que os vizinhos plantam: praças de negócio, armazéns e crédito. Quem quer vender grão longe passa por Gawic.',
    povo: '✦ Gente de intermediação, que se orgulha de nunca ter precisado de exército para influenciar os vizinhos.',
    lugares: [
        { nome: 'Casa de Ezio', tipo: 'Corte', desc: 'De onde saiu a convocação urgente que reuniu a Ordem da Flor de Lis, a primeira que ele classificou assim.' },
        { nome: 'Praça dos Armazéns', tipo: 'Mercado', desc: 'Grão de Ager, vinho de Venturielli, carne de Lantbruk e pesos de Zigwa se encontram aqui antes de seguir viagem. ✦' }
    ],
    ganchos: [
        'Mia cresceu longe do trono e não sabe metade do que Khaleesi sabe.',
        'Um armazém foi pago com moeda que não existe em nenhum reino. ✦'
    ]
},
{
    nome: 'Växtz', eixo: 'Agricultura', deuses: 'Tyriër, Solaris, Serenity, Wisz',
    resumo: 'O reino do Festival da Colheita. Rei: Thadeus Foster.',
    governo: 'Rei **Thadeus Foster**. Terra de Solaris e de Wisz: a festa tem data marcada no calendário, e o calendário é lei.',
    economia: 'Colheita e o que gira em torno dela, feira, hospedagem e o comércio alimentício das vilas.',
    povo: 'O Festival da Colheita é o evento do reino, e a party passou por ele durante a Era da Redenção. O primeiro feixe de trigo é oferecido a Solaris.',
    lugares: [
        { nome: 'Fowr', tipo: 'Vila', desc: 'A maior vila do reino, desenvolvida comercial e economicamente. É a vila do sumiço das crianças: o orfanato de fachada, a base subterrânea dos homens-rato, o infiltrado Marco da Liga das Sombras. Foi ali que Jader morreu e que Janna disse a frase que reabriu a lore.' },
        { nome: 'Fyzer', tipo: 'Vila', desc: 'Vila agrícola cuja principal renda, apesar disso, é o comércio alimentício.' },
        { nome: 'Campo do Festival', tipo: 'Evento', desc: 'Montado e desmontado todo ano no mesmo lugar; o chão nunca chega a virar cidade. ✦' }
    ],
    ganchos: [
        '"Não somos verdadeiros licantropos, somos experimentos", e ninguém sabe de quem Holkar os comprou.',
        'A data do Festival foi mudada uma única vez em toda a história do reino, e o motivo sumiu do calendário. ✦'
    ]
},
{
    nome: 'Lantbruk', eixo: 'Agricultura', deuses: 'Tyriër, Solaris, Serenity, Wisz',
    resumo: 'Agricultura de frio: raiz, pasto, carne e couro.',
    governo: '✦ Pactos entre criadores, renovados a cada inverno. Contrato quebrado em Lantbruk é caso de reino.',
    economia: 'Onde o grão não pega, cria-se. Manda carne e couro para o eixo do minério e recebe ferramenta de volta.',
    povo: '✦ Gente de poucas palavras e contratos longos: a negociação começa com o inverno e termina com ele.',
    lugares: [
        { nome: 'A Pedra dos Pactos', tipo: 'Marco', desc: 'Onde os acordos do inverno são ditos em voz alta diante de testemunhas. Nada é escrito; nada precisa. ✦' },
        { nome: 'Curtumes do Vale', tipo: 'Ofício', desc: 'O couro de Lantbruk veste metade dos guias de Chammonix. ✦' }
    ],
    ganchos: [
        'Um pacto foi quebrado pela primeira vez em memória viva, e ninguém sabe qual é a punição. ✦',
        'O gado começou a ser encontrado sem marca de dente nem de lâmina. ✦'
    ]
},
{
    nome: 'Zigwa', eixo: 'Agricultura', deuses: 'Tyriër, Solaris, Serenity, Wisz',
    resumo: 'Pesos, medidas e registros de safra: a régua do continente.',
    governo: '✦ Colégio de escribas, que responde ao maior templo de Wisz fora de Last Hope.',
    economia: 'Vive da confiança alheia: é em Zigwa que se guardam os pesos e as medidas que o resto do continente aceita usar, e os registros de safra de meia dúzia de reinos.',
    povo: '✦ Um zigwano não discute preço, discute unidade. Falsificar medida é crime maior que roubo.',
    lugares: [
        { nome: 'Sala dos Padrões', tipo: 'Arquivo', desc: 'Os pesos-mestres, em bronze selado. Cópias circulam pelo continente; os originais não saem da sala. ✦' },
        { nome: 'Escola de Escribas', tipo: 'Instituição', desc: 'Forma os registradores que trabalham nos armazéns de Gawic e nos portos de Surass. ✦' }
    ],
    ganchos: [
        'Um peso-mestre está 3 gramas mais leve, e todos os contratos do ano dependem dele. ✦',
        'Alasther consultou os arquivos de Zigwa antes de organizar os registros das shinjus na biblioteca de Surass. ✦'
    ]
},

/* ---------------- EIXO PORTUÁRIO ---------------- */
{
    nome: 'Surass', eixo: 'Portuário', deuses: 'Kyrion, Elrond, Pahrs',
    resumo: 'O porto que virou potência: casa Heith, Parlamento e o minério feérico.',
    governo: 'Rei **Ezequiel (Ez)** na Era da Redenção, filho de Arthur II e Diana. O **Parlamento**, criado em 1652 para administrar o reino, tornou-se permanente e criou Arthur II.',
    economia: 'Cresceu por volta de 700 EC de um ancoradouro favorecido por Kyrion. Depois da guerra a economia despencou; com o **minério do plano feérico** revelado por Khaleesi, voltou a ser potência exportadora.',
    povo: 'Foi de Surass o rei **Arthur Heith**, pai de **Khaleesi** com a rainha das fadas, o segredo que causou a Guerra Esquecida. Depois do feitiço de Merlin, o reino reconstruiu a própria história sem saber o que tinha perdido.',
    lugares: [
        { nome: 'Praça central', tipo: 'Coração da capital', desc: 'Fonte no meio, árvores por todo lado e gente o dia inteiro, boa parte da economia do reino se concentra nela.' },
        { nome: 'Banco da Praça', tipo: 'Serviço', desc: 'Um velho senhor à mesa, com pergaminho e pena. Abrir conta custa 10 po (ou o lucro inicial da poupança, se acima de 7 po); 10% de juros a cada 7 dias, e sacar antes zera a contagem.' },
        { nome: 'Taverna Espadas e Javalis', tipo: 'Taverna', desc: 'Dono: **Timonthe**, um dos onze da Guerra Esquecida, 1,80 m, barriga de cerveja e bigode de encanador. Norki costuma estar lá. Cerveja artesanal 3 pp · javali (serve 7) 10 po · peixe (serve 4) 4 po, além da carta longa de bebidas.' },
        { nome: 'Biblioteca', tipo: 'Instituição', desc: 'Administrada por um senhor de samue. Mapa do reino (1 h), livros sobre o reino (2 h), economia pré-guerra (4 h), ligações entre reinos (6 h), economia pós-guerra (6 h), a guerra (8 h, 10 h para conhecer os guerreiros), outros planos (10 h + Percepção) e as shinjus de Balthazar.' },
        { nome: 'Eremita Artesão', tipo: 'Forja', desc: 'Senhora morena, forte, cabelo castanho curto e uma runa no rosto que ninguém identificou. Armaduras leves e médias, escudos e armas simples, inclusive a Espada de absorção (1.800 po).' },
        { nome: 'Mercado', tipo: 'Comércio', desc: 'Atrás da praça: material de construção, tavernas, mercadores e a lista completa de equipamento de aventura, munição, poções e pedras mágicas.' },
        { nome: "Q'Zarafet", tipo: 'Loja de guerreiros', desc: 'Armadura de bronze +1 de escudo (50 po), Espada de absorção (100 po, 1/3 do dano aplicado), Ampulheta de Chronos (200 po), bota de couro +1 iniciativa (10 po), flechas de prata +1 de dano (5 pb).' },
        { nome: 'Yılan Nặng', tipo: 'Loja de poções', desc: 'Sangue de Yuan-Ti (10 pp), slime (2 pb), veneno de cobra (5 pb), sangue de unicórnio retirado com consentimento (15 pp), pó de fada (10 pp), espinhos de Grell (5 pb), sangue de morcego (3 pb).' },
        { nome: 'Koryng', tipo: 'Vila mineira', desc: 'Onde a party encontrou orcs escravizando crianças e as cartas de "Z", e onde fica uma das entradas para a sede da Ordem da Flor de Lis.' }
    ],
    ganchos: [
        'Quem matou Arthur II e Diana continua sem resposta.',
        'As cartas de "Z" nunca foram atribuídas a ninguém.'
    ]
},
{
    nome: 'Potámis', eixo: 'Portuário', deuses: 'Kyrion, Elrond, Pahrs',
    resumo: 'Porto de rio: é por ele que a carga do litoral sobe para o interior.',
    governo: '✦ Guilda dos barqueiros, que arrenda o direito de pedágio ano a ano.',
    economia: 'Barcaça, pedágio e o conhecimento dos bancos de areia, que os pilotos de Potámis guardam como herança de família.',
    povo: '✦ Diz-se que um piloto de Potámis reconhece o trecho de rio pelo som da água no casco, de olhos fechados.',
    lugares: [
        { nome: 'Escada de Águas', tipo: 'Obra', desc: 'Sequência de comportas que vence o desnível até o interior. Construída em pedra de Rysengard. ✦' },
        { nome: 'Casa dos Pilotos', tipo: 'Guilda', desc: 'Guarda as cartas de banco de areia. Nenhuma cópia sai da casa, e todas mudam a cada cheia. ✦' }
    ],
    ganchos: [
        'Uma carta de bancos foi copiada, e a cópia está errada de propósito. ✦',
        'O rio baixou o suficiente para mostrar algo que estava afundado desde antes do calendário. ✦'
    ]
},
{
    nome: 'Thalassa', eixo: 'Portuário', deuses: 'Kyrion, Elrond, Pahrs',
    resumo: 'Mar aberto e navegadores de longo curso; o maior templo de Kyrion.',
    governo: '✦ Capitania eleita entre os comandantes de longo curso, só vota quem já cruzou o mar aberto e voltou.',
    economia: 'Rotas longas, seguro marítimo e a formação dos melhores navegadores do continente.',
    povo: '✦ Em Thalassa, quem afunda não é enterrado: é lido em voz alta, com a lista de rotas que abriu.',
    lugares: [
        { nome: 'Templo da Maré', tipo: 'Templo de Kyrion', desc: 'O maior do continente, construído de forma que a maré entra e sai do átrio duas vezes por dia.' },
        { nome: 'Rol das Rotas', tipo: 'Arquivo', desc: 'Registro de toda rota aberta desde a fundação, com o nome de quem a abriu. Também serve de memorial dos afogados. ✦' }
    ],
    ganchos: [
        'Uma rota do Rol leva a um ponto onde hoje não há nada. ✦',
        'A maré entrou no átrio fora de hora, três dias seguidos. ✦'
    ]
},
{
    nome: 'Agnath', eixo: 'Portuário', deuses: 'Kyrion, Elrond, Pahrs',
    resumo: 'Estaleiros: onde os cascos nascem e se consertam.',
    governo: '✦ Mestres de carreira (as rampas onde os cascos são montados), um voto por carreira ativa.',
    economia: 'Recebe madeira dos reinos agrícolas e ferragem do eixo do minério: é o ponto onde os três eixos se encontram.',
    povo: '✦ Um casco de Agnath leva o nome da carreira em que nasceu, não o do dono. Trocar esse nome dá azar.',
    lugares: [
        { nome: 'As Carreiras', tipo: 'Estaleiro', desc: 'Nove rampas de pedra viradas para a enseada. A mais antiga não recebe casco há décadas e ninguém a desmonta. ✦' },
        { nome: 'Pátio da Madeira', tipo: 'Depósito', desc: 'Onde chega a madeira do continente, e onde, antes da guerra, chegava a madeira que Surass exportava sem dizer de onde vinha. ✦' }
    ],
    ganchos: [
        'Um carregamento antigo de madeira feérica ficou esquecido no fundo do pátio. ✦',
        'A carreira mais antiga foi limpa durante a noite, pronta para receber um casco. ✦'
    ]
},
{
    nome: 'Persoutěž', eixo: 'Portuário', deuses: 'Kyrion, Elrond, Pahrs',
    resumo: 'O reino dos torneios, e da aposta em cima deles.',
    governo: '✦ Juízes de arena, escolhidos entre competidores aposentados e proibidos de apostar pelo resto da vida.',
    economia: 'O circuito de competições atrai gente de todo o continente; hospedagem, arena e aposta sustentam o reino.',
    povo: 'Foi aqui que **Khrogan** ouviu falar do homem que vencia todos os torneios sem nunca ter demonstrado capacidade física antes, pista que ficou sem desfecho.',
    lugares: [
        { nome: 'Arena Maior', tipo: 'Arena', desc: 'Circuito anual em rodadas, aberto a qualquer um que pague a inscrição. ✦' },
        { nome: 'Livro das Vitórias', tipo: 'Registro', desc: 'Todo campeão, todo ano. Há uma sequência de vitórias sem nenhuma marca de treino, patrono ou casa. ✦' }
    ],
    ganchos: [
        'O homem que vencia tudo pode estar no Livro das Vitórias sob outro nome. ✦',
        'Um juiz aposentado voltou a apostar, e ninguém entende com que dinheiro. ✦'
    ]
},
{
    nome: 'Hikaän', eixo: 'Portuário', deuses: 'Kyrion, Elrond, Pahrs',
    resumo: 'Pesca de altura e conserva: a frota sai em bloco e volta em bloco.',
    governo: '✦ Ordem da frota, decidida por sorteio a cada temporada. Quem fura a ordem perde o direito de sair no ano seguinte.',
    economia: 'Peixe salgado e em conserva para o continente inteiro, inclusive para as caravanas do deserto, que dependem dele.',
    povo: '✦ Cheira a sal e salmoura a léguas. A cidade inteira acorda no mesmo horário, porque a frota sai junta.',
    lugares: [
        { nome: 'Casas de Salga', tipo: 'Ofício', desc: 'Galpões de conserva ao longo da orla. O sal vem de Salar, atravessando meio continente. ✦' },
        { nome: 'A Sineta da Frota', tipo: 'Marco', desc: 'Toca uma vez na saída e uma vez na volta. Quando toca três vezes, faltou barco. ✦' }
    ],
    ganchos: [
        'A sineta tocou três vezes e nenhum barco está faltando. ✦',
        'A frota voltou cedo e a tripulação inteira se recusa a dizer o que viu. ✦'
    ]
},
{
    nome: 'Kahayopan', eixo: 'Portuário', deuses: 'Kyrion, Elrond, Pahrs',
    resumo: 'O porto fora da rota: o que Surass recusa, se vende aqui.',
    governo: '✦ Sem trono: o porto é dos donos de ancoradouro, e a lei é o contrato registrado.',
    economia: 'Mercadoria de origem discutível, carga sem selo e o comércio que os grandes portos preferem não ver. Formalmente é de Elrond, o deus dos contratos, o que os locais leem como "contrato é contrato, mesmo o feito por baixo do pano".',
    povo: '✦ Ninguém pergunta de onde veio; todos perguntam quem assina.',
    lugares: [
        { nome: 'Mesa dos Selos', tipo: 'Cartório', desc: 'Onde qualquer acordo vira contrato registrado, e onde nem o rei de Surass consegue anular um. ✦' },
        { nome: 'Ancoradouro Velho', tipo: 'Porto', desc: 'Cais sem registro de proprietário, usado por quem não quer figurar em lista nenhuma. ✦' }
    ],
    ganchos: [
        'Um contrato registrado aqui obriga alguém que jura nunca ter estado no reino. ✦',
        'Minério feérico apareceu no mercado sem passar por Surass. ✦'
    ]
},

/* ---------------- EIXO DO DESERTO ---------------- */
{
    nome: 'Eddimos', eixo: 'Deserto', deuses: 'Elrond, Pahrs, Wisz, Desty',
    resumo: 'A cratera colonizada: pontes, escadas e os portais antigos.',
    governo: '✦ Conselho dos níveis: cada patamar da cratera manda no próprio, e o fundo manda em todos.',
    economia: 'Travessia, hospedagem e o que se acha lá embaixo. A missão de **1739 EC** revelou a ligação dos portais com a profecia e rendeu interações diretas com **Solaris**.',
    povo: 'Foi a **Garganta do Diabo** por séculos, antes da colonização, nome que caiu tanto em desuso que só uma líder da Liga das Sombras ainda lembrava dele.',
    lugares: [
        { nome: 'Os portais antigos', tipo: 'Ruína', desc: 'Já estavam lá quando a cratera ainda era Garganta do Diabo. Ninguém sabia para onde davam.' },
        { nome: 'Pontes do Vão', tipo: 'Obra', desc: 'Escadas e passarelas que descem pelas paredes da cratera, nível a nível, até onde a luz não chega. ✦' }
    ],
    ganchos: [
        'A profundidade da cratera nunca foi medida.',
        'Um portal abriu para o lado errado da profecia. ✦'
    ]
},
{
    nome: 'Waddis', eixo: 'Deserto', deuses: 'Elrond, Pahrs, Wisz, Desty',
    resumo: 'O poço no meio do nada: parada obrigatória das caravanas.',
    governo: '✦ Guarda do poço: cargo vitalício, e o único que o reino leva a sério.',
    economia: 'Água. Toda a política de Waddis é sobre quem bebe, quanto e a que preço, e o reino sobrevive porque cumpre à risca o que combina.',
    povo: '✦ Negar água a quem chega é impensável; cobrar caro depois de dar, não.',
    lugares: [
        { nome: 'O Poço', tipo: 'Marco', desc: 'Fundo o bastante para o eco demorar. Nunca secou em registro nenhum. ✦' },
        { nome: 'Pátio das Caravanas', tipo: 'Parada', desc: 'Onde as rotas do deserto se cruzam e as notícias do continente se atualizam. ✦' }
    ],
    ganchos: [
        'O nível do poço baixou pela primeira vez, e ninguém quer que se saiba. ✦',
        'Uma caravana chegou com os odres cheios, e vinha do lado onde não há água. ✦'
    ]
},
{
    nome: 'Salar', eixo: 'Deserto', deuses: 'Elrond, Pahrs, Wisz, Desty',
    resumo: 'Erguido sobre a crosta de um mar que secou antes do calendário.',
    governo: '✦ As casas de sal, que dividem a crosta em lotes hereditários.',
    economia: 'Extração de sal, que sai para as casas de salga de Hikaän e para as conservas de meio continente.',
    povo: 'Enterra os mortos no sal, o que os torna quase incorruptíveis: costume que aproxima Salar de Örm sem que o reino admita.',
    lugares: [
        { nome: 'Campos de Crosta', tipo: 'Extração', desc: 'Placas brancas até o horizonte, cortadas em lotes. Ao meio-dia, a claridade cega quem não cobre os olhos. ✦' },
        { nome: 'Os Bem Guardados', tipo: 'Necrópole', desc: 'Os mortos de Salar, deitados no sal. Alguns têm séculos e ainda têm rosto. ✦' }
    ],
    ganchos: [
        'Um dos Bem Guardados foi retirado do sal, e a cova está aberta. ✦',
        'A crosta cedeu num lote e revelou casco de navio, a léguas de qualquer mar. ✦'
    ]
},

/* ---------------- EIXO DO NORTE ---------------- */
{
    nome: 'Chammonix', eixo: 'Norte', deuses: 'Serenity, Elrond, Örm, Bessemer',
    resumo: 'Reino de neve: base de quem sobe para as minas do norte.',
    governo: '✦ A corporação de guias, que tem mais prestígio que a guarda e responde por toda decisão de montanha.',
    economia: 'Guiar, abrigar e resgatar. Nenhuma expedição ao norte sai sem contratar gente de Chammonix.',
    povo: '✦ A noite longa do inverno pertence a Serenity, e ninguém viaja durante ela sem um motivo que os guias aceitem.',
    lugares: [
        { nome: 'Casa dos Guias', tipo: 'Corporação', desc: 'Onde as expedições são registradas antes de subir, e onde se anota quem não desceu. ✦' },
        { nome: 'Abrigos de Trilha', tipo: 'Rede', desc: 'Cabanas de pedra ao longo das subidas, mantidas abastecidas pelo reino. Usar é livre; deixar vazio é crime. ✦' }
    ],
    ganchos: [
        'Uma expedição registrada há trinta anos acaba de descer. ✦',
        'Um abrigo foi encontrado abastecido por quem não passou pela Casa dos Guias. ✦'
    ]
},
{
    nome: 'Aurora', eixo: 'Norte', deuses: 'Serenity, Elrond, Örm, Bessemer',
    resumo: 'Astrônomos e luto, sob o fenômeno que dá nome ao reino.',
    governo: '✦ Colégio de observadores do céu, que também administra os enterros, no norte, as duas coisas andam juntas.',
    economia: 'Observação do céu, cartas de navegação vendidas a Thalassa e o ofício funerário de toda a região gelada.',
    povo: 'É em Aurora que se enterram os mortos que o gelo devolve. Séculos depois, o **ritual dos balões** de Marceline, que formou auroras no céu, foi lido pelos habitantes como um sinal endereçado ao reino.',
    lugares: [
        { nome: 'Terraço das Luzes', tipo: 'Observatório', desc: 'De onde se lê a aurora. Cada padrão registrado ganha nome e data. ✦' },
        { nome: 'Campo dos Devolvidos', tipo: 'Cemitério', desc: 'Para quem o gelo entrega de volta, às vezes gerações depois de ter levado. ✦' }
    ],
    ganchos: [
        'Uma aurora repetiu exatamente o padrão da noite dos balões de 1746. ✦',
        'O gelo devolveu alguém que ninguém deu por desaparecido. ✦'
    ]
},
{
    nome: 'Argus', eixo: 'Norte', deuses: 'Serenity, Elrond, Örm, Bessemer',
    resumo: 'Reino-fortaleza no extremo norte, feito para olhar para fora.',
    governo: '✦ Comando de guarnição, rotativo. Não há corte: há escala de vigília.',
    economia: 'Soldo e suprimento vindos do sul. Argus não produz: vigia.',
    povo: '✦ Poucas famílias, muita guarnição, e a convicção, que ninguém mais compartilha, de que existe algo além do gelo que vale a pena vigiar.',
    lugares: [
        { nome: 'A Muralha Voltada', tipo: 'Fortificação', desc: 'Construída de costas para o continente. Nenhum registro explica contra o quê. ✦' },
        { nome: 'Livro de Vigília', tipo: 'Registro', desc: 'Toda noite anotada desde a fundação. A maioria das entradas diz apenas "nada". ✦' }
    ],
    ganchos: [
        'Três entradas seguidas do Livro de Vigília foram arrancadas. ✦',
        'A guarnição pediu reforço pela primeira vez em cem anos, sem dizer por quê. ✦'
    ]
},

/* ---------------- A CAPITAL ---------------- */
{
    nome: 'Last Hope', eixo: 'Capital', deuses: 'Laxus, Solaris, Desty, Wisz',
    resumo: 'O reino-capital: torres de astrólogos, o templo dos mantos e o maior culto a Wisz.',
    governo: 'Sede das grandes instituições do continente, é onde as decisões que passam de um reino se resolvem.',
    economia: 'Administração, culto e o que gira em torno de ambos: escribas, oráculos, hospedagem e a maior circulação de gente de Aedros.',
    povo: 'Consagrada a Laxus, tem astrólogos e navegantes lendo o céu de suas torres; tempestades são lidas como sinal.',
    lugares: [
        { nome: 'Templo de Desty', tipo: 'Templo', desc: 'As sacerdotisas tecem mantos sem fim: cada nó é um destino.' },
        { nome: 'Torres do Céu', tipo: 'Observatório', desc: 'Onde astrólogos e navegantes leem o tempo. Nas noites de tempestade, dizem, Laxus responde. ✦' },
        { nome: 'Taverna de Khrogan', tipo: 'Taverna', desc: 'Administrada por **Khrogan** na Saga das Duplicatas, foi ouvindo os fregueses que ele soube do homem que vencia todos os torneios de Persoutěž.' },
        { nome: 'Grande Templo de Wisz', tipo: 'Templo', desc: 'O maior de Aedros. Conselheiros, generais e juízes de todo o continente vêm consultá-lo antes de decidir. ✦' }
    ],
    ganchos: [
        'Um manto do templo de Desty foi desfeito nó a nó, do fim para o começo. ✦',
        'A Ordem da Flor de Lis reúne aqui gente de magia incomum, e as entradas para a sede estão espalhadas pelo continente.'
    ]
}
];

/* ---------- render ---------- */

const EIXOS = ['Todos', 'Minério', 'Agricultura', 'Portuário', 'Deserto', 'Norte', 'Capital'];

// negrito do material (**assim**) vira <strong>
function fmt(txt) {
    return txt.replace(/&/g, '&amp;').replace(/</g, '&lt;')
              .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

function cardHtml(r, i) {
    return `
        <button class="reino-card" data-reino="${i}" data-eixo="${r.eixo}" type="button">
            <span class="reino-eixo">${r.eixo}</span>
            <strong>${r.nome}</strong>
            <span class="reino-resumo">${fmt(r.resumo)}</span>
            <span class="reino-mais">${r.lugares.length} ${r.lugares.length === 1 ? 'lugar' : 'lugares'} ·
                ver detalhes</span>
        </button>`;
}

function abrirReino(i) {
    const r = REINOS[i];
    const modal = document.getElementById('modal-reino');
    document.getElementById('modal-reino-title').textContent = r.nome;
    document.getElementById('modal-reino-body').innerHTML = `
        <div class="modal-event"><b>Eixo:</b> ${r.eixo} · <b>Divindades:</b> ${r.deuses}</div>
        <div class="modal-event"><b>Governo:</b> ${fmt(r.governo)}</div>
        <div class="modal-event"><b>Economia:</b> ${fmt(r.economia)}</div>
        <div class="modal-event"><b>Gente e costume:</b> ${fmt(r.povo)}</div>
        <div class="modal-event"><b>Lugares</b>
            <ul class="reino-lugares">
                ${r.lugares.map(l => `<li><strong>${l.nome}</strong> <em>(${l.tipo})</em><br>${fmt(l.desc)}</li>`).join('')}
            </ul>
        </div>
        <div class="modal-event"><b>Ganchos em aberto</b>
            <ul class="reino-ganchos">${r.ganchos.map(g => `<li>${fmt(g)}</li>`).join('')}</ul>
        </div>`;
    modal.classList.add('active');
    modal.focus();
}

document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('reinos-grid');
    grid.innerHTML = REINOS.map(cardHtml).join('');

    const filtros = document.getElementById('reinos-filtros');
    filtros.innerHTML = EIXOS.map((e, n) =>
        `<button class="reino-filtro${n === 0 ? ' active' : ''}" data-filtro="${e}" type="button">${e}</button>`).join('');

    filtros.addEventListener('click', e => {
        const btn = e.target.closest('.reino-filtro');
        if (!btn) return;
        filtros.querySelectorAll('.reino-filtro').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const alvo = btn.dataset.filtro;
        grid.querySelectorAll('.reino-card').forEach(c => {
            c.style.display = (alvo === 'Todos' || c.dataset.eixo === alvo) ? '' : 'none';
        });
    });

    grid.addEventListener('click', e => {
        const card = e.target.closest('.reino-card');
        if (card) abrirReino(+card.dataset.reino);
    });

    const modal = document.getElementById('modal-reino');
    document.getElementById('close-reino').onclick = () => modal.classList.remove('active');
    modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('active'); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') modal.classList.remove('active');
    });

    const hamburger = document.getElementById('navbar-hamburger');
    const links = document.getElementById('navbar-links');
    hamburger.onclick = () => links.classList.toggle('open');
    document.querySelectorAll('.navbar-link').forEach(link => {
        link.addEventListener('click', () => links.classList.remove('open'));
    });
});
