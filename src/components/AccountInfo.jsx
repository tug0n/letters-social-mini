import { useState } from "react";

function AccountInfo({ user, onSave }) {
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setError("");
    setSaved(false);
    try {
      await onSave({ name, bio });
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Không thể lưu thông tin tài khoản.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="auth-card account-card" aria-labelledby="account-title">
      <p className="auth-eyebrow">Hồ sơ cá nhân</p>
      <h1 id="account-title">Thông tin tài khoản</h1>
      <p className="auth-description">Quản lý thông tin hiển thị trên bài viết và bình luận.</p>
      <form className="post-form auth-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="account-name">Tên hiển thị</label>
          <input
            id="account-name"
            value={name}
            onChange={event => {
              setName(event.target.value);
              setSaved(false);
            }}
            minLength={2}
            maxLength={50}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="account-email">Email</label>
          <input id="account-email" type="email" value={user.email} readOnly />
        </div>
        <div className="form-group">
          <label htmlFor="account-bio">Giới thiệu</label>
          <textarea
            id="account-bio"
            rows="3"
            maxLength={160}
            value={bio}
            onChange={event => {
              setBio(event.target.value);
              setSaved(false);
            }}
            placeholder="Viết vài dòng giới thiệu về bạn..."
          />
          <small className="account-character-count">{bio.length}/160</small>
        </div>
        {error && <small className="error-text" role="alert">{error}</small>}
        {saved && <small className="success-text" role="status">Đã lưu thông tin tài khoản.</small>}
        <button className="primary-button" type="submit" disabled={isSaving}>
          {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
        </button>
      </form>
      <p className="account-created">
        Tham gia từ {new Date(user.createdAt).toLocaleDateString("vi-VN")}
      </p>
    </section>
  );
}

export default AccountInfo;
