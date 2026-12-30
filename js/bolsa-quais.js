// O que há dentro da bolsa de Marceline. Só é lido por quem tocou nela: nenhuma lista, busca ou porta do site leva até aqui.
// Que a bolsa é o portal do domínio, e o que o domínio tem, vem do mestre. Os detalhes com ✦ são desta página.
(function (raiz) {
    const A = raiz.Aedros, R = 'surass/surass/taverna-espadas-e-javalis/bolsa', S = 'O domínio de Marceline';
    const sala = (id, nome, tipo, desc, o = {}) => { A.SALAS_ANEXAS[`${R}-${id}`] = { sala: `bolsa-${id}`, op: {}, nome, sub: S, tipo, desc, volta: 'Voltar à planície', para: `${R}&em=${id}`, segredo: true, ...o }; };
    const deposito = (id, nome, desc) => sala(id, nome, 'Quarto da Bolsa', desc, { sub: 'A casa Bolsa', volta: 'Voltar ao corredor', para: `${R}-casa&em=${id}` });
    A.BOLSA = R;
    A.SALAS_ANEXAS[R] = { sala: 'bolsa', op: {}, nome: 'O domínio de Marceline', sub: 'Dentro da bolsa', tipo: 'Domínio', vila: true, segredo: true, volta: 'Sair da bolsa', desc: 'Marceline carregava esta bolsa quando ainda andava por Aedros. Depois que virou a Deusa do Multiverso, a bolsa virou a porta do domínio dela: uma planície com a oficina, uma escola, os chalés dos alunos e as casas. ✦ Lá no alto, o céu termina na boca da bolsa.' };
    sala('oficina', 'A oficina de Marceline', 'Oficina', 'A oficina que Marceline levou para dentro da bolsa. ✦ A lamparina está acesa, a cadeira está puxada, e ninguém a viu sair.');
    sala('escola', 'A escola do domínio', 'Escola', 'O auditório da escola: as fileiras descem em degraus até o fundo, onde fica quem dá a aula.');
    sala('chale', 'O chalé dos alunos', 'Dormitório', 'Cada chalé abriga dois alunos. ✦ O combinado é um só: quem deixa a janela aberta acorda com um balão no quarto.');
    sala('taverna', 'A Caneca Sem Fundo', 'Taverna', '✦ A taverna do domínio. A caneca não esvazia, e por isso a casa cobra por hora.');
    sala('forja', 'A forja da planície', 'Ferraria', '✦ Aqui se conserta o que saiu quebrado da casa Bolsa.');
    sala('botica', 'A botica', 'Boticário', '✦ Os alunos fazem, os alunos rotulam, e alguém mais velho prova.');
    sala('padaria', 'A padaria dos chalés', 'Padaria', '✦ O pão da manhã sai antes de o céu clarear.');
    sala('biblioteca', 'A biblioteca de empréstimo', 'Biblioteca', '✦ Só o que se pode ler sem supervisão. O resto fica na casa Bolsa.');
    sala('banho', 'A casa de banho', 'Banhos', '✦ Água quente o dia todo. Ninguém sabe de onde ela vem, e a escola já deu nota por palpite.');
    sala('casa', 'A casa Bolsa', 'Casa sem fim', 'Por fora é uma casa. Por dentro não acaba: tudo o que Marceline pôs na bolsa está aqui, separado por categoria, cada uma atrás da sua porta. ✦ Quem anda reto por tempo bastante passa pelo mesmo lugar.');
    deposito('cofre', 'O cofre', 'O banco da casa Bolsa: moedas de ouro, platina, prata, cobre e electro, em quantidade que ninguém contou. ✦ Há uma prancha, porque alguém achou que devia haver.');
    deposito('armaduras', 'A sala das armaduras', 'As armaduras que Marceline guardou, montadas em pé, como se esperassem alguém vestir.');
    deposito('armas', 'A sala das armas', 'As armas que passaram pela bolsa, por tipo: lâmina, haste, impacto e distância.');
    deposito('sagrados', 'Os Tesouros Sagrados', 'As sete armas dos Sete Pecados Capitais, vindas de outro mundo e mostradas em tamanho real. ✦ Marceline as recolheu quando ainda havia outros mundos de onde recolher.');
    deposito('pocoes', 'A sala das poções', 'Poções, óleos e venenos. ✦ A regra da casa é a cor do lacre, não a do líquido.');
    deposito('livros', 'A sala dos livros', 'Livros, mapas e pergaminhos que não podem ficar na biblioteca de empréstimo.');
    deposito('roupas', 'A sala das roupas', 'Capas, botas, chapéus e tecido em rolo, de muitos lugares e de mais de um mundo.');
    deposito('reliquias', 'A sala das curiosidades', 'O que não coube em nenhuma outra categoria.');
})(typeof window === 'undefined' ? globalThis : window);
