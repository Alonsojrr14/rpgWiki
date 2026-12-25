(async function () {
    const A = window.Aedros;
    const alvo = document.getElementById('simbolos');
    try {
        const md = await A.buscarTexto('assets/simbolos/CREDITOS.md');
        alvo.innerHTML = A.markdown(md.replace(/^#[^\n]*\n/, '')).html;
    } catch {
        alvo.innerHTML = '<p class="aviso">A lista não carregou. Verifique a conexão e recarregue a página.</p>';
    }
})();
