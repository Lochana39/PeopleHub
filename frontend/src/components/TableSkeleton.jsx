/** Grey placeholder rows shown while a table loads for the first time. */
export default function TableSkeleton({ columns = 5, rows = 6 }) {
  return (
    <div className="table-wrap" role="status" aria-label="Loading">
      <table className="table">
        <tbody>
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row}>
              {Array.from({ length: columns }, (_, column) => (
                <td key={column}><span className="skeleton" /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}