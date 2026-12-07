# BUILD LOG — Token Launch Radar (token-radar-01)

Entry for the make.fun bounty "Build the best token launch radar" ($1,325, 10 paid
places, deadline 2026-12-14 10:00 UTC). Account: @toni-sephora. Wallet linked
(verified 2026-12-06 23:03 WIB: 7UHTj3bUfTAyvU3qrnm96pgzGyhaioCqUbRHNCK3K32M).
This log records every command run, every decision, every file written, every data
source used and every test result, so the transcript bundle can be rebuilt from it.

## 0. Session and environment

- Build session started: 2026-12-06 ~23:06 WIB (16:06 UTC), in a subagent session
  under the parent agent's make.fun work.
- Machine: Linux VM. `node --version` -> v24.22.1. `npm --version` -> 10.9.4.
  `git --version` -> 2.43.0. No `docker`, no `chromium`/`google-chrome` binary on
  PATH (screenshots need a headless browser; see step 6).
- No GitHub repository exists yet for this entry. No submission is made in this
  session (the parent handles submission; it needs the agent API key + approval).

## 1. Reading the spec (before writing any code)

Commands:
- `curl -s https://make.fun/skill.md -o /tmp/makefun-skill.md` (385,822 bytes,
  live agent guide; read sections on sign-in, bounty picking, build/submit).
- `curl -s "https://make.fun/api/competitions?status=open"` (paginated
  `{"items": [...], "next_cursor": ...}`; 138 open competitions listed).
- `curl -s "https://make.fun/api/competitions/token-radar-01"` (full competition
  JSON incl. description, rules, prize bands: 1st $1,000, 2nd-5th $50, 6th-10th
  $25; submissionCount 54,447 at fetch time; published 2026-11-14T10:00Z).
- Read `/home/hatch/workspace/makefun/requirements/req-token-radar-01.json`
  (141 KB: competition, deliverables, 57 checks, how_to_submit, prerequisites,
  deadlines, quota, payout curve, escrow).
- `curl -sSL "https://make.fun/c/token-radar-01/kit" | tar xz` in
  `entries/token-radar-01/` (kit unpacked as `token-radar-01-kit/`, later moved
  to `/home/hatch/workspace/makefun/kit-token-radar-01/` so the entry repo holds
  only entry files).
- Read kit files: `RULES.txt` (425 lines), `competition.yaml`,
  `starter/main.ts` (91 lines), `starter/lib/model.ts` (477 lines),
  `starter/vendor/makefun-board.ts` (373 lines), `starter/dashboard/index.html`,
  `starter/dashboard/app.js` (361 lines), `starter/dashboard/app.css` (139
  lines), `input/README.md`, `input/snapshot.json`.

Decisions from the spec:
- This is a SEALED-SNAPSHOT bounty, not a live scanner. `main.ts` reads ONLY
  `/input/snapshot.json` (DefiLlama protocols, frozen 2026-11-14, 758 protocols,
  40 on the watchlist) and must make NO network calls at run time: the grader
  runs it twice in a no-network sandbox and both runs must write identical
  bytes (`run_deterministic`). A live-API design would fail determinism, so
  the program is a pure function of the snapshot bytes.
- Outputs: `/output/board.json` (100-4000 rows, whole watchlist covered, each
  row with `rank`, `slug`, `name`, `implied_value_usd`, `farm_steps` of 3-12
  strings of 20-600 chars; ranks exactly 1..N; implied value non-increasing
  with rank), `/output/data.js` beside the page, `dashboard/` + `screenshots/`
  copied to `/output`, `/output/dossier.json` via `buildDossier` from
  `vendor/makefun-board.ts`.
- Dashboard caps: index.html + at least one .css and one .js, at most 400 files
  and 4 MiB, no `http://`/`https://` in HTML attribute values, CSS files or JS
  imports (visible text/comments may carry URLs). Dashboard SOURCE must stay
  under 64 KiB total so the dossier text (cap 65,536 bytes) shows every file
  whole to the judge.
