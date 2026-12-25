(function () {
    const A = window.Aedros;
    const reg = v => A.registro(v.i);
    A.catalogo({
        alvo: document.getElementById('catalogo'),
        itens: A.indice.filter(v => v.t === 'organizacao'),
        rotulo: ['organização', 'organizações'],
        busca: 'Filtrar por nome ou assunto',
        filtros: [{ chave: 'natureza', nome: 'Natureza', todos: 'Todas', valor: v => [reg(v).natureza] }],
        grupo: { valor: v => reg(v).natureza }
    });
})();
