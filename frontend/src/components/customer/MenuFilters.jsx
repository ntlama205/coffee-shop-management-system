// Search box + category chips + "available only" switch for the menu page.

export default function MenuFilters({ categories, counts, search, onSearch, category, onCategory, availableOnly, onAvailableOnly }) {
  return (
    <div className="menu-filters">
      <div className="search-field">
        <label htmlFor="menu-search" className="visually-hidden">Search the menu</label>
        <svg className="search-field__icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          id="menu-search"
          type="search"
          className="input search-field__input"
          placeholder="Search coffee, tea, pastries..."
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
      </div>

      <div className="chips" role="group" aria-label="Filter by category">
        {['All', ...categories].map((name) => (
          <button
            key={name}
            type="button"
            className={`chip ${category === name ? 'is-active' : ''}`}
            aria-pressed={category === name}
            onClick={() => onCategory(name)}
          >
            {name}
            <span className="chip__count">{counts[name] ?? 0}</span>
          </button>
        ))}
      </div>

      <label className="switch">
        <input type="checkbox" checked={availableOnly} onChange={(event) => onAvailableOnly(event.target.checked)} />
        <span className="switch__track" aria-hidden="true" />
        <span>Available only</span>
      </label>
    </div>
  );
}
