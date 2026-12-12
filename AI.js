// IA simples do modo PLAYER vs COMPUTER.
// Escolhe uma bola propria e uma cacapa, calcula a posicao "fantasma" da branca
// no momento do impacto e mira nela, evitando trajetorias bloqueadas.

const AI_AIM_NOISE = { easy: 0.10, medium: 0.04, hard: 0.012 };
const AI_POWER_NOISE = { easy: 0.25, medium: 0.12, hard: 0.04 };
// Distancia total percorrida por uma bola = velocidade inicial * 0.625
// (atrito de 1.6% a cada 1/100 s, ver Ball.update).
const AI_DISTANCE_PER_POWER = 0.625;

function distancePointToSegment(p, a, b) {
    const ab = b.subtract(a);
    const lenSq = ab.dot(ab);
    if (lenSq === 0) return p.subtract(a).length();
    let t = p.subtract(a).dot(ab) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const closest = a.add(ab.mult(t));
    return p.subtract(closest).length();
}

function aiPathIsClear(world, from, to, ignoreBalls) {
    return world.balls.every(ball => {
        if (ignoreBalls.includes(ball)) return true;
        return distancePointToSegment(ball.position, from, to) > BALL_DIAMETER - 2;
    });
}

function aiGetTargets(world, player) {
    const myType = world.getBallType(player);
    let targets;
    if (myType === null) {
        targets = world.balls.filter(b => b.type === 'red' || b.type === 'yellow');
    } else {
        targets = world.balls.filter(b => b.type === myType);
        if (targets.length === 0) targets = world.balls.filter(b => b.type === 'black');
    }
    return targets;
}

// Retorna { angle, power } para a tacada da IA.
function chooseAIShot(world, player, difficulty) {
    const white = world.whiteBall;
    const targets = aiGetTargets(world, player);
    const table = world.table;
    let best = null;

    for (const target of targets) {
        for (const pocket of world.pockets) {
            const pocketPos = new Vector2(pocket.x, pocket.y);
            const toPocket = pocketPos.subtract(target.position);
            const toPocketLen = toPocket.length();
            if (toPocketLen === 0) continue;
            const dir = toPocket.mult(1 / toPocketLen);

            const ghost = target.position.subtract(dir.mult(BALL_DIAMETER));
            if (ghost.x < table.LeftX + BALL_RADIUS || ghost.x > table.RightX - BALL_RADIUS ||
                ghost.y < table.TopY + BALL_RADIUS || ghost.y > table.BottomY - BALL_RADIUS) continue;

            const toGhost = ghost.subtract(white.position);
            const toGhostLen = toGhost.length();
            if (toGhostLen < 1) continue;

            const cosCut = toGhost.mult(1 / toGhostLen).dot(dir);
            if (cosCut < 0.3) continue; // corte muito fechado

            if (!aiPathIsClear(world, white.position, ghost, [white, target])) continue;
            if (!aiPathIsClear(world, target.position, pocketPos, [white, target])) continue;

            const score = toGhostLen + toPocketLen - cosCut * 250;
            if (!best || score < best.score) {
                best = { score, ghost, distance: toGhostLen + toPocketLen };
            }
        }
    }

    let aim;
    let distance;
    if (best) {
        aim = best.ghost;
        distance = best.distance;
    } else {
        // Sem tacada limpa: acerta a bola alvo mais proxima so para jogar.
        const nearest = targets.slice().sort((a, b) =>
            a.position.subtract(white.position).length() - b.position.subtract(white.position).length())[0];
        aim = nearest ? nearest.position : new Vector2(750, 413);
        distance = aim.subtract(white.position).length() + 200;
    }

    const aimNoise = AI_AIM_NOISE[difficulty] !== undefined ? AI_AIM_NOISE[difficulty] : AI_AIM_NOISE.medium;
    const powerNoise = AI_POWER_NOISE[difficulty] !== undefined ? AI_POWER_NOISE[difficulty] : AI_POWER_NOISE.medium;

    const angle = Math.atan2(aim.y - white.position.y, aim.x - white.position.x) + (Math.random() * 2 - 1) * aimNoise;
    let power = (distance / AI_DISTANCE_PER_POWER) * 1.15 + 800;
    power *= 1 + (Math.random() * 2 - 1) * powerNoise;
    power = Math.max(1500, Math.min(MAX_POWER, power));

    return { angle, power };
}
