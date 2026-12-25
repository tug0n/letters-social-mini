import { useState } from "react";

function LoginForm({ onLogin, onNavigate }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError("");
    try {
      await onLogin({ email, password });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Đăng nhập thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="login-title">
      <p className="auth-eyebrow">Chào mừng trở lại</p>
      <h1 id="login-title">Đăng nhập</h1>
      <p className="auth-description">Đăng nhập để tiếp tục chia sẻ cùng cộng đồng.</p>
      <form className="post-form auth-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            placeholder="user@gmail.com"
            onChange={event => setEmail(event.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="login-password">Mật khẩu</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            placeholder="12345678"
            onChange={event => setPassword(event.target.value)}
            required
          />
        </div>
        {error && <small className="error-text" role="alert">{error}</small>}
        <button className="primary-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>
      <p className="auth-switch">
        Chưa có tài khoản?{" "}
        <button className="text-button" type="button" onClick={() => onNavigate("register")}>
          Đăng ký
        </button>
      </p>
    </section>
  );
}

export default LoginForm;
