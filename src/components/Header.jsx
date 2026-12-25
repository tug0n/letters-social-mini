import SearchBar from "./SearchBar";

function Header({
  query,
  onQueryChange,
  onCreatePost,
  isCreatePostOpen,
  user,
  activeView,
  onNavigate,
  onLogout,
}) {
  return (
    <header className="header">
      <div className="header-inner">
        <a
          className="brand"
          href="/"
          aria-label="Letters Social - Trang chủ"
          onClick={event => {
            event.preventDefault();
            onNavigate("home");
          }}
        >
          <span className="brand-mark" aria-hidden="true">L</span>
          <span className="brand-name">
            <strong>Letters</strong>
            <small>Social</small>
          </span>
        </a>
        {user && (
          <SearchBar
            className="header-search"
            query={query}
            onQueryChange={onQueryChange}
          />
        )}
        {user ? (
          <nav className="header-actions" aria-label="Tài khoản và bài viết">
            <button
              className="header-create-button"
              type="button"
              aria-label={isCreatePostOpen ? "Đóng biểu mẫu" : "Tạo bài viết"}
              onClick={onCreatePost}
            >
              <span aria-hidden="true">{isCreatePostOpen ? "×" : "＋"}</span>
              <span>{isCreatePostOpen ? "Đóng biểu mẫu" : "Tạo bài viết"}</span>
            </button>
            <button
              className="header-account-button"
              type="button"
              aria-current={activeView === "account" ? "page" : undefined}
              onClick={() => onNavigate("account")}
            >
              {user.name}
            </button>
            <button
              className="header-logout-button"
              type="button"
              aria-label="Đăng xuất"
              onClick={onLogout}
            >
              Đăng xuất
            </button>
          </nav>
        ) : (
          <nav className="header-actions header-actions--guest" aria-label="Đăng nhập">
            <button
              className="header-auth-button"
              type="button"
              aria-current={activeView === "login" ? "page" : undefined}
              onClick={() => onNavigate("login")}
            >
              Đăng nhập
            </button>
            <button
              className="header-auth-button header-auth-button--primary"
              type="button"
              aria-current={activeView === "register" ? "page" : undefined}
              onClick={() => onNavigate("register")}
            >
              Tạo tài khoản
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}

export default Header;