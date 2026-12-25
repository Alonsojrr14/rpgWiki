Aedros.DESENHO_DOS_PLANOS = /*DESENHO*/{
    "raios": {"orla": 690, "elementos": [300, 385], "material": 196, "espelhos": [212, 268], "aedros": 128, "morada": 84},
    "fuga": [800, 104, 44],
    "caronte": [914, 1322, 38],
    "rio": [[800, 1100], [790, 1140], [822, 1190], [786, 1240], [806, 1290], [776, 1340], [800, 1370]],
    "moradas": [
        ["lecas", 800, 355, "#dce9ff"],
        ["elrond", 1072, 428, "#cfe6f2"],
        ["laxus", 1272, 628, "#8fb8dc"],
        ["solaris", 1345, 900, "#ffcf5a"],
        ["rowan", 1272, 1172, "#e0402c"],
        ["bessemer", 1072, 1372, "#ff8a2a"],
        ["orm", 800, 1445, "#ff6a2a"],
        ["kyrion", 528, 1372, "#3fc0d8"],
        ["tyrier", 328, 1173, "#8fd06a"],
        ["serenity", 255, 900, "#a9b6ff"],
        ["pahrs", 328, 628, "#ff9a6a"],
        ["wisz", 527, 428, "#8fa8e0"]
    ],
    "infernos": [
        ["pyrrhos", 800, 1672, 212],
        ["venatus", 800, 1738, 199],
        ["mendacium", 800, 1804, 186],
        ["inferna", 800, 1870, 173],
        ["fornacium", 800, 1936, 160],
        ["glaciara", 800, 2002, 147],
        ["ferrovia", 800, 2068, 134],
        ["frigus", 800, 2134, 121],
        ["finis", 800, 2200, 108]
    ],
    "mundos": [
        ["aedros", 800, 900, 36],
        ["coroa", 800, 828, 26],
        ["semguerra", 862, 864, 26],
        ["desfiada", 862, 936, 26],
        ["rosalith", 800, 972, 26],
        ["costurada", 738, 936, 26],
        ["cinzas", 738, 864, 26],
        ["semmontanha", 833, 777, 22],
        ["outra", 890, 810, 22],
        ["afogada", 923, 867, 22],
        ["outra", 923, 933, 22],
        ["mata", 890, 990, 22],
        ["outra", 833, 1023, 22],
        ["mortos", 767, 1023, 22],
        ["outra", 710, 990, 22],
        ["inverno", 677, 933, 22],
        ["outra", 677, 867, 22],
        ["viajantes", 710, 810, 22],
        ["outra", 767, 777, 22],
        ["outra", 800, 727, 15],
        ["outra", 849, 734, 15],
        ["outra", 894, 754, 15],
        ["outra", 931, 787, 15],
        ["outra", 957, 828, 15],
        ["outra", 971, 875, 15],
        ["outra", 971, 925, 15],
        ["outra", 957, 972, 15],
        ["outra", 931, 1013, 15],
        ["outra", 894, 1046, 15],
        ["outra", 849, 1066, 15],
        ["outra", 800, 1073, 15],
        ["outra", 751, 1066, 15],
        ["outra", 706, 1046, 15],
        ["outra", 669, 1013, 15],
        ["outra", 643, 972, 15],
        ["outra", 629, 925, 15],
        ["outra", 629, 875, 15],
        ["outra", 643, 828, 15],
        ["outra", 669, 787, 15],
        ["outra", 706, 754, 15],
        ["outra", 751, 734, 15]
    ]
}/*FIM*/;

/* Cada plano aponta para um título de livros/apendice-planos.md: o texto mora lá, e o painel do mapa o lê de lá.
   [id do título, nome no mapa, nome completo, verbete ligado] */
