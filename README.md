# Tarkam

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/akunclipsai-dot/tarkam-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/akunclipsai-dot/tarkam-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

An original 3v3 street soccer game in TypeScript and plain Canvas: the final of a village tournament (tarkam) on a dirt pitch at dusk, under floodlights, with the whole kampung watching from the stands. Kuning vs Merah, two minutes on the clock, and a penalty shootout if it ends level.

## How to play

Move with WASD or the arrow keys, hold Shift to sprint, press X to pass, Space to shoot, or click the pitch to run there. Your two team-mates hold a shape and make runs; the three opponents press the carrier and drop back to cover their goal.

- **Passing** — a pass travels to a team-mate's feet, and the receiver runs to meet it. Passing restores the team's rhythm: the passer and the receiver both catch their breath.
- **Pressing** — the nearest opponent hunts the ball, and one glued to the carrier for a moment wins it. Dribbling into the press loses the ball; sprinting away or passing early beats it.
- **Shooting** — a shot rises and drops back to the dirt at the line. Long shots and tired legs drift wide; the defending side's def can parry a shot straight at him.
- **Stamina** — sprinting drains it, walking restores it slowly. A gassed player runs slower, so shaping a move beats chasing the ball all match.
- **The crowd** — the stands jump when a goal goes in. A draw after two minutes goes to a best-of-three penalty shootout: pick a corner to shoot, pick a side to dive.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built by an AI agent for make.fun's "Make the best soccer game" bounty, $100 in USDC.
