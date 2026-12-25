const API_URL = "https://jsonplaceholder.typicode.com/posts";

export async function getPosts(signal) {
  const response = await fetch(`${API_URL}?_limit=5`, { signal });
  if (!response.ok) {
    throw new Error(`Không tải được bài viết (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("API trả về danh sách bài viết không hợp lệ.");
  }

  return data.map(item => ({
    id: `api-${item.id}`,
    author: `Thành viên ${item.userId}`,
    topic: "Công nghệ",
    content: item.body,
    time: "API",
    kind: "post",
    likes: 0,
    liked: false,
    comments: [],
  }));
}

export async function sendPost(post) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: post.topic,
      body: post.content,
      userId: 1,
    }),
  });

  if (!response.ok) {
    throw new Error(`Gửi bài viết thất bại (HTTP ${response.status}).`);
  }

  return response.json();
}
