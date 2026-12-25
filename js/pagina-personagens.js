(function () {
    const A = window.Aedros;
    const reg = v => A.registro(v.i);
    const lista = valor => valor ? [valor] : [];
    A.catalogo({
        alvo: document.getElementById('catalogo'),
        itens: A.indice.filter(v => v.t === 'personagem'),
        rotulo: ['personagem', 'personagens'],
        busca: 'Filtrar por nome ou assunto',
        filtros: [
            {
                chave: 'era', nome: 'Era', todos: 'Todas', valor: v => reg(v).eras || [],
                ordem: ['Antes da Era Comum', 'Séculos Silenciosos', 'Guerra Esquecida', 'Reinado Perdido', 'Era da Redenção', 'Saga das Duplicatas']
            },
            { chave: 'papel', nome: 'Papel', valor: v => lista(reg(v).papel) },
            { chave: 'raca', nome: 'Raça', todos: 'Todas', valor: v => lista(reg(v).raca) },
            { chave: 'reino', nome: 'Reino', valor: v => lista((A.porChave().get(reg(v).reino) || {}).n) }
        ]
    });
})();
