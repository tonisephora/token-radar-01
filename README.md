# token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/toni-sephora/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/toni-sephora/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Launch Radar — every pre-token protocol in the sealed DefiLlama snapshot, ranked by what its token would be worth if it launched today, with a seven-step farm plan for each one. The value model (radar-2) prices a protocol's TVL at the median market-cap-per-TVL of the live-token protocols in its own category, then adjusts for seven-day growth, maturity and chain diversity. No names are special-cased; every figure comes from the snapshot itself.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input /home/hatch/workspace/makefun/dev-snapshot.json
```

Node.js 22.18 or later, standard library only, no network. The program reads the snapshot at `/input/snapshot.json` by default, writes the ranked board to `/output/board.json`, the dashboard's data to `/output/data.js`, copies `dashboard/` and `screenshots/` to `/output`, and writes `/output/dossier.json` last. Two runs on the same snapshot write identical bytes.

## What it is

- `main.ts` — the entrypoint: reads the snapshot, validates the board, writes the outputs.
- `lib/model.ts` — the radar-2 model: category peer multiples, implied values, risk flags, farm plans, board build and validation.
- `vendor/makefun-board.ts` — make.fun's dossier library, vendored byte for byte from the kit.
- `dashboard/` — the static page (no network, no framework): sortable/filterable board, per-protocol detail view with the model's working and the farm plan, live-token peers, peer multiples, the method, and a model sandbox.
- `screenshots/` — the board, a protocol's detail view, and a filtered view.
- `BUILD_LOG.md` — every command, decision, file and test result of the build.

An implied value is this entry's own claim about what a token would be worth if the protocol's record stayed as it is. It is not a prediction of whether or when a token is issued, and it is not investment advice.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