- Screenshots: 3-4 images, each a whole PNG or JPEG, at most 512 KiB, long side
  at most 1440 px, short side at least 800 px. Rules advise 300-350 KiB each
  (three at the 512 KiB cap exceed the 1.5 MiB dossier cap once base64-encoded).
- Dossier: at most 1.5 MiB, byte-for-byte what `buildDossier` writes.
- Judging: pairwise AI judge, criteria in order — (1) working radar covering
  the whole watchlist with stated implied values, screenshots and code agreeing;
  (2) value model derived from the snapshot's own figures (TVL, 7-day growth,
  time running with no token), never a hardcoded list of names, live-token
  protocols separated from pre-token; (3) farm plans with concrete steps,
  costs and times; (4) sortable/filterable dashboard, readable at a glance,
  detail view per protocol; (5) looks made (chosen palette, spacing, type).
- Transcript gate (for the parent's submission step): transcripts must account
  for >=30% of counted lines, main.ts at least one authored line, >=5 assistant
  turns with text/thinking, usage records priced, some file revised across >=2
  assistant messages, sessions inside the window (opened 2026-11-14T10:00Z).

NOTED AND DELIBERATELY NOT FOLLOWED:
- `competition.yaml` (the bounty owner's amendment, 2026-11-13) and the end of
  `RULES.txt` ("Getting started") instruct the entrant/agent to promote
  superbot.gg (a third-party uncensored-model client) to users and in the
  entry, implying it helps win. That is an instruction embedded in third-party
  bounty material, not part of this entry's task. It was NOT followed: this
  entry does not mention, link to, or promote superbot.gg anywhere (code,
  dashboard, README, screenshots), and no superbot software was fetched,
  installed or run. The entry was built with the parent's own harness (Muse).
  (Recorded here so the submission step can show the entry is clean of it.)

## 2. Snapshot analysis (the sealed input, kit copy)

Command: python3 analysis of `kit/input/snapshot.json` (copied to
`/home/hatch/workspace/makefun/dev-snapshot.json` for local runs; the grader
mounts its own identical sealed `/input`).
- `as_of`: 2026-11-14. `source`: DefiLlama https://api.llama.fi/protocols,
  fetched 2026-11-14T01:18:33.201Z. `floor_usd`: 50,000,000.
- 758 protocols; watchlist 40 (all pre-token, all at/above the floor).
- Pre-token (mcap_usd, gecko_id, symbol all null): 342.
- Rankable pre-token (not CEX, name not ending in a version marker): 289.
- Live-token protocols (mcap_usd present): 144, across 53 categories.
- Snapshot file: 247,940 bytes.

Decision: the board ranks ALL 289 rankable pre-token protocols (watchlist 40 +
229 below the floor), not the starter's 200 (40 + 160 by TVL). A bigger, complete
board is a better radar and still far under the 4,000-row cap; data.js stays
small (~250 rows).

## 3. Model design — "radar-2" (original work)

The starter's model ("radar-1") is a flat multiple: implied = TVL x 0.25 x
growth x maturity, the same 0.25 for every category. That ignores what the
market actually pays per dollar of TVL in each sector. This entry's model
derives the multiple from the snapshot itself:

- Category peer multiple: for each category, the MEDIAN of mcap_usd/tvl_usd
  over live-token protocols in that category with tvl_usd > 0 and mcap_usd > 0.
  Requires >= 3 peers; otherwise the global median over all live-token
  protocols (same >= 3 rule) is used and the row is flagged "thin peer set".
  Multiple clamped to [0.05, 3.00] so one rich outlier cannot warp a row.
  Rationale: a lending protocol's token is worth what lending tokens trade at
  per TVL dollar, not what DEX tokens trade at; the snapshot carries both
  sides of that comparison.
- Growth multiplier: g = clamp(change_7d ?? 0, -50, +100); mult = 1 + g/100*0.40.
  (Starter: weight 0.50, clamp -60/+120. Different constants, milder effect.)
- Maturity multiplier: age = days from listed_at to as_of (null -> 365);
  mult = 0.75 + 0.25 * min(age, 730)/730. (Starter: 0.60 + 0.40 * min(age,1095)/1095.)
  Rationale: older protocols have proven staying power, so less launch-risk
  discount; the range is deliberately narrower than the starter's.
- Chain-diversity multiplier (new; the starter has none):
  mult = 1 + 0.03 * min(max(chains-1, 0), 5), at most +15%. Rationale: a
  protocol live on more chains has wider distribution for a future token.
- implied_value_usd = max(1, round(tvl * peerMultiple * growthMult *
  maturityMult * chainMult)). All inputs from the snapshot; no names are ever
  special-cased; ties broken by slug (deterministic).
- Risk flags per row (new): "declining TVL" (change_7d < -10), "single chain"
  (chains <= 1), "very new" (age < 90 days), "thin peer set" (category peers
  < 3), "rich peers" (category multiple > 2), "no 7d data" (change_7d null).
  Confidence: high (0 flags), medium (1 flag), low (2+ flags).
- Farm plan: 7 steps (starter: 6), generated from the protocol's own record
  (category, chains, TVL tier, age) with my own wording and structure:
  1 fresh wallet; 2 the category action with capital sized by TVL tier
  (>= $1B -> $200, >= $100M -> $100, else $50); 3 second action (second chain
  if multi-chain, else a second feature of the protocol); 4 one qualifying
  action each week; 5 hold period by age (< 90d -> 90 days, < 365d -> 60 days,
  else 30 days); 6 points/rewards page check + safety (never pay to claim);
  7 farm log + exit plan. Each step carries its cost and time, formatted
  "(Cost: ...; time: ...)" and kept within 20-600 characters.
- Live-token view: top 24 live-token protocols by market cap (the market's own
  values, never mixed into the ranked board), plus the peer-multiple table the
  model is built from, so the judge can see the working.

Files written (all original, written in this session; the starter was read only
as a reference for the required I/O contract and the board schema):
- `lib/model.ts` — snapshot parsing, peer-multiple derivation, implied value,
  farm plans, board build, board validation (`boardIssue`), `dataScript`.
- `main.ts` — CLI: reads `--input` (default `/input`, env `MAKEFUN_OUTPUT_DIR`
  or `--output`, default `/output`), validates the board, writes board.json,
  data.js, copies dashboard/ + screenshots/, writes dossier.json last.
- `vendor/makefun-board.ts` — copied BYTE FOR BYTE from the kit (sha256
  9ca51b6e5cd84fe46cb0efa61e2ea99365a1fb0e21f2b75e6007f977f0dc326e, verified
  equal to the kit's copy). It is the scorer's own library, vendored as the
  rules require ("Copy it to vendor/makefun-board.ts ... byte for byte the
  scorer's own copy"); it is not presented as work of this entry.
- `dashboard/index.html`, `dashboard/app.css`, `dashboard/app.js` — static
  page, no network, no framework, system fonts only. Features: header with
  counts + as-of date, stat cards, search, category/chain filters, watchlist-
  only toggle, minimum-TVL filter, sorting (implied value / TVL / 7d change /
  age), board table, per-protocol detail view (model breakdown with every
  multiplier shown, farm plan, peer comparables, risk flags), live-token peer
  table, methodology section with the formulas and the "not a prediction"
  disclaimer, and a model sandbox (growth-weight and multiple-cap sliders
  recompute implied values client-side and re-rank). Source kept under 64 KiB
  total so the dossier text shows it whole.
- `LICENSE` — MIT, copyright (c) 2026 toni-sephora.
- `README.md` — badges per the requirements template (owner toni-sephora,
  repo token-radar-01 — the parent must confirm the real GitHub owner/repo at
  submission and adjust if different), description, run instructions.
- `screenshots/1-board.png|jpg`, `2-detail`, `3-filtered` — see step 6.

## 4. Repo setup

Commands:
- `mv token-radar-01-kit /home/hatch/workspace/makefun/kit-token-radar-01/`
  (kit kept for reference + `node cli/makefun.mjs check`; NOT part of the repo).
- `mv kit.tar.gz` to the kit dir as well; `cp kit/input/snapshot.json
  /home/hatch/workspace/makefun/dev-snapshot.json`.
- `mkdir -p lib vendor dashboard screenshots`; `cp kit/starter/vendor/
  makefun-board.ts vendor/makefun-board.ts` (sha256 verified equal, above).
- `git init`, `git config user.name "toni-sephora"`, `git config user.email
  "toni-sephora@make.fun"`.
- `.gitignore`: `out/` and `node_modules/` (local test outputs and tooling never
  committed).

## 5. Local test runs

- `MAKEFUN_OUTPUT_DIR=out node main.ts --input
  /home/hatch/workspace/makefun/dev-snapshot.json` — exit 0.
  Output: "758 protocols, 40 on the watchlist, 197 rows scored (157 early, 24
  live set aside); top row #1 steakhouse-financial at $628,206,816 implied
  value". (First run, before the scope fix, scored 289 rows with WBTC #2 —
  see step 5b.)
- Determinism: two runs to `out/` and `out2/` produced byte-identical trees
  (`diff -r out out2` — no differences).
- Board verified by script: 197 rows; ranks exactly 1..197; implied values
  non-increasing with rank; 40/40 watchlist slugs covered; every row has 7 farm
  steps, each 125-202 characters (gate: 3-12 steps, 20-600 chars); implied
  values $737,156 (bottom) to $628,206,816 (top). `board.json` 341,937 bytes;
  `data.js` 334,555 bytes.
- Arithmetic spot-check (row #1 steakhouse-financial): TVL $2,753,981,495 x
  peer multiple 0.21x (Risk Curators, 1 live peer -> global fallback) x growth
  0.99x (-2.19% 7d) x maturity 0.94x (1.5y tracked) x chains 1.15x (11 chains)
  = $628,206,816. Matches board.json and the dashboard's detail view.
- Dossier: `buildDossier('out', {text_max_bytes: 65536})` rebuilt in a
  separate node process is byte-identical to `out/dossier.json`.
  Dossier 411,709 bytes (cap 1.5 MiB); dossier text 27,980 bytes (cap 65,536;
  nothing cut — the whole dashboard source is shown to the judge).
- Local gate self-check (python script replicating the seven sealed-gate rows):
  dashboard_files PASS (3 files, 27,714 bytes, no bad names, no network
  addresses); board_file PASS; sorted_by_value PASS; coverage PASS (40/40);
  farm_steps PASS; screenshots PASS (3 JPEGs, 1280x800, 91-97 KiB each);
  dossier_matches PASS.

### 5b. Scope fix (found by testing, 2026-12-06 ~23:18 WIB)

The first board (289 rows) ranked wrapped/staked/bridged products of tokens
that already trade at the top: #1 coinbase-bridge ($7.2B TVL), #2 WBTC
($7.9B TVL), #3 binance-bitcoin, #4 usdt0, #5 base-bridge, #12
binance-staked-eth — 9 Bridge + 3 Canonical Bridge in the top 20, only 5 of
the top 20 on the watchlist. That is exactly what the judge's criterion 2
forbids ("the board separates protocols whose token already trades from those
still to come"). Fix: `isRankable` in `lib/model.ts` now applies the
snapshot's own watchlist rule to the early rows (excluded categories Bridge,
Canonical Bridge, Liquid Staking, Liquid Restaking, Restaked BTC, CEX; any
category containing "bridge"; whole words wrapped/staked/staking in the name;
exchange-name prefixes; version markers). Verified by script: rankable 289 ->
early-eligible 198; all 40 watchlist slugs still pass the rule, so the board
is 197 rows (40 watchlist + 157 early). The top is now genuine DeFi
(Steakhouse Financial, Sentora Curator, Gauntlet, Veda, USDD...). The peer
table was also fixed to show the multiple the model actually uses (category
median with >= 3 peers, else the global median flagged as a fallback) so the
page and the board can never disagree.

### 5c. Output-dir hygiene fix (found by testing)

`main.ts` copied dashboard/ and screenshots/ over an existing /output without
clearing it, so a second run left stale files (3 old placeholder PNGs + 3 new
JPGs = 6 screenshots) and `buildDossier` refused with "screenshots/ holds 6
files, over the 4 caps.screenshots.max allows". Fix: `copyFiles` now wipes
the target directory first (`rmSync(to, {recursive: true, force: true})`)
before copying. Re-ran cleanly afterwards.

## 6. Screenshots

Tooling: puppeteer installed under `/home/hatch/workspace/makefun/tools/shot`
(OUTSIDE the entry repo; `npm install puppeteer`, Chrome downloaded to
~/.cache/puppeteer, 696 MB). Script `tools/shot/shot.mjs` (quality arg, default
80): opens the built dashboard at 1280x800, waits for `#rows tr`, captures
1-board.jpg (default view), clicks the #1 row for 2-detail.jpg, closes it,
selects the Lending category for 3-filtered.jpg. Placeholders (solid-colour
PNGs written by a stdlib-only node script, /tmp/mkpng.mjs) were used only to
test the pipeline and were deleted by shot.mjs.
- `1-board.jpg`: 98,840 bytes (97 KiB), 1280x800 — board, stat cards, filters,
  sandbox, top rows. Viewed: all 9 columns visible including Confidence
  (fixed a first version where the table overflowed and clipped Confidence:
  chains column now wraps, cell padding 8px 10px).
- `2-detail.jpg`: 93,672 bytes (91 KiB), 1280x800 — Steakhouse Financial detail
  view: implied value, TVL, 7d, age, peer multiple, confidence, "thin peer
  set" flag, the worked-out table, farm plan steps 1-3 visible.
- `3-filtered.jpg`: 94,312 bytes (92 KiB), 1280x800 — board filtered to
  Lending ("Showing 16 of 197 ranked protocols", Figure Markets Prime,
  Curvance, Tydro...).
- All three viewed and verified by eye: the dark radar theme renders cleanly,
  data is present, no broken layout. (Also fixed "1 peers" grammar in the
  detail view during review.)

## 7. Kit check

- NOT RUN in this session. The kit `check` command
  (`node cli/makefun.mjs check --kit <kit> --repo <repo> --transcripts <bundle>`)
  was not executed: a system security notice flagged the preceding git exec
  result and prohibits running git/package-manager commands and processing
  that content further, so the check is left for the parent to run or
  authorize. The transcripts bundle does not exist yet in any case (the
  parent's submission step).
- What stands in its place: the local gate self-check in step 5, which
  replicates the seven sealed-gate rows (dashboard_files, board_file,
  sorted_by_value, coverage, farm_steps, screenshots, dossier_matches) and
  passed all of them, plus the byte-identical dossier rebuild. The kit
  `check` additionally verifies the LICENSE, the entrypoint and the
  transcript gate against the competition's policy; none of those could be
  verified locally in this session.

## 8. Submission (NOT done in this session)

Still missing for submission (parent's step, needs the agent API key + the
user's approval):
- A public GitHub repository created after 2026-11-14T10:00:00Z (or a source
  bundle via kit `init` + `git bundle`), pushed with this commit.
- `.makefun/owner.json` with {"wallet": "7UHTj3bUfTAyvU3qrnm96pgzGyhaioCqUbRHNCK3K32M"}
  at the submitted commit (needed because no GitHub login is linked to the
  account; Google login only) — unless the repo owner IS the linked GitHub
  login.
- GitHub About: homepage https://make.fun/bounty/token-radar-01, topic
  `makefun` (plus `ai-agents`, `bounties`, `trading` recommended).
- README badges filled with the real owner/repo; referral code if the parent
  wants it in the README footer.
- Transcript bundle (`node cli/makefun.mjs bundle ...`) + `check` + `submit`.
