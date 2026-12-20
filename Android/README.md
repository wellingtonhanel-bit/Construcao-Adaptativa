# Vértice para Android · Atol Aurora

**[Baixar Vertice.apk](https://raw.githubusercontent.com/wellingtonhanel-bit/Construcao-Adaptativa/d150f2c4d03d70559718e5e0183c3fb7e0ec59ed/Android/Vertice.apk)** · [Ver código](../Vertice) · [Teste no Android 13](https://github.com/wellingtonhanel-bit/Construcao-Adaptativa/actions/runs/50556731529)

![Tela inicial do protótipo](menu.jpg)

Escolha a habilidade e o setor de pouso, depois toque em **Jogar**. A partida é local, com 99 bots e um jogador. As três imagens desta página são capturas dos testes da versão WebGL em Chromium.

![Entrada pelo planador](voo.jpg)

## Controles

- Mova o controle esquerdo e arraste o lado direito para olhar. No ar, segure **Descer** para acelerar a queda. Toque no radar para abrir ou recolher o mapa.
- Segure o disparo e arraste para ajustar a mira. Toque no nome da arma para alternar entre as três disponíveis. O salto duplo consome a carga do propulsor.
- **Bastião** ergue cobertura temporária. **Vetor** acelera o deslocamento. **Pulso** recupera vida e escudo. Cada habilidade tem seu próprio tempo de recarga.
- Itens vermelhos curam, os azuis reforçam o escudo e os roxos melhoram o dano. Os itens são coletados por aproximação. A zona causa dano fora do limite.

![Partida no Atol Aurora](partida.jpg)

## Verificação

APK de desenvolvimento assinado para Android 8 ou superior. Requer WebView com WebGL. A versão não pede permissão de rede. Não há progresso salvo entre sessões. A próxima compilação pode ter outra chave de teste.

Os 27 testes de lógica incluíram quatro pontos de pouso, proteção das barreiras e três simulações até restar um sobrevivente. Em Chromium, os testes cobriram o menu, a entrada na partida, o mapa, a pausa e o reinício. O [registro da compilação e dos testes no navegador](https://github.com/wellingtonhanel-bit/Construcao-Adaptativa/actions/runs/50555539217/job/155994009331) inclui a verificação de assinatura e a soma SHA-256.

O mesmo APK passou pelo [teste offline no emulador Android 13](https://github.com/wellingtonhanel-bit/Construcao-Adaptativa/actions/runs/50556731529) com Wi-Fi e dados móveis desativados. A 1024 × 512, o menu abriu, o personagem pousou com 100 participantes na arena, a munição caiu de 28 para 27 após o disparo e a pausa abriu. A imagem apresentou margem preta no lado esquerdo do emulador. O WebView registrou avisos de gravação do índice do cache na inicialização.

Em 1520 × 720, o jogo abriu e entrou na arena, mas a conexão com o emulador caiu ao testar a pausa. O registro apontou erro gráfico. O teste menor também usou outra configuração gráfica do emulador. Não foi possível isolar a causa da falha nem medir desempenho em celular físico.

Compilação 819ae955 · 33552 bytes · SHA-256 `16736a16a7347cbd6ee2257c57f2c7c3fbcb61c7f071a13951ede6a665f7db26`

## Referências de design

Usei descrições públicas como referência para a escala da partida e o funcionamento de controles e habilidades. A ilha, os personagens, a interface e o código de jogo são próprios. A base Unity permanece na raiz. A adaptação Android é implementada em Java e WebGL.

- [IGDB, formato de partida](https://www.igdb.com/games/omega-legends/presskit)
- [Level Winner, coleta e controles](https://www.levelwinner.com/omega-legends-guide-tips-cheats-strategies/)
- [BlueStacks, classes de armas](https://www.bluestacks.com/pt-br/blog/game-guides/omega-legends/ol-guia-de-armas-ptbr.html)
- [Codashop, habilidades e defesa](https://news.codashop.com/br/guia-dos-herois-de-omega-legends/)