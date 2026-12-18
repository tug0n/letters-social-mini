import CommentSection from "./CommentSection";
import ShareButton from "./ShareButton";

function PostCard({ post, onLike, onAddComment, onDeleteComment, onDeletePost, onShare }) {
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
        </div>
        <span>{post.time}</span>
      </div>
      {post.content && <p className="post-content">{post.content}</p>}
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
          aria-pressed={Boolean(post.liked)}
          onClick={() => onLike(post.id)}
        >
          Thích
        </button>
        <ShareButton post={post} onShare={onShare} />
        <button
          className="delete-post-button"
          type="button"
          aria-label={`Xóa bài đăng của ${post.author}`}
          onClick={() => onDeletePost(post.id)}
        >
          Xóa bài
        </button>
      </div>
      <CommentSection
        comments={post.comments || []}
        onAddComment={comment => onAddComment(post.id, comment)}
        onDeleteComment={commentId => onDeleteComment(post.id, commentId)}
      />
    </article>
  );
}

export default PostCard;
