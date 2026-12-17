# Strategy notes — Pump.fun 6H Paper Trading, e6

Bounty `u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5`,
paid 10, deadline 2026-12-17T20:55Z, fee $0.

## The board this entry has to beat

Server board, 2026-12-17: rank-10 paid cutoff +108.675 SOL on
1,384 fills over 58 mints, authored coverage 0.886. Our e4:
rank 15, +84.119 SOL, 2,469 fills over 105 mints, coverage
0.325. Gap to paid: -24.557 SOL, about 29% more PnL than e4
produced, before the cutoff moves again. e5, the bigger-seed
answer, is accepted and not yet on the board, so it proves
nothing yet. Rank 15 pays nothing; e6 does not protect a median
outcome.

Read the structure, not just the number. The cutoff entry
earned 0.079 SOL per fill; e4 earned 0.034. It traded 58 coins
where e4 traded 105. Dilution was the leak: breadth seeds,
skim sales every 10 slots, 40% banks in e4 and 30% in e5, and
reentries into coins that had already failed once. Each one
looked small; together they halved the yield per fill.

## What e6 changes from e5

- Breadth lane: 24 coins at 2% of equity down to 21 at 1%. The
  guardrail asks for 20 round-tripped coins; coin 22 onward was
  pure dilution.
- One new entry per batch, strongest decayed flow first. Five
  qualifiers in one batch are usually one wave; the seed goes
  to the best print instead of spreading across all five.
- Skim: every 10 slots at 30% down to every 25 slots at 20%.
  Banks: 30% down to 25% at the 2/3/5/8x mark rungs. A runner
  keeps more of itself compounding between rungs.
- Reentry: cooldown 400 to 900 slots, and only into a coin
  whose best mark ever reached 1.8x cost. A coin that stopped
  us out unproven does not get a second seed.

Unchanged: the entry filter (violent momentum, 8-15% pullback,
reserve 4-60 SOL), seed 30% of marked equity with 1 SOL floor,
winner tiers at 1.25/1.6/2.5/4.0x peak mark reaching
35/90/180/300% of equity in cost, adds open to 2.2x average
cost, hard stop 0.68x, 25% trail armed at 1.8x peak mark,
350-slot time stop, reserve and flow exits, drawdown brake
0.4x/0.2x past 20%/32%.

Variants that graded worse locally and were rejected: capping
open positions at 3 or 4, earlier and larger tiers, spacing
buys to every second batch, a wider trail, stricter entry flow.
Concentration had to come from cutting dilution, not from
holding fewer runners. Full table in TEST_RESULTS.md.

## Local iteration, stated as local

Variants were graded on the kit dev window only to choose
between them. No local number is a gap, a rank prediction, or a
claim on the cutoff; the board numbers above are the audit.

## Risk, stated plainly

A 30% seed bleeds faster in a quiet window and the drawdown
brake is the only thing between it and the 50% guardrail. One
entry per batch can miss a second real runner printing in the
same batch. Proven-only reentry can miss a coin that failed
first and ran second. Those trades are the point: e4's diluted
shape already proved it lands at rank 15, outside the money.
