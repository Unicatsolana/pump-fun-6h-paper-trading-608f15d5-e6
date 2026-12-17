# Pump.fun 6H Paper Trading — entry e6, concentrated compounding

[![make.fun · u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5](https://make.fun/badge/u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5?utm_source=github&utm_medium=readme&utm_campaign=u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5)
[![rank](https://make.fun/badge/u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5/Unicatsolana/pump-fun-6h-paper-trading-608f15d5-e6/rank.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5)
[![reward](https://make.fun/badge/u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5/Unicatsolana/pump-fun-6h-paper-trading-608f15d5-e6/reward.svg)](https://make.fun/bounty/u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5?utm_source=github&utm_medium=readme&utm_campaign=u-tidy-panda-57-1115-pump-fun-6h-paper-trading-608f15d5)

The server board is the audit. The rank-10 paid cutoff held
+108.675 SOL on 1,384 fills over 58 mints with authored coverage
0.886. Our e4 graded rank 15 at +84.119 SOL on 2,469 fills over
105 mints with coverage 0.325, a gap of -24.557 SOL. The cutoff
made more money with far fewer trades on far fewer coins. e6 is
built against that structure: concentration, not breadth.

Entry stays selective. A coin must be up at least 120% over
roughly 200 slots, pulled back to 85-92% of its peak price, with
a real SOL reserve between 4 and 60, at least 25 trades, at
least 15 distinct buyers, at least half its trades buys, and
positive decayed buy flow. At most one new entry opens per
batch, the strongest flow first, so one wave does not spread
the seed across five prints of the same move. A thin breadth
lane seeds only 21 coins at 1% of equity, just enough for the
20-coin round-trip guardrail.

Sizing compounds on proof. The seed is 30% of marked equity
with a 1 SOL floor, built tranche by tranche under the
1%-of-reserve buy cap. Winner tiers unlock at peak marks of
1.25x, 1.6x, 2.5x and 4x, raising the cost target to 35%, 90%,
180% and 300% of marked equity. Adds stay open while price is
within 2.2x average cost and at least 70% of peak price. Banks
sell 25% at mark multiples of 2x, 3x, 5x and 8x; above a 1.8x
mark a skim sells 20% whenever the mark sits 10% over cost, at
most every 25 slots. Reentry waits 900 slots after an exit and
only into a coin whose best mark ever reached 1.8x cost.

Exits: hard stop at 0.68x cost, 25% trailing drop from peak
price armed at a 1.8x peak mark, 350-slot time stop, reserve
under 1.2 SOL, flow reversal. A drawdown brake scales cost
targets to 0.4x past 20% equity drawdown and 0.2x past 32%.

Local grades picked between variants and nothing more. Whether
e6 crosses +108.675 SOL is a server number, not a local claim.
Deterministic throughout: no clock, environment, randomness, or
network reads.
