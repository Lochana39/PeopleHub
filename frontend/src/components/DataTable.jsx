const NUMBER = /^-?\d+(\.\d+)?$/;

/** Shows a report (columns and rows of text). Columns that hold only numbers are right-aligned. */
export default function DataTable({ columns, rows, dim = false }) {
  const numeric = columns.map(
    (_, index) => rows.length > 0 && rows.every((row) => {
      const cell = row[index] ?? '';
      return cell === '' || NUMBER.test(cell);
    }),
  );

  return (
    <div className={`table-wrap ${dim ? 'table-dim' : ''}`}>
      <table className="table">
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th key={column} className={numeric[index] ? 'number-cell' : ''}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, index) => (
                <td key={index} className={numeric[index] ? 'number-cell' : ''}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}