Aedros.VIAGEM = {
    kmPorUnidade: 5.2,
    superficie: [
        { id: 'pe', nome: 'A pé', como: 'a pé', kmh: 4, horas: 8, simbolo: 'lorc/walking-boot', nota: '32 km por dia: oito horas de estrada, com mochila.' },
        { id: 'carroca', nome: 'Carroça', como: 'de carroça', kmh: 3, horas: 8, simbolo: 'delapouite/old-wagon', nota: '24 km por dia. Carregada, é mais lenta que andar.' },
        { id: 'carruagem', nome: 'Carruagem', como: 'de carruagem', kmh: 7, horas: 8, simbolo: 'lorc/cartwheel', nota: '56 km por dia, trocando os cavalos no caminho.' },
        { id: 'cavalo', nome: 'Cavalo', como: 'a cavalo', kmh: 9, horas: 7, simbolo: 'delapouite/horse-head', nota: '63 km por dia, com o mesmo animal e descanso à noite.' },
        { id: 'barco', nome: 'Barco', como: 'de barco', kmh: 8, horas: 20, simbolo: 'delapouite/caravel', nota: '160 km por dia, porque navega também de noite. Longe da água, anda-se.' },
        { id: 'voando', nome: 'Voando', como: 'voando', kmh: 50, horas: 7, simbolo: 'lorc/feathered-wing', nota: '350 km por dia, em linha reta. De bisão voador, hipogrifo ou pégaso.' }
    ],
    subterraneo: [
        { id: 'pe', nome: 'A pé', como: 'a pé', kmh: 3.5, horas: 8, simbolo: 'lorc/walking-boot', nota: '28 km por dia, de lamparina na mão.' },
        { id: 'carroca', nome: 'Carro de boi', como: 'de carro de boi', kmh: 2.5, horas: 8, simbolo: 'delapouite/old-wagon', nota: '20 km por dia, puxado por boi branco e com carga.' },
        { id: 'cavalo', nome: 'Boi de sela', como: 'de boi de sela', kmh: 5, horas: 7, simbolo: 'delapouite/saddle', nota: '35 km por dia. Cavalo não desce, porque tem medo do escuro.' },
        { id: 'voando', nome: 'Voando', como: 'voando', kmh: 25, horas: 4, simbolo: 'lorc/feathered-wing', nota: '100 km por dia, só para quem nasceu com asa. Bisão não cabe na descida.' }
    ],
    rioMudo: { como: 'de barco', kmh: 6, horas: 12 },
    curvas: { superficie: 1.2, subterraneo: 1.3 },
    chao: { plano: 1, mata: .85, serra: .5, neve: .6, areia: .7, mangue: .5 }
};
