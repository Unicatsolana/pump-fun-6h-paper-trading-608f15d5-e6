// e6: concentrated compounding on early winners. pumpfun-replay/v2.
//
// Board audit (server numbers, 2026-12-17): the rank-10 paid
// cutoff held +108.675 SOL on 1,384 fills over 58 mints, authored
// coverage 0.886. Our e4 graded rank 15 at +84.119 SOL on 2,469
// fills over 105 mints, coverage 0.325. Gap: -24.557 SOL. The
// cutoff entry made more money with 44% fewer fills on 45% fewer
// coins. e4 was diluted: too many coins, too many small fills,
// winners cut down by 40% banks before they compounded. e5 raised
// the seed to 30% of equity and unlocked winner tiers earlier;
// it is accepted and not yet on the board. e6 keeps that spine
// and removes the dilution around it:
//
// - Breadth lane cut to the guardrail minimum: 21 coins at 1% of
//   equity instead of 24 at 2%. It exists only so 20 coins round
//   trip at least 0.01 SOL; every extra breadth coin is cash and
//   a slot taken from a real momentum entry.
// - At most one new entry per batch, strongest flow first. A
//   batch that prints five qualifiers is usually one wave seen
//   five times; taking all five spreads the seed across the same
//   move. One entry keeps size on the best print.
// - Skim slowed from every 10 slots at 30% to every 25 slots at
//   20%, and banks cut from 30% to 25% at the 2/3/5/8x rungs. A
//   runner keeps more of itself in the curve between rungs, so
//   the tier targets compound on a bigger stub.
// - Reentry is selective: 900-slot cooldown after an exit, and a
//   coin that was held before only qualifies again if its best
//   mark ever reached 1.8x cost. A coin that stopped us out
//   without ever proving itself does not get a second seed; a
//   proven runner that pulled back does.
//
// Entry filter, unchanged because it was never the gap: up at
// least 120% over roughly 200 slots, price pulled back to
// 85-92% of its peak, real reserve 4-60 SOL, at least 25 trades,
// at least 15 distinct buyers, buy share at least half, positive
// decayed buy flow, age at most 3,000 slots. Buying the peak
// print pays the top tick of the first wave; a dip under 85% of
// peak on a pump.fun curve is usually the dump starting.
//
// Sizing: seed 30% of marked equity, 1 SOL floor, built tranche
// by tranche under the 1%-of-reserve per-batch buy cap. Winner
// tiers unlock at peak marks of 1.25x, 1.6x, 2.5x and 4x and
// raise the cost target to 35%, 90%, 180% and 300% of marked
// equity. Adds stay open while price is within 2.2x average cost
// and at least 70% of peak price. A flat seed never gets tier
// size; a coin that already paid gets sized like it matters.
//
// Exits: hard stop at 0.68x cost, 25% trailing drop from peak
// price armed at a 1.8x peak mark, 350-slot time stop for a
// position that never moved, reserve collapse under 1.2 SOL,
// decayed-flow reversal under -8 with price under 85% of peak.
// The drawdown brake scales every cost target to 0.4x past 20%
// equity drawdown and 0.2x past 32%; it shrinks new risk without
// forcing exits into a mark plunge.
//
// Causal throughout: decisions read batch slots and events only.
// No clock, environment, randomness, or network, and no future
// price ever enters a signal. Local dev grades chose between
// variants; they are not a gap and not a rank prediction. The
// board numbers above are the audit.

import type { BotState, Batch, OrderInput } from './vendor/makefun-bot.ts';

