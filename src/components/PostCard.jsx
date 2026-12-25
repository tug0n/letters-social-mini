import { useState } from "react";
import CommentSection from "./CommentSection";
import ShareButton from "./ShareButton";

function PostCard({
  post,
  currentUser,
  onLike,
  onAddComment,
  onDeleteComment,
  onDeletePost,
  onShare,
}) {
  const [expanded, setExpanded] = useState(false);
  const [isSavingLike, setIsSavingLike] = useState(false);
  const [likeError, setLikeError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const isLongPost = post.content.length > 120;
  const visibleContent = expanded || !isLongPost
    ? post.content
    : `${post.content.slice(0, 120)}...`;

  async function handleLike() {
    if (isSavingLike) return;

    setIsSavingLike(true);
    setLikeError("");
    try {
      await onLike(post.id);
    } catch (saveFailure) {
      setLikeError(
        saveFailure instanceof Error
          ? `Không thể lưu lượt thích: ${saveFailure.message}`
          : "Không thể lưu lượt thích."
      );
    } finally {
      setIsSavingLike(false);
    }
  }

  async function handleDelete() {
    if (isDeleting) return;

    setIsDeleting(true);
    setDeleteError("");
    try {
      await onDeletePost(post.id);
    } catch (deleteFailure) {
      setDeleteError(
        deleteFailure instanceof Error
          ? `Không thể xóa bài viết: ${deleteFailure.message}`
          : "Không thể xóa bài viết."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  console.log("Render PostCard:", post.id);
  return (
    <article className="post-card" id={`post-${post.id}`}>
      {post.kind === "share" && (
        <div className="share-label"><span aria-hidden="true">↻</span> Bạn đã chia sẻ một bài viết</div>
      )}
      <div className="post-meta">
        <div className="post-author">
          <strong>{post.author}</strong>
          {post.topic && <span className="topic-badge">{post.topic}</span>}
          {post.kind === "share" && <span className="topic-badge">Chia sẻ</span>}
        </div>
        <span>{post.time}</span>
      </div>
      {post.content && (
        <>
          <p className="post-content">{visibleContent}</p>
          {isLongPost && (
            <button
              className="expand-post-button"
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded(value => !value)}
            >
              {expanded ? "Thu gọn" : "Xem thêm"}
            </button>
          )}
        </>
      )}
      {post.sharedPost && (
        <blockquote className="shared-post-preview">
          <div>
            <strong>{post.sharedPost.author}</strong>
            {post.sharedPost.topic && <span className="topic-badge">{post.sharedPost.topic}</span>}
          </div>
          <p>{post.sharedPost.content}</p>
        </blockquote>
      )}
      <div className="post-actions">
        <span>{post.likes} lượt thích</span>
        <button
          className="like-button"
          type="button"
          aria-pressed={Boolean(post.liked)}
          aria-busy={isSavingLike}
          disabled={isSavingLike}
          onClick={handleLike}
        >
          {post.liked ? "❤️ Đã thích" : "♡ Thích"}
        </button>
        <ShareButton post={post} onShare={onShare} />
        <button
          className="delete-post-button"
          type="button"
          aria-label={`Xóa bài đăng của ${post.author}`}
          aria-busy={isDeleting}
          disabled={isDeleting}
          onClick={handleDelete}
        >
          {isDeleting ? "Đang xóa..." : "Xóa bài"}
        </button>
      </div>
      {likeError && <p className="like-error error-text" role="alert">{likeError}</p>}
      {deleteError && <p className="delete-error error-text" role="alert">{deleteError}</p>}
      <CommentSection
        comments={post.comments || []}
        authorName={currentUser.name}
        onAddComment={comment => onAddComment(post.id, comment)}
        onDeleteComment={commentId => onDeleteComment(post.id, commentId)}
      />
    </article>
  );
}

export default PostCard;
