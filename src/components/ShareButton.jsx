import { useState } from "react";
import { createPortal } from "react-dom";

function ShareButton({ post, onShare }) {
  const [isOpen, setIsOpen] = useState(false);
  const [commentary, setCommentary] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const cleanCommentary = commentary
      .replace(/<[^>]*>/g, "")
      .replace(/[ \t]+/g, " ")
      .trim();

    if (!cleanCommentary) {
      setError("Vui lòng nhập lời nhắn trước khi chia sẻ.");
      return;
    }

    onShare(post, cleanCommentary);
    setCommentary("");
    setError("");
    setIsOpen(false);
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
              if (event.target === event.currentTarget) setIsOpen(false);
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
                    }}
                  />
                  {error && (
                    <small className="error-text" id={`share-error-${post.id}`}>
                      {error}
                    </small>
                  )}
                </div>
                <div className="share-preview">
                  <strong>{post.kind === "share" ? post.sharedPost.author : post.author}</strong>
                  <p>{post.kind === "share" ? post.sharedPost.content : post.content}</p>
                </div>
                <div className="modal-actions">
                  <button className="secondary-button" type="button" onClick={() => setIsOpen(false)}>
                    Hủy
                  </button>
                  <button className="primary-button" type="submit">Đăng chia sẻ</button>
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
