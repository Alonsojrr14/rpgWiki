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
- **Moon Island.** O texto de cada fase em `dados/lua.js`. A wiki repete a frase do mestre, "se transformar em um único
  animal", sem dizer por quê nem qual animal.
- **Haubergeron.** A ficha antiga mostra o reino na Era da Redenção, e as ruas e os lugares novos mostram o que sobrou.
- **Fichas antigas que se contradizem.** Apareceram ao escrever as ruas e não foram mexidas. Nissa Reik é aprendiz do tanque
  em Água Fria e irmã-mor na Ermida do Martelo. Pedra Branca é "a única coisa verde do reino" de Salar, e Poço de Sombra
  fica sob "o único bosque". Vale Verde e Fundo de Vale são, os dois, "os únicos agricultores" de Chammonix. Poço Seco
  secou há trinta anos, e Balde Vazio, embaixo dele, espera a água há vinte.
- **Rota Costeira do Norte.** Passa por Marfim, ao norte de Surass, mas leva a Agnath, que fica ao sul.
- **Bessemer ao nascer.** Morta, na Sessão final pt 1; doente, nos livros.
- **Preços de Surass.** Cinco bebidas têm um preço na lista e outro na descrição, e a espada de absorção
  tem duas fichas. A tabela segue a lista e os verbetes mostram as duas versões.
- **Shinju do Rinoceronte.** CA 19 no compêndio, CA 17 na Sessão 4.
- **Entrada da Flor de Lis.** Na mina de Koryng, no Livro VII; do lado oposto à mina, em `locais.js`.
- **Alasther.** Monge no texto da batalha, aprendiz de mago no Livro IV.
- **PDF de Zoe Hurt.** Não está no repositório. O Acervo avisa e leva ao verbete dela.
- **`livros/apendice-reinos.md`.** Continua duplicando `locais.js`, sem gerador.
