function WelcomePage({ onNavigate }) {
  return (
    <section className="welcome-card">
      <span className="welcome-mark" aria-hidden="true">L</span>
      <p className="auth-eyebrow">Letters Social Mini</p>
      <h1>Chia sẻ điều bạn đang nghĩ.</h1>
      <p className="auth-description">
        Đăng nhập để kết nối, đăng bài và trò chuyện cùng cộng đồng học tập.
      </p>
      <div className="welcome-actions">
        <button className="primary-button" type="button" onClick={() => onNavigate("register")}>
          Tạo tài khoản miễn phí
        </button>
        <button className="secondary-button" type="button" onClick={() => onNavigate("login")}>
          Tôi đã có tài khoản
        </button>
      </div>
    </section>
  );
}

export default WelcomePage;
