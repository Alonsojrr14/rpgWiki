(function () {
    const A = window.Aedros;

    A.gestos = (el, { pegar, mover, ampliar, tudo }) => {
        const dedos = new Map();
        let andou = 0;
        let abertura = 0;
        el.addEventListener('pointerdown', e => {
            if (!dedos.size) andou = 0;
            pegar();
            dedos.set(e.pointerId, [e.clientX, e.clientY]);
            abertura = 0;
        });
        window.addEventListener('pointermove', e => {
            const antes = dedos.get(e.pointerId);
            if (!antes) return;
            const agora = [e.clientX, e.clientY];
            dedos.set(e.pointerId, agora);
            if (dedos.size === 1) {
                andou += Math.abs(agora[0] - antes[0]) + Math.abs(agora[1] - antes[1]);
                if (andou > 5) { el.classList.add('arrastando'); mover(agora[0] - antes[0], agora[1] - antes[1]); }
            } else if (dedos.size === 2) {
                const [a, b] = [...dedos.values()];
                const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
                if (abertura) ampliar(d / abertura, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
                abertura = d;
                andou = 99;
            }
        });
        const soltar = e => {
            if (!dedos.delete(e.pointerId)) return;
            abertura = 0;
            if (!dedos.size) el.classList.remove('arrastando');
        };
        window.addEventListener('pointerup', soltar);
        window.addEventListener('pointercancel', soltar);
        el.addEventListener('dragstart', e => e.preventDefault());
        el.addEventListener('wheel', e => { e.preventDefault(); pegar(); ampliar(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });
        el.addEventListener('dblclick', e => ampliar(1.8, e.clientX, e.clientY));
        el.addEventListener('keydown', e => {
            const passo = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key];
            if (passo) mover(...passo);
            else if (e.key === '+' || e.key === '=') ampliar(1.4);
            else if (e.key === '-') ampliar(1 / 1.4);
            else if (e.key === '0') tudo();
            else return;
            e.preventDefault();
        });
        return { ocupado: () => dedos.size > 0, arrastou: () => andou > 5 };
    };
})();
