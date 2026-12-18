import { useId, useState } from "react";

function CommentSection({ comments = [], onAddComment, onDeleteComment }) {
  const inputId = useId();
  const [commentText, setCommentText] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const content = commentText.replace(/[ \t]+/g, " ").trim();

    if (!content) {
      setError("Hãy nhập nội dung bình luận trước khi gửi.");
      return;
    }

    onAddComment({
      id: Date.now(),
      author: "Bạn",
      content,
      time: new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
    setCommentText("");
    setError("");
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
                onClick={() => onDeleteComment(comment.id)}
              >
                Xóa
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
          onChange={event => {
            setCommentText(event.target.value);
            if (error) setError("");
          }}
        />
        <button type="submit" aria-label="Gửi bình luận">Gửi</button>
      </form>
      {error && <small className="error-text">{error}</small>}
    </section>
  );
}

export default CommentSection;
