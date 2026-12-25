(function () {
    const A = window.Aedros;
    const reg = v => A.registro(v.i);
    A.catalogo({
        alvo: document.getElementById('catalogo'),
        itens: A.indice.filter(v => v.t === 'deus'),
        rotulo: ['divindade', 'divindades'],
        busca: 'Filtrar por nome ou domínio',
        filtros: [{ chave: 'dominio', nome: 'Domínio', valor: v => reg(v).dominios }],
        grupo: { valor: () => 'As treze divindades' }
    });
})();
