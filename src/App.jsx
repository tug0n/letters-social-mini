import { useCallback, useEffect, useRef, useState } from "react";
import Header from "./components/Header";
import CreatePostForm from "./components/CreatePostForm";
import NewsFeed from "./components/NewsFeed";
import Footer from "./components/Footer";
import LoginForm from "./components/LoginForm";
import RegisterForm from "./components/RegisterForm";
import AccountInfo from "./components/AccountInfo";
import WelcomePage from "./components/WelcomePage";
import { initialPosts } from "./data/posts";
import {
  getSavedApiPostState,
  requestBrowserApi,
  saveApiPostState,
} from "./services/browserApi";
import { getPosts, sendPost } from "./services/postService";

const TOPIC_OPTIONS = [
  "Học tập",
  "Công nghệ",
  "Chia sẻ",
  "React",
  "JavaScript",
  "UI/UX",
  "Chia sẻ học tập",
];

async function requestJson(path, payload) {
  if (!import.meta.env.DEV) {
    return requestBrowserApi(path, payload);
  }

  let response;
  try {
    response = await fetch(path, payload === undefined
      ? { method: "GET", credentials: "same-origin" }
      : {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Không thể kết nối máy chủ: ${message}`, { cause: error });
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      `API chưa được nạp (HTTP ${response.status}). Hãy khởi động lại Vite bằng npm run dev.`
    );
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Máy chủ trả về dữ liệu không hợp lệ.");
  }

  if (!response.ok) {
    const error = new Error(result.error || `Yêu cầu thất bại (lỗi ${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return result;
}

function App() {
  const [initialApiState] = useState(() => {
    try {
      return { state: getSavedApiPostState(), error: "" };
    } catch (error) {
      return {
        state: null,
        error: error instanceof Error ? error.message : "Không đọc được bài viết API đã lưu.",
      };
    }
  });
  const [posts, setPosts] = useState(initialPosts);
  const [apiPosts, setApiPosts] = useState(() => initialApiState.state?.posts || []);
  const [apiPostsVisible, setApiPostsVisible] = useState(
    () => initialApiState.state?.visible ?? true
  );
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState(initialApiState.error);
  const [showFeed, setShowFeed] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState("Tất cả");
  const [likedOnly, setLikedOnly] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeView, setActiveView] = useState("home");
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const deletedApiPostIds = useRef(
    new Set(initialApiState.state?.deletedIds.map(String) ?? [])
  );

  console.log("Render App");

  function updateApiPostList(currentPosts, mutation) {
    const targetId = String(mutation.postId ?? mutation.post?.id);
    if (mutation.type === "delete-post") {
      deletedApiPostIds.current.add(targetId);
      return currentPosts.filter(post => String(post.id) !== targetId);
    }

    let updated = false;
    const nextPosts = currentPosts.map(post => {
      if (String(post.id) !== targetId) return post;
      updated = true;
      if (mutation.type === "toggle-like") {
        return {
          ...post,
          liked: !post.liked,
          likes: post.likes + (post.liked ? -1 : 1),
        };
      }
      if (mutation.type === "add-comment") {
        return {
          ...post,
          comments: [...post.comments, { ...mutation.comment, author: currentUser.name }],
        };
      }
      if (mutation.type === "delete-comment") {
        return {
          ...post,
          comments: post.comments.filter(
            comment => String(comment.id) !== String(mutation.commentId)
          ),
        };
      }
      return post;
    });
    if (!updated) throw new Error("Không tìm thấy bài viết API cần cập nhật.");
    return nextPosts;
  }

  async function persistMutation(mutation) {
    const targetId = mutation.postId ?? mutation.post?.id;
    if (String(targetId).startsWith("api-")) {
      const nextPosts = updateApiPostList(apiPosts, mutation);
      saveApiPostState(nextPosts, Array.from(deletedApiPostIds.current), apiPostsVisible);
      setApiPosts(nextPosts);
      return;
    }

    const result = await requestJson("/__api/posts", mutation);
    if (!Array.isArray(result.posts)) {
      throw new Error("Máy chủ không trả về danh sách bài viết đã lưu.");
    }

    setPosts(result.posts);
  }

  async function handleLogin(credentials) {
    const { user } = await requestJson("/__api/auth/login", credentials);
    setCurrentUser(user);
    setActiveView("home");
    setAuthError("");
  }

  async function handleRegister(account) {
    const { user } = await requestJson("/__api/auth/register", account);
    setCurrentUser(user);
    setActiveView("home");
    setAuthError("");
  }

  async function handleSaveProfile(profile) {
    const { user } = await requestJson("/__api/auth/profile", profile);
    setCurrentUser(user);
  }

  async function handleLogout() {
    try {
      await requestJson("/__api/auth/logout", {});
      setCurrentUser(null);
      setActiveView("home");
      setIsCreatePostOpen(false);
      setAuthError("");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Không thể đăng xuất.");
    }
  }

  async function handleAddPost(postData) {
    await sendPost(postData);
    const now = new Date();
    const newPost = {
      id: Date.now(),
      ...postData,
      author: currentUser.name,
      kind: "post",
      time: now.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      likes: 0,
      liked: false,
      comments: [],
    };

    await persistMutation({ type: "create-post", post: newPost });
    setIsCreatePostOpen(false);
  }

  async function handleSharePost(post, commentary) {
    const now = new Date();
    const sharedPost = post.kind === "share" ? post.sharedPost : post;
    const newShare = {
      id: Date.now(),
      kind: "share",
      author: currentUser.name,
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

    await persistMutation({ type: "create-post", post: newShare });
  }

  async function handleLike(id) {
    await persistMutation({ type: "toggle-like", postId: id });
  }

  async function handleAddComment(postId, comment) {
    await persistMutation({ type: "add-comment", postId, comment });
  }

  async function handleDeleteComment(postId, commentId) {
    await persistMutation({ type: "delete-comment", postId, commentId });
  }

  async function handleDeletePost(postId) {
    await persistMutation({ type: "delete-post", postId });
  }

  function navigateTo(view) {
    setActiveView(view);
    setIsCreatePostOpen(false);
    setAuthError("");
  }

  const loadApiPosts = useCallback(async signal => {
    setApiLoading(true);
    setApiError("");
    try {
      const savedState = getSavedApiPostState();
      deletedApiPostIds.current = new Set(savedState.deletedIds.map(String));
      setApiPosts(savedState.posts);
      setApiPostsVisible(savedState.visible);
      const fetchedPosts = await getPosts(signal);
      const latestSavedState = getSavedApiPostState();
      deletedApiPostIds.current = new Set(latestSavedState.deletedIds.map(String));
      const existingPosts = new Map(
        latestSavedState.posts.map(post => [String(post.id), post])
      );
      const nextPosts = fetchedPosts
        .filter(post => !deletedApiPostIds.current.has(String(post.id)))
        .map(post => {
          const existing = existingPosts.get(String(post.id));
          return existing
            ? { ...post, likes: existing.likes, liked: existing.liked, comments: existing.comments }
            : post;
        });
      saveApiPostState(nextPosts, latestSavedState.deletedIds, latestSavedState.visible);
      setApiPosts(nextPosts);
      setApiPostsVisible(latestSavedState.visible);
    } catch (error) {
      if (error.name !== "AbortError") {
        setApiError(error instanceof Error ? error.message : "Không tải được bài viết từ API.");
      }
    } finally {
      if (!signal.aborted) setApiLoading(false);
    }
  }, []);

  const handleRefreshApi = useCallback(() => {
    loadApiPosts(new AbortController().signal);
  }, [loadApiPosts]);

  function handleToggleApiPosts() {
    const nextVisibility = !apiPostsVisible;
    saveApiPostState(apiPosts, Array.from(deletedApiPostIds.current), nextVisibility);
    setApiPostsVisible(nextVisibility);
  }

  useEffect(() => {
    let isCurrent = true;
    requestJson("/__api/auth/me")
      .then(({ user }) => {
        if (isCurrent) setCurrentUser(user);
      })
      .catch(error => {
        if (!isCurrent) return;
        if (error.status !== 401) {
          setAuthError(error instanceof Error ? error.message : "Không thể kiểm tra phiên đăng nhập.");
        }
      })
      .finally(() => {
        if (isCurrent) setIsAuthLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const isAdmin = currentUser?.role === "admin";
  const visibleApiPosts = apiPostsVisible ? apiPosts : [];
  const allPosts = [...posts, ...visibleApiPosts];
  const filteredPosts = allPosts.filter(post => {
    const sharedPostText = post.sharedPost
      ? `${post.sharedPost.author} ${post.sharedPost.topic} ${post.sharedPost.content}`
      : "";
    const searchableText = `${post.author} ${post.topic || ""} ${post.content} ${sharedPostText}`;
    const matchesSearch = searchableText
      .toLocaleLowerCase("vi")
      .includes(searchQuery.trim().toLocaleLowerCase("vi"));
    const matchesTopic = selectedTopic === "Tất cả"
      || post.topic === selectedTopic
      || (selectedTopic === "Chia sẻ" && post.kind === "share");
    return matchesSearch && matchesTopic && (!likedOnly || post.liked);
  });
  const hasActiveFilters = Boolean(searchQuery.trim()) || selectedTopic !== "Tất cả" || likedOnly;

  function handleClearFilters() {
    setSearchQuery("");
    setSelectedTopic("Tất cả");
    setLikedOnly(false);
  }

  useEffect(() => {
    document.title = `Letters Social - ${posts.length + visibleApiPosts.length} bài viết`;
  }, [posts.length, visibleApiPosts.length]);

  if (isAuthLoading) {
    return <main className="auth-loading">Đang tải tài khoản...</main>;
  }

  return (
    <>
      <Header
        query={searchQuery}
        onQueryChange={setSearchQuery}
        user={currentUser}
        activeView={activeView}
        onNavigate={navigateTo}
        onLogout={handleLogout}
        isCreatePostOpen={isCreatePostOpen}
        onCreatePost={() => setIsCreatePostOpen(open => !open)}
      />
      <main className={currentUser && activeView === "home" ? "page" : "auth-shell"}>
        {authError && (
          <p className="auth-global-error" role="alert">
            {authError}
          </p>
        )}
        {!currentUser && activeView === "home" && (
          <WelcomePage onNavigate={navigateTo} />
        )}
        {!currentUser && activeView === "login" && (
          <LoginForm onLogin={handleLogin} onNavigate={navigateTo} />
        )}
        {!currentUser && activeView === "register" && (
          <RegisterForm onRegister={handleRegister} onNavigate={navigateTo} />
        )}
        {currentUser && activeView === "account" && (
          <AccountInfo user={currentUser} onSave={handleSaveProfile} />
        )}
        {currentUser && activeView === "home" && (
          <>
            {isCreatePostOpen && (
              <CreatePostForm
                authorName={currentUser.name}
                onAddPost={handleAddPost}
                onClose={() => setIsCreatePostOpen(false)}
              />
            )}
            <button type="button" onClick={() => setShowFeed(prev => !prev)}>
              {showFeed ? "Ẩn bảng tin" : "Hiện bảng tin"}
            </button>
            {showFeed && (
              <>
                <section className="feed-filters" aria-label="Bộ lọc bài viết">
                  <label className="topic-filter" htmlFor="topic-filter">
                    <span>Chủ đề</span>
                    <select
                      id="topic-filter"
                      value={selectedTopic}
                      onChange={event => setSelectedTopic(event.target.value)}
                    >
                      <option value="Tất cả">Tất cả</option>
                      {TOPIC_OPTIONS.map(topic => (
                        <option key={topic} value={topic}>{topic}</option>
                      ))}
                    </select>
                  </label>
                  <label className="liked-filter">
                    <input
                      type="checkbox"
                      checked={likedOnly}
                      onChange={event => setLikedOnly(event.target.checked)}
                    />
                    <span>Chỉ xem bài đã thích</span>
                  </label>
                  <button
                    className="api-refresh-button"
                    type="button"
                    onClick={handleRefreshApi}
                    disabled={apiLoading}
                  >
                    {apiLoading ? "Đang tải API..." : "Tải lại từ API"}
                  </button>
                  <button
                    className="api-visibility-button"
                    type="button"
                    aria-pressed={apiPostsVisible}
                    onClick={handleToggleApiPosts}
                    disabled={apiPosts.length === 0}
                    title={apiPosts.length === 0 ? "Tải bài viết API trước để bật/tắt hiển thị." : undefined}
                  >
                    {apiPostsVisible ? "Tắt bài viết API" : "Bật bài viết API"}
                  </button>
                  {hasActiveFilters && (
                    <button
                      className="clear-filters-button"
                      type="button"
                      aria-label="Xóa bộ lọc"
                      title="Xóa bộ lọc"
                      onClick={handleClearFilters}
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24">
                        <path d="M5 5l14 14M19 5L5 19" />
                      </svg>
                    </button>
                  )}
                  <p className="post-count" aria-live="polite">
                    Đang hiển thị <strong>{filteredPosts.length}</strong>/{allPosts.length} bài viết
                    {isAdmin && <> ({posts.length} cục bộ, {apiPosts.length} API)</>}
                  </p>
                </section>
                {apiLoading && (
                  <div className="api-status api-status-loading" role="status">
                    <span className="api-loading-spinner" aria-hidden="true" />
                    <span>Đang tải bài viết từ API...</span>
                  </div>
                )}
                {apiError && (
                  <div className="api-status api-status-error" role="alert">
                    <span className="api-status-icon" aria-hidden="true">!</span>
                    <span>
                      <strong>Không tải được bài viết từ API.</strong>{" "}
                      Các bài viết hiện có vẫn được giữ nguyên. {apiError}
                    </span>
                  </div>
                )}
                <NewsFeed
                  posts={filteredPosts}
                  totalPosts={allPosts.length}
                  currentUser={currentUser}
                  onLike={handleLike}
                  onAddComment={handleAddComment}
                  onDeleteComment={handleDeleteComment}
                  onDeletePost={handleDeletePost}
                  onShare={handleSharePost}
                />
              </>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}

export default App;