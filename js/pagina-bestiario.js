(function () {
    const A = window.Aedros;
    const NATUREZAS = ['Povo', 'Fera', 'Monstro', 'Espírito', 'Morto-vivo', 'Construto'];
    const naturezaDe = v => A.registro(v.i).natureza;
    A.catalogo({
        alvo: document.getElementById('catalogo'),
        itens: A.indice.filter(v => v.t === 'criatura'),
        rotulo: ['criatura', 'criaturas'],
        busca: 'Filtrar por nome',
        filtros: [{ chave: 'natureza', nome: 'Natureza', todos: 'Todas', valor: v => [naturezaDe(v)], ordem: NATUREZAS }],
        grupo: { valor: naturezaDe, ordem: NATUREZAS }
    });
})();
