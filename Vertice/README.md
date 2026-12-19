# Vértice · Atol Aurora

Experimento solo offline para Android. Uma pessoa enfrenta 99 bots locais na ilha. Arte, interface, personagens e mapa originais. A subpasta Vertice contém a implementação independente em WebGL e Java para WebView. A base Unity permanece na raiz. Não há backend, anúncios, conta nem permissões de rede.

## Jogar

Abra o APK de teste no Android 8 ou mais recente, em um dispositivo com WebView e WebGL. Escolha Bastião (parede temporária), Vetor (avanço) ou Pulso (reparo). Alterne o ponto de partida no botão Pouso e toque no radar durante o jogo para consultar o mapa completo. Conduza o planador com o controle esquerdo e deslize à direita para olhar. Segure Descer para pousar cedo. O último sobrevivente vence.

- Arraste no botão laranja para mirar enquanto dispara. Use a mira circular para ampliar e o botão de seta circular para recarregar. Toque no nome da arma para alternar entre o fuzil Arco, a escopeta Toró e a submetralhadora Faísca. As reservas são ilimitadas.
- Pule duas vezes para acionar o propulsor. O botão à esquerda ativa a habilidade. O número nele indica o tempo até o próximo uso.
- Aproxime-se dos itens vermelhos (vida), azuis (escudo) e roxos (dano). O radar indica tiros próximos. Siga o ponto branco quando a zona avançar.
- No computador abra assets/index.html em um navegador com WebGL. WASD move, arrastar mira, G ou botão direito atira, espaço pula, E ativa habilidade, Q troca de arma, F amplia, R recarrega e Esc pausa.

## Desenvolvimento

Execute em Vertice com Node.js 20+, Python 3, JDK 17, SDK Platform 35 e Build Tools 35.0.0. Configure JAVA_HOME e ANDROID_HOME. Rode `node test.cjs` e `python3 build.py`. Para testar a interface, instale o Playwright e o Chrome e execute `node preview.cjs`. O workflow da branch gera o artefato Vertice-Android. A assinatura de desenvolvimento é temporária em cada máquina de CI. Atualizações com outra chave exigem remover a versão anterior. Não há progresso salvo entre sessões.

## Escopo

Os parâmetros de movimento (6 m/s), salto (1,4 m), gravidade (-20), vida inicial e grade de 2 m vieram da base Construção Adaptativa. Os bots fazem simulação local com atualização menos frequente à distância. Três habilidades, planador dirigível, armas, itens e redução da zona por etapas são adaptações próprias. Os bots começam em terra. Não há equipes, servidores, campanha ou recursos extraídos de outros jogos.