Aedros.PLANOS = [
    { grupo: 'O centro', planos: [
        ['aedros-o-plano-material', 'Aedros', 'Aedros, o plano material'],
        ['plano-feerico', 'Feérico', 'Plano Feérico', 'conceito/plano-feerico'],
        ['plano-das-sombras', 'Sombras', 'Plano das Sombras'],
        ['plano-etereo', 'Etéreo', 'Plano Etéreo']
    ] },
    { grupo: 'O anel dos elementos', planos: [
        ['plano-da-agua', 'Água', 'Plano da Água'],
        ['plano-da-terra', 'Terra', 'Plano da Terra'],
        ['plano-do-fogo', 'Fogo', 'Plano do Fogo'],
        ['plano-do-ar', 'Ar', 'Plano do Ar']
    ] },
    { grupo: 'O caminho dos mortos', planos: [
        ['lagrimas-de-orm', 'Lágrimas de Örm', 'Lágrimas de Örm'],
        ['plano-de-caronte', 'Caronte', 'Plano de Caronte', 'conceito/plano-de-caronte']
    ] },
    { grupo: 'O Astral e as moradas', planos: [
        ['plano-astral', 'Astral', 'Plano Astral'],
        ['a-casa-da-balanca', 'Lecas', 'A Casa da Balança', 'deus/lecas'],
        ['a-casa-da-palavra', 'Elrond', 'A Casa da Palavra', 'deus/elrond'],
        ['o-alto', 'Laxus', 'O Alto', 'deus/laxus'],
        ['o-dia-aberto', 'Solaris', 'O Dia Aberto', 'deus/solaris'],
        ['o-campo-vermelho', 'Rowan', 'O Campo Vermelho', 'deus/rowan'],
        ['a-primeira-bigorna', 'Bessemer', 'A Primeira Bigorna', 'deus/bessemer'],
        ['o-submundo', 'Örm', 'O Submundo', 'deus/orm'],
        ['o-palacio-de-coral', 'Kyrion', 'O Palácio de Coral', 'deus/kyrion'],
        ['a-mata-primeira', 'Tyriër', 'A Mata Primeira', 'deus/tyrier'],
        ['a-noite-guardada', 'Serenity', 'A Noite Guardada', 'deus/serenity'],
        ['a-mesa-posta', 'Pahrs', 'A Mesa Posta', 'deus/pahrs'],
        ['o-tabuleiro', 'Wisz', 'O Tabuleiro', 'deus/wisz']
    ] },
    { grupo: 'Os nove infernos', planos: [
        ['pyrrhos', 'Pyrrhos', 'Pyrrhos'], ['venatus', 'Venatus', 'Venatus'], ['mendacium', 'Mendacium', 'Mendacium'],
        ['inferna', 'Inferna', 'Inferna'], ['fornacium', 'Fornacium', 'Fornacium'], ['glaciara', 'Glaciara', 'Glaciara'],
        ['ferrovia', 'Ferrovia', 'Ferrovia'], ['frigus', 'Frigus', 'Frigus'], ['finis', 'Finis', 'Finis']
    ] },
    { grupo: 'Fora da roda', planos: [
        ['ponto-de-fuga', 'Ponto de Fuga', 'Ponto de Fuga', 'conceito/ponto-de-fuga'],
        ['o-nada', 'O Nada', 'O Nada']
    ] },
    { grupo: 'As terras perdidas', perdidas: true, planos: [
        ['a-coroa-de-edward', 'Coroa de Edward', 'A Coroa de Edward', 'personagem/edward-talbot', 'coroa'],
        ['a-surass-sem-guerra', 'Surass sem Guerra', 'A Surass sem Guerra', 'reino/surass', 'semguerra'],
        ['a-desfiada', 'Desfiada', 'A Desfiada', 'personagem/james', 'desfiada'],
        ['a-rosalith-de-pe', 'Rosalith de Pé', 'A Rosalith de Pé', 'personagem/josh-rosfield', 'rosalith'],
        ['a-costurada', 'Costurada', 'A Costurada', 'reino/haubergeron', 'costurada'],
        ['a-terra-de-cinzas', 'Cinzas', 'A Terra de Cinzas', null, 'cinzas'],
        ['a-terra-sem-montanha', 'Sem Montanha', 'A Terra sem Montanha', 'reino/montehara', 'semmontanha'],
        ['a-afogada', 'Afogada', 'A Afogada', 'conceito/cristais-de-montehara', 'afogada'],
        ['a-mata-sem-fim', 'Mata sem Fim', 'A Mata sem Fim', 'conceito/cristais-de-montehara', 'mata'],
        ['a-terra-dos-mortos-em-pe', 'Mortos em Pé', 'A Terra dos Mortos em Pé', 'conceito/cristais-de-montehara', 'mortos'],
        ['o-inverno-inteiro', 'Inverno Inteiro', 'O Inverno Inteiro', 'reino/aurora', 'inverno'],
        ['a-terra-dos-viajantes', 'Viajantes', 'A Terra dos Viajantes', 'organizacao/viajantes', 'viajantes'],
        ['as-outras', 'As outras', 'As outras', null, 'outra']
    ] }
];
