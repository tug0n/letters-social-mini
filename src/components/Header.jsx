import SearchBar from "./SearchBar";

function Header({ query, onQueryChange, onCreatePost }) {
  return (
    <header className="header">
      <div className="header-inner">
        <a className="brand" href="#" aria-label="Letters Social - Trang chủ">
          <span className="brand-mark" aria-hidden="true">L</span>
          <span className="brand-name">
            <strong>Letters</strong>
            <small>Social</small>
          </span>
        </a>
        <SearchBar
          className="header-search"
          query={query}
          onQueryChange={onQueryChange}
        />
        <button className="header-create-button" type="button" onClick={onCreatePost}>
          <span aria-hidden="true">＋</span>
          <span>Tạo bài viết</span>
        </button>
      </div>
    </header>
  );
}

export default Header;