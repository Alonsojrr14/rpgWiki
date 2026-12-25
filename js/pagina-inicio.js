(function () {
    const A = window.Aedros;
    const de = tipo => A.indice.filter(v => v.t === tipo);

    document.getElementById('abre-busca').onclick = () => A.abrirBusca();
    document.getElementById('reinos').innerHTML = de('reino').sort((a, b) => a.n.localeCompare(b.n, 'pt')).map(v =>
        `<li style="background-image:url(${A.vista(v.i.split('/')[1])})">${A.emblema(v, 'pequena')}<a href="${A.url(v.i)}">${A.esc(v.n)}</a></li>`).join('');

    const acontecimentos = A.CRONOLOGIA.reduce((n, e) => n + e.events.length, 0);
    const PORTAS = [
        ['personagens.html', 'personagem', 'Personagens', A.plural(de('personagem').length, 'verbete', 'verbetes'), 'Dos onze da Guerra Esquecida à Saga das Duplicatas.'],
        ['deuses.html', 'deus', 'Panteão', A.plural(de('deus').length, 'divindade', 'divindades'), 'Quem criou o quê, e quem já foi gente.'],
        ['bestiario.html', 'criatura', 'Bestiário', A.plural(de('criatura').length, 'criatura', 'criaturas'), 'Monstros, povos e o que saiu das experiências de Edward.'],
        ['itens.html', 'item', 'Itens e shinjus', A.plural(de('item').length, 'verbete', 'verbetes'), 'As 58 shinjus, os cristais e os preços de Surass.'],
        ['organizacoes.html', 'organizacao', 'Organizações', A.plural(de('organizacao').length, 'verbete', 'verbetes'), 'Ordens, casas, conselhos e irmandades.'],
        ['timeline.html', 'era', 'Linha do tempo', A.plural(acontecimentos, 'acontecimento', 'acontecimentos'), 'Do Nada até a Realidade Única.'],
        ['livros.html', 'documento', 'Livros', A.plural(de('documento').length, 'texto', 'textos'), 'A história inteira, em capítulos curtos.'],
        ['conceitos.html', 'conceito', 'Conceitos', A.plural(de('conceito').length, 'verbete', 'verbetes'), 'As regras que o mundo segue.']
    ];
    document.getElementById('portas').innerHTML = PORTAS.map(([href, tipo, nome, n, texto]) =>
        `<li class="cartao" data-tipo="${tipo}"><span class="medalha" aria-hidden="true">${A.simbolo(A.SIMBOLOS[`tipo/${tipo}`])}</span><h3><a href="${href}">${nome}</a></h3><p class="sub">${n}</p><p class="resumo">${texto}</p></li>`).join('');

    const comResumo = A.indice.filter(v => v.r && ['personagem', 'deus', 'item', 'criatura', 'organizacao', 'conceito', 'reino'].includes(v.t));
    const dia = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
    const hoje = comResumo[(dia * 7919) % comResumo.length];
    document.getElementById('do-dia').innerHTML = `<ul class="cartoes">${A.cartao(hoje)}</ul>`;

    const vistos = A.vistos().slice(0, 6);
    if (vistos.length) {
        document.getElementById('vistos').hidden = false;
        document.querySelector('#vistos ul').innerHTML = vistos.map(v => `<li data-tipo="${A.esc(v.tipo)}"><span class="medalha pequena" aria-hidden="true">${A.simbolo(A.simboloDe(v.tipo))}</span><span><b><a href="${A.esc(v.url)}">${A.esc(v.titulo)}</a></b><small>${(A.TIPOS[v.tipo] || {}).nome || ''}</small></span></li>`).join('');
    }
})();
