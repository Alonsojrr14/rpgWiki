(function () {
    const A = window.Aedros;
    A.catalogo({
        alvo: document.getElementById('catalogo'),
        itens: A.indice.filter(v => v.t === 'conceito'),
        rotulo: ['conceito', 'conceitos'],
        grupo: { valor: v => A.registro(v.i).tema, ordem: ['O mundo', 'Tempo e destino', 'Magia', 'Deuses e ascensão'] }
    });
})();
