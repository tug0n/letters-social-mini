import { initialPosts } from "../data/posts";

const POSTS_KEY = "letters-social-posts-v1";
const API_POSTS_KEY = "letters-social-api-posts-v1";
const USERS_KEY = "letters-social-users-v1";
const SESSION_KEY = "letters-social-session-v1";
const PASSWORD_ITERATIONS = 120000;

function readStorage(key, fallback) {
  const value = localStorage.getItem(key);
  if (value === null) return fallback;

  try {
    return JSON.parse(value);
  } catch {
    throw new Error("Dữ liệu đã lưu trong trình duyệt không hợp lệ. Hãy xóa dữ liệu trang rồi thử lại.");
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function createApiError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function getUsers() {
  const users = readStorage(USERS_KEY, []);
  if (!Array.isArray(users)) throw new Error("Danh sách tài khoản đã lưu không hợp lệ.");
  return users;
}

function getPosts() {
  const posts = readStorage(POSTS_KEY, initialPosts);
  if (!Array.isArray(posts)) throw new Error("Danh sách bài viết đã lưu không hợp lệ.");
  return posts;
}

export function getSavedApiPostState() {
  const state = readStorage(API_POSTS_KEY, { posts: [], deletedIds: [], visible: true });
  if (!state || !Array.isArray(state.posts) || !Array.isArray(state.deletedIds)
    || (state.visible !== undefined && typeof state.visible !== "boolean")) {
    throw new Error("Dữ liệu bài viết API đã lưu không hợp lệ.");
  }
  return { ...state, visible: state.visible !== false };
}

export function saveApiPostState(posts, deletedIds, visible = true) {
  writeStorage(API_POSTS_KEY, { posts, deletedIds, visible });
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    bio: user.bio,
    role: user.role === "admin" ? "admin" : "member",
    createdAt: user.createdAt,
  };
}

function getCurrentUser() {
  const userId = localStorage.getItem(SESSION_KEY);
  if (!userId) return null;
  return getUsers().find(user => String(user.id) === userId) || null;
}

function requireCurrentUser() {
  const user = getCurrentUser();
  if (!user) throw createApiError("Vui lòng đăng nhập.", 401);
  return user;
}

function bytesToHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: Uint8Array.from(salt.match(/.{2}/g), byte => parseInt(byte, 16)),
      iterations: PASSWORD_ITERATIONS,
      hash: "SHA-256",
    },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

async function register(payload) {
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const password = payload.password;
  if (name.length < 2 || name.length > 50
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw createApiError("Nhập tên, email hợp lệ và mật khẩu tối thiểu 8 ký tự.", 400);
  }

  const users = getUsers();
  if (users.some(user => user.email.toLowerCase() === email)) {
    throw createApiError("Email này đã được đăng ký.", 409);
  }

  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    bio: "",
    role: "member",
    passwordSalt: salt,
    passwordHash: await hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };
  writeStorage(USERS_KEY, [user, ...users]);
  localStorage.setItem(SESSION_KEY, user.id);
  return { user: publicUser(user) };
}

async function login(payload) {
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const password = payload.password;
  if (!email || typeof password !== "string") {
    throw createApiError("Email hoặc mật khẩu không đúng.", 401);
  }
  const user = getUsers().find(item => item.email === email);
  if (!user || await hashPassword(password, user.passwordSalt) !== user.passwordHash) {
    throw createApiError("Email hoặc mật khẩu không đúng.", 401);
  }
  localStorage.setItem(SESSION_KEY, user.id);
  return { user: publicUser(user) };
}

function updateProfile(payload) {
  const currentUser = requireCurrentUser();
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const bio = typeof payload.bio === "string" ? payload.bio.trim() : "";
  if (name.length < 2 || name.length > 50 || bio.length > 160) {
    throw createApiError("Tên tài khoản cần từ 2 đến 50 ký tự; giới thiệu tối đa 160 ký tự.", 400);
  }

  const users = getUsers().map(user => user.id === currentUser.id
    ? { ...user, name, bio }
    : user);
  writeStorage(USERS_KEY, users);
  return { user: publicUser(users.find(user => user.id === currentUser.id)) };
}

function applyPostMutation(payload) {
  const user = requireCurrentUser();
  const posts = getPosts();
  let nextPosts;

  if (payload.type === "create-post" && payload.post) {
    if (posts.some(post => String(post.id) === String(payload.post.id))) {
      throw createApiError("Bài viết này đã tồn tại.", 409);
    }
    nextPosts = [{ ...payload.post, author: user.name }, ...posts];
  } else {
    const index = posts.findIndex(post => String(post.id) === String(payload.postId));
    if (index === -1) throw createApiError("Không tìm thấy bài viết.", 404);
    if (payload.type === "delete-post") {
      nextPosts = posts.filter((post, postIndex) => postIndex !== index);
    } else if (payload.type === "toggle-like") {
      nextPosts = posts.map((post, postIndex) => postIndex === index
        ? { ...post, liked: !post.liked, likes: post.likes + (post.liked ? -1 : 1) }
        : post);
    } else if (payload.type === "add-comment" && payload.comment) {
      nextPosts = posts.map((post, postIndex) => postIndex === index
        ? { ...post, comments: [...post.comments, { ...payload.comment, author: user.name }] }
        : post);
    } else if (payload.type === "delete-comment") {
      nextPosts = posts.map((post, postIndex) => postIndex === index
        ? {
            ...post,
            comments: post.comments.filter(comment => String(comment.id) !== String(payload.commentId)),
          }
        : post);
    } else {
      throw createApiError("Yêu cầu cập nhật bài viết không hợp lệ.", 400);
    }
  }

  writeStorage(POSTS_KEY, nextPosts);
  return { posts: nextPosts };
}

export async function requestBrowserApi(path, payload) {
  if (path === "/__api/auth/me" && payload === undefined) {
    const user = getCurrentUser();
    if (!user) throw createApiError("Vui lòng đăng nhập.", 401);
    return { user: publicUser(user) };
  }
  if (path === "/__api/auth/logout" && payload !== undefined) {
    localStorage.removeItem(SESSION_KEY);
    return { loggedOut: true };
  }
  if (path === "/__api/auth/register" && payload !== undefined) return register(payload);
  if (path === "/__api/auth/login" && payload !== undefined) return login(payload);
  if (path === "/__api/auth/profile" && payload !== undefined) return updateProfile(payload);
  if (path === "/__api/posts" && payload !== undefined) return applyPostMutation(payload);
  throw createApiError("Không tìm thấy API yêu cầu.", 404);
}