const P = {
  // entry filter
  reserveMin: 4,
  reserveMax: 60,
  minTrades: 25,
  minBuyers: 15,
  minBuyShare: 0.5,
  flowMin: 0.8,
  flowHalfLife: 250,
  maxAgeSlots: 3000,
  dipFloor: 0.85, // price at least this fraction of peak
  dipCeil: 0.92, // price at most this fraction of peak
  ret200Min: 1.2,
  maxPositions: 5,
  // sizing
  seedFrac: 0.3,
  seedFloorSol: 1.0,
  tierMarks: [1.25, 1.6, 2.5, 4.0],
  tierFracs: [0.35, 0.9, 1.8, 3.0],
  addMaxMult: 2.2,
  addFlowMin: -1,
  addPeakFloor: 0.7,
  cashReserveFrac: 0.03,
  // harvest
  bankMarks: [2, 3, 5, 8],
  bankFrac: 0.25,
  skimArmMult: 1.8,
  skimGainPct: 0.1,
  skimFrac: 0.2,
  skimEverySlots: 25,
  // exits
  stopMult: 0.68,
  trailArmMult: 1.8,
  trailDrop: 0.25,
  reserveExit: 1.2,
  flowExit: -8,
  staleSlots: 3000,
  timeStopSlots: 350,
  timeStopMult: 1.05,
  // breadth lane: guardrail minimum only
  breadthTarget: 21,
  breadthFrac: 0.01,
  // selective reentry
  reentryCooldown: 900,
  reentryProofMark: 1.8,
  // drawdown brake
  brakeDd1: 0.2,
  brakeF1: 0.4,
  brakeDd2: 0.32,
  brakeF2: 0.2,
};

export const DEFAULT_PARAMS = P;

interface Coin {
  bornSlot: number;
  launchPrice: number;
  trades: number;
  buys: number;
  buyers: Set<string>;
  flow: number;
  flowSlot: number;
  peakPrice: number;
  lastTradeSlot: number;
  enteredSlot: number;
  lastBuySlot: number;
  lastSkimSlot: number;
  exitSlot: number;
  everHeld: boolean;
  peakMark: number; // best mark multiple this holding period
  bestMarkEver: number; // best mark multiple across all holdings
  bankedRungs: Set<number>;
  history: { slot: number; price: number }[];
  historyFrom: number;
}

const LAMPORTS = 1e9;

