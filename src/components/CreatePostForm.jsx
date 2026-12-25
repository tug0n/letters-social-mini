import { useState } from "react";
import { createPortal } from "react-dom";

const MAX_CONTENT_LENGTH = 250;

function sanitizeText(rawText) {
  return rawText
    .replace(/<[^>]*>/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function CreatePostForm({ authorName, onAddPost, onClose }) {
  const [author, setAuthor] = useState(authorName);
  const [topic, setTopic] = useState("React");
  const [content, setContent] = useState("");
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;

    const cleanAuthor = sanitizeText(author);
    const cleanContent = sanitizeText(content);
    const nextErrors = {};

    if (!cleanAuthor) {
      nextErrors.author = "Vui lòng nhập tên tác giả.";
    } else if (cleanAuthor.length < 2) {
      nextErrors.author = "Tên tác giả cần ít nhất 2 ký tự.";
    }

    if (!cleanContent) {
      nextErrors.content = "Nội dung bài viết không được để trống.";
    } else if (cleanContent.length < 5) {
      nextErrors.content = "Nội dung bài viết cần tối thiểu 5 ký tự.";
    } else if (cleanContent.length > MAX_CONTENT_LENGTH) {
      nextErrors.content = `Nội dung không được vượt quá ${MAX_CONTENT_LENGTH} ký tự.`;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    setSaveError("");
    try {
      await onAddPost({ author: cleanAuthor, topic, content: cleanContent });
      setAuthor("");
      setTopic("React");
      setContent("");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Không thể lưu bài viết.");
    } finally {
      setIsSaving(false);
    }
  }

  return createPortal(
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={event => {
        if (!isSaving && event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="post-form-card post-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-post-title"
      >
        <div className="modal-heading">
          <h2 id="create-post-title">Tạo bài viết</h2>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Đóng" disabled={isSaving}>
            ×
          </button>
        </div>
        <form className="post-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="post-author">Tên của bạn</label>
            <input
              id="post-author"
              type="text"
              readOnly
              value={author}
              aria-invalid={Boolean(errors.author)}
              aria-describedby={errors.author ? "author-error" : undefined}
            />
            {errors.author && (
              <small className="error-text" id="author-error">{errors.author}</small>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="post-topic">Chủ đề</label>
            <select
              id="post-topic"
              value={topic}
              onChange={event => setTopic(event.target.value)}
            >
              <option>Học tập</option>
              <option>Công nghệ</option>
              <option>Chia sẻ</option>
              <option>React</option>
              <option>JavaScript</option>
              <option>UI/UX</option>
              <option>Chia sẻ học tập</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="post-content">
              Nội dung bài viết <span className="character-count">{content.length}/{MAX_CONTENT_LENGTH}</span>
            </label>
            <textarea
              id="post-content"
              rows="3"
              placeholder="Bạn đang nghĩ gì?"
              value={content}
              aria-invalid={Boolean(errors.content)}
              aria-describedby={errors.content ? "content-error" : undefined}
              onChange={event => {
                setContent(event.target.value);
                if (errors.content) setErrors(prev => ({ ...prev, content: "" }));
              }}
            />
            {errors.content && (
              <small className="error-text" id="content-error">{errors.content}</small>
            )}
          </div>

          <div className="modal-actions">
            {saveError && <small className="error-text" role="alert">{saveError}</small>}
            <button className="secondary-button" type="button" onClick={onClose} disabled={isSaving}>Hủy</button>
            <button className="primary-button" type="submit" disabled={isSaving}>
              {isSaving ? "Đang lưu..." : "Đăng bài"}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body
  );
}

export default CreatePostForm;
