import { useState } from "react";
import { createPortal } from "react-dom";

function ShareButton({ post, onShare }) {
  const [isOpen, setIsOpen] = useState(false);
  const [commentary, setCommentary] = useState("");
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;
    const cleanCommentary = commentary
      .replace(/<[^>]*>/g, "")
      .replace(/[ \t]+/g, " ")
      .trim();

    if (!cleanCommentary) {
      setError("Vui lòng nhập lời nhắn trước khi chia sẻ.");
      return;
    }

    setIsSaving(true);
    setSaveError("");
    try {
      await onShare(post, cleanCommentary);
      setCommentary("");
      setError("");
      setIsOpen(false);
    } catch (saveFailure) {
      setSaveError(saveFailure instanceof Error ? saveFailure.message : "Không thể lưu bài chia sẻ.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <button
        className="share-button"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        Chia sẻ
      </button>
      {isOpen && (
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onMouseDown={event => {
              if (!isSaving && event.target === event.currentTarget) setIsOpen(false);
            }}
          >
            <section
              className="share-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`share-title-${post.id}`}
            >
              <div className="modal-heading">
                <h2 id={`share-title-${post.id}`}>Chia sẻ bài viết</h2>
                <button
                  className="modal-close"
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Đóng"
                  disabled={isSaving}
                >
                  ×
                </button>
              </div>
              <form onSubmit={handleSubmit} noValidate>
                <div className="share-message-field">
                  <textarea
                    autoFocus
                    value={commentary}
                    placeholder="Bạn muốn nói gì về bài viết này?"
                    aria-label="Thêm lời nhắn khi chia sẻ"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `share-error-${post.id}` : undefined}
                    onChange={event => {
                      setCommentary(event.target.value);
                      if (error) setError("");
                      if (saveError) setSaveError("");
                    }}
                  />
                  {error && (
                    <small className="error-text" id={`share-error-${post.id}`}>
                      {error}
                    </small>
                  )}
                </div>
                {saveError && <small className="error-text" role="alert">{saveError}</small>}
                <div className="share-preview">
                  <strong>{post.kind === "share" ? post.sharedPost.author : post.author}</strong>
                  <p>{post.kind === "share" ? post.sharedPost.content : post.content}</p>
                </div>
                <div className="modal-actions">
                  <button className="secondary-button" type="button" onClick={() => setIsOpen(false)} disabled={isSaving}>
                    Hủy
                  </button>
                  <button className="primary-button" type="submit" disabled={isSaving}>
                    {isSaving ? "Đang lưu..." : "Đăng chia sẻ"}
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body
        )
      )}
    </>
  );
}

export default ShareButton;
