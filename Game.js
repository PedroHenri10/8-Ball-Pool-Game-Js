function Game() {
    this.gameWorld = null;
    this.gameMode = null;
    this.difficulty = null;
    this._running = false;
}

Game.prototype.init = function (mode, difficultySetting) {
    this.gameMode = mode || 'PvP';
    this.difficulty = difficultySetting || 'medium';
    this.gameWorld = new GameWorld();
    this.gameWorld.init(this.gameMode, this.difficulty);
    console.log("Game initialized in mode:", this.gameMode, "difficulty:", this.difficulty);

    if (this.gameWorld.whiteBall) {
        this.gameWorld.stick.reposition(this.gameWorld.whiteBall.position);
    }
};

// Recomeca a partida com o mesmo modo e dificuldade (o loop continua rodando).
Game.prototype.restart = function () {
    this.init(this.gameMode, this.difficulty);
};

document.addEventListener('keydown', (event) => {
    if (event.key === 'r' || event.key === 'R') {
        if (PoolGame.gameWorld && PoolGame.gameWorld.gameOver) PoolGame.restart();
    }
});

// A simulacao roda em passo fixo (60 ticks/s), independente da taxa de
// atualizacao do monitor (60/120/144 Hz).
const TICK_MS = 1000 / 60;
const MAX_FRAME_MS = 100;

Game.prototype.mainLoop = function (now) {
    if (!this.gameWorld) return;

    if (now === undefined) now = performance.now();
    if (this._lastTime === undefined) this._lastTime = now;
    this._accumulator = (this._accumulator || 0) + Math.min(now - this._lastTime, MAX_FRAME_MS);
    this._lastTime = now;

    Canvas.beginDrawing();

    while (this._accumulator >= TICK_MS) {
        this.gameWorld.update();
        Mouse.reset();
        this._accumulator -= TICK_MS;
    }
    this.gameWorld.draw();
    
    Canvas.endDrawing();
    
    this.updateUI();

    requestAnimationFrame(this.mainLoop.bind(this));
};

Game.prototype.updateUI = function () {
    const scoreEl = document.getElementById('score');
    const curEl = document.getElementById('current-player');
    if (scoreEl) scoreEl.textContent = `Player 1: ${this.gameWorld.player1Score} | ${this.gameWorld.player2Score} :Player 2`;
    if (curEl) {
        const w = this.gameWorld;
        if (w.gameOver) {
            curEl.textContent = `Fim de jogo! Player ${w.winner} venceu (aperte R para jogar de novo)`;
        } else {
            const type = w.getBallType(w.currentPlayer);
            const typeLabel = type === 'red' ? ' (vermelhas)' : type === 'yellow' ? ' (amarelas)' : '';
            curEl.textContent = `Current Player: ${w.currentPlayer === 1 ? 'Player 1' : 'Player 2'}${typeLabel}`;
        }
    }
};

let PoolGame = new Game();

function startGame(mode, difficulty) {
    PoolGame.init(mode, difficulty);
    PoolGame.mainLoop();
}

document.addEventListener('DOMContentLoaded', () => { 

    loadAssets(() => {
        console.log("Todos os assets carregados! Jogo pronto para iniciar.");
        const menu = document.getElementById('menu-overlay');
        if (menu) menu.style.display = 'flex';
    });
});