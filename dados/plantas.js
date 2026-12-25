Aedros.PLANTAS = {
    metrosPorMinuto: 70,
    categorias: [
        { id: 'comer', nome: 'Comer e dormir', simbolo: 'delapouite/tavern-sign', tipos: /taverna|estalagem|restaurante|padaria|cervejaria|a[cç]ougue|vinhedo|parada|casa de pasto/i },
        { id: 'comprar', nome: 'Comprar', simbolo: 'delapouite/shop', tipos: /mercado|com[eé]rcio|loja|emp[oó]rio|botic[aá]rio|ervanaria|livraria|joalheria|armeiro|alquimista|estabelecimento|penhores|cart[oó]grafo|luthier|chapelaria|alfaiataria|sapataria|velas|vidraria|peixaria|barbearia/i },
        { id: 'fazer', nome: 'Para fazer', simbolo: 'delapouite/drum', tipos: /passeio|mirante|jogo|espet[aá]culo|banho|desafio|arena|festa|costume|entretenimento|evento|treino|observat[oó]rio/i },
        { id: 'marco', nome: 'Marcos', simbolo: 'delapouite/obelisk', tipos: /monumento|marco|memorial|est[aá]tua|ru[ií]na|obra|ponte|cemit[eé]rio|hist[oó]rico|batalha|farol|necr[oó]pole|cora[cç][aã]o/i },
        { id: 'templo', nome: 'Templos', simbolo: 'delapouite/church', tipos: /templo|santu[aá]rio|sagrado/i },
        { id: 'poder', nome: 'Corte e guarda', simbolo: 'lorc/castle', tipos: /corte|guarda|fortific|fortaleza|p[uú]blico|institui|registro|cart[oó]rio|arquivo|guilda|biblioteca|transporte|corpora|mercen[aá]rios|servi[cç]o|rede/i },
        { id: 'risco', nome: 'Cuidado', simbolo: 'lorc/dread-skull', tipos: /perigoso|misterioso|mist[eé]rio|abandonad|clandestino|amaldi[cç]oado|secreto|cativeiro|t[uú]neis/i },
        { id: 'oficio', nome: 'Ofícios', simbolo: 'lorc/anvil', tipos: /./ }
    ],
    servicos: [
        { nome: 'Taverna', cat: 'comer', um: 420, igual: /taverna|cervejaria/, quando: 'Do meio da tarde até a última vela', oferta: 'Cerveja, 4 pc; prato do dia, 1 pp.', desc: 'Casa de bairro, de quem mora por perto. Forasteiro é servido, e todo mundo repara.' },
        { nome: 'Padaria', cat: 'comer', um: 800, igual: /padaria|\bpao\b/, quando: 'De antes do sol ao meio-dia', oferta: 'Pão preto, 2 pc; pão branco, 5 pc.', desc: 'Forno de bairro. Quem traz a própria massa paga só a lenha.' },
        { nome: 'Ferreiro', cat: 'oficio', um: 1200, igual: /ferrari|forja|ferreiro/, quando: 'Do nascer ao pôr do sol', oferta: 'Ferradura, 1 pp; afiar lâmina, 2 pc; conserto de ferramenta, a combinar.', desc: 'Conserta mais do que faz. Arma nova só por encomenda, e demora.' },
        { nome: 'Sapataria', cat: 'comprar', um: 600, igual: /sapatari|sapateiro/, quando: 'Do nascer ao pôr do sol', oferta: 'Bota, 1 po; meia-sola, 2 pp.', desc: 'Sapato sob medida, com a forma do pé do freguês guardada na parede.' },
        { nome: 'Açougue', cat: 'comer', um: 1200, igual: /acougue/, quando: 'De manhã, até acabar a carne', oferta: 'Carne fresca, 1 pp o quilo; toucinho, 2 pp.', desc: 'Abate no dia. À tarde só resta osso para caldo.' },
        { nome: 'Alfaiataria', cat: 'comprar', um: 1300, igual: /alfaiat|tecela/, quando: 'Enquanto houver luz na janela', oferta: 'Roupa comum, 5 pp; remendo, 3 pc.', desc: 'Remenda quase tudo e corta roupa nova de vez em quando.' },
        { nome: 'Velas e sabão', cat: 'comprar', um: 2100, igual: /velas|sabao/, quando: 'Do nascer ao pôr do sol', oferta: 'Vela, 1 pc; sabão, 2 pc; óleo de lamparina, 1 pp.', desc: 'Sebo na frente, cera para quem paga. O cheiro diz onde é.' },
        { nome: 'Barbearia', cat: 'comprar', um: 1700, igual: /barbea|barbeiro/, quando: 'Da manhã ao fim da tarde', oferta: 'Barba, 2 pc; dente arrancado, 1 pp.', desc: 'Barba, cabelo, dente e sangria, na mesma cadeira.' },
        { nome: 'Estalagem', cat: 'comer', um: 2400, igual: /estalagem|hospeda/, beira: true, quando: 'Dia e noite; depois do sino, bate-se', oferta: 'Cama em quarto comum, 2 pp; quarto fechado, 5 pp.', desc: 'Cama limpa o bastante, sopa quente e lugar para o cavalo no fundo.' },
        { nome: 'Carpintaria', cat: 'oficio', um: 1600, igual: /carpint|marcen/, quando: 'Do nascer ao pôr do sol', oferta: 'Banco, 2 pp; porta, 1 po; caixão, 8 pp.', desc: 'Porta, banco, roda e caixão, na ordem em que pedem.' },
        { nome: 'Boticário', cat: 'comprar', um: 3000, igual: /boticari|ervana|pocoes|alquim/, quando: 'Da manhã ao pôr do sol; doente grave a qualquer hora', oferta: 'Chá para febre, 2 pp; pomada para corte, 5 pp.', desc: 'Raiz seca, pomada e conselho. Cobra pelos dois primeiros.' },
        { nome: 'Banho público', cat: 'fazer', um: 3800, igual: /banho/, quando: 'Da tarde à noite', oferta: 'Banho quente, 3 pc; toalha, 1 pc.', desc: 'Água quente em tina, por ordem de chegada. É onde as notícias correm.' },
        { nome: 'Estábulo', cat: 'oficio', um: 1800, igual: /estabulo/, beira: true, soEmCima: true, quando: 'Dia e noite', oferta: 'Pouso com feno, 5 pc por noite; cavalo de aluguel, 5 pp por dia.', desc: 'Pouso, feno e ferradura. Aluga montaria a quem deixa penhor.' }
    ]
};

Aedros.categoriaDoLugar = l => Aedros.PLANTAS.categorias.find(c => c.tipos.test(l.tipo)).id;
