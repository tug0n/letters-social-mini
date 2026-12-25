import { useId, useState } from "react";

function CommentSection({ comments = [], authorName = "Bạn", onAddComment, onDeleteComment }) {
  const inputId = useId();
  const [commentText, setCommentText] = useState("");
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;
    const content = commentText.replace(/[ \t]+/g, " ").trim();

    if (!content) {
      setError("Hãy nhập nội dung bình luận trước khi gửi.");
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      await onAddComment({
        id: Date.now(),
        author: authorName,
        content,
        time: new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
      setCommentText("");
    } catch (saveFailure) {
      setError(
        saveFailure instanceof Error
          ? `Không thể lưu bình luận: ${saveFailure.message}`
          : "Không thể lưu bình luận."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(commentId) {
    if (deletingCommentId !== null) return;

    setDeletingCommentId(commentId);
    setDeleteError("");
    try {
      await onDeleteComment(commentId);
    } catch (deleteFailure) {
      setDeleteError(
        deleteFailure instanceof Error
          ? `Không thể xóa bình luận: ${deleteFailure.message}`
          : "Không thể xóa bình luận."
      );
    } finally {
      setDeletingCommentId(null);
    }
  }

  return (
    <section className="comment-section" aria-label="Bình luận">
      {comments.length > 0 && (
        <ul className="comment-list">
          {comments.map(comment => (
            <li className="comment-item" key={comment.id}>
              <div className="comment-bubble">
                <strong>{comment.author}</strong>
                <p>{comment.content}</p>
              </div>
              <time>{comment.time}</time>
              <button
                className="delete-comment-button"
                type="button"
                aria-label={`Xóa bình luận của ${comment.author}`}
                title="Xóa bình luận"
                disabled={deletingCommentId !== null}
                onClick={() => handleDelete(comment.id)}
              >
                {deletingCommentId === comment.id ? "Đang xóa..." : "Xóa"}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="comment-form" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor={inputId}>
          Viết bình luận
        </label>
        <input
          id={inputId}
          value={commentText}
          placeholder="Viết bình luận..."
          disabled={isSaving}
          onChange={event => {
            setCommentText(event.target.value);
            if (error) setError("");
          }}
        />
        <button type="submit" aria-label="Gửi bình luận" disabled={isSaving}>
          {isSaving ? "Đang gửi..." : "Gửi"}
        </button>
      </form>
      {error && <small className="error-text" role="alert">{error}</small>}
      {deleteError && <small className="error-text" role="alert">{deleteError}</small>}
    </section>
  );
}

export default CommentSection;
