# Auditoria da wiki de Aedros

Feita em 24 de dezembro de 2026, sobre o commit `7154bba`. Tudo aqui foi conferido no repositório ou
no navegador; o que não foi conferido está dito.

## Como era

- **Arquitetura**: site estático (HTML, CSS e JavaScript sem framework, sem dependência, sem etapa de
  build), publicado na Vercel a cada envio para `main`. Sem testes.
- **Dados**: `locais.js` (1,2 MB) com os 26 reinos, 522 localidades, 940 lugares e 576 habitantes;
  `script.js` com a linha do tempo; os livros em Markdown, lidos no navegador por `livros.js`.
- **O que funcionava**: página de reinos com busca, abas e rotas; leitor de livros com sumário; linha do
  tempo em janelas; zoom simples do mapa; menu para celular.

## O que a auditoria encontrou

| # | Gravidade | Achado |
|---|-----------|--------|
| 1 | Alta | Personagens, linha do tempo e sessões existiam, mas nenhum menu levava até elas. |
| 2 | Alta | Não havia busca geral: só a página de reinos tinha busca, e só nela mesma. |
| 3 | Alta | Nada se ligava a nada: cartões de deuses, personagens e reinos não abriam ficha nem citavam uns aos outros. |
| 4 | Alta | Oito links entre livros, os que têm âncora (`glossario.md#...`), abriam o arquivo cru em vez do leitor. |
| 5 | Alta | O Acervo oferecia o PDF de Zoe Hurt, que não está no repositório. |
| 6 | Média | Cinco cartões "Lorem ipsum" no Acervo, com o mesmo `id` repetido. |
| 7 | Média | As histórias completas dos guerreiros, a tabela de preços de Surass e as regras das 58 shinjus não tinham página própria; as duas primeiras nem apareciam no site. |
| 8 | Média | O mapa era só uma imagem de 1024 px, sem ponto clicável, e perdia nitidez ao ampliar. |
| 9 | Média | O cabeçalho, o menu e o rodapé estavam copiados em oito arquivos, junto com o mesmo script. |
| 10 | Média | Janelas sem papel de diálogo nem retenção de foco; as da linha do tempo não tinham endereço próprio. |
| 11 | Média | `locais.js` e `livros/apendice-reinos.md` guardam o mesmo conteúdo duas vezes. O texto diz que um é gerado do outro, mas o gerador não está no repositório. |
| 12 | Média | A página de sessões dizia que Marceline "hoje é Deusa do Multiverso", o que o cânone já não sustenta. |
| 13 | Baixa | Cartões de personagens encostavam uns nos outros em telas largas. |
| 14 | Baixa | 15 classes de CSS sem uso; estilos escritos direto no HTML. |
| 15 | Baixa | Títulos repetidos geravam o mesmo `id` dentro de um documento. |
| 16 | Baixa | Grafias da imagem do mapa ("Hikaän", "Persoutëz") diferem das canônicas (Hikåån, Persoutéz). |

Nenhum achado crítico: não há login, formulário, segredo nem dado pessoal no repositório, e o material do
mestre (`campanha-nova-geracao/`) está fora do Git.

## Decisões

- **Manter a pilha.** Continua estático, sem dependência e sem build na publicação. O que é derivado
  (índice de busca, citações) é gerado por um script Node e enviado junto.
- **Uma fonte por assunto.** Os verbetes apontam para trechos dos livros em vez de copiar o texto.
- **Mapa pintado com SVG por cima, sem Leaflet.** Não há coordenada geográfica nem mosaico de imagens. O
  contorno saiu da imagem original, que continua disponível como camada; as duas pinturas, a de cima e a de
  baixo, são geradas em `ferramentas/mapa/`.
- **Só tema escuro.** A primeira versão, clara e parecida com documentação, foi recusada pelo mestre.
- **Símbolos do game-icons.net.** Licença CC BY 3.0, com crédito no rodapé e em `assets/simbolos/CREDITOS.md`.
- **Sem editor de conteúdo.** O conteúdo é editado em arquivo e publicado por Git; um editor exigiria
  login e servidor.

## Roteiro

| Etapa | Situação |
|-------|----------|
| Base comum: estilos, casca, busca, leitor de texto, gerador, verificador e testes | Feita |
| Verbetes de deuses e conceitos | Feita |
| Verbetes de personagens, organizações, itens, shinjus, criaturas e tabela de preços | Feita |
| Mapa pintado, com superfície e subterrâneo, fronteiras dos reinos, divisas e vilas ao aproximar | Feita |
| Uma cidade de baixo para cada um dos 26 reinos, com 50 vilas | Feita |
| Planta com ruas, bairros, lojas e marcos nas 631 localidades, em cima e embaixo | Feita |
| 33 localidades novas nas ilhas e terras vazias | Feita |
| Moon Island conforme a fase da lua | Feita |
| Visual novo em todas as páginas | Feita |
| Reinos e linha do tempo na nova base | Feita |
| Início, livros, acervo e sessões | Feita |
| Retirar `style.css`, `script.js` e `livros.js` | Feita |
| Revisão independente, acessibilidade e celular | Contraste e erros conferidos em 26 endereços, em 1366 e 390 px de largura; mapa testado com mouse e teclado; falta a revisão independente |

## Contradições decididas

Em 25 de dezembro de 2026, com autorização do mestre para decidir. As de peso estão nas decisões 5 e 65 a 73 de
`livros/glossario.md`: Bessemer ao nascer, quem criou o Coração, a entrada da Flor de Lis, a CA do Rinoceronte, Alasther, os
preços de Surass, a espada de absorção, a Rota Costeira do Norte, a gente de Aurora com dois cargos e o altar de Santa
Espiga. Os documentos das sessões ficaram como estavam. As miúdas, só com o texto acertado:

