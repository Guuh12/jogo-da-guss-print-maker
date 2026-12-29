# GUSS Makerverse • 1.6.2 — Bases e mapa maior

Jogo para Android, feito para a Play Store. Funciona offline e não pede permissões. Veja [Gerar o app](#gerar-o-app) para compilar e a [Política de Privacidade](PRIVACIDADE.md).

Os históricos das versões 1.0 a 1.6 mais abaixo são da época em que o jogo era um arquivo HTML para navegador.

## O que mudou na 1.6.2

- **Celular** — O app abre na horizontal. Se o aparelho estiver em pé, o jogo pede para virar a tela. Os gráficos começam em Alta. No celular deitado, vida e local ficam juntos e o HUD ocupa menos o cenário. No buggy, Pets continua visível.
- **Início e Lua** — A partida nova aponta só para a Ruína A. Na Lua, a mochila e as barras de vida e estamina continuam na tela. A pausa tem o botão de som. Em **Meus mundos**, cada partida pode ser exportada.
- **Construção** — As peças da oficina ganharam desenhos próprios. O piso assenta na parte mais alta do terreno. Fora das clareiras, um chão muito inclinado recusa a peça com **Terreno irregular**.
- **Bases** — Há seis clareiras lisas para casa, marcadas como **BASE** no mapa: Oficina, Floresta, Montanha, Deserto, Vulcão e Fluorescente. Árvores, pedras e coletas saem dessas áreas. O vale ao sul da oficina continua fundo.
- **Mapa** — O limite circular passou de 114 para 122 m de raio. A borda continua no mar. As ilhotas, as missões e os 88 suprimentos da espiral ficam nos mesmos lugares.
- **Continuidade** — Os três mundos, o backup do Android e o JSON da 1.6.1 seguem válidos. O formato interno continua 12. No Mundo 1, o jogo ainda lê as chaves antigas da 1.6.1.

A suíte passou nos 150 testes, incluindo as clareiras lisas, o mapa maior e a leitura da partida antiga.

## Como manter sua partida

O jogo guarda até **três mundos**, cada um com sua história, base e mochila. Abra **Meus mundos** no menu inicial ou em **Opções** para criar, renomear, trocar ou apagar. **Continuar** abre o último mundo jogado.

Os mundos ficam no aparelho. Se o backup do Android estiver ativado, o sistema também guarda uma cópia na conta Google do jogador e a devolve ao reinstalar o app ou trocar de celular. Esse backup costuma ocorrer uma vez por dia, então o progresso mais recente pode não estar nele.

Para levar uma partida na hora, abra a pausa e escolha **Salvamentos** e **Exportar partida (.JSON)**. No outro aparelho, escolha **Carregar Save (.JSON)** no menu, selecione o arquivo, confira o resumo e toque em **Usar partida importada**. Ela vai para um espaço vazio. Se os três estiverem ocupados, substitui o mundo atual.

## Expansão da 1.6.1

- **Planeta** — O limite circular passou de 106 para 114 m de raio. Abra o mapa com M ou pelo minimapa. A ilhota do Farol fica a noroeste e a do Arco a sudeste. Em ambas há cobre, poção e essência. Dá para chegar nadando ou de hoverboard. Os cinco locais de missão continuam onde estavam.
- **Lua** — O raio passou de 26 para 28 m. Após concluir a história, use o terminal da nave para viajar à Lua de Baixa Gravidade. A oficina fica no centro da Estação Aurora, sob o letreiro GUSS. A antena gira à esquerda e os painéis solares ficam à direita. Siga as luzes azuis atrás do ponto de chegada até a plataforma de pouso. A cúpula e as instalações externas são elementos de cenário, sem interiores ou novas receitas.
- **Filamento Dourado** — Agora são dez veios. Procure os dois novos perto das luzes do limite, nos lados noroeste e sudeste. Use E ou toque no aviso para extrair. Na oficina, abra a impressora com E. Para retornar ao planeta, abra o diário com J ou toque na missão.
- **Continuidade** — A versão lê a partida da 1.6 e a cópia de segurança quando o navegador compartilha o mesmo armazenamento. Os oito primeiros veios mantêm os prazos anteriores e os dois adicionais começam disponíveis. Para mudar de arquivo ou aparelho, use o JSON. Guarde a cópia da versão anterior para poder voltar a ela.

### Organização e verificação

src/world/Islets.js agrupa o cenário e as colisões das novas ilhotas. src/story/LunarBase.js define a estação, as áreas livres e os limites de movimento da Lua. src/graphics/Cutaway.js mantém o personagem visível quando há cenário na frente da câmera. As partes fixas da estação são agrupadas por tipo de material e a antena gira separadamente.

A suíte de 135 testes inclui sete verificações em tests/expansion.test.mjs. Elas cobrem terreno, colisões, caminhos, salvamento, conversão dos temporizadores lunares e agrupamento de malhas. O jogo também foi verificado no Chromium com teclado e emulação de tela de toque.

## O que mudou na 1.6

### Exploração

- **Fôlego.** Com 100 de estamina e sem bônus, Guss corre por 8 segundos. A corrida volta a ficar disponível com 25 pontos. Quando o fôlego acaba, um traço branco na barra indica esse limite. Caminhar devolve 16 pontos por segundo e parar devolve 20. Na água, nadar devagar recupera 9 pontos por segundo e boiar recupera 12.
- **Quedas e temperatura.** A velocidade vertical tolerada ao pousar subiu de 12 para 13 m/s. Uma queda a 19 m/s tira 36 de vida sem proteção. O frio reduz a velocidade em 30% após 15 segundos. Na região vulcânica o indicador conta o tempo até o próximo ponto de dano.
- **Veículos e jato.** A prancha gasta menos carga em baixa velocidade. A reserva aparece com 15% de carga. A velocidade máxima continua em 2,5 vezes a caminhada. Blubi compensa metade do gasto durante o voo, mesmo com tanque extra. Assim, ele dobra a autonomia sem permitir voo infinito.
- **Coleta.** Suprimentos reaparecem em 35 segundos, cristais e amostras em 60. Prazos iniciados na 1.5 são preservados. Se uma pilha estiver cheia, a interação dá prioridade a um recurso que caiba na mochila. Uma amostra inédita ainda pode ser registrada para a missão e fica no chão até haver espaço.

### Oficina e base

- **Impressora.** Para passar do nível 1 ao 2, use um cobre. Para ir do 2 ao 3, use mais três. Em uma partida nova, basta encontrar um cobre além dos três iniciais se eles forem usados somente na impressora. Na aba Veículos, consulte a direção do cobre mais próximo. O jogo mantém os níveis já conquistados e os trabalhos em andamento.
- **Fila.** Os tempos indicam quando cada peça ficará pronta a partir de agora. Uma fila com 2, 6 e 10 segundos indica que a terceira peça sai em 10 segundos de jogo. A previsão é atualizada conforme o nível e o bônus do Pyron. Os materiais já consumidos aparecem com uma marca de confirmação.
- **Produção automática.** O laboratório reserva uma erva e uma essência. A extrusora reserva uma madeira, mantém até uma bobina verde disponível e para quando as botas estão na fila ou prontas. A fabricação manual pode usar as últimas unidades. Interaja com a máquina para conferir o motivo de uma pausa ou o tempo até a próxima produção.

### Verificação da 1.6

A suíte passou nos 128 testes, incluindo 14 verificações de balanceamento. A corrida foi simulada a 30, 60 e 120 quadros por segundo. No Chromium, a importação de uma partida da 1.5 manteve o progresso completo. Também foram verificados o desbloqueio do buggy, a fila de três peças, a coleta com a pilha cheia, a campanha, a Lua e os comandos em celular simulado.

## Histórico da 1.5

Abra **Opções → Áudio** no menu inicial ou na pausa. O controle **Som do jogo** silencia tudo. Para ouvir o mundo sem a trilha, desligue **Ativar música**. Arraste os controles de volume e solte para ouvir uma amostra. A música começa em 65%, o ambiente em 78% e os efeitos em 85%. Essas preferências ficam no navegador, fora da partida.

- **Música** acompanha a exploração e as cenas da campanha. Durante a exploração, a altura das notas varia entre biomas e o ritmo desacelera à noite.
- **Ambiente** reúne vento, chuva, neve, tempestades espaciais, água, cachoeiras e sons de cada região. Com fones estéreo, aproxime-se de uma cachoeira e gire a câmera para ouvir a direção mudar.
- **Efeitos** incluem as passadas do Guss em pisos diferentes, pousos, entrada na água, braçadas, coletas, companheiros, menus e cenas da campanha. O hoverboard e o buggy têm sons diferentes que respondem à velocidade. A mochila a jato tem um som de propulsão próprio.
- **Impressão 3D** acompanha o deslocamento do bico e as mudanças de camada. Aproxime-se da impressora durante um trabalho para ouvir o motor. Na base, Pyron acelera a impressão e altera o som do motor. Uma sequência curta de notas sinaliza a conclusão.
- O navegador gera o áudio localmente após a primeira interação. A pausa silencia o mundo e mantém os controles do menu disponíveis. O jogo também funciona se o navegador bloquear o áudio.

### Verificação da 1.5

A suíte da 1.5 tinha 114 testes. Os 13 casos de tests/audio.test.mjs cobrem volumes, direção, regiões, clima, passos, água, veículos, impressão, limites de processamento, descarte, indisponibilidade de áudio e recuperação da 1.4.

No Chromium, a importação de um JSON da 1.4 conservou o progresso completo. As verificações incluíram os volumes, a saída estéreo, o silêncio na pausa, o retorno das preferências depois de recarregar, a campanha, o inventário e a passagem pelos itens coletáveis. O toque foi testado em celular simulado, com a tela em pé e deitada.

## Histórico da 1.4

- **Guss** alterna o apoio das botas, movimenta os braços em oposição às pernas e gira o tronco nas passadas. Corra com Shift para ver a mudança de ritmo. Ao saltar, as pernas se recolhem e se estendem antes do pouso. As braçadas, o voo, a coleta e o aceno em repouso também ganharam poses próprias.
- **AstroDog** abana o rabo e mexe as orelhas. **CosmoCat** balança a cauda devagar. **TerraShell** recolhe a cabeça para descansar. **Pyron** bate as asas. **Frosty** balança as nadadeiras. **Blubi** se comprime e movimenta as bolhas. As patas acompanham o chão mesmo quando Guss voa. Os pets selvagens param de andar enquanto dormem.
- **Hoverboard** acompanha a inclinação do terreno. Guss apoia uma bota à frente da outra e abre os braços nas curvas. As duas faixas de néon partem dos propulsores e acompanham o percurso da prancha.
- **Buggy Espacial** inclina a carroceria ao acelerar e frear. O volante acompanha as curvas e as lanternas se iluminam ao frear. As rodas giram conforme a distância percorrida, mantendo os quatro pontos de apoio independentes.
- O mapa, as receitas, as regras de movimento e o formato de salvamento continuam os da 1.3. Use **E** ou o botão de interação para entrar e sair dos veículos. Os itens coletáveis continuam livres para passagem.

### Verificação da 1.4

A suíte da 1.4 tinha 101 testes. Os nove novos testes em tests/animation.test.mjs verificam as poses, o descanso, a adaptação das patas ao relevo, a reutilização das malhas, as rodas, a orientação da prancha, o rastro a 30 e 120 quadros simulados por segundo e a migração de uma cópia de segurança da 1.3.

No Chromium, uma partida exportada pela 1.3 e importada pela 1.4 manteve o progresso completo. A verificação incluiu os seis companheiros, a passagem pelos itens coletáveis, a campanha, a Lua, o inventário e os controles por toque em celular simulado. A taxa de quadros em aparelho físico depende do dispositivo.

## Histórico da 1.3

- Pressione **I** ou toque na mochila. Confira a vida, a estamina e a quantidade máxima por espaço. Cada recurso tem um ícone e uma descrição. Selecione uma poção para ver a ação de cura. A dose só é consumida se houver vida a recuperar.
- Para reorganizar os doze espaços, arraste um item ou selecione dois espaços em sequência. Selecione o mesmo espaço de novo para cancelar. Com o foco na grade, use as setas e Enter. Os nove primeiros espaços correspondem aos atalhos numéricos no computador.
- Em **Receitas**, cada contador mostra quanto há na mochila e quanto a ação consome. Por exemplo, 2/1 significa duas unidades em estoque para uma exigida. O verde indica estoque suficiente e o coral sinaliza falta de material. Os botões se atualizam depois de cada ação.
- No computador, o provador fica ao lado dos recursos. Em telas estreitas, use a aba **Visual** e arraste o modelo para girar. Em **Coleção**, selecione uma carta para ver sua pista ou organizar a exibição das miniaturas encontradas.
- A impressora mostra a distância aproximada e a direção do material em falta para o projeto escolhido quando há uma coleta disponível. A fila exibe o tempo restante e o progresso das peças. A impressão avança ao voltar ao jogo.
- Em **Pausa**, consulte o local, a hora do mundo, as peças instaladas e a coleção. **Salvamentos** reúne as ações de importar e exportar. **Opções** separa áudio, controles, imagem e partida. **Controles** permite consultar os dois guias sem mudar o modo de entrada.
- A versão mantém o mapa, as regras de coleta, as receitas, os veículos, a campanha e o formato de save da 1.2.

### Verificação da 1.3

A suíte da 1.3 continha 92 testes. As verificações em Chromium incluíram exportar uma partida real pela 1.2, importar na 1.3 e comparar o progresso completo. Também foram testados os menus, a troca de posições pelo teclado, arraste e toque, o provador, a criação de poção, a ampliação, a cura, a campanha e o retorno da Lua. As verificações por toque usaram simulação de celular, com a tela em pé e deitada.

## Histórico da 1.2

Esta edição preserva a campanha, o mapa físico, as receitas e as regras de movimento. Para ver as mudanças, visite a impressora no começo da tarde, caminhe até uma das cachoeiras e observe o céu à noite. A tecla M abre o mapa. No Windows, F11 alterna a tela cheia na maioria dos navegadores.

- A cor do céu acompanha a neblina do bioma. As nuvens se deslocam, o sol e a lua ganham halos e uma aurora suave aparece à noite.
- A plumagem do Guss recebe luz de contorno. As sombras ficaram mais suaves, com escurecimento no chão junto à nave, às árvores e às rochas.
- Os tons da água dependem da profundidade. As margens têm linhas de espuma e a superfície reflete a direção do sol ou da lua. As cachoeiras têm uma lâmina curva com faixas de água em movimento.
- Na floresta, as folhas ganham variações de cor e a grama se inclina quando Guss passa. As dunas têm marcas de vento, a neve tem pontos de luz, as fissuras do vulcão brilham e o solo fluorescente recebe manchas luminosas.
- A câmera se eleva perto de margens íngremes para manter o personagem visível. O zoom escolhido continua salvo.
- A qualidade abaixo de 1 simplifica as nuvens, os detalhes de solo e os reflexos no fundo da água. O terreno físico é o mesmo em todas as configurações.

### Verificação da 1.2

Os 86 testes incluem a cobertura de tests/art.test.mjs para profundidade, luz, qualidade reduzida, descarte de texturas, enquadramento e migração da 1.1. Em Chromium, o JSON exportado pela 1.1 voltou com o mesmo progresso na 1.2. A campanha foi verificada com deslocamentos de teste entre ruínas, instalação das cinco peças, decolagem, expedição lunar e retorno. Os testes por toque usaram telas simuladas.

Na vista inicial em 960 × 540 após pular a introdução, a passagem principal do mundo passou de 203.946 triângulos e 170 chamadas de desenho na 1.1 para 199.710 triângulos e 171 chamadas na 1.2. A medição exclui o mapa de sombras. As novas cores e texturas usam cálculos por pixel, então essas contagens não permitem concluir o FPS de um aparelho.

## Histórico da 1.1

- Guss acelera de forma gradual e freia em uma distância curta. Os passos acompanham o deslocamento real, inclusive ao deslizar ao longo de uma parede. A transição para o nado é progressiva.
- O movimento é dividido em trechos curtos para reduzir o risco de atravessar paredes quando um quadro demora. Os itens soltos continuam livres para coleta, inclusive no caminho dos veículos.
- A câmera faz curvas ao redor de Guss, encurta a distância perto de obstáculos e recupera o zoom escolhido aos poucos. O enquadramento acompanha o veículo. O marcador de objetivo evita os painéis de vida, estamina e mapa.
- A vegetação e o chão distantes usam menos triângulos. A versão detalhada do terreno permanece perto do jogador. A câmera parada reaproveita os cálculos de visibilidade do cenário fixo. Os elementos móveis continuam sendo verificados.
- Para usar o progresso da versão 1.0, exporte a partida no arquivo antigo e selecione **Carregar Save (.JSON)** no menu da 1.1. Se o navegador compartilhar o armazenamento local entre os dois arquivos, **Continuar** também pode encontrar a partida antiga. A 1.1 grava em uma chave separada.

### Verificação da 1.1

Na primeira vista jogável após pular a introdução, em Chromium com WebGL e tela de 960 × 540, a passagem principal da cena enviou 241.432 triângulos na 1.0 e 203.946 na 1.1. A contagem exclui o mapa de sombras. Cada versão usou seu próprio enquadramento inicial. Esta comparação mede a geometria de um quadro. O desempenho varia conforme o aparelho e a região do mapa.

Os testes de tests/polish.test.mjs cobrem movimento em passos de 30, 60 e 120 Hz, bloqueio por uma parede fina, zoom, meia-volta da câmera, bordas da malha distante, objetos móveis e recuperação do progresso da 1.0. Os testes por toque foram feitos com telas simuladas no Chromium.

## Modo História

**Iniciar Aventura** e **Novo Jogo** mostram a queda da nave. Use **Pular**, Esc, Enter ou Espaço para ir direto ao jogo. O controle começa ao lado da nave, na Floresta Cristalina. **Continuar** e as importações mantêm a posição e o progresso, sem repetir a abertura.

1. Pressione **J** ou toque no cartão da missão no alto à esquerda. Escolha uma ruína para acompanhar sua distância. **M** abre o mapa geral. Os sinais vão de **A** até **E** e **N** marca a nave.
2. Vá a pé ou a nado até o sinal. Se estiver em um veículo, desembarque. Use **E** ou o aviso na tela para ler o arquivo e selecione **Recuperar peça**. A peça ocupa um espaço da história independente da mochila. Na água, ative o mergulho guiado na boia. Depois da leitura, você volta à superfície.
3. Volte aos destroços. No terminal da nave, instale as peças disponíveis em qualquer ordem. Cada instalação restaura uma parte do casco. Os logs continuam disponíveis no diário. O botão de rastreio do resgate reativa os objetivos de cristais, estrelas e materiais da campanha anterior. Eles são opcionais.
4. Com as cinco peças instaladas, selecione **Decolar para Órbita**. A cena de decolagem libera a expedição lunar, mesmo se for pulada. O terminal permite revisitar a Lua.

| Sinal | Região | Peça |
| --- | --- | --- |
| A | Floresta Cristalina | Comunicador Intergaláctico |
| B | Deserto Vermelho | Sistema de Navegação |
| C | Montanhas Congeladas | Motor de Propulsão |
| D | Fundo do Oceano | Núcleo de Energia |
| E | Cratera Vulcânica | Cristal de Dobra Espacial |

## Lua de Baixa Gravidade

Na Lua, o salto tem gravidade de 4,2 m/s², contra 19 m/s² no planeta. A simulação do planeta fica pausada enquanto você explora. As luzes marcam a borda da área lunar. Use **E** ou toque perto dos veios para extrair duas unidades de Filamento Dourado por vez. Cada veio se renova em 45 segundos de exploração lunar.

Siga a seta até o feixe azul da oficina. As **Botas de Órion** custam 3 filamentos e aumentam a velocidade em 20%. A **Auréola Solar** custa 5, recupera estamina no planeta e aumenta o salto lunar. Os equipamentos são aplicados automaticamente e podem ser usados juntos, por cima do traje escolhido. Pressione **J** ou toque em **Oficina e retorno** de qualquer ponto da Lua para voltar ao planeta. As receitas ficam disponíveis ao se aproximar da impressora. O save guarda a localização lunar, a reserva de ouro, os veios e os equipamentos.

## Passagem livre por itens

Guss, o hoverboard, o buggy e os pets podem atravessar os recursos soltos, as amostras, os cristais, as estrelas, os petiscos, as miniaturas, os baús escondidos e as cápsulas de exploração. Reaparecer dentro de um item também é seguro.

Para coletar, aproxime-se a pé e pressione **E** ou toque no aviso. Ao dirigir, o comando **E** continua servindo para desembarcar. Passar por cima de um item deixa o inventário como estava.

Árvores, rochas do cenário, ilhas, a nave, a impressora e construções da base, inclusive os baús construídos, mantêm as colisões. O sistema de construção reserva os locais de coleta para evitar que uma peça esconda um recurso.

## Correção do Guss e ajustes de desempenho

O efeito que abre a visão da câmera atua apenas no grupo do cenário. Os materiais do Guss, incluindo o capacete, os óculos e os acessórios, ficam fora do recorte. É possível abrir a coleção no menu antes de carregar o mundo.

Em **Opções**, **Resolução dinâmica** começa ligada. Quando os quadros ficam consistentemente lentos, a imagem do mundo pode perder um pouco de nitidez para aliviar a renderização. Com desempenho estável, ela volta aos poucos ao limite da opção **Gráficos**. A interface continua na resolução da tela. Desmarque a opção para usar resolução fixa. O ajuste fica nas preferências locais e não altera o JSON da partida.

O terreno e a grama são enviados em setores visíveis. A vegetação distante, a decoração e as gotas das cachoeiras usam lotes. O mapa, o relevo, as colisões e a posição dos objetos continuam disponíveis à simulação mesmo quando o jogador olha para outro lado.

Para continuar uma partida da 1.5, da 1.4, da 1.3, da 1.2, da 1.1, da 1.0 ou da 0.9.1 em outro arquivo, exporte o JSON em **Importar ou exportar partida** no jogo antigo e escolha **Carregar Save (.JSON)** no novo.

## Menu inicial

A capa PNG e o letreiro SVG são os mesmos do arquivo original. O selo identifica a edição 1.6.2 do Modo História.

- **Iniciar Aventura** aparece se nenhuma gravação válida for encontrada. **Continuar** retoma uma partida disponível, inclusive a cópia de segurança quando necessário.
- **Novo Jogo** começa de imediato quando não há partida. Depois disso, o botão passa a ser **Meus mundos**. Apagar um mundo pede confirmação e permite exportar uma cópia antes.
- **Carregar Save (.JSON)** abre o seletor de arquivos. Escolha o backup, confira o resumo e confirme a importação. Se o navegador abrir somente a janela de transferência, toque em **Importar arquivo JSON**.
- **Coleção Guss3D** mostra a quantidade encontrada e as pistas. O menu permite consultar a coleção mesmo antes de iniciar uma partida. Para mudar a seleção da prateleira, abra a mochila no jogo.
- **Controles** e **Opções** mantêm os atalhos e as preferências do jogo. O botão de som reflete o estado do áudio e usa a mesma preferência salva de Opções.
- A profundidade acompanha o mouse e fica centralizada no toque. A configuração de redução de movimento do sistema desativa as animações do menu.

## Personalizar o Guss

Abra a mochila com **I** ou toque no ícone da mochila. Na tela estreita, escolha **Visual**. Selecione um dos quatro espaços e experimente as opções no modelo 3D. Arraste o pato para girar a prévia ou use as setas. A câmera da prévia vira para as costas quando você escolhe a mochila.

| Espaço | Opções disponíveis desde o início |
| --- | --- |
| Capacete | Sem capacete, Orbital, Boné Maker, Coroa solar |
| Traje | Original, Oceano, Magma, Nebulosa |
| Mochila | Padrão, Expedição, Bateria, Felina |
| Acessório | Nenhum, Lenço, Asas, Órbita |

As 256 combinações são visuais. A capacidade do inventário, a proteção e o voo continuam ligados às melhorias do jogo. Durante a condução do buggy, a mochila fica oculta para dar espaço ao assento e reaparece ao sair. Cada escolha é salva assim que você a aplica.

## Miniaturas Guss3D e Prateleira de Exibição

1. Abra **Coleção** na mochila e selecione uma das dez cartas secretas da Série Órbita para ler uma pista. Algumas miniaturas ficam nas ilhas flutuantes e exigem voo.
2. Procure o brilho perto do esconderijo e use **E** ou toque em **Coletar miniatura**. A descoberta ocupa um lugar no álbum e deixa os espaços de materiais livres.
3. Abra **Construir** com **B** ou pelo botão na tela. Escolha **Prateleira de Exibição** no fim da lista. Ela custa uma unidade de madeira. Gire com **R** e confirme com **E** ou use os botões de toque.
4. Interaja com a prateleira para ver a coleção de frente. **Organizar coleção** abre o álbum. Selecione uma peça e use **Guardar** ou **Expor**. As peças novas aparecem automaticamente em todas as prateleiras, com cinco posições por fileira. Você pode desmontar e reconstruir a prateleira sem perder nenhuma descoberta.

## Veículos e oficina

1. Aproxime-se da impressora central e pressione **E** ou toque no aviso. Na aba **Veículos**, escolha um projeto. A miniatura mostra o próprio modelo do jogo. **Holograma** coloca a peça na mesa quando a impressora está livre.
2. Na parte superior toque na melhoria de nível. O nível 2 custa um cobre. O nível 3 custa mais três. As partidas novas começam com os três cobres.
3. A coluna de recursos mostra as unidades na mochila e a quantidade necessária. A lista de coleta indica a direção e a distância até o cristal, a pedra ou o cobre mais próximo. N, S, L e O indicam os pontos cardeais. Use a bússola do minimapa.
4. Use **Extrudar** em cada linha ou **Extrudar e imprimir** para concluir a receita de uma vez. Bobinas prontas têm prioridade. Sem todos os componentes, a impressão não consome nenhum deles.
5. Volte ao jogo para avançar a fila. Há espaço para três projetos. Pyron na base continua a dobrar a velocidade. A primeira impressão de um veículo já libera a garagem, mesmo antes de fabricar o jato.

| Projeto | Nível | Filamento | Custo sem bobinas prontas |
| --- | --- | --- | --- |
| Hoverboard | 2 | Uma bobina azul | 3 cristais azuis |
| Buggy Espacial | 3 | Uma bobina cinza e uma azul | 2 pedras e 3 cristais azuis |

### Condução

- Em espaço livre, use **E** para montar ou desembarcar. Com o veículo estacionado, aproxime-se dele para montar novamente. Os avisos de coleta e da impressora têm prioridade quando Guss está a pé.
- **V** abre a garagem para chamar um veículo ou recolher o que está estacionado. Há um veículo ativo por vez. Os projetos ficam disponíveis e o porta-malas preserva o conteúdo ao trocar de veículo.
- Dirija com WASD ou pelo controle virtual e arraste a câmera para mudar a direção de referência. No celular use os botões Garagem, Carga, Faróis e o aviso amarelo.
- A prancha usa a bateria compartilhada com o jato. A velocidade máxima é de 2,5 vezes a caminhada normal. A autonomia em velocidade máxima é de cerca de 20 segundos, ou 40 com tanque extra. Ao parar de usar a prancha, a bateria recarrega no solo e ao nadar. Ao esgotar, Guss desembarca automaticamente.
- O buggy só anda em terra. **F** alterna os faróis. A garagem permite retornar ao modo automático, que usa o horário do planeta. **C** abre o porta-malas ao dirigir ou perto do buggy estacionado. Toque em uma pilha da mochila para guardar ou em uma pilha do porta-malas para retirar. Há 16 espaços independentes de até 64 unidades. Uma transferência parcial mantém o saldo na origem.
- O jogo testa as laterais e as áreas próximas antes de desembarcar. Confere o caminho, o espaço para Guss, a inclinação e os limites do mapa. Se não houver saída segura, a montagem ou o avanço pode ser bloqueado. Na água, Guss desembarca nadando.

## Companheiros

Os companheiros seguem o relevo com passos independentes e entram na água quando necessário. Ao pular ou voar, Guss pode subir enquanto o companheiro continua no chão.

Abra **Pets** com P ou toque no botão durante a exploração. Escolha **Rastrear alimento**. O círculo do minimapa aponta o primeiro destino. Aproxime-se e pressione E ou toque no aviso para coletar. O rastreio passa para a criatura. Use o mesmo comando perto dela para oferecer o alimento. Só a domesticação consome o petisco.

| Companheiro | Onde encontrar | Alimento | Habilidade |
| --- | --- | --- | --- |
| AstroDog | Floresta Cristalina | Erva solar | Indica o cristal azul mais próximo. |
| Blubi | Floresta Fluorescente | Geleia de néon | Mantém a rede ligada à noite quando fica na base. Ao seguir Guss, recarrega o jato. |
| Pyron | Região Vulcânica | Pimenta de brasa | Na base dobra a velocidade da impressora em qualquer nível. Por perto reduz o calor em 80%. Também acelera o deslocamento no vulcão enquanto acompanha Guss. |
| Frosty | Montanhas Congeladas | Amora glacial | A aura de 5 m evita e desfaz o congelamento. Recupera estamina quando acompanha Guss no gelo. |
| CosmoCat | Deserto Vermelho | Figo do deserto | Mia ao detectar um tesouro em um raio de 27 m. Marca baús em dourado e cápsulas em ciano. Continua rastreando pérolas. |
| TerraShell | Floresta Cristalina | Trevo de cristal | O casco leva 12 pilhas. Também dobra a capacidade por espaço da mochila enquanto acompanha Guss. |

Os cinco petiscos novos ficam no menu Pets. A erva solar continua na mochila e também serve para as poções. Os companheiros já domesticados na versão 0.8 continuam disponíveis após a importação da partida.

- **Na base** use Deixar na base para ativar os bônus. Blubi e Pyron podem trabalhar simultaneamente enquanto outro companheiro segue Guss. Blubi prioriza o gerador, depois o painel solar e pode alimentar a rede diretamente. Pyron acelera inclusive um trabalho em andamento, sem mudar os custos. Chamar retira a criatura da base. Descansar libera o espaço de acompanhante.
- **Temperatura** após 15 segundos no frio, a velocidade em terra cai 30%. Na região vulcânica, o calor tira um ponto de vida após 15 segundos e a cada 3 segundos seguintes. Com Pyron, o calor se acumula cinco vezes mais devagar. Sair da área ou entrar na água interrompe o acúmulo. O indicador mostra o tempo restante.
- **Tesouros** há seis baús escondidos e seis cápsulas tecnológicas. Todos podem ser abertos de perto com E ou toque. Com CosmoCat seguindo Guss, o minimapa e o mapa grande (M) mostram os tesouros detectados. O alerta sonoro respeita a opção de som. Se a mochila não comportar o conteúdo, libere espaço e tente de novo.
- **Casco móvel** chame TerraShell e use Abrir casco em Pets ou na mochila (I). Selecione um item na parte de baixo para guardar ou um espaço na parte de cima para retirar. Cada espaço aceita até 16 unidades de um recurso. A troca de companheiro mantém a carga. Chame TerraShell de novo para acessá-la.

## Exploração e impressão 3D

- Corra com Shift ou empurre o controle virtual até a borda. A câmera acompanha com suavização e aumenta a distância em até 0,9 unidade. Ao desacelerar ela volta ao zoom que você escolheu. Uma queda forte em terra causa uma vibração curta. A preferência de redução de movimento do dispositivo desativa essa vibração e o afastamento automático.
- Faça uma curva enquanto corre. Guss inclina o tronco e compensa com a cabeça. O corpo se estica no salto e comprime no pouso. Os passos deixam partículas que variam com o terreno. Na água continuam a animação de nado e a esteira.
- Aproxime-se da impressora central e pressione E ou toque no aviso. Use Holograma depois de selecionar uma receita para inspecionar o holograma sem gastar material. Enquanto há uma impressão em curso, a mesa fica reservada ao trabalho atual. A bancada da base continua dando acesso à fila.
- Para a primeira impressão, colete três cristais azuis e selecione a mochila a jato. A máquina mostra o progresso em 36 camadas. A área que falta imprimir continua visível como holograma. A bobina troca de cor de acordo com o material e afina até o fim do trabalho. A animação usa o mesmo tempo da fila e retoma o progresso de um JSON importado.
- Durante a impressão, mova o personagem, arraste a câmera ou use Voltar ao Guss para explorar. O trabalho continua. A fila aceita três projetos. Os menus pausam a simulação.
- Visite a floresta, as montanhas, o deserto, o vulcão, a mata fluorescente e o oceano. A cor e a densidade da neblina variam com a região, a luz e o clima.

## Partidas

Abra a pausa com Esc ou o botão de pausa e escolha **Salvamentos**. Também há acesso nas opções iniciais. Exporte o JSON antes de trocar de aparelho ou desinstalar o app. O jogo não envia partidas a um servidor.

- O relógio conta 120 segundos de jogo ativo, sem contar menus ou o avanço de tempo da cama. O ícone de disquete com “Salvo” confirma o automático. Operações como coleta, construção, impressão concluída, pausa e saída também gravam o progresso.
- Cada mundo usa uma chave local própria, que não muda com a versão. O sistema tenta carregar a cópia principal e depois o backup da gravação anterior. No Mundo 1, tenta em seguida as chaves da 1.6.1, da 1.6, da 1.5, da 1.4, da 1.3, da 1.2, da 1.1, da 1.0, da 0.9.1, da edição Veículos e das séries 0.9, 0.8 e 0.7, se disponíveis na origem atual. Se o navegador bloquear a gravação, exporte manualmente antes de sair.
- O formato interno 12 aceita arquivos desta edição, da 1.5, da 1.4, da 1.3, da 1.2, da 1.1, da 1.0 e das séries 0.3 a 0.9, incluindo a 0.8 Veículos. As versões anteriores à 1.0 recebem o diário sem peças. Os dados de aparência e coleção são mantidos quando disponíveis. Um navegador pode isolar o armazenamento de cada HTML local. Para continuar a partida anterior, abra o jogo antigo, exporte o JSON e importe-o nesta edição. Há suporte ao estado antigo sem envelope. Para importar, confira o resumo e confirme a substituição. Exporte uma cópia da partida atual antes de confirmar.
- Os campos gameVersion, version e formatVersion registram, respectivamente, edição, versão interna e formato. O checksum do progresso detecta alterações acidentais e não é uma assinatura criptográfica. O limite de importação é 256 KiB.

## Organização do projeto

| Pasta | O que fica nela |
| --- | --- |
| `src/game.js` | Ponto de entrada: inicia o jogo, trata os eventos e roda o ciclo de quadros |
| `src/index.html` | Página base usada pelo build |
| `src/core/` | Balanceamento, salvamento, validação do estado, versão e descarte de recursos |
| `src/world/` | Mapa, terreno, biomas, ilhotas, clima, física e amostras da expedição |
| `src/graphics/` | Modelos 3D, materiais, partículas, câmera, visibilidade e resolução |
| `src/player/` | Movimento, animação, visual e nado do Guss |
| `src/inventory/` | Itens, vida e estamina, mochila, ícones e coleta |
| `src/companions/` | Pets: regras, comportamento, poses e menu |
| `src/vehicles/` | Hoverboard e buggy: condução, modelos e garagem |
| `src/workshop/` | Impressora 3D, receitas, construção da base e produção |
| `src/collection/` | Miniaturas, álbum e provador |
| `src/story/` | Campanha, ruínas, diário, cenas, nave e Lua |
| `src/ui/` | Menu inicial, painéis gerais e mapa |
| `src/audio/` | Volumes, sons do ambiente e sintetizador |
| `src/styles/` | Arquivos CSS |
| `src/assets/` | Imagens |
| `src/platform/` | Ligação com o Android: botão Voltar, exportar arquivo e aviso de WebView antigo |
| `android/` | Projeto Android: permissões, ícones, versão e assinatura |
| `loja/` | Ícone, banner e capturas para a página da Play Store |
| `PRIVACIDADE.md` | Política de Privacidade. O build copia o texto para **Opções → Política de Privacidade** |
| `.github/workflows/` | Compilação do app pelo GitHub |
| `tests/` | Testes automatizados |

A pasta `www/` é gerada pelo build. Não edite os arquivos dela.

Ao criar um arquivo, coloque-o na pasta do assunto que ele trata. Um arquivo CSS novo também precisa ser incluído na lista de `build.mjs`.

- src/core/Balance.js centraliza os custos, tempos e limites. src/inventory/Gathering.js resolve a prioridade de interação, o registro de amostras e a reposição.
- src/workshop/Production.js verifica as reservas e o estado das máquinas. src/workshop/Recipes.js gerencia o custo de melhorias, a previsão cumulativa e o avanço da fila.
- tests/balance.test.mjs cobre a estamina, os riscos ambientais, a bateria, a coleta, as máquinas e a restauração da partida da 1.5.

- src/audio/Audio.js controla o dispositivo, o volume, as prévias e as cenas. src/audio/Soundscape.js traduz posição, clima, movimento e progresso de impressão em sons.
- src/audio/Synth.js reutiliza uma amostra de ruído e seis fontes contínuas durante o jogo. O limite de 28 sons curtos simultâneos evita o acúmulo de fontes. A atualização contínua do ambiente e dos motores ocorre até 20 vezes por segundo. Passos e trocas de camada seguem a simulação.

- src/player/CharacterMotion.js anima o modelo do Guss. src/player/Player.js calcula a transição de salto. src/graphics/Effects.js sincroniza as partículas com as passadas.
- src/workshop/modules.js cria as articulações dos pets, src/companions/Creature.js controla os trajetos e o descanso e src/companions/PetMotion.js aplica as poses de cada espécie.
- src/vehicles/Rovers.js usa as alturas de src/vehicles/Drive.js para orientar os veículos e o piloto e atualizar as duas faixas de néon.

- src/ui/Interface.js controla os guias, os resumos de progresso e os ajustes visuais. src/styles/Interface.css define a apresentação e a adaptação a telas pequenas.
- src/inventory/ItemArt.js reúne os desenhos em SVG usados pela barra de atalhos, a mochila, os compartimentos e a impressora. src/inventory/BagUI.js usa os custos do jogo para exibir as exigências das receitas.
- tests/interface.test.mjs verifica ícones, atalhos, custos, progresso, guias de controles e leitura da cópia anterior da 1.2.

- src/graphics/ArtDirection.js gera texturas locais e reúne os materiais do céu, da água, das quedas e do relevo. A textura de profundidade usa uma amostra por vértice do terreno. A semente do padrão visual é independente da geração do mapa.

- src/story/StoryData.js define os sinais, os textos e a validação do progresso. A ordem dos bits das peças e dos equipamentos é estável entre saves.
- src/story/Ruins.js instala as ruínas e o console da nave. src/story/Starship.js gera o casco, os componentes e o holograma. src/story/Journal.js e src/styles/Story.css cuidam do diário, do terminal e da oficina lunar.
- src/story/Cinema.js anima a abertura, o mergulho e a decolagem. src/story/Orbit.js cria o espaço, o planeta, as nuvens e os efeitos. As cenas compartilham um renderizador e liberam os objetos temporários ao terminar ou pular.
- src/story/Moon.js administra a expedição, a gravidade, os veios e os modelos lendários.
- tests/story.test.mjs verifica a migração, o acesso aos biomas, as trocas de peças e a persistência da Lua.

- src/ui/MainMenu.js liga os botões ao fluxo da partida, atualiza o contador e prepara as partículas. src/styles/MainMenu.css contém os estilos, as animações e as adaptações de tela.
- tests/menu.test.mjs verifica a escolha do botão principal e a contagem com partidas novas, antigas e recuperadas.
- src/game.js coordena a aplicação, os eventos e o ciclo de quadros.
- Os locais de coleta ficam em `map.pickupSites`, separados de `map.solids`. O primeiro conjunto evita sobreposições ao construir. A física de movimento consulta apenas os obstáculos do cenário, as estruturas e os veículos estacionados.
- tests/collectibles.test.mjs testa a passagem por recursos e a colisão dos veículos com paredes. tests/physics.test.mjs cobre o reaparecimento, o piso da ilha e o terreno.
- src/player/Player.js controla movimento, nado, salto, voo, pouso e estamina.
- src/world/world.js cria o mundo com World. src/world/terrain.js, src/world/wilds.js, src/world/climate.js e src/world/physics.js cuidam do terreno, das regiões, do clima e das colisões.
- src/player/Equipment.js cria as peças do mascote e aplica os visuais durante o jogo.
- src/collection/Lookbook.js monta o seletor de aparência, o álbum e a vista frontal da prateleira. As prévias reutilizam o renderizador do jogo.
- src/collection/Figures.js define os dez modelos, as pistas e os esconderijos. Cada modelo compartilha sua geometria entre o mapa, o álbum e as prateleiras.
- tests/personalization.test.mjs cobre as combinações, a coleta, o descarte de recursos, os saves e a reconstrução da prateleira.
- src/inventory/Inventory.js controla a mochila. src/inventory/survival.js implementa itens, cura e capacidade.
- src/workshop/Printer3D.js coordena a fila e a mesa. src/workshop/Recipes.js calcula custos e consumo. src/workshop/WorkshopUI.js monta o catálogo e renderiza miniaturas sob demanda.
- src/vehicles/Drive.js reúne os raios verticais sobre os triângulos do mapa, a suspensão, o movimento, o desembarque e as transferências de carga.
- src/vehicles/Rovers.js contém os modelos dos veículos, os faróis e as fitas de luz. src/vehicles/Vehicles.js controla os comandos, o estacionamento e a garagem.
- tests/vehicles.test.mjs cobre as receitas, o consumo, as paredes, a posição de saída, a água, as rodas, o porta-malas, o salvamento e a posição dos pets.
- src/workshop/PrintStudio.js calcula o alcance do bico por camada, aplica o plano de corte e desenha os hologramas, a bobina e o extrusor.
- src/graphics/CameraRig.js controla o acompanhamento, a vibração de queda e a câmera da impressora.
- src/graphics/Effects.js centraliza as partículas reutilizáveis e a neblina atmosférica.
- src/graphics/models.js contém a animação procedural e a geometria do mascote.
- src/workshop/Building.js gerencia construção, desmontagem, energia, armazenamento e produção.
- src/companions/Creature.js contém a classe compartilhada pelas seis espécies. Cada criatura usa um modelo combinado e o mesmo ciclo de atualização do jogo. A aura e a ligação de energia reutilizam geometria.
- src/companions/companions.js reúne biomas, alimentos, domesticação, funções na base, temperatura, tesouros e casco. Os índices das espécies são os mesmos da 0.8.
- src/companions/CompanionMenu.js monta a interface de companheiros e de transferência. src/ui/cartography.js desenha as marcas do guia e do CosmoCat.
- src/workshop/maker.js coordena os menus da oficina e companheiros. src/core/workshopState.js valida o estado desses sistemas.
- src/core/SaveSystem.js valida o JSON, controla o relógio e mantém os três mundos, cada um com uma cópia local anterior. src/ui/Worlds.js desenha a tela Meus mundos.
- WorldsPlugin.java copia cada gravação para `files/mundos`. Só essa pasta entra no backup do Android, conforme os arquivos em `android/app/src/main/res/xml/`. Na abertura, um espaço vazio é preenchido com o arquivo, se houver. tests/worlds.test.mjs cobre os mundos.
- src/graphics/Resolution.js ajusta a escala do mundo com base no tempo dos quadros e no limite gráfico escolhido.
- src/graphics/SurfaceCulling.js reúne os índices do relevo e da grama em setores, preservando os vértices das bordas. Reutiliza o mesmo buffer e só o atualiza quando muda a visibilidade ou o nível de detalhe dos setores.
- tests/rendering.test.mjs verifica os materiais do personagem, o recorte do cenário, as cores das peças, o retorno da vegetação, os triângulos e a resolução dinâmica.
- src/graphics/Visibility.js testa a distância e o volume visível da câmera. As matrizes visíveis de árvores e rochas são reunidas nos lotes já existentes. Os grupos externos dos itens preservam o estado de coleta. Abaixo da qualidade normal as distâncias são reduzidas em 20%.
- src/core/resources.js distingue recursos exclusivos dos compartilhados. Ao desmontar uma peça, somente a instância removida é liberada. O descarte geral ocorre ao sair da página quando ela não será mantida em cache.

## Gerar o app

### Pelo GitHub, sem instalar nada

1. Envie as mudanças para o GitHub.
2. No repositório, abra **Actions → App Android → Run workflow**.
3. Ao terminar, abra a execução e baixe **guss-teste-apk** para instalar no celular. Com a chave configurada, aparece também **guss-play-store-aab**, o arquivo que vai para a Play Store.

### Chave de assinatura

A Play Store só aceita o app assinado com a sua chave. Crie a chave uma única vez, fora da pasta do projeto, e guarde uma cópia do arquivo e da senha em local seguro:

```sh
keytool -genkeypair -v -keystore guss.jks -alias guss -keyalg RSA -keysize 4096 -validity 10000
```

Use a mesma senha para o arquivo e para a chave. No GitHub, em **Settings → Secrets and variables → Actions**, crie dois segredos:

- `ANDROID_KEYSTORE_BASE64`: o conteúdo de `guss.jks` em base64. No PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\guss.jks")) | Set-Clipboard`
- `ANDROID_KEYSTORE_PASSWORD`: a senha da chave.

Nunca envie o arquivo `guss.jks` para o repositório.

### No computador

Use Node.js 24 e o Android Studio. Execute na pasta do projeto:

```sh
npm ci
npm test
npm run build
npx cap open android
```

### Nova versão

Altere a versão em `package.json`, em `src/core/version.js` e no rodapé de `src/index.html`. Atualize também os testes que conferem `gameVersion`. O número interno exigido pela Play Store aumenta sozinho a cada execução no GitHub. As partidas continuam nas mesmas chaves, sem ajuste no salvamento. Mantenha a versão anterior na lista de chaves antigas do Mundo 1.

### Testes

Os testes de tests/creatures.test.mjs verificam os seis habitats, a domesticação, os bônus, as transferências de carga e a migração da 0.8. A instalação de dependências requer internet. Os testes de unidade cobrem as regras de jogo, a persistência, a validação, o descarte e o retorno dos objetos à cena. Para comparar desempenho, repita a mesma rota com o mesmo aparelho, câmera, qualidade, horário e clima. O custo de renderização depende do hardware.

## Controles por toque

Em Opções escolha Automático, Toque ou Teclado e mouse. O controle da esquerda move Guss. Leve até a borda para correr. Arraste o cenário para girar a câmera e use dois dedos para o zoom. Toque na seta para pular e segure para voar com a mochila a jato. O botão com o frasco usa uma poção independente da ordem da mochila. Se o aparelho ficar lento escolha gráficos Econômicos.

## Vida e estamina

Abra a mochila com I. Uma erva solar e uma essência produzem uma poção. Procure também frascos vermelhos com cruz branca. Use o atalho 3 na disposição inicial, ou selecione a poção na mochila. Cada dose recupera até 55 pontos. Com vida cheia a dose é preservada. A estamina se recupera ao desacelerar. Ao importar a 0.4, os antigos estoques de comida, água e kits viram ervas, essências e poções, nessa ordem.

## Movimento

Use WASD, Shift para correr ou nadar rápido, Espaço para saltar e E para interagir. Segure Espaço para voar depois de instalar a mochila a jato. Arraste para girar a câmera, use a roda do mouse para ajustar a distância e M para abrir o mapa. Esc pausa ou volta. Em telas de toque use os botões e o controle virtual.

## 0.5 • Oficina

Colete três cristais azuis e aperte E junto à impressora. Imprima a mochila diretamente ou faça o filamento azul antes. Há sete filamentos, seis equipamentos e dois veículos. Melhore a impressora com cobre para liberar novos projetos. A fila aceita três trabalhos e avança quando o jogo está em movimento. Cada equipamento concluído é instalado automaticamente.

## 0.6 • Base

Partidas novas desta edição começam com seis madeiras, cinco pedras e três cobres para experimentar a construção. Pressione B e escolha uma peça. Mire com a câmera, gire com R e confirme com E quando a prévia ficar verde. Esc cancela. Use pisos para encaixar paredes, portas, janelas e tetos. Aproxime-se de uma peça e use E para interagir ou desmontar. Esvazie baús e retire as peças sobre um piso antes de desmontá-lo. Limite de 100 peças por partida.

A horta produz ervas. O gerador fornece energia contínua e o painel solar funciona durante o dia. A rede alimenta luminárias, laboratório e extrusora. A cada 30 segundos de jogo, o laboratório usa erva e essência da mochila para fazer poções e a extrusora usa madeira para gerar filamento verde. A cama avança 12 horas. A garagem serve como ponto de retorno após o resgate.

## Créditos

Guss foi adaptado da identidade visual da Guss Print Maker. O modelo 3D é construído com formas geométricas no próprio jogo. Three.js usa a licença MIT. As fontes Titan One e Nunito usam a SIL Open Font License. O Capacitor usa a licença MIT. Os textos das licenças estão incorporados no app.
