(function () {
    const A = window.Aedros;
    A.catalogo({
        alvo: document.getElementById('catalogo'),
        itens: A.indice.map(v => v.url ? { ...v } : v),
        filtros: [{ chave: 'tipo', nome: 'Tipo', valor: v => [A.TIPOS[v.t].plural] }],
        cartao: v => `<li data-tipo="${v.t}"><span class="selo-tipo" title="${A.TIPOS[v.t].nome}">${A.simbolo(A.simboloDe(v.i))}</span> <a href="${v.url || A.url(v.i)}">${A.esc(v.n)}</a> <small class="origem">${A.esc(v.s || '')}</small></li>`
    });
})();
