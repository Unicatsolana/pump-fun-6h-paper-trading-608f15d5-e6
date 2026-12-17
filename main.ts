// Pump.fun 6H Paper Trading, entry e6: concentrated compounding.
//
// The audit is the server board, not this file. At the last board
// read the rank-10 paid cutoff held +108.675 SOL on 1,384 fills
// over 58 mints with authored coverage 0.886. Our e4 sat at rank
// 15 with +84.119 SOL on 2,469 fills over 105 mints and coverage
// 0.325: a gap of -24.557 SOL, built from too many small trades
// spread over too many coins. e5 already answered with a bigger
// seed and earlier winner tiers and is accepted but not yet on
// the board. e6 keeps that sizing spine and cuts the dilution
// around it: a thinner breadth lane, slower skim, smaller banks,
// a long reentry cooldown, and reentry only into coins that
// already proved themselves once.
//
// Harness terms this entry is built for: 10 SOL paper capital,
// at most 5 open positions, each buy capped at 1% of a coin's
// real SOL reserve per batch, 16 orders per batch, 2-slot fill
// latency, guardrails of a round trip of at least 0.01 SOL on at
// least 20 coins, max drawdown at most 50%, net PnL above zero
// for a prize.
//
// Every decision in strategy.ts is causal. Signals read trades
// already seen, reserves as they stand, and marks on positions
// already held. Nothing reads a clock, the environment, a random
// source, or the network, so the same batch sequence always
// produces the same orders, which the replay grader requires.
//
// Local dev grades only chose between variants. They are not a
// gap, not a rank prediction, and not evidence about the server
// cutoff. Whether e6 crosses +108.675 SOL is a server number.
// The shipped variant was the strongest local grade of the set
// tried and kept every guardrail; the rejected variants and
// their numbers are recorded in TEST_RESULTS.md.

import { runBot } from './vendor/makefun-bot.ts';
import { createStrategy, DEFAULT_PARAMS } from './strategy.ts';

// Wiring only: every trading decision lives in strategy.ts.
await runBot({ onBatch: createStrategy(DEFAULT_PARAMS) });
