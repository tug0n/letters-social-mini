import { useState } from "react";

function RegisterForm({ onRegister, onNavigate }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    if (password.length < 8) {
      setError("Mật khẩu cần tối thiểu 8 ký tự.");
      return;
    }
    if (password !== passwordConfirmation) {
      setError("Mật khẩu xác nhận chưa khớp.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await onRegister({ name, email, password });
    } catch (registerError) {
      setError(registerError instanceof Error ? registerError.message : "Đăng ký thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="register-title">
      <p className="auth-eyebrow">Tham gia cộng đồng</p>
      <h1 id="register-title">Tạo tài khoản</h1>
      <p className="auth-description">
        Tài khoản dùng cho bản demo; trên GitHub Pages dữ liệu chỉ lưu trong trình duyệt hiện tại.
      </p>
      <form className="post-form auth-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="register-name">Tên hiển thị</label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={event => setName(event.target.value)}
            minLength={2}
            maxLength={50}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="register-password">Mật khẩu</label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            minLength={8}
            maxLength={128}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="register-password-confirmation">Nhập lại mật khẩu</label>
          <input
            id="register-password-confirmation"
            type="password"
            autoComplete="new-password"
            value={passwordConfirmation}
            onChange={event => setPasswordConfirmation(event.target.value)}
            required
          />
        </div>
        {error && <small className="error-text" role="alert">{error}</small>}
        <button className="primary-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Đang tạo tài khoản..." : "Đăng ký"}
        </button>
      </form>
      <p className="auth-switch">
        Đã có tài khoản?{" "}
        <button className="text-button" type="button" onClick={() => onNavigate("login")}>
          Đăng nhập
        </button>
      </p>
    </section>
  );
}

export default RegisterForm;
