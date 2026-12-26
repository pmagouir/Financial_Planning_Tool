import { Story, type Beat } from './Story';
import { GapTrees, NumberTree, SavingsHills, YearOfTrees, about, total } from './figures';
import {
  AVERAGE_SS_MONTHLY,
  EXAMPLE,
  PLAN_ROWS,
  SAVINGS_PATH,
  SHIFT,
  SPEND_VIEWS,
  WITHDRAWAL_PCT,
} from '../../data/storyExample';
import { formatCurrency } from '../results/format';

// The story between the Welcome headline and the quick estimate. Copy approved by the owner
// 2026-12-23 (studio/specs/scroll-story.md). It only reads example data and never touches the plan.

const million = (n: number, digits: number) => `$${(n / 1_000_000).toFixed(digits)} million`;
const year = EXAMPLE.spend * 12;
const need = year - EXAMPLE.socialSecurity;
const [rough, middle, strong] = SAVINGS_PATH[SAVINGS_PATH.length - 1];
const [now, shifted, both] = PLAN_ROWS;
const lasts = (n: number) => Math.round(n / 10);

const beats: readonly Beat[] = [
  {
    id: 'story-cost',
    title: 'What will retirement cost?',
    height: 330,
    ground: 74,
    figure: YearOfTrees,
    describe: `A year of spending is ${formatCurrency(year)}. Social Security pays ${formatCurrency(EXAMPLE.socialSecurity)} and savings must cover ${formatCurrency(need)}.`,
    caption: "One year of retirement spending, in today's dollars. Example.",
    body: (
      <>
        <p>
          Start with what you spend. Our example is {EXAMPLE.age}, spends{' '}
          <b>{formatCurrency(EXAMPLE.spend)}</b> a month and wants to retire at {EXAMPLE.retireAt}.
        </p>
        <p>
          That is <b>{formatCurrency(year)}</b> a year. Social Security covers{' '}
          <b>{formatCurrency(EXAMPLE.socialSecurity)}</b> of it, and their savings have to cover the
          other <b>{formatCurrency(need)}</b>.
        </p>
      </>
    ),
    note: `${formatCurrency(EXAMPLE.socialSecurity)} is the app's cautious starting figure. The average retired worker received ${formatCurrency(AVERAGE_SS_MONTHLY)} a month in October 2026, about $25,100 a year (Social Security Administration). Your own estimate is on your Social Security statement.`,
  },
  {
    id: 'story-enough',
    title: 'How much is enough?',
    height: 380,
    ground: 28,
    figure: NumberTree,
    caption: `Savings needed at ${EXAMPLE.retireAt}, in today's dollars. Example.`,
    body: (
      <p>
        A common starting estimate is about 25 of those years, or <b>{about(now.number)}</b> at{' '}
        {formatCurrency(EXAMPLE.spend)} a month. The plan runs {EXAMPLE.planTo - EXAMPLE.retireAt}{' '}
        years, from {EXAMPLE.retireAt} to {EXAMPLE.planTo}, so it counts on the money still invested
        growing faster than prices.
      </p>
    ),
    choices: {
      label: 'Monthly spending',
      first: String(EXAMPLE.spend),
      views: SPEND_VIEWS.map((v) => ({
        id: String(v.spend),
        label: `${formatCurrency(v.spend)}/mo`,
        describe: `At ${formatCurrency(v.spend)} a month, savings must cover ${formatCurrency(v.need)} a year. About 25 of those years make ${total(v.number)}.`,
        text:
          v.spend === EXAMPLE.spend ? (
            <p>
              Spending sets the number. At <b>{formatCurrency(SPEND_VIEWS[0].spend)}</b> a month,
              the number drops to <b>{total(SPEND_VIEWS[0].number)}</b>.
            </p>
          ) : (
            <p>
              At <b>{formatCurrency(v.spend)}</b> a month, the number{' '}
              {v.spend < EXAMPLE.spend ? 'drops' : 'rises'} to <b>{total(v.number)}</b>.
            </p>
          ),
      })),
    },
    note: `Based on a ${WITHDRAWAL_PCT}% first-year withdrawal for ${EXAMPLE.planTo - EXAMPLE.retireAt} years, after a 0.2% yearly cost. The rate is the app's estimate between figures published by Bengen (1994) and Morningstar (2025). A longer retirement needs more years of savings, and income tax would raise the number.`,
  },
  {
    id: 'story-range',
    title: 'Will I get there?',
    height: 350,
    ground: 40,
    figure: SavingsHills,
    describe: `Savings grow from ${formatCurrency(EXAMPLE.saved)} at ${EXAMPLE.age} to ${about(middle)} at ${EXAMPLE.retireAt} in the middle simulation, below their number of ${about(now.number)}. A 1-in-10 rough market gives about ${about(rough)} or less, and a 1-in-10 strong one about ${million(strong, 1)} or more.`,
    caption:
      "Retirement savings by age, in today's dollars. The hills are a rough, a middle and a strong market. Example.",
    body: (
      <>
        <p>
          Say they keep spending <b>{formatCurrency(EXAMPLE.spend)}</b> a month. They have{' '}
          <b>{formatCurrency(EXAMPLE.saved)}</b> saved and add <b>{formatCurrency(EXAMPLE.save)}</b>{' '}
          a month, which grows to about <b>{about(middle)}</b> by {EXAMPLE.retireAt} in the middle
          of 1,000 simulated markets.
        </p>
        <p>
          A 1-in-10 rough market leaves them with about <b>{about(rough)}</b> or less. A 1-in-10
          strong one leaves about <b>{million(strong, 1)}</b> or more. The plan lasts to{' '}
          {EXAMPLE.planTo} in about {lasts(now.lasts)} of 100 simulations, so there is a gap to
          close.
        </p>
      </>
    ),
    note: 'Assumes average yearly returns of 7% before retirement and about 6% after, less a 0.2% cost. Returns vary each year. Also assumes 3% inflation and contributions that rise 3% a year. Income tax is left out. This is an estimate, and real markets will differ.',
  },
  {
    id: 'story-gap',
    title: "What if I'm short?",
    height: 400,
    ground: 112,
    figure: GapTrees,
    describe: PLAN_ROWS.map(
      (r) =>
        `${r.label}: savings of ${about(r.savings)} against a number of ${about(r.number)}, lasting to ${EXAMPLE.planTo} in about ${lasts(r.lasts)} of 100 simulations.`
    ).join(' '),
    caption:
      "Savings at retirement in the middle of 1,000 simulations, against the number. Today's dollars. Example.",
    body: (
      <>
        <p>
          Suppose they move <b>{formatCurrency(SHIFT.save - EXAMPLE.save)}</b> a month from spending
          to saving, and keep spending that much less in retirement. It counts twice. The number
          falls to <b>{about(shifted.number)}</b> and the savings rise to about{' '}
          <b>{about(shifted.savings)}</b>. The plan now lasts in about {lasts(shifted.lasts)} of 100
          simulations.
        </p>
        <p>
          Reaching the number in the middle simulation still leaves real risk, because half of the
          simulations end with less.
        </p>
        <p>
          If they also work until {SHIFT.retireAt}, it lasts in about {lasts(both.lasts)} of 100.
          That is near the low end of the healthy zone this app uses, 75 to 90 of 100.
        </p>
      </>
    ),
    note: 'Social Security still starts at 67 in both cases. Benefits paid while they work from 67 to 70 are not added to savings, and waiting until 70 to claim would raise the benefit. Other planners use other ranges. These are two of several moves you can test on your own figures.',
  },
];

export function NumberStory({ onSkip }: { onSkip: () => void }) {
  return <Story beats={beats} label="How the number works" onSkip={onSkip} />;
}
