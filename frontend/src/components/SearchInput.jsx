import { Search, X } from 'lucide-react';

export default function SearchInput({ value, onChange, placeholder = 'Search...', label = 'Search' }) {
  return (
    <div className="search-input">
      <Search size={18} className="search-input-icon" aria-hidden="true" />
      <input
        type="text"
        className="input"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button type="button" className="search-input-clear" onClick={() => onChange('')} aria-label="Clear search">
          <X size={16} />
        </button>
      )}
    </div>
  );
}