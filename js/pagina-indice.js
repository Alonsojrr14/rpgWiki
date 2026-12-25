(function () {
    const A = window.Aedros;
    A.catalogo({
        alvo: document.getElementById('catalogo'),
        itens: A.indice.map(v => v.url ? { ...v } : v),
        filtros: [{ chave: 'tipo', nome: 'Tipo', valor: v => [A.TIPOS[v.t].plural] }],
        cartao: v => `<li data-tipo="${v.t}"><span class="selo-tipo" data-dica="${A.TIPOS[v.t].nome}">${A.simbolo(A.simboloDe(v.i))}<span class="so-leitor">${A.TIPOS[v.t].nome}</span></span> <a href="${v.url || A.url(v.i)}">${A.esc(v.n)}</a> <small class="origem">${A.esc(v.s || '')}</small></li>`
    });
})();
