# kushalka/emberfall

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/kushalka/emberfall/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/kushalka/emberfall/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Emberfall is a small top-down survival game on a night island: gather wood, stone, fiber and
berries by hand or with a stone axe, craft a torch, a spear and a campfire, and outlast three
nights of wolves that will not step into the firelight. Health, hunger and warmth all drain,
the day runs on a two-minute cycle, and the dark is only as safe as the wood you feed it.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. The game is plain static files under `game/`: no build step and
no network request. To hand it in, `MAKEFUN_OUTPUT_DIR=out node main.ts` writes the game,
the screenshots and `dossier.json` into `out/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dt018y3p&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
