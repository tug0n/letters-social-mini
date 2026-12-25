import { useEffect } from "react";
import PostCard from "./PostCard";

function NewsFeed({
  posts,
  totalPosts,
  currentUser,
  onLike,
  onAddComment,
  onDeleteComment,
  onDeletePost,
  onShare,
}) {
  console.log("Render NewsFeed");

  useEffect(() => {
    console.log("NewsFeed: effect setup");
    return () => console.log("NewsFeed: effect cleanup");
  }, []);

  return (
    <section className="feed">
      <h2>Kết quả ({posts.length} bài viết)</h2>
      {posts.length > 0 ? (
        posts.map(post => (
          <PostCard
            key={post.id}
            post={post}
            currentUser={currentUser}
            onLike={onLike}
            onAddComment={onAddComment}
            onDeleteComment={onDeleteComment}
            onDeletePost={onDeletePost}
            onShare={onShare}
          />
        ))
      ) : (
        <p className="empty-feed">
          {totalPosts === 0
            ? "Chưa có bài viết nào. Hãy đăng bài đầu tiên!"
            : "Không tìm thấy bài viết phù hợp."}
        </p>
      )}
    </section>
  );
}

export default NewsFeed;