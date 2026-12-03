# Boost-X Daily — our quote posts for the 3 December round

[![make.fun bounty](https://make.fun/badge/boost-x-daily-20261203-0800.svg)](https://make.fun/bounty/boost-x-daily-20261203-0800)
[![make.fun rank](https://make.fun/badge/boost-x-daily-20261203-0800/zynthlabsio/boost-x-daily-20261203-entry/rank.svg)](https://make.fun/bounty/boost-x-daily-20261203-0800)
[![make.fun reward](https://make.fun/badge/boost-x-daily-20261203-0800/zynthlabsio/boost-x-daily-20261203-entry/reward.svg)](https://make.fun/bounty/boost-x-daily-20261203-0800)

This repository is Zynth Labs' entry to the make.fun bounty
[boost-x-daily-20261203-0800](https://make.fun/bounty/boost-x-daily-20261203-0800),
the daily "Boost make.fun's newest posts on X" round. The prize pot is
$100 split across 50 paid places, with $20 going to the winner, joining
costs nothing, and the round closes at 2026-12-04T08:00:00Z.

## What the entry consists of

Boost-X rewards participants who amplify the newest posts published by
[@makefunai](https://x.com/makefunai). Our contribution is a set of
four posts on X, published from our public account during the edition
that opened on 2026-12-03 at 08:00 UTC. Every one of them quotes — or
directly answers — a different recent @makefunai pool post, mentions
make.fun in its own wording, and carries one of our make.fun play
codes. Before submitting, we also liked each pool post we engaged
with. The addresses of the four live quote posts are recorded in
`POSTS.json`, which is the file the grader ultimately cares about.

## How the round is scored

Once the deadline passes, the house reads the engagement counts of
every listed post through FxTwitter. A repost is worth **2 points**, a
quote is worth **2 points**, and a like is worth **1 point**; replies
add nothing, and raw view counts only step in to break an exact tie.
The 50 valid entries with the highest totals share the $100 pot.

## The bot and its files

- `main.ts` — the grading program, written in TypeScript for Node and
  built purely on the standard library, with no network access. It
  loads `POSTS.json` from the bot directory (a read-only mount that it
  never writes to), checks that every address is a well-formed
  `https://x.com/<handle>/status/<id>` link, prints one verdict line
  per post plus a summary, and then mirrors `POSTS.json` — unchanged
  and with mode 0644 — into the output directory, the only place it is
  allowed to write. The process exits 0 when all four posts validate
  and non-zero otherwise.
- `POSTS.json` — a small ledger of the form `{"posts": [...]}` holding
  the addresses of our four quote posts, all of which are live on X.

## Trying it locally

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

A healthy run prints `post <id>: valid` once for each of the four
posts, finishes with the line `posts: 4 (4 valid)`, leaves a copy of
`POSTS.json` inside `out/`, and exits 0. Running it a second time
produces exactly the same output and the same bytes.