| Onde | O que ficou |
|------|-------------|
| Água Fria e Ermida do Martelo | Nissa Reik é só a aprendiz do tanque. A irmã-mor da Ermida é a Irmã Dagny. |
| Têmpera Velha | Halvard Reik, o Moço, é filho do mestre de Água Fria. |
| Cruz do Carvão | Halda Toll é irmã da mestra de coivara. |
| Bigorna Quebrada | Bruno Talvo é primo das gêmeas do Pouso das Cargas. |
| Ponte dos Prisioneiros | Vurk Uln é primo da taverneira, que é mais nova que ele. |
| Vau do Lingote | Onno Grall é o feitor do Pátio das Barras, na cidade, e desce ao vau para conferir. |
| Casa da Liga | Torda Lim conduz os ensaios e responde a Orbara Vend. |
| Ponta Norte | São três dias de trenó entre Aurora e Vigília Norte, como na rota, e não dois. |
| Lente e Meia-Luz | Os dois Aksel Fell são primos com o mesmo nome. |
| Pedra Branca e Campos de Crosta | Nem a única coisa verde de Salar, nem a única exportação: há o bosque e há o vidro. |
| Vale Verde e Fundo de Vale | As duas vilas, juntas, são as únicas que plantam em Chammonix. |
| Boca de Mina | Teve uma mina, que parou no quarto passo. |
| Poço Seco e Balde Vazio | A água sumiu há trinta anos, em cima e embaixo. |
| Sombra Nova | O Velho das Tâmaras volta anos depois para ver as mudas. |
| Ager e Hollowfield | Amélia Corte mora em Hollowfield e vai às assembleias. O Altar sem Teto não fica mais "a dois dias dali". |
| Rysengard | Halgrim Rast é o mestre-de-veio mais velho; Ynge Rast, o que está há mais tempo no cargo. |
| Pedra do Nome | As doze irmãs guardam e recitam; quem talha é o Irmão Torv Fjunn. |
| Casa da Fita | Enquanto Teo Ferravin socorre na curva, a família toca a Duas Jarras. |
| Cinza do Planalto | O mapa põe a aldeia a dias de Lasthope. O portão que fecha é o da estrada do oeste, e não o da cidade. |
| Sombra do Registro e Papel do Norte | Ficam no primeiro observatório da colônia, longe da cidade. O observatório mudou, o arquivo não. |
| Terraço Baixo | É bairro afastado, por causa da luz das janelas. Quem trabalha nas Torres sobe para vários turnos seguidos. |
| Casa da Fita | Fica na última curva da Descida das Pipas, antes de Barreira. A Curva do Santinho continua perto do Fundo do Vale. Cada carro tombado ganha uma fita em cada nicho. |
| Cinza do Planalto, Céu Claro e Torre Sexta | A arquitetura passou a combinar com o resto da ficha: acampamento, terraço com cemitério e fundação sem torre. |

## Em aberto, à espera do mestre

- **O que foi inventado no mapa.** As fronteiras, as divisas das vilas, serras e rios fora da imagem original, 17 das
  26 cidades de baixo e as 50 vilas de baixo. Também os nomes do relevo dos dois níveis, o lugar exato de cada
  entrada, a escala do mapa (5,2 km por unidade), os jeitos de viajar e a velocidade de cada um, as fichas das 50
  vilas de baixo (com quem procurar) e as descrições do relevo da superfície, em `livros/apendice-relevo.md`.
- **Os tempos escritos.** As 26 rotas entre reinos, as estradas internas e a distância de cada vila até a capital seguem
  agora o cálculo do mapa. Onde a história não cabia mais na distância, ela foi ajustada: o sal vai a Hikåån para salgar o
  peixe no dia da pesca, o minério e o grão seguem de barco, Selo Verde manda raiz e queijo em vez de comida fresca. Os
  três postos de Argus e a Estrada Baixa ficaram em fila, ao sul da fortaleza, e o Monte Koryng encostou na vila.
- **O que foi inventado nas ruas.** As 33 localidades novas, os 1.636 lugares novos da superfície, os 293 de baixo e os
  nomes de ruas e bairros. O traçado de cada planta é calculado, não desenhado à mão.
- **Pontes e travessias.** Onde cada estrada cruza a água, e se é por ponte ou de barco, foi calculado sobre o mapa a
  partir do tempo que o texto já dizia. As pontes não têm nome, menos as que já estavam nos livros.
- **As decisões 78 a 100 do glossário.** O mestre pediu, em 25/12/2026, que tudo o que estava em aberto fosse decidido a
  partir do cânone. Todas levam ✦ e ele pode trocar qualquer uma.
- **Chastiefol.** Os quatro valores que faltavam na ficha: a duração do Guardião, o atributo da Purificação, o dano do
  golpe único de Aumente e a propriedade "luva". Estão com ✦ em `livros/apendice-chastiefol.md`.
- **Moon Island.** O texto de cada fase em `dados/lua.js`. A wiki repete a frase do mestre, "se transformar em um único
  animal", sem dizer por quê nem qual animal.
- **Haubergeron.** A ficha antiga mostra o reino na Era da Redenção, e as ruas e os lugares novos mostram o que sobrou.
- **PDF de Zoe Hurt.** Não está no repositório. O Acervo avisa e leva ao verbete dela.
- **`livros/apendice-reinos.md`.** Continua duplicando `locais.js`, sem gerador.
