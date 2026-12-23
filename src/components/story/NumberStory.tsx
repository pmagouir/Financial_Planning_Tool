import { Story, type Beat } from './Story';
import { GapRows, SavingsRange, YearBar, YearBlocks, about, inHundred, total } from './figures';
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
    height: 270,
    figure: YearBar,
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
    height: 290,
    figure: YearBlocks,
    caption: `Savings needed at ${EXAMPLE.retireAt}, in today's dollars. Each block is one year. Example.`,
    body: (
      <p>
        Enough is about 25 of those years, or <b>{about(now.number)}</b>. It is planned to last the{' '}
        {EXAMPLE.planTo - EXAMPLE.retireAt} years from {EXAMPLE.retireAt} to {EXAMPLE.planTo},
        because the money still invested keeps growing.
      </p>
    ),
    choices: {
      label: 'Monthly spending',
      first: String(EXAMPLE.spend),
      views: SPEND_VIEWS.map((v) => ({
        id: String(v.spend),
        label: `${formatCurrency(v.spend)}/mo`,
        describe: `At ${formatCurrency(v.spend)} a month, savings must cover ${formatCurrency(v.need)} a year. About 25 blocks of that size make ${total(v.number)}.`,
        text:
          v.spend === EXAMPLE.spend ? (
            <p>
              Spending sets the size of every block. At{' '}
              <b>{formatCurrency(SPEND_VIEWS[0].spend)}</b> a month, the number drops to{' '}
              <b>{total(SPEND_VIEWS[0].number)}</b>.
            </p>
          ) : (
            <p>
              At <b>{formatCurrency(v.spend)}</b> a month, every block is{' '}
              {v.spend < EXAMPLE.spend ? 'smaller' : 'bigger'} and the number{' '}
              {v.spend < EXAMPLE.spend ? 'drops' : 'rises'} to <b>{total(v.number)}</b>.
            </p>
          ),
      })),
    },
    note: `Based on a ${WITHDRAWAL_PCT}% first-year withdrawal for ${EXAMPLE.planTo - EXAMPLE.retireAt} years, after a 0.2% yearly cost. The rate draws on Bengen (1994) and Morningstar (2025). A longer retirement needs more years of savings.`,
  },
  {
    id: 'story-range',
    title: 'Will I get there?',
    height: 300,
    figure: SavingsRange,
    describe: `Savings grow from ${formatCurrency(EXAMPLE.saved)} at ${EXAMPLE.age} to ${about(middle)} at ${EXAMPLE.retireAt} in the middle simulation, below their number of ${about(now.number)}. A rough market gives ${about(rough)} and a strong one ${million(strong, 1)}.`,
    caption:
      "Retirement savings by age, in today's dollars. The shaded range covers 8 in 10 simulations. Example.",
    body: (
      <>
        <p>
          They have <b>{formatCurrency(EXAMPLE.saved)}</b> saved and add{' '}
          <b>{formatCurrency(EXAMPLE.save)}</b> a month, which grows to <b>{about(middle)}</b> by{' '}
          {EXAMPLE.retireAt} in the middle of 1,000 simulated markets.
        </p>
        <p>
          A 1-in-10 rough market leaves them with <b>{about(rough)}</b> or less. A 1-in-10 strong
          one leaves <b>{million(strong, 1)}</b> or more. The plan lasts to {EXAMPLE.planTo} in
          about {lasts(now.lasts)} of 100, so there is a gap to close.
        </p>
      </>
    ),
    note: 'Assumes a 7% average yearly return before a 0.2% cost, 3% inflation, and contributions that rise 3% a year. Income tax is left out. An estimate, since real markets will differ.',
  },
  {
    id: 'story-gap',
    title: "What if I'm short?",
    height: 330,
    figure: GapRows,
    describe: PLAN_ROWS.map(
      (r) =>
        `${r.label}: savings of ${about(r.savings)} against a number of ${about(r.number)}, lasting to ${EXAMPLE.planTo} in ${inHundred(r.lasts)}.`
    ).join(' '),
    caption: "Savings and number at retirement, in today's dollars. Example.",
    body: (
      <>
        <p>
          Move <b>{formatCurrency(SHIFT.save - EXAMPLE.save)}</b> a month from spending to saving
          and it counts twice. The number falls to <b>{about(shifted.number)}</b> and the savings
          rise to <b>{about(shifted.savings)}</b>. The plan lasts in about {lasts(shifted.lasts)} of
          100.
        </p>
        <p>
          Work until {SHIFT.retireAt} as well, and it lasts in about {lasts(both.lasts)} of 100,
          which is inside the app&apos;s 75 to 90 target range.
        </p>
      </>
    ),
    note: `Moving ${formatCurrency(SHIFT.save - EXAMPLE.save)} means spending ${formatCurrency(SHIFT.spend)} a month now and in retirement. Social Security still starts at 67 in both cases. These are two of several moves, and your plan will test them on your own figures.`,
  },
];

export function NumberStory() {
  return <Story beats={beats} label="How the number works" />;
}
