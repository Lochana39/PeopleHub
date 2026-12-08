import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

/** A table heading that sorts when clicked. */
export default function SortHeader({ label, field, sortBy, direction, onSort, className = '' }) {
  const active = sortBy === field;
  const Icon = !active ? ArrowUpDown : direction === 'asc' ? ArrowUp : ArrowDown;
  const ariaSort = active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none';

  return (
    <th className={className} aria-sort={ariaSort}>
      <button type="button" className="sort-btn" onClick={() => onSort(field)}>
        {label}
        <Icon size={14} />
      </button>
    </th>
  );
}