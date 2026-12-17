# Test results — e6, Pump.fun 6H Paper Trading (608f15d5)

Bounty `u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5`,
paid 10, fee $0, deadline 2026-12-17T20:55Z. Caps: 10 SOL
capital, max 5 open positions, buy cap 1% of a coin's real
reserve per batch, 16 orders per batch, 2-slot fill latency.
Guardrails: a round trip of at least 0.01 SOL on at least 20
coins, max drawdown at most 50%, net PnL above zero for a prize.

## Audit against the server board

These are platform numbers from the board read on 2026-12-17.
They are the only gap and the only cutoff in this file. Nothing
local below predicts a server rank.

- Rank-10 paid cutoff: +108.675 SOL, 1,384 fills, 58 mints,
  authored coverage 0.886.
- Our e4: rank 15, +84.119 SOL, 2,469 fills, 105 mints,
  authored coverage 0.325.
- Gap e6 has to close: -24.557 SOL, roughly 29% more PnL than
  e4 produced, before the cutoff moves again.
- Yield per fill: cutoff 0.079 SOL, e4 0.034 SOL. The cutoff
  traded 45% fewer coins and 44% fewer fills for more money.
- e5 is accepted and not yet on the board. It is not evidence.

What e4 got wrong, read off that board: dilution. Its filter
found the coins and reached +84.119 SOL, but breadth seeds,
frequent skim, heavy banks, and unselective reentry spread
size across 105 coins. e5 answered with a 30% seed and earlier
winner tiers. e6 keeps that spine and cuts the dilution:
breadth 21 coins at 1%, one new entry per batch, skim every 25
slots at 20%, banks 25%, reentry after 900 slots only into a
coin that once marked 1.8x cost.

## Local variant table (iteration tool only)

Dev-window grades from `grade-local --driver process --worktree`
on this kit. They chose between variants. They are not a gap,
not a rank prediction, and not evidence about the server
cutoff.

| Variant | Dev PnL SOL | DD% | fills/mints | ex-top3 | guardrails |
|---|---|---|---|---|---|
| e5 incumbent | +42.105 | 36.9 | 985/37 | +12.24 | met |
| max 3 positions, early big tiers, spaced buys | +16.167 | 39.1 | 796/34 | +1.68 | met |
| max 4 positions, early big tiers | +32.668 | 37.4 | 997/34 | +7.35 | met |
| early big tiers + breadth 21 only | +40.037 | 39.3 | 1103/34 | +14.09 | met |
| max 4, moderate tiers, spaced buys | +35.602 | 36.6 | 1092/34 | +10.51 | met |
| **e6: breadth 21/1%, skim 25/20%, bank 25%, reentry 900** | **+44.988** | **36.4** | **952/34** | **+15.24** | **met** |
| e6 + wider trail, later time stop | +21.750 | 42.6 | 768/34 | +2.94 | met |
| e6 + later adds, tiers raised | +42.571 | 39.3 | 958/34 | +15.06 | met |

One-entry-per-batch and proven-only reentry graded identical to
the e6 row on the dev window: the dev window never printed two
qualifying entries in one batch and no reentry fired. They ship
as structure against the server window's 105-mint sprawl, not
as dev-proven gains, and this file does not claim otherwise.

Read the table honestly: the local surface is jagged and slot
ordering decides which runner gets sized before it moves. e6
ships the structural change the board points at, less dilution
around the same compounding spine, with the strongest local
grade of the variants tried and guardrails met. It does not
ship a claim that any local number crosses the cutoff.

Final local grade of the shipped files: 952 fills over 34
coins, 35 round trips, win rate 0.486, max drawdown 36.4%,
guardrails met. The verdict that counts is the next server
board read.