export function createStrategy(params = P) {
  const coins = new Map<string, Coin>();
  const roundTripped = new Set<string>();
  let peakEquity = 10;

  const coinOf = (mint: string, slot: number): Coin => {
    let coin = coins.get(mint);
    if (!coin) {
      coin = {
        bornSlot: slot,
        launchPrice: 0,
        trades: 0,
        buys: 0,
        buyers: new Set(),
        flow: 0,
        flowSlot: slot,
        peakPrice: 0,
        lastTradeSlot: slot,
        enteredSlot: -1,
        lastBuySlot: -1e9,
        lastSkimSlot: -1e9,
        exitSlot: -1e9,
        everHeld: false,
        peakMark: 0,
        bestMarkEver: 0,
        bankedRungs: new Set(),
        history: [],
        historyFrom: 0,
      };
      coins.set(mint, coin);
    }
    return coin;
  };

  return (state: BotState, batch: Batch): OrderInput[] => {
    const slot = batch.slot;
    const orders: OrderInput[] = [];
    const txFee = Number(state.txFeeLamports()) / LAMPORTS;

    // Fold this batch's events into per-coin causal state. Flow
    // decays with a 250-slot half-life so recent buying weighs
    // more than the launch burst; price history keeps only the
    // last 400 slots, enough for the 200-slot return.
    const tradedNow: string[] = [];
    for (const event of batch.events) {
      const coin = coinOf(event.mint, slot);
      if (event.event === 'CreateEvent') {
        coin.bornSlot = slot;
        const tokens = Number(BigInt(event.virtual_token_reserves));
        coin.launchPrice =
          tokens > 0 ? Number(BigInt(event.virtual_quote_reserves)) / tokens : 0;
        continue;
      }
      if (event.event !== 'TradeEvent') continue;
      tradedNow.push(event.mint);
      const amount = Number(BigInt(event.quote_amount)) / LAMPORTS;
      const decay = Math.pow(0.5, (slot - coin.flowSlot) / params.flowHalfLife);
      coin.flow = coin.flow * decay + (event.is_buy ? amount : -amount);
      coin.flowSlot = slot;
      coin.trades += 1;
      if (event.is_buy) {
        coin.buys += 1;
        coin.buyers.add(event.user);
      }
      coin.lastTradeSlot = slot;
      const tokens = Number(BigInt(event.virtual_token_reserves));
      const price =
        tokens > 0 ? Number(BigInt(event.virtual_quote_reserves)) / tokens : 0;
      if (price > coin.peakPrice) coin.peakPrice = price;
      coin.history.push({ slot, price });
      while (
        coin.historyFrom < coin.history.length &&
        coin.history[coin.historyFrom]!.slot < slot - 400
      ) {
        coin.historyFrom += 1;
      }
      if (coin.historyFrom > 512) {
        coin.history.splice(0, coin.historyFrom);
        coin.historyFrom = 0;
      }
    }
    for (const fill of batch.fills) {
      if (
        fill.side === 'sell' &&
        fill.status === 'filled' &&
        !state.positions.has(fill.mint)
      ) {
        roundTripped.add(fill.mint);
      }
    }

    const priceOf = (mint: string): number => {
      const curve = state.curves.get(mint);
      if (!curve || curve.virtual_token_reserves === 0n) return 0;
      return Number(curve.virtual_quote_reserves) / Number(curve.virtual_token_reserves);
    };
    const reserveOf = (mint: string): number => {
      const curve = state.curves.get(mint);
      return curve ? Number(curve.real_quote_reserves) / LAMPORTS : 0;
    };
    // What the curve would actually pay for these tokens after
    // its 1.25% fee. Marking at spot price times tokens overstates
    // a big position on a thin curve and would size tiers off
    // money that is not there.
    const sellQuote = (mint: string, tokens: bigint): number => {
      const curve = state.curves.get(mint);
      if (!curve) return 0;
      const virtualQuote = Number(curve.virtual_quote_reserves) / LAMPORTS;
      const virtualTokens = Number(curve.virtual_token_reserves);
      const amount = Number(tokens);
      if (virtualTokens <= 0 || amount <= 0) return 0;
      return ((amount * virtualQuote) / (virtualTokens + amount)) * 0.9875;
    };
    // The harness rejects a sell whose quote exceeds the real
    // reserve, so chunk sells to stay under 92% of it.
    const maxSellTokens = (mint: string, tokens: bigint): bigint => {
      const curve = state.curves.get(mint);
      if (!curve) return tokens;
      const virtualQuote = Number(curve.virtual_quote_reserves) / LAMPORTS;
      const virtualTokens = Number(curve.virtual_token_reserves);
      const quoteCap = 0.92 * (Number(curve.real_quote_reserves) / LAMPORTS);
      if (virtualQuote <= quoteCap) return tokens;
      const tokenCap = (quoteCap * virtualTokens) / (virtualQuote - quoteCap);
      return tokenCap >= Number(tokens)
        ? tokens
        : BigInt(Math.max(0, Math.floor(tokenCap)));
    };
    const flowNow = (coin: Coin): number =>
      coin.flow * Math.pow(0.5, (slot - coin.flowSlot) / params.flowHalfLife);
    const returnOver = (coin: Coin, horizon: number, price: number): number => {
      const target = slot - horizon;
      let lo = coin.historyFrom;
      let hi = coin.history.length - 1;
      let found = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (coin.history[mid]!.slot <= target) {
          found = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      if (found < 0) return -9;
      const base = coin.history[found]!.price;
      return base > 0 ? price / base - 1 : -9;
    };

    // Marked equity: cash plus every position at its sell quote.
    // Peak equity never resets inside a run, so drawdown here is
    // the same drawdown the 50% guardrail measures.
    let equity = Number(state.cash) / LAMPORTS;
    for (const [mint, holding] of state.positions) {
      equity += sellQuote(mint, holding.token_amount);
    }
    if (equity > peakEquity) peakEquity = equity;
    const drawdown = peakEquity > 0 ? 1 - equity / peakEquity : 0;
    const brake =
      drawdown > params.brakeDd2
        ? params.brakeF2
        : drawdown > params.brakeDd1
          ? params.brakeF1
          : 1;

    let freeCash = Number(state.freeCashLamports()) / LAMPORTS;
    const pendingBuySol = new Map<string, number>();
    const pendingSell = new Set<string>();
    for (const pending of state.pending.values()) {
      if (pending.order.side === 'buy') {
        const sol = Number(BigInt(pending.order.quote_lamports)) / LAMPORTS;
        pendingBuySol.set(
          pending.order.mint,
          (pendingBuySol.get(pending.order.mint) ?? 0) + sol,
        );
      } else {
        pendingSell.add(pending.order.mint);
      }
    }
    const committed = new Set<string>([
      ...state.positions.keys(),
      ...pendingBuySol.keys(),
    ]);

    const pushSell = (mint: string, tokens: bigint): boolean => {
      if (tokens <= 0n || orders.length >= 16) return false;
      const chunk = maxSellTokens(mint, tokens);
      if (chunk <= 0n) return false;
      orders.push({
        side: 'sell',
        mint,
        token_amount: chunk,
        max_slippage_bps: 10_000,
      });
      pendingSell.add(mint);
      return true;
    };
    const pushBuy = (mint: string, wantedSol: number): boolean => {
      if (orders.length >= 16) return false;
      const cap = Number(state.maxBuyLamports(mint)) / LAMPORTS;
      const amount = Math.min(wantedSol, cap, freeCash - txFee);
      if (amount < 0.011) return false;
      orders.push({
        side: 'buy',
        mint,
        quote_lamports: BigInt(Math.floor(amount * LAMPORTS)),
        max_slippage_bps: 10_000,
      });
      freeCash -= amount + txFee;
      const coin = coinOf(mint, slot);
      coin.lastBuySlot = slot;
      if (!committed.has(mint)) {
        coin.enteredSlot = slot;
        coin.peakMark = 0;
        coin.bankedRungs.clear();
      }
      coin.everHeld = true;
      committed.add(mint);
      return true;
    };

    // Held positions first: exits, then banks and skim, then
    // pyramid adds. A position that hit its stop never also banks
    // or adds in the same batch. Peak mark only ratchets up, so a
    // pullback does not un-prove a runner that already doubled;
    // tier unlocks and the trail arm latch on the best mark seen.
    for (const [mint, holding] of state.positions) {
      const coin = coinOf(mint, slot);
      const curve = state.curves.get(mint);
      if (!curve || curve.complete) continue;
      const price = priceOf(mint);
      const cost = Number(holding.cost_lamports) / LAMPORTS;
      const mark = sellQuote(mint, holding.token_amount);
      const markMult = cost > 0 ? mark / cost : 0;
      if (markMult > coin.peakMark) coin.peakMark = markMult;
      if (markMult > coin.bestMarkEver) coin.bestMarkEver = markMult;
      const avgPrice =
        holding.token_amount > 0n
          ? (cost * LAMPORTS) / Number(holding.token_amount)
          : 0;
      const reserve = reserveOf(mint);
      const flow = flowNow(coin);

      const shouldExit =
        mark <= cost * params.stopMult ||
        (coin.peakMark >= params.trailArmMult &&
          coin.peakPrice > 0 &&
          price <= coin.peakPrice * (1 - params.trailDrop)) ||
        reserve < params.reserveExit ||
        (flow < params.flowExit && price < coin.peakPrice * 0.85) ||
        slot - coin.lastTradeSlot > params.staleSlots ||
        (coin.enteredSlot > 0 &&
          slot - coin.enteredSlot > params.timeStopSlots &&
          mark < cost * params.timeStopMult);
      if (shouldExit) {
        if (!pendingSell.has(mint) && pushSell(mint, holding.token_amount)) {
          coin.exitSlot = slot;
          coin.enteredSlot = -1;
        }
        continue;
      }

      if (!pendingSell.has(mint)) {
        let banked = false;
        for (let rung = 0; rung < params.bankMarks.length; rung++) {
          if (markMult >= params.bankMarks[rung]! && !coin.bankedRungs.has(rung)) {
            const chunk = BigInt(
              Math.floor(Number(holding.token_amount) * params.bankFrac),
            );
            if (chunk > 0n && pushSell(mint, chunk)) {
              coin.bankedRungs.add(rung);
              coin.lastSkimSlot = slot;
              banked = true;
            }
            break;
          }
        }
        if (
          !banked &&
          markMult >= params.skimArmMult &&
          mark >= cost * (1 + params.skimGainPct) &&
          slot - coin.lastSkimSlot >= params.skimEverySlots
        ) {
          const chunk = BigInt(
            Math.floor(Number(holding.token_amount) * params.skimFrac),
          );
          if (chunk > 0n && sellQuote(mint, chunk) > 0.02 && pushSell(mint, chunk)) {
            coin.lastSkimSlot = slot;
          }
        }
      }

      let targetFrac = params.seedFrac;
      for (let tier = 0; tier < params.tierMarks.length; tier++) {
        if (coin.peakMark >= params.tierMarks[tier]!) {
          targetFrac = params.tierFracs[tier]!;
        }
      }
      const target = Math.max(params.seedFloorSol, targetFrac * brake * equity);
      const pending = pendingBuySol.get(mint) ?? 0;
      if (
        cost + pending < target &&
        slot - coin.lastBuySlot >= 1 &&
        flow >= params.addFlowMin &&
        (avgPrice === 0 || price <= avgPrice * params.addMaxMult) &&
        (coin.peakPrice === 0 || price >= coin.peakPrice * params.addPeakFloor) &&
        freeCash > equity * params.cashReserveFrac
      ) {
        pushBuy(mint, target - cost - pending);
      }
    }

    // Entries: only coins that traded in this batch. A coin that
    // qualified three batches ago and went quiet is stale; the
    // live flow that justified entry is gone. Score is decayed
    // flow times sqrt(reserve): flow ranks demand, reserve ranks
    // how much size the 1%-of-reserve buy cap lets through per
    // batch. Breadth candidates score -1 and sort last.
    const seen = new Set<string>();
    const candidates: { mint: string; score: number }[] = [];
    for (const mint of tradedNow) {
      if (seen.has(mint) || committed.has(mint)) continue;
      seen.add(mint);
      const coin = coins.get(mint)!;
      const curve = state.curves.get(mint);
      if (!curve || curve.complete) continue;
      const reserve = reserveOf(mint);
      const price = priceOf(mint);
      const flow = flowNow(coin);
      const reentryOk =
        slot - coin.exitSlot > params.reentryCooldown &&
        (!coin.everHeld || coin.bestMarkEver >= params.reentryProofMark);
      const qualifies =
        reserve >= params.reserveMin &&
        reserve <= params.reserveMax &&
        coin.trades >= params.minTrades &&
        coin.buyers.size >= params.minBuyers &&
        coin.trades > 0 &&
        coin.buys / coin.trades >= params.minBuyShare &&
        flow >= params.flowMin &&
        slot - coin.bornSlot <= params.maxAgeSlots &&
        (coin.launchPrice === 0 || price >= coin.launchPrice) &&
        (coin.peakPrice === 0 ||
          (price <= coin.peakPrice * params.dipCeil &&
            price >= coin.peakPrice * params.dipFloor)) &&
        returnOver(coin, 200, price) >= params.ret200Min &&
        reentryOk;
      if (qualifies) {
        candidates.push({ mint, score: flow * Math.sqrt(reserve) });
      } else if (
        roundTripped.size + committed.size < params.breadthTarget &&
        !coin.everHeld &&
        reserve >= 4 &&
        reserve <= 60 &&
        coin.trades >= 25 &&
        coin.buyers.size >= 15 &&
        flow >= 0.8 &&
        slot - coin.bornSlot <= 3000
      ) {
        candidates.push({ mint, score: -1 });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    // One new entry per batch: concentration over sprawl. The
    // strongest print gets the seed; the rest of the wave can
    // qualify again next batch if it is still real.
    for (const candidate of candidates) {
      if (committed.size >= params.maxPositions) break;
      if (freeCash <= equity * params.cashReserveFrac) break;
      const wanted =
        candidate.score < 0
          ? Math.max(0.05, params.breadthFrac * equity)
          : Math.max(params.seedFloorSol, params.seedFrac * brake * equity);
      if (pushBuy(candidate.mint, wanted)) break;
    }

    return orders;
  };
}
