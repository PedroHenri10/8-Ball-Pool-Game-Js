# 8-Ball Pool Game (JS)

Jogo de sinuca 8-ball feito em JavaScript puro, com canvas HTML5. Sem dependências e sem etapa de build.

## Como rodar

Você pode escolher uma das formas abaixo.

**1. Abrir direto no navegador**

Dê dois cliques em `index.html`.

**2. Usar um servidor local (recomendado)**

```powershell
cd c:\Users\PedroHenriqueNunesOl\projetos\8-Ball-Pool-Game-Js
npx http-server . -p 8080
```

Depois acesse `http://localhost:8080`.

Você também pode usar a extensão **Live Server** do VS Code ou do Cursor (botão direito em `index.html` > *Open with Live Server*).

> Os nomes dos arquivos JS são case-sensitive. Se você usar Linux ou GitHub Pages, eles precisam bater exatamente com as tags `<script>` do `index.html`.

## Modos de jogo

- **PLAYER vs PLAYER**: dois jogadores humanos se revezam no mesmo computador.
- **PLAYER vs COMPUTER**: você joga como Player 1 e o computador como Player 2. Há três dificuldades:
  - **EASY**: erra bastante na mira e na força.
  - **MEDIUM**: erra pouco.
  - **HARD**: quase não erra.

## Controles

| Ação | Como fazer |
|---|---|
| Mirar | Mover o mouse |
| Dar força | Segurar o clique esquerdo |
| Tacar | Soltar o clique |
| Reiniciar (após fim de jogo) | Tecla **R** |

O taco só pode ser usado com todas as bolas paradas e na sua vez.

## Regras

- O jogo usa as regras de 8-ball.
- **Abertura:** a primeira bola encaçapada define o grupo de cada jogador. Vermelhas e amarelas são os dois grupos.
- **Vez:** encaçapar uma bola do seu grupo mantém a sua vez. Sem encaçapar nada, a vez passa.
- **Falta:** a vez passa quando você:
  - encaçapa a bola branca;
  - encaçapa uma bola do grupo adversário.
  Nesse caso a bola branca volta para a mesa, em uma posição livre perto do ponto inicial.
- **Bola 8 (preta):**
  - Se você encaçapá-la depois de limpar o seu grupo, vence.
  - Se encaçapá-la antes disso, ou junto com uma falta, perde.
- Antes de definir os grupos, qualquer bola encaçapada conta como sua.

## Estrutura do projeto

```
index.html      Página principal e interface (menus, placar, controles)
style.css       Estilos da página e dos menus
canvas.js       Canvas responsivo: escala e centraliza a mesa 1500x826
Game.js         Loop principal (passo fixo de 60 ticks/s) e reinício
GameWorld.js    Estado da partida: bolas, caçapas, turnos, faltas e regras
Ball.js         Física da bola: movimento, atrito, colisões e tabelas
Stick.js        Taco: mira, carga de força e tacada
AI.js           Inteligência do computador (PLAYER vs COMPUTER)
Assets.js       Carregamento dos sprites
menu.js         Ligação dos botões do menu aos modos de jogo
Vector2.js      Vetor 2D
Color.js        Cores das bolas
input/          Entrada do mouse e estado dos botões
assets/sprites/ Imagens da mesa, bolas, taco e botões
```

## Limitações conhecidas

- A bola branca não pode ser reposicionada pelo jogador ("bola na mão"). Depois de uma falta ela volta perto do ponto inicial.
- Não há tela de pausa.
- O computador não usa efeito (giro) nas tacadas.
- A mesa é só visual: não há som.
