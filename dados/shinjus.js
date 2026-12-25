(function () {
    const REGRAS = 'livros/apendice-shinjus.md';
    const shinju = (classe, livro) => (artigo, bicho, resumo, extra = {}) => {
        const animal = Aedros.slug(bicho);
        return {
            id: `shinju-${artigo}-${animal}`,
            nome: `Shinju ${artigo} ${bicho}`,
            epiteto: extra.epiteto || `Shinju ${classe.toLowerCase()}${livro ? ` do ${livro}` : ''}`,
            categoria: 'Shinju', classe, ...(livro && { livro }), resumo,
            etiquetas: ['Shinju', classe],
            ficha: [['Classe', extra.classeNaFicha || classe], ...(livro ? [['Livro de mesa', livro]] : []), ...(extra.ficha || [])],
            trechos: [{ titulo: 'Regras', doc: REGRAS, secao: extra.secao || animal }, ...(extra.trechos || [])],
            ...(extra.mencoes && { mencoes: extra.mencoes }),
            relacoes: [{ com: 'conceito/shinjus', como: 'O que são' }, ...(extra.relacoes || [])]
        };
    };
    const lendaria = (artigo, bicho, deus, nomeDoDeus, secaoNoLivro, resumo, extra = {}) =>
        shinju('Lendária', 'Livro 1')(artigo, bicho, resumo, {
            ...extra,
            epiteto: `Shinju lendária ligada a ${nomeDoDeus}`,
            secao: `${Aedros.slug(bicho)}-${deus}`,
            trechos: [{ titulo: `No livro de ${nomeDoDeus}`, doc: `Livros - Deuses/${deus}.md`, secao: secaoNoLivro }],
            relacoes: [{ com: `deus/${deus}`, como: 'Divindade', inverso: 'Shinju lendária' }]
        });
    const primaria1 = shinju('Primária', 'Livro 1');
    const secundaria1 = shinju('Secundária', 'Livro 1');
    const primaria2 = shinju('Primária', 'Livro 2');
    const secundaria2 = shinju('Secundária', 'Livro 2');
    const semClasse = { classeNaFicha: 'Não declarada; fica no bloco pré-histórico' };
    const preHistorica = (artigo, bicho, resumo) => shinju('Pré-histórica')(artigo, bicho, resumo, semClasse);

    Aedros.registrar('item', [
        primaria1('da', 'Águia', 'Dá voo, vantagem em ataques à distância e uma visão que distingue detalhes a até 5 km.'),
        primaria1('da', 'Aranha', 'Faz andar por paredes e tetos com as mãos livres e disparar teias que impedem ou agarram o alvo.'),
        primaria1('da', 'Cobra', 'Dá constrição, percepção às cegas e magias de veneno e doença.'),
        primaria1('da', 'Coruja', 'Dá voo, visão no escuro e Sabedoria 20, com cargas para agir antes e negar vantagem a quem ataca sem ser visto.'),
        primaria1('do', 'Escorpião', 'Dá CA 15, percepção às cegas e uma cauda em forma de aura que ataca com veneno.'),
        primaria1('da', 'Formiga', 'Dá percepção às cegas, dano extra nos ataques e cargas para resistir a testes de Força ou passar neles.'),
        primaria1('do', 'Gorila', 'Dá Força 20, escalada e ataques múltiplos com o punho.'),
        primaria1('do', 'Guepardo', 'Dá deslocamento de 21 m, faro, garras e uma corrida de dez vezes o deslocamento uma vez por hora.'),
        primaria1('do', 'Leão Marinho', 'Dá natação, um corpo que não se deixa empurrar e a chance de ficar em pé depois de cair abaixo de 1 PV.'),
        primaria1('do', 'Lobo', 'Dá faro, rastreio, patas de lobo como arma e cargas para multiplicar o deslocamento ou ganhar outra ação.'),
        primaria1('do', 'Macaco', 'Dá Destreza 20, escalada e a chance de Desengajar, Esquivar ou se Esconder como ação bônus.'),
        primaria1('do', 'Morcego', 'Dá voo, percepção às cegas e um grito sônico que fere, empurra e ensurdece.'),
        primaria1('da', 'Pantera', 'Dá furtividade no escuro, garras de aura, um bote que derruba e o poder de cegar um oponente.'),
        primaria1('da', 'Toupeira', 'Dá escavação, visão no escuro e garras em forma de aura com ataques múltiplos.'),
        primaria1('do', 'Urso', 'Dobra a capacidade de carga e dá escalada, faro, garras e pontos de vida temporários.', {
            mencoes: ['Shinju do Urso', 'shinju de urso', 'shinjus de urso'],
            ficha: [['Onde apareceu', 'Numa caverna com armadilhas e estátuas de urso, na floresta a caminho de Montehara']],
            trechos: [{ titulo: 'O encontro com Shenzi', doc: 'livros/livro-06-era-da-redencao.md', secao: 'capitulo-11-shenzi-sessao-8' }]
        }),

        secundaria1('da', 'Abelha', 'Dá voo e um ataque cujo dano venenoso e necrótico continua por algumas rodadas.'),
        secundaria1('da', 'Arraia', 'Dá uma espada mágica invocada por ação bônus e respiração na água.'),
        secundaria1('do', 'Baiacu', 'Aumenta Força e Constituição e faz o corpo se expandir com espinhos que contam como arma mágica.'),
        secundaria1('do', 'Camaleão', 'Copia outras shinjus num raio de 12 m e pode deixar quem a usa invisível.'),
        secundaria1('do', 'Canguru', 'Fortalece o ataque desarmado, soma um chute como ação bônus e dobra o salto.'),
        secundaria1('do', 'Cisne', 'Cura com um toque, estabiliza quem está morrendo e cria escudos para si ou para um aliado.'),
        secundaria1('da', 'Enguia', 'Dá natação, constrição e magias elétricas, do açoite ao relâmpago que salta de um alvo a outro.'),
        secundaria1('do', 'Gambá', 'Cria uma manopla com tubos e uma nuvem de gás com a propriedade da substância que se desejar.'),
        secundaria1('do', 'Jacaré', 'Dá natação, uma hora de fôlego, armadura natural de CA 17 e vantagem para agarrar quem está submerso.'),
        secundaria1('do', 'Louva-Deus', 'Dá Destreza 20, dois ataques com a arma e salto triplicado.'),
        secundaria1('da', 'Morsa', 'Dá resistência ao frio, natação e uma espada de dois lados que pode ser dividida em duas.'),
        secundaria1('do', 'Pinguim', 'Dá natação e magias de gelo, do raio frígido à muralha e à nevasca.'),
        secundaria1('do', 'Porco Espinho', 'Aumenta Força, Constituição e CA e faz crescer nas mãos espinhos que se arremessam ou se soltam em salva.'),
        secundaria1('do', 'Rinoceronte', 'Dá Força 20, CA 19, um chifre no punho da armadura e uma investida que derruba.', {
            mencoes: ['Shinju do Rinoceronte', 'shinju de rinoceronte'],
            ficha: [['Vista em cena', 'Na mina de Koryng, quando Holkar a usou para invocar a armadura'], ['CA de Holkar', '17. Ele ainda não tirava tudo da shinju ✦']],
            trechos: [{ titulo: 'Na mina de Koryng', doc: 'livros/livro-06-era-da-redencao.md', secao: 'capitulo-5-a-mina-de-koryng-sessao-4' }],
            relacoes: [{ com: 'personagem/holkar', como: 'Portador', inverso: 'Shinju' }]
        }),
        secundaria1('do', 'Sapo', 'Dá imunidade a veneno, pele venenosa e um chicote que envenena.'),
        secundaria1('da', 'Tartaruga', 'Dá natação, respiração embaixo d\'água, armadura natural e um escudo por ação bônus.'),
        secundaria1('do', 'Tubarão-Martelo', 'Dá natação, um martelo de guerra e vantagem corpo a corpo contra quem já está ferido.'),

        lendaria('do', 'Dragão', 'laxus', 'Laxus', 'a-shinju-lendaria', 'Dá voo, arma de sopro, escudo de ventos, resistência a quatro tipos de dano e magias de ar, raio e fogo.'),
        lendaria('da', 'Fênix', 'orm', 'Örm', 'a-shinju-lendaria', 'Dá voo, CA 24, escudo de fogo, magias de chama e uma ressurreição que dura algumas rodadas.'),
        lendaria('da', 'Hydra', 'tyrier', 'Tyriër', 'a-shinju-e-o-guerreiro-da-floresta', 'Cria clones de quem a usa e dá magias de terra e rocha. Marceline replicou a magia dela no projeto das duplicatas.'),
        lendaria('do', 'Kraken', 'kyrion', 'Kyrion', 'a-shinju-lendaria', 'Dá natação, CA 24, tentáculos de aura que agarram e arremessam, nuvem de tinta e magias de água.'),

        primaria2('da', 'Baleia', 'Dá natação, uma hora de fôlego, ecolocalização e um canto que ajuda aliados, atrapalha inimigos ou livra do medo.'),
        primaria2('do', 'Bicho Preguiça', 'Faz cinco minutos parado valerem por um descanso longo e cobra depois um descanso muito maior.'),
        primaria2('do', 'Corvo', 'Dá voo, proficiência em Enganação e o dom de imitar sons e vozes.'),
        primaria2('do', 'Dragão de Komodo', 'Dá escalada, visão no escuro e garras de aura que envenenam.'),
        primaria2('do', 'Esquilo Voador', 'Dá escalada, um manto para planar de qualquer altura e o uso de Destreza no lugar de Força nos ataques.'),
        primaria2('da', 'Hiena', 'Dá deslocamento de 12 m e um frenesi que leva ao próximo alvo quando uma criatura cai a 0 PV.'),
        primaria2('do', 'Leão', 'Dá deslocamento de 15 m e um grito que amedronta quem estiver perto.'),
        primaria2('do', 'Tigre', 'Dá visão no escuro, faro, garras de aura e uma investida que derruba.'),
        primaria2('do', 'Urso Polar', 'Dá resistência ao frio, passo firme sobre o gelo, garras de aura e um frio que apaga chamas e fere.'),

        secundaria2('do', 'Caranguejo', 'Dá armadura natural, respiração no ar e na água e garras de aura que agarram.'),
        secundaria2('do', 'Coelho', 'Dá iniciativa melhor, saltos longos e uma reação para salvar um teste de Destreza perdido.'),
        secundaria2('do', 'Elefante', 'Dá duas espadas em forma de presa e um pisão contra alvos derrubados.'),
        secundaria2('do', 'Golfinho', 'Dá natação, trinta minutos de fôlego e uma investida que soma dano por carga.'),
        secundaria2('do', 'Javali', 'Dá duas adagas em forma de presa e a chance de ficar com 1 PV num golpe que derrubaria.'),
        secundaria2('da', 'Raposa', 'Dá Inteligência 20 e cargas para rolar dados extras ou refazer rolagens, inclusive as do inimigo.'),
        secundaria2('do', 'Rato', 'Dá furtividade, resistência a corte e perfuração e o dom de copiar uma propriedade física de quem se observa.'),

        preHistorica('do', 'Mamute', 'Dá Constituição 25, um par de espadas e um pisão contra alvos derrubados.'),
        preHistorica('do', 'Tiranossauro', 'Dá Força 25, ataques múltiplos com garras de aura e um frenesi de sangue.'),
        preHistorica('do', 'Triceratops', 'Dá Constituição 25 e um escudo que protege, ataca e derruba na investida.'),
        preHistorica('de', 'Dentes de Sabre', 'Dá Destreza 25, deslocamento de 18 m, espadas, garras e uma investida que derruba.'),
        preHistorica('do', 'Pteranodonte', 'Dá Destreza 25, voo de 30 m e asas de aura que atacam em pleno movimento.'),

        shinju('Avulsa')('do', 'Unicórnio', 'Dá CA 24, telepatia, resistência à magia, cura pelo toque e teletransporte para um lugar conhecido.', {
            epiteto: 'Shinju avulsa, sem classe declarada', classeNaFicha: 'Não declarada; os números seguem o padrão das lendárias'
        })
    ]);
})();
