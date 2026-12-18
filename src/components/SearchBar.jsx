function SearchBar({ query, onQueryChange, className = "" }) {
  return (
    <section className={`search-card ${className}`} aria-label="Tìm kiếm bài viết">
      <label className="search-field">
        <span className="search-icon" aria-hidden="true">⌕</span>
        <input
          type="search"
          value={query}
          placeholder="Tìm bài viết, chủ đề hoặc tác giả..."
          onChange={event => onQueryChange(event.target.value)}
        />
      </label>
      {query && (
        <button
          className="clear-search"
          type="button"
          onClick={() => onQueryChange("")}
        >
          Xóa
        </button>
      )}
    </section>
  );
}

export default SearchBar;
