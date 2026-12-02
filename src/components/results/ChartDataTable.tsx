// "Show as table" disclosure for a chart (spec Stage 2 item 11). Every chart on the results
// screens and bonus pages renders its data here as a real table, so a keyboard or screen-reader
// user can read the same figures the chart draws. <details>/<summary> is keyboard-reachable and
// needs no script. Cell text arrives already formatted by results/format.ts.

interface ChartDataTableProps {
  caption: string;
  columns: string[];
  rows: string[][];
}

export function ChartDataTable({ caption, columns, rows }: ChartDataTableProps) {
  return (
    <details className="mt-4">
      <summary
        className="inline-flex min-h-6 cursor-pointer items-center text-sm"
        style={{ color: 'var(--c-interactive-text)' }}
      >
        Show as table
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-xs">
          <caption className="text-left pb-2 text-text-secondary">{caption}</caption>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--c-line)' }}>
              {columns.map((c, idx) => (
                <th
                  key={c}
                  scope="col"
                  className={`py-2 px-2 font-semibold text-text-secondary ${idx === 0 ? 'text-left' : 'text-right'}`}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {rows.map((row) => (
              <tr key={row[0]} style={{ borderBottom: '1px solid var(--c-line)' }}>
                {row.map((cell, idx) =>
                  idx === 0 ? (
                    <th
                      key={idx}
                      scope="row"
                      className="py-1.5 px-2 text-left font-normal text-text-primary"
                    >
                      {cell}
                    </th>
                  ) : (
                    <td key={idx} className="py-1.5 px-2 text-right text-text-primary">
                      {cell}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
