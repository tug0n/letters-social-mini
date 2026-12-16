import { useEffect, useState } from "react";
import Header from "./components/Header";
import NewsFeed from "./components/NewsFeed";
import Footer from "./components/Footer";
import { initialPosts } from "./data/posts";

function App() {
  const [posts, setPosts] = useState(initialPosts);
  const [showFeed, setShowFeed] = useState(true);

  console.log("Render App");

  function handleLike(id) {
    setPosts(prev =>
      prev.map(post =>
        post.id === id
          ? {
              ...post,
              liked: !post.liked,
              likes: post.likes + (post.liked ? -1 : 1),
            }
          : post
      )
    );
  }

  useEffect(() => {
    document.title = `Letters Social - ${posts.length} bài viết`;
  }, [posts.length]);

  return (
    <>
      <Header />
      <main className="page">
        <button onClick={() => setShowFeed(prev => !prev)}>
          {showFeed ? "Ẩn bảng tin" : "Hiện bảng tin"}
        </button>
        {showFeed && <NewsFeed posts={posts} onLike={handleLike} />}
      </main>
      <Footer />
    </>
  );
}

export default App;