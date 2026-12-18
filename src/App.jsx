import { useEffect, useRef, useState } from "react";
import Header from "./components/Header";
import CreatePostForm from "./components/CreatePostForm";
import NewsFeed from "./components/NewsFeed";
import Footer from "./components/Footer";
import { initialPosts } from "./data/posts";

const POSTS_STORAGE_KEY = "letters-social-posts";

function loadPosts() {
  try {
    const savedPosts = window.localStorage.getItem(POSTS_STORAGE_KEY);
    if (!savedPosts) return initialPosts;

    const parsedPosts = JSON.parse(savedPosts);
    if (!Array.isArray(parsedPosts)) {
      throw new Error("Dữ liệu bài viết đã lưu không đúng định dạng.");
    }

    return parsedPosts.map(post => ({
      ...post,
      kind: post.kind || "post",
      likes: Number.isFinite(post.likes) ? post.likes : 0,
      liked: Boolean(post.liked),
      comments: Array.isArray(post.comments) ? post.comments : [],
    }));
  } catch (error) {
    console.error("Không thể đọc dữ liệu bài viết đã lưu:", error);
    return initialPosts;
  }
}

function App() {
  const [posts, setPosts] = useState(loadPosts);
  const lastPersistedPosts = useRef(JSON.stringify(posts));
  const [showFeed, setShowFeed] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);

  console.log("Render App");

  function handleAddPost(postData) {
    const now = new Date();
    const newPost = {
      id: Date.now(),
      ...postData,
      kind: "post",
      time: now.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      likes: 0,
      liked: false,
      comments: [],
    };

    setPosts(prev => [newPost, ...prev]);
    setIsCreatePostOpen(false);
  }

  function handleSharePost(post, commentary) {
    const now = new Date();
    const sharedPost = post.kind === "share" ? post.sharedPost : post;
    const newShare = {
      id: Date.now(),
      kind: "share",
      author: "Bạn",
      topic: "",
      content: commentary,
      sharedPost: {
        id: sharedPost.id,
        author: sharedPost.author,
        topic: sharedPost.topic || "",
        content: sharedPost.content,
        time: sharedPost.time,
      },
      time: now.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      likes: 0,
      liked: false,
      comments: [],
    };

    setPosts(prev => [newShare, ...prev]);
  }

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

  function handleAddComment(postId, comment) {
    setPosts(prev =>
      prev.map(post =>
        post.id === postId
          ? { ...post, comments: [...(post.comments || []), comment] }
          : post
      )
    );
  }

  function handleDeleteComment(postId, commentId) {
    setPosts(prev =>
      prev.map(post =>
        post.id === postId
          ? {
              ...post,
              comments: (post.comments || []).filter(comment => comment.id !== commentId),
            }
          : post
      )
    );
  }

  function handleDeletePost(postId) {
    setPosts(prev => prev.filter(post => post.id !== postId));
  }

  const filteredPosts = posts.filter(post => {
    const sharedPostText = post.sharedPost
      ? `${post.sharedPost.author} ${post.sharedPost.topic} ${post.sharedPost.content}`
      : "";
    const searchableText = `${post.author} ${post.topic || ""} ${post.content} ${sharedPostText}`;
    return searchableText
      .toLocaleLowerCase("vi")
      .includes(searchQuery.trim().toLocaleLowerCase("vi"));
  });

  useEffect(() => {
    document.title = `Letters Social - ${posts.length} bài viết`;
  }, [posts.length]);

  useEffect(() => {
    const serializedPosts = JSON.stringify(posts);
    try {
      window.localStorage.setItem(POSTS_STORAGE_KEY, serializedPosts);
    } catch (error) {
      console.error("Không thể lưu dữ liệu bài viết:", error);
    }

    if (import.meta.env.DEV && serializedPosts !== lastPersistedPosts.current) {
      lastPersistedPosts.current = serializedPosts;
      fetch("/__api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: serializedPosts,
      }).then(response => {
        if (!response.ok) {
          throw new Error(`Lỗi ${response.status}`);
        }
      }).catch(error => {
        console.error("Không thể lưu dữ liệu vào src/data/posts.js:", error);
      });
    }
  }, [posts]);

  return (
    <>
      <Header
        query={searchQuery}
        onQueryChange={setSearchQuery}
        onCreatePost={() => setIsCreatePostOpen(true)}
      />
      <main className="page">
        {isCreatePostOpen && (
          <CreatePostForm
            onAddPost={handleAddPost}
            onClose={() => setIsCreatePostOpen(false)}
          />
        )}
        <button onClick={() => setShowFeed(prev => !prev)}>
          {showFeed ? "Ẩn bảng tin" : "Hiện bảng tin"}
        </button>
        {showFeed && (
          <NewsFeed
            posts={filteredPosts}
            onLike={handleLike}
            onAddComment={handleAddComment}
            onDeleteComment={handleDeleteComment}
            onDeletePost={handleDeletePost}
            onShare={handleSharePost}
          />
        )}
      </main>
      <Footer />
    </>
  );
}

export default App;