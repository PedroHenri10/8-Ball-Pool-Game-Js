const DELTA = 1 / 100;

function GameWorld() {
    this.balls = [
    new Ball(new Vector2(1056, 433), COLOR.RED, "red"),
    new Ball(new Vector2(1090, 374), COLOR.RED, "red"),
    new Ball(new Vector2(1126, 472), COLOR.RED, "red"),
    new Ball(new Vector2(1162, 335), COLOR.RED, "red"),
    new Ball(new Vector2(1162, 374), COLOR.RED, "red"),
    new Ball(new Vector2(1162, 452), COLOR.RED, "red"),
    new Ball(new Vector2(1022, 413), COLOR.YELLOW, "yellow"),
    new Ball(new Vector2(1056, 393), COLOR.YELLOW, "yellow"),
    new Ball(new Vector2(1090, 452), COLOR.YELLOW, "yellow"),
    new Ball(new Vector2(1126, 354), COLOR.YELLOW, "yellow"),
    new Ball(new Vector2(1126, 433), COLOR.YELLOW, "yellow"),
    new Ball(new Vector2(1162, 413), COLOR.YELLOW, "yellow"),
    new Ball(new Vector2(1162, 491), COLOR.YELLOW, "yellow"),
    new Ball(new Vector2(1126, 393), COLOR.BLACK, "black"),
    new Ball(new Vector2(413, 413), COLOR.WHITE, "white")
];


    this.pockets = [
        // Centro de cada boca de cacapa e raio de captura do CENTRO da bola.
        // Ficam na borda do pano para que uma bola rente a tabela (centro a
        // 15px da parede) realmente alcance a cacapa.
        { x: 60, y: 60, radius: 36 },
        { x: 750, y: 50, radius: 38 },
        { x: 1440, y: 60, radius: 36 },
        { x: 60, y: 765, radius: 36 },
        { x: 750, y: 775, radius: 38 },
        { x: 1440, y: 765, radius: 36 }
    ];

    // Estado da tacada atual (reiniciado em endShot)
    this.shotOwnPocketed = false;
    this.shotFoul = false;
    this.shotWhitePocketed = false;
    this.shotBlackPocketed = false;

    this.gameOver = false;
    this.winner = null;

    this.whiteBall = this.balls[this.balls.length - 1];
    this.stick = new Stick(new Vector2(this.whiteBall.position.x, this.whiteBall.position.y), this.whiteBall.shoot.bind(this.whiteBall));

    this.table = {
        TopY: 57,
        RightX: 1443,
        BottomY: 768,
        LeftX: 57
    };

    this.player1Score = 0;
    this.player2Score = 0;
    this.currentPlayer = 1;
    this.player1BallType = null; 
    this.player2BallType = null; 
    this.firstBallPocketed = true; 
    this.gameMode = null;
    this.difficulty = null;
    this.firstShotTaken = false;
    this.ballsAreMoving = false;
}

GameWorld.prototype.init = function (mode, difficulty) {
    this.gameMode = mode || 'PvP';
    this.difficulty = difficulty || 'medium';
};

GameWorld.prototype.handleCollisions = function () {
    for (let i = 0; i < this.balls.length; i++) {
        this.balls[i].collideWith(this.table);
        for (let j = i + 1; j < this.balls.length; j++) {
            const a = this.balls[i];
            const b = this.balls[j];
            a.collideWith(b);
        }
    }
};

// Cada update() e um tick de jogo; internamente dividimos em sub-passos para
// que bolas rapidas nao atravessem umas as outras ou as paredes.
const PHYSICS_SUBSTEPS = 5;

GameWorld.prototype.step = function (delta) {
    this.handleCollisions();

    for (let i = this.balls.length - 1; i >= 0; i--) {
        const ball = this.balls[i];
        ball.update(delta);

        for (let p of this.pockets) {
            const dx = ball.position.x - p.x;
            const dy = ball.position.y - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < p.radius) {
                this.handlePocketing(ball, i);
                break;
            }
        }
    }
};

GameWorld.prototype.update = function () {
    if (this.stick) {
        const idle = !this.ballsAreMoving && !this.stick.shot && !this.gameOver;
        const aiTurn = this.isAITurn();
        // Na vez do computador o mouse e ignorado.
        this.stick.update(idle && !aiTurn);
        if (idle && aiTurn) this.updateAI();
        else this.aiTimer = 0;
    }

    for (let s = 0; s < PHYSICS_SUBSTEPS; s++) {
        this.step(DELTA / PHYSICS_SUBSTEPS);
    }

    this.ballsAreMoving = this.balls.some(ball => ball.moving);

    if (!this.ballsAreMoving && this.stick && this.stick.shot && !this.gameOver) {
        this.endShot();
    }
};


GameWorld.prototype.draw = function () {
    if (sprites.background) Canvas.drawImage(sprites.background, new Vector2(0, 0));
    else {
        const ctx = Canvas.getContext();
        if (ctx) {
            ctx.fillStyle = "#006400";
            ctx.fillRect(0, 0, 1500, 826);
        }
    }

    for (let i = 0; i < this.balls.length; i++) this.balls[i].draw();

    if (this.stick) this.stick.draw();
};

// No modo PvC o computador joga como Player 2.
const AI_THINK_TICKS = 70;

GameWorld.prototype.isAITurn = function () {
    return this.gameMode === 'PvC' && this.currentPlayer === 2 && !this.gameOver;
};

