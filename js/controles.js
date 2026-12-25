(function () {
    const A = window.Aedros;
    const escolhas = new Map();
    let contador = 0;
    let aberta = null;

    A.entrada = ({ nome, rotulo, valor = '', dica = ' ' }) => {
        const id = `campo-${++contador}`;
        return `<div class="campo largo"><label for="${id}">${A.esc(rotulo)}</label><span class="entrada">
            <input type="text" id="${id}" name="${nome}" value="${A.esc(valor)}" placeholder="${A.esc(dica)}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search">
            <button type="button" class="limpa" aria-label="Limpar"></button></span></div>`;
    };

    const rosto = ([, texto, emblema = '']) => `${emblema}<span>${A.esc(texto)}</span>`;

    A.escolha = ({ nome, rotulo, opcoes, valor = '', id = '' }) => {
        const n = `escolha-${++contador}`;
        escolhas.set(n, opcoes);
        const atual = opcoes.find(([v]) => v === valor) || opcoes[0];
        return `<div class="campo escolha" data-escolha="${n}"><span id="${n}-rotulo">${A.esc(rotulo)}</span>
            <button type="button" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${n}-lista" aria-labelledby="${n}-rotulo">${rosto(atual)}</button>
            <input type="hidden"${id ? ` id="${id}"` : ''} name="${nome}" value="${A.esc(atual[0])}"></div>`;
    };

    A.definirEscolha = (campo, valor) => {
        const caixa = campo.closest('.escolha');
        campo.value = valor;
        caixa.querySelector('button').innerHTML = rosto(escolhas.get(caixa.dataset.escolha).find(([v]) => v === valor));
    };

    function fechar() {
        if (!aberta) return;
        aberta.botao.setAttribute('aria-expanded', 'false');
        aberta.botao.removeAttribute('aria-activedescendant');
        aberta.lista.remove();
        aberta = null;
    }

    function posicionar() {
        const { botao, lista } = aberta;
        const r = botao.getBoundingClientRect();
        const barraDoCelular = matchMedia('(pointer: coarse)').matches ? 84 : 12;
        const abaixo = innerHeight - r.bottom - barraDoCelular;
        const acima = r.top - 12;
        const altura = Math.min(lista.offsetHeight, 368);
        const desce = abaixo >= Math.min(altura, 220) || abaixo >= acima;
        lista.style.maxHeight = `${Math.min(368, desce ? abaixo : acima)}px`;
        lista.style.minWidth = `${r.width}px`;
        lista.style.left = `${Math.max(12, Math.min(r.left, innerWidth - lista.offsetWidth - 12))}px`;
        lista.style.top = `${desce ? r.bottom + 6 : r.top - lista.offsetHeight - 6}px`;
        aberta.topo = r.top;
    }

    function marcar(n) {
        const { lista, botao } = aberta;
        const itens = lista.children;
        aberta.marcada = Math.max(0, Math.min(n, itens.length - 1));
        for (const [i, item] of [...itens].entries()) item.classList.toggle('marcada', i === aberta.marcada);
        const item = itens[aberta.marcada];
        botao.setAttribute('aria-activedescendant', item.id);
        if (item.offsetTop < lista.scrollTop) lista.scrollTop = item.offsetTop - 6;
        else if (item.offsetTop + item.offsetHeight > lista.scrollTop + lista.clientHeight) lista.scrollTop = item.offsetTop + item.offsetHeight - lista.clientHeight + 6;
    }

    function abrir(caixa) {
        fechar();
        const n = caixa.dataset.escolha;
        const opcoes = escolhas.get(n);
        const campo = caixa.querySelector('input');
        const botao = caixa.querySelector('button');
        const lista = document.createElement('ul');
        lista.className = 'escolha-lista';
        lista.id = `${n}-lista`;
        lista.setAttribute('role', 'listbox');
        lista.setAttribute('aria-labelledby', `${n}-rotulo`);
        lista.setAttribute('popover', 'manual');
        lista.innerHTML = opcoes.map((o, i) => `<li role="option" id="${n}-${i}" data-i="${i}" aria-selected="${o[0] === campo.value}">${rosto(o)}</li>`).join('');
        caixa.append(lista);
        lista.showPopover?.();
        aberta = { caixa, campo, botao, lista, opcoes, marcada: 0 };
        botao.setAttribute('aria-expanded', 'true');
        botao.focus({ preventScroll: true });
        posicionar();
        marcar(opcoes.findIndex(([v]) => v === campo.value));
    }

    function escolher(i) {
        const { campo, opcoes, botao } = aberta;
        const [valor] = opcoes[i];
        fechar();
        botao.focus({ preventScroll: true });
        if (valor === campo.value) return;
        A.definirEscolha(campo, valor);
        for (const tipo of ['input', 'change']) campo.dispatchEvent(new Event(tipo, { bubbles: true }));
    }

    let digitado = '';
    let pausa;
    function saltar(letra) {
        clearTimeout(pausa);
        pausa = setTimeout(() => { digitado = ''; }, 700);
        digitado += A.semAcento(letra);
        const n = aberta.opcoes.findIndex(([, texto]) => A.semAcento(texto).startsWith(digitado));
        if (n >= 0) marcar(n);
    }

    document.addEventListener('keydown', e => {
        const botao = e.target.closest?.('.escolha > button');
        if (!botao || e.ctrlKey || e.metaKey || e.altKey) return;
        const letra = e.key.length === 1 && e.key !== ' ';
        if (!aberta) {
            if (!letra && !['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Home', 'End'].includes(e.key)) return;
            e.preventDefault();
            abrir(botao.parentElement);
            if (letra) saltar(e.key);
            return;
        }
        const passo = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8, Home: -Infinity, End: Infinity }[e.key];
        if (e.key === 'Tab') return escolher(aberta.marcada);
        if (letra) saltar(e.key);
        else if (passo) marcar(aberta.marcada + passo);
        else if (e.key === 'Enter' || e.key === ' ') escolher(aberta.marcada);
        else if (e.key === 'Escape') { fechar(); e.stopImmediatePropagation(); }
        else return;
        e.preventDefault();
    });
    document.addEventListener('keyup', e => { if (e.key === ' ' && e.target.closest?.('.escolha > button')) e.preventDefault(); });

    document.addEventListener('click', e => {
        const limpa = e.target.closest?.('.limpa');
        if (limpa) {
            const campo = limpa.parentElement.querySelector('input');
            campo.value = '';
            campo.dispatchEvent(new Event('input', { bubbles: true }));
            campo.focus();
            return;
        }
        const opcao = e.target.closest?.('.escolha-lista > li');
        if (opcao) return escolher(+opcao.dataset.i);
        const caixa = e.target.closest?.('.escolha');
        if (!caixa || e.target.closest('.escolha-lista')) return;
        if (aberta?.caixa === caixa) fechar(); else abrir(caixa);
    });
    document.addEventListener('pointerdown', e => { if (aberta && !aberta.caixa.contains(e.target)) fechar(); });
    document.addEventListener('mousedown', e => { if (e.target.closest?.('.escolha-lista')) e.preventDefault(); });
    document.addEventListener('pointerover', e => {
        const opcao = aberta && e.pointerType === 'mouse' && e.target.closest?.('.escolha-lista > li');
        if (opcao) marcar(+opcao.dataset.i);
    });
    addEventListener('scroll', e => {
        if (aberta && !aberta.lista.contains(e.target) && Math.abs(aberta.botao.getBoundingClientRect().top - aberta.topo) > 12) fechar();
    }, { capture: true, passive: true });
    addEventListener('resize', fechar);

    let dica = null;
    const tirarDica = () => { dica?.remove(); dica = null; };
    if (matchMedia('(hover: hover)').matches) {
        document.addEventListener('pointermove', e => {
            const alvo = !e.buttons && e.target.closest?.('[data-dica]');
            if (!alvo) return tirarDica();
            if (!dica) {
                dica = document.createElement('div');
                dica.className = 'dica';
                dica.setAttribute('aria-hidden', 'true');
                document.body.append(dica);
            }
            dica.textContent = alvo.dataset.dica;
            dica.style.left = `${Math.min(e.clientX + 14, innerWidth - dica.offsetWidth - 8)}px`;
            dica.style.top = `${Math.min(e.clientY + 18, innerHeight - dica.offsetHeight - 8)}px`;
        }, { passive: true });
        document.addEventListener('scroll', tirarDica, { capture: true, passive: true });
        document.documentElement.addEventListener('pointerleave', tirarDica);
    }
})();
