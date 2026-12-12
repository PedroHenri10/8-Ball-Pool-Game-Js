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

    this.shotInProgress = false;
    this.turnMadeValidPocket = false;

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
        const canShoot = !this.ballsAreMoving && !this.stick.shot;
        this.stick.update(canShoot);
    }

    for (let s = 0; s < PHYSICS_SUBSTEPS; s++) {
        this.step(DELTA / PHYSICS_SUBSTEPS);
    }

    this.ballsAreMoving = this.balls.some(ball => ball.moving);

    if (!this.ballsAreMoving && this.stick && this.stick.shot) {
        this.stick.reposition(this.whiteBall.position);
        this.switchTurn(); 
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

GameWorld.prototype.handlePocketing = function (pocketedBall, ballIndex) {
    pocketedBall.inHole = true;

    if (pocketedBall.type === 'white') {
    this.balls.splice(ballIndex, 1);
    console.log("FALTA! Bola branca encaçapada.");

    this.whiteBall.position = this.whiteBall.initialPosition.copy();
    this.whiteBall.velocity = new Vector2(0, 0);

    this.balls.push(this.whiteBall); 
    this.switchTurn(); 
    return; 
}


    if (pocketedBall.type === 'black') {
        this.balls.splice(ballIndex, 1); 

        const currentPlayerBallType = this.currentPlayer === 1 ? this.player1BallType : this.player2BallType;
        let playerBallsRemaining = this.balls.some(ball => ball.type === currentPlayerBallType);

        if (playerBallsRemaining) {
            console.log(`Jogador ${this.currentPlayer} encaçapou a bola 8 cedo demais. DERROTA!`);
        } else {
            console.log(`Jogador ${this.currentPlayer} encaçapou todas as suas bolas e a 8. VITÓRIA!`);
        }
        return;
    }

    this.balls.splice(ballIndex, 1); 

    const pocketedType = pocketedBall.type;

    if (this.firstBallPocketed) {
        console.log(`Primeira bola encaçapada: ${pocketedType}. Tipos definidos!`);
        if (this.currentPlayer === 1) {
            this.player1BallType = pocketedType;
            this.player2BallType = (pocketedType === 'red') ? 'yellow' : 'red';
            this.player1Score++;
        } else {
            this.player2BallType = pocketedType;
            this.player1BallType = (pocketedType === 'red') ? 'yellow' : 'red';
            this.player2Score++;
        }
        this.firstBallPocketed = false; 
        return;
    }

    const currentPlayerBallType = this.currentPlayer === 1 ? this.player1BallType : this.player2BallType;
    
    if (pocketedType === currentPlayerBallType) {
        if (this.currentPlayer === 1) this.player1Score++;
        else this.player2Score++;
        
        console.log(`Jogador ${this.currentPlayer} encaçapou sua bola (${pocketedType}). Continua a jogar.`);
    } else {
        if (this.currentPlayer === 1) this.player2Score++;
        else this.player1Score++;
        
        console.log(`FALTA! Jogador ${this.currentPlayer} encaçapou a bola do oponente (${pocketedType}).`);
        this.switchTurn();
    }
};

GameWorld.prototype.switchTurn = function () {
    this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
    console.log(`Agora é a vez do Jogador ${this.currentPlayer}`);
};