GameWorld.prototype.updateAI = function () {
    this.aiTimer = (this.aiTimer || 0) + 1;

    if (!this.aiShot) {
        this.aiShot = chooseAIShot(this, this.currentPlayer, this.difficulty);
    }

    // Mostra o taco apontando antes de bater, como se estivesse "pensando".
    this.stick.rotation = this.aiShot.angle;

    if (this.aiTimer >= AI_THINK_TICKS) {
        this.stick.power = this.aiShot.power;
        this.stick.rotation = this.aiShot.angle;
        this.stick.shoot();
        this.aiShot = null;
        this.aiTimer = 0;
    }
};

GameWorld.prototype.getBallType = function (player) {
    return player === 1 ? this.player1BallType : this.player2BallType;
};

// Chamado pela fisica sempre que uma bola cai na cacapa. Aqui so registramos
// o que aconteceu na jogada; o turno e decidido em endShot(), quando todas as
// bolas param.
GameWorld.prototype.handlePocketing = function (pocketedBall, ballIndex) {
    this.balls.splice(ballIndex, 1);

    if (this.gameOver) return;

    if (pocketedBall.type === 'white') {
        console.log("FALTA! Bola branca encaçapada.");
        pocketedBall.velocity = new Vector2(0, 0);
        pocketedBall.moving = false;
        this.shotWhitePocketed = true;
        return;
    }

    if (pocketedBall.type === 'black') {
        this.shotBlackPocketed = true;
        return;
    }

    const pocketedType = pocketedBall.type;

    // Primeira bola encacapada do jogo define o lado de cada jogador.
    if (this.player1BallType === null) {
        const otherType = (pocketedType === 'red') ? 'yellow' : 'red';
        if (this.currentPlayer === 1) {
            this.player1BallType = pocketedType;
            this.player2BallType = otherType;
        } else {
            this.player2BallType = pocketedType;
            this.player1BallType = otherType;
        }
        this.firstBallPocketed = false;
        console.log(`Primeira bola encaçapada: ${pocketedType}. Tipos definidos!`);
    }

    if (pocketedType === this.getBallType(this.currentPlayer)) {
        if (this.currentPlayer === 1) this.player1Score++;
        else this.player2Score++;
        this.shotOwnPocketed = true;
        console.log(`Jogador ${this.currentPlayer} encaçapou sua bola (${pocketedType}).`);
    } else {
        if (this.currentPlayer === 1) this.player2Score++;
        else this.player1Score++;
        this.shotFoul = true;
        console.log(`FALTA! Jogador ${this.currentPlayer} encaçapou a bola do oponente (${pocketedType}).`);
    }
};

// Procura uma posicao livre (sem sobrepor outras bolas) para recolocar a
// bola branca depois de uma falta.
GameWorld.prototype.findFreeWhitePosition = function () {
    const start = this.whiteBall.initialPosition;
    const isFree = (x, y) => this.balls.every(ball => {
        if (ball === this.whiteBall) return true;
        const dx = ball.position.x - x;
        const dy = ball.position.y - y;
        return Math.sqrt(dx * dx + dy * dy) > BALL_DIAMETER + 2;
    });

    for (let dx = 0; dx <= 300; dx += 10) {
        for (const sign of [0, -1, 1]) {
            for (let dy = 0; dy <= 200; dy += 10) {
                const x = start.x - dx;
                const y = start.y + sign * dy;
                if (x < this.table.LeftX + BALL_RADIUS + 5) continue;
                if (y < this.table.TopY + BALL_RADIUS + 5 || y > this.table.BottomY - BALL_RADIUS - 5) continue;
                if (isFree(x, y)) return new Vector2(x, y);
            }
        }
    }
    return start.copy();
};

// Chamado uma vez quando todas as bolas pararam depois de uma tacada.
GameWorld.prototype.endShot = function () {
    const white = this.whiteBall;

    if (this.shotBlackPocketed) {
        const myType = this.getBallType(this.currentPlayer);
        const hasBallsLeft = myType === null || this.balls.some(ball => ball.type === myType);
        const lost = hasBallsLeft || this.shotWhitePocketed || this.shotFoul;

        this.gameOver = true;
        this.winner = lost ? (this.currentPlayer === 1 ? 2 : 1) : this.currentPlayer;
        console.log(lost
            ? `Jogador ${this.currentPlayer} encaçapou a bola 8 de forma irregular. DERROTA!`
            : `Jogador ${this.currentPlayer} encaçapou todas as suas bolas e a 8. VITÓRIA!`);
        // Se a branca caiu, ela volta pra mesa so para o estado ficar consistente.
        if (this.shotWhitePocketed) this.respawnWhiteBall();
        this.resetShotState();
        return;
    }

    if (this.shotWhitePocketed) this.respawnWhiteBall();

    const foul = this.shotWhitePocketed || this.shotFoul;
    // Continua jogando apenas se encaçapou uma bola propria sem cometer falta.
    if (foul || !this.shotOwnPocketed) {
        this.switchTurn();
    } else {
        console.log(`Jogador ${this.currentPlayer} continua a jogar.`);
    }

    this.resetShotState();
    this.stick.reposition(white.position);
};

GameWorld.prototype.respawnWhiteBall = function () {
    this.whiteBall.position = this.findFreeWhitePosition();
    this.whiteBall.velocity = new Vector2(0, 0);
    this.whiteBall.moving = false;
    this.balls.push(this.whiteBall);
};

GameWorld.prototype.resetShotState = function () {
    this.shotOwnPocketed = false;
    this.shotFoul = false;
    this.shotWhitePocketed = false;
    this.shotBlackPocketed = false;
};

GameWorld.prototype.switchTurn = function () {
    this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
    console.log(`Agora é a vez do Jogador ${this.currentPlayer}`);
};
