import { FintechCard } from '../ui/FintechCard';

interface BookResource {
  title: string;
  author: string;
  keyInsight: string; // attributed paraphrase, never a quotation (no verified frozen source)
  link: string;
  variant: 'primary' | 'success' | 'warning' | 'info';
}

// Each blurb is an attributed paraphrase. Quotation marks are reserved for text verified word for
// word against a frozen source, and none is. Links are plain Amazon product pages with no
// affiliate tag (checked by results.test.ts).
const books: BookResource[] = [
  {
    title: 'The Psychology of Money',
    author: 'Morgan Housel',
    keyInsight:
      'Housel argues that wealth is the money you do not spend, and that control over your own time is the greatest return money can offer.',
    link: 'https://www.amazon.com/Psychology-Money-Timeless-lessons-happiness/dp/0857197681',
    variant: 'primary',
  },
  {
    title: 'The Millionaire Next Door',
    author: 'Thomas J. Stanley & William D. Danko',
    keyInsight:
      'Stanley and Danko report that many of the millionaires they surveyed earned ordinary incomes, lived below their means and saved steadily for decades.',
    link: 'https://www.amazon.com/Millionaire-Next-Door-Surprising-Americas/dp/1589795474',
    variant: 'success',
  },
  {
    title: 'The Simple Path to Wealth',
    author: 'JL Collins',
    keyInsight:
      'Collins argues that low-cost broad index funds, little or no debt and spending less than you earn are enough to reach financial independence.',
    link: 'https://www.amazon.com/Simple-Path-Wealth-financial-independence/dp/1533667926',
    variant: 'info',
  },
  {
    title: 'I Will Teach You To Be Rich',
    author: 'Ramit Sethi',
    keyInsight:
      'Sethi argues for spending freely on what you love, cutting hard on what you do not, and automating your saving and investing.',
    link: 'https://www.amazon.com/Will-Teach-You-Be-Rich/dp/0761147489',
    variant: 'primary',
  },
  {
    title: 'Your Money or Your Life',
    author: 'Vicki Robin & Joe Dominguez',
    keyInsight:
      'Robin and Dominguez treat money as something you trade your life energy for. They ask readers to work out their real hourly wage and weigh each purchase against it.',
    link: 'https://www.amazon.com/Your-Money-Life-Transforming-Relationship/dp/0143115766',
    variant: 'warning',
  },
  {
    title: "The Bogleheads' Guide to Investing",
    author: 'Taylor Larimore, Mel Lindauer, Michael LeBoeuf',
    keyInsight:
      'The authors argue for simple, broadly diversified, low-cost index investing held for the long term, with close attention to costs.',
    link: 'https://www.amazon.com/Bogleheads-Guide-Investing-Taylor-Larimore/dp/1118921283',
    variant: 'info',
  },
  {
    title: 'A Random Walk Down Wall Street',
    author: 'Burton Malkiel',
    keyInsight:
      'Malkiel argues that prices take in new information quickly, so most attempts to beat the market fall short, and a low-cost index fund held for the long term serves most investors better.',
    link: 'https://www.amazon.com/Random-Walk-Down-Wall-Street/dp/0393358380',
    variant: 'success',
  },
];

export function Resources() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-bold text-text-primary">Recommended Resources</h2>
        <p className="text-xl text-text-secondary max-w-3xl mx-auto">
          Books to deepen your understanding of personal finance, investing and building wealth
        </p>
      </div>

      {/* Methodology Card */}
      <FintechCard variant="info">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-text-primary">
            The Methodology Behind This Tool
          </h3>
          <p className="text-sm text-text-secondary leading-relaxed">
            This tool draws on the ideas of three authors:
          </p>
          <ul className="space-y-2 text-sm text-text-secondary">
            <li>
              • <span className="text-text-primary font-medium">Ramit Sethi</span>,{' '}
              <em>I Will Teach You To Be Rich</em>: the Fixed Costs / Investments / Guilt-Free
              Spending structure in Step 1
            </li>
            <li>
              • <span className="text-text-primary font-medium">JL Collins</span>,{' '}
              <em>The Simple Path to Wealth</em>: low-cost index funds and simple return assumptions
            </li>
            <li>
              • <span className="text-text-primary font-medium">Morgan Housel</span>,{' '}
              <em>The Psychology of Money</em>: behavior over cleverness, and your own number
            </li>
          </ul>
          <p className="text-sm text-text-secondary leading-relaxed">
            The withdrawal math builds on Bengen (1994) and the Trinity Study (Cooley, Hubbard &amp;
            Walz, 1998), updated with Morningstar&apos;s 2025 safe withdrawal research.
          </p>
          <div className="rounded-lg border border-overlay/10 bg-overlay/5 p-3 text-sm text-text-secondary">
            Your plan&apos;s odds and ranges come from 1,000 simulations in which returns vary each
            year. The Compound Calculator uses one steady return. Every figure is an educational
            estimate.
          </div>
        </div>
      </FintechCard>

      {/* Books Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {books.map((book) => (
          <FintechCard
            key={book.title}
            variant={book.variant}
            className="hover:shadow-xl transition-shadow h-full flex flex-col"
          >
            <div className="flex flex-col flex-grow">
              {/* Book Title and Author */}
              <div className="mb-4">
                <h3 className="text-xl font-bold text-text-primary mb-2 leading-tight">
                  {book.title}
                </h3>
                <p className="text-sm text-text-secondary font-medium">by {book.author}</p>
              </div>

              {/* Key Insight */}
              <div className="mb-4 flex-grow">
                <p className="text-sm text-text-primary leading-relaxed italic">
                  {book.keyInsight}
                </p>
              </div>

              {/* Link */}
              <a
                href={book.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View ${book.title} by ${book.author} on Amazon (opens in a new tab)`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md font-medium text-sm bg-background-paper text-text-primary hover:bg-background-subtle transition-colors mt-auto"
              >
                View on Amazon
                <svg
                  className="w-4 h-4"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
              </a>
            </div>
          </FintechCard>
        ))}
      </div>

      <p className="text-sm text-text-secondary text-center max-w-3xl mx-auto">
        The book links are plain retailer links to Amazon with no affiliate tag, and this project
        earns no commission from them. This project has no affiliation with, or endorsement from,
        any author listed here.
      </p>
    </div>
  );
}
