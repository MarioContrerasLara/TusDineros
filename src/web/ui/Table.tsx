import type { ReactNode } from 'react';

type Column = {
  title: string;
  // Figures line up on the right.
  figures?: boolean;
};

type Props = {
  // What the table contains, for screen readers.
  label: string;
  columns: Column[];
  // One cell for each column. The first one names the row.
  rows: { id: string; cells: ReactNode[] }[];
  // An optional last row, also with one cell for each column.
  total?: ReactNode[];
};

const space = 'py-4 pl-2 align-top first:pl-0 md:pl-4.5';

export function Table({ label, columns, rows, total }: Props) {
  const side = (column: number) =>
    columns[column]?.figures ? 'text-right whitespace-nowrap' : 'text-left';

  return (
    // A table that is too wide moves inside its own frame, never the whole page. The frame can have
    // the focus, so that the arrow keys move it.
    <div role="region" aria-label={label} tabIndex={0} className="w-full overflow-x-auto">
      <table className="w-full text-[0.8125rem] md:text-[0.9375rem]">
        <thead className="border-b border-line text-[0.8125rem] text-soft">
          <tr>
            {columns.map((column, index) => (
              <th
                key={column.title}
                scope="col"
                className={`${space} py-2.5 ${side(index)} font-medium`}
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line">
              {row.cells.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row" className={`${space} ${side(index)} font-semibold`}>
                    {cell}
                  </th>
                ) : (
                  <td key={index} className={`${space} ${side(index)}`}>
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
        {total && (
          <tfoot className="font-bold">
            <tr>
              {total.map((cell, index) => (
                <td key={index} className={`${space} ${side(index)}`}>
                  {cell}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}