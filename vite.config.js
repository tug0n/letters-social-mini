import { Buffer } from 'node:buffer'
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { rename, unlink, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const postsFile = fileURLToPath(new URL('./src/data/posts.js', import.meta.url))
const usersFile = fileURLToPath(new URL('./src/data/users.js', import.meta.url))
const postsApiPath = '/__api/posts'
const authApiPrefix = '/__api/auth/'
const maxRequestSize = 2_000_000
const sessionCookieName = 'letters-social-session'
const sessions = new Map()
let usersWriteQueue = Promise.resolve()

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isId(value) {
  return typeof value === 'number' || typeof value === 'string'
}

function isValidComment(comment) {
  return isRecord(comment)
    && isId(comment.id)
    && typeof comment.author === 'string'
    && typeof comment.content === 'string'
    && typeof comment.time === 'string'
}

function isValidUser(user) {
  return isRecord(user)
    && isId(user.id)
    && typeof user.name === 'string'
    && typeof user.email === 'string'
    && typeof user.bio === 'string'
    && typeof user.passwordSalt === 'string'
    && typeof user.passwordHash === 'string'
    && (user.role === undefined || user.role === 'admin' || user.role === 'member')
    && typeof user.createdAt === 'string'
}

function isValidPost(post) {
  return isRecord(post)
    && isId(post.id)
    && typeof post.author === 'string'
    && typeof post.content === 'string'
    && (typeof post.topic === 'string' || post.topic === undefined)
    && typeof post.time === 'string'
    && (post.kind === 'post' || post.kind === 'share')
    && Number.isFinite(post.likes)
    && typeof post.liked === 'boolean'
    && Array.isArray(post.comments)
    && post.comments.every(isValidComment)
    && (post.kind !== 'share' || isRecord(post.sharedPost))
}

function isValidMutation(mutation) {
  if (!isRecord(mutation)) return false
  if (mutation.type === 'create-post') return isValidPost(mutation.post)
  if (mutation.type === 'add-comment') {
    return isId(mutation.postId) && isValidComment(mutation.comment)
  }
  if (mutation.type === 'delete-comment') {
    return isId(mutation.postId) && isId(mutation.commentId)
  }
  if (mutation.type === 'delete-post') return isId(mutation.postId)
  if (mutation.type === 'toggle-like') return isId(mutation.postId)
  return false
}

function isLocalRequest(req) {
  const remoteAddress = (req.socket.remoteAddress || '').replace(/^::ffff:/, '')
  if (remoteAddress !== '127.0.0.1' && remoteAddress !== '::1') return false
  if (!req.headers.origin) return true

  try {
    return new URL(req.headers.origin).host === req.headers.host
  } catch {
    return false
  }
}

async function readUsers() {
  const sourceUrl = pathToFileURL(usersFile)
  sourceUrl.searchParams.set('version', randomUUID())
  const { initialUsers } = await import(sourceUrl.href)
  if (!Array.isArray(initialUsers) || !initialUsers.every(isValidUser)) {
    throw new Error('users.js contains invalid account data')
  }
  return initialUsers
}

async function writeUsersAndReadBack(users) {
  const source = `export const initialUsers = ${JSON.stringify(users, null, 2)};\n`
  const temporaryFile = `${usersFile}.${randomUUID()}.tmp`
  try {
    await writeFile(temporaryFile, source, 'utf8')
    await rename(temporaryFile, usersFile)
  } catch (error) {
    await unlink(temporaryFile).catch(() => {})
    throw error
  }
  return readUsers()
}

function enqueueUsersWrite(operation) {
  const pendingWrite = usersWriteQueue.then(operation, operation)
  usersWriteQueue = pendingWrite.then(() => undefined, () => undefined)
  return pendingWrite
}

function getSessionToken(req) {
  const cookieHeader = req.headers.cookie || ''
  const sessionCookie = cookieHeader.split(';')
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith(`${sessionCookieName}=`))
  return sessionCookie ? sessionCookie.slice(sessionCookieName.length + 1) : ''
}

async function getSessionUser(req) {
  const userId = sessions.get(getSessionToken(req))
  if (!userId) return null
  const users = await readUsers()
  return users.find(user => String(user.id) === String(userId)) || null
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    bio: user.bio,
    role: user.role === 'admin' ? 'admin' : 'member',
    createdAt: user.createdAt,
  }
}

function setSessionCookie(res, userId) {
  const token = randomUUID()
  sessions.set(token, userId)
  res.setHeader('Set-Cookie', `${sessionCookieName}=${token}; HttpOnly; SameSite=Lax; Path=/`)
}

function verifyPassword(password, user) {
  const expectedHash = Buffer.from(user.passwordHash, 'hex')
  if (expectedHash.length !== 64) return false
  const actualHash = scryptSync(password, user.passwordSalt, 64)
  return timingSafeEqual(actualHash, expectedHash)
}

function authPlugin() {
  return {
    name: 'local-account-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = new URL(req.url || '/', 'http://vite.local').pathname
        if (!pathname.startsWith(authApiPrefix)) return next()

        const respond = (status, data) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(data))
        }

        const readPayload = async () => {
          let body = ''
          for await (const chunk of req) {
            body += chunk
            if (Buffer.byteLength(body, 'utf8') > maxRequestSize) {
              return { error: { status: 413, message: 'Request body is too large' } }
            }
          }
          try {
            return { payload: JSON.parse(body) }
          } catch {
            return { error: { status: 400, message: 'Invalid JSON' } }
          }
        }

        const handleRequest = async () => {
          if (!isLocalRequest(req)) {
            respond(403, { error: 'Local requests only' })
            return
          }

          if (pathname === `${authApiPrefix}me` && req.method === 'GET') {
            const user = await getSessionUser(req)
            if (!user) {
              respond(401, { error: 'Vui lòng đăng nhập.' })
              return
            }
            respond(200, { user: publicUser(user) })
            return
          }

          if (pathname === `${authApiPrefix}logout` && req.method === 'POST') {
            sessions.delete(getSessionToken(req))
            res.setHeader('Set-Cookie', `${sessionCookieName}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`)
            respond(200, { loggedOut: true })
            return
          }

          if (req.method !== 'POST') {
            res.setHeader('Allow', 'POST')
            respond(405, { error: 'Method not allowed' })
            return
          }

          const { payload, error: bodyError } = await readPayload()
          if (bodyError) {
            respond(bodyError.status, { error: bodyError.message })
            return
          }
          if (!isRecord(payload)) {
            respond(400, { error: 'Invalid account data' })
            return
          }

          if (pathname === `${authApiPrefix}register`) {
            const name = typeof payload.name === 'string' ? payload.name.trim() : ''
            const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
            const password = payload.password
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            if (name.length < 2 || name.length > 50 || !emailPattern.test(email)
              || typeof password !== 'string' || password.length < 8 || password.length > 128) {
              respond(400, { error: 'Nhập tên, email hợp lệ và mật khẩu tối thiểu 8 ký tự.' })
              return
            }

            const result = await enqueueUsersWrite(async () => {
              const users = await readUsers()
              if (users.some(user => user.email.toLowerCase() === email)) {
                return { status: 409, data: { error: 'Email này đã được đăng ký.' } }
              }
              const passwordSalt = randomBytes(16).toString('hex')
              const user = {
                id: randomUUID(),
                name,
                email,
                bio: '',
                role: 'member',
                passwordSalt,
                passwordHash: scryptSync(password, passwordSalt, 64).toString('hex'),
                createdAt: new Date().toISOString(),
              }
              const savedUsers = await writeUsersAndReadBack([user, ...users])
              const savedUser = savedUsers.find(item => item.id === user.id)
              return { status: 201, user: savedUser }
            })
            if (result.status !== 201) {
              respond(result.status, result.data)
              return
            }
            setSessionCookie(res, result.user.id)
            respond(201, { user: publicUser(result.user) })
            return
          }

          if (pathname === `${authApiPrefix}login`) {
            const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
            const password = payload.password
            if (!email || typeof password !== 'string') {
              respond(401, { error: 'Email hoặc mật khẩu không đúng.' })
              return
            }
            const users = await readUsers()
            const user = users.find(item => item.email === email)
            if (!user || !verifyPassword(password, user)) {
              respond(401, { error: 'Email hoặc mật khẩu không đúng.' })
              return
            }
            setSessionCookie(res, user.id)
            respond(200, { user: publicUser(user) })
            return
          }

          if (pathname === `${authApiPrefix}profile`) {
            const currentUser = await getSessionUser(req)
            if (!currentUser) {
              respond(401, { error: 'Vui lòng đăng nhập.' })
              return
            }
            const name = typeof payload.name === 'string' ? payload.name.trim() : ''
            const bio = typeof payload.bio === 'string' ? payload.bio.trim() : ''
            if (name.length < 2 || name.length > 50 || bio.length > 160) {
              respond(400, { error: 'Tên tài khoản cần từ 2 đến 50 ký tự; giới thiệu tối đa 160 ký tự.' })
              return
            }
            const result = await enqueueUsersWrite(async () => {
              const users = await readUsers()
              const updatedUsers = users.map(user => user.id === currentUser.id
                ? { ...user, name, bio }
                : user)
              const savedUsers = await writeUsersAndReadBack(updatedUsers)
              return savedUsers.find(user => user.id === currentUser.id)
            })
            respond(200, { user: publicUser(result) })
            return
          }

          respond(404, { error: 'Unknown account action' })
        }

        handleRequest().catch(error => {
          server.config.logger.error(`Account API error: ${error.message}`)
          if (!res.headersSent) respond(500, { error: 'Could not process account request' })
        })
      })
    },
  }
}

function persistPostsPlugin() {
  let writeQueue = Promise.resolve()

  return {
    name: 'persist-posts-to-source',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = new URL(req.url || '/', 'http://vite.local').pathname
        if (pathname !== postsApiPath) return next()

        const respond = (status, data) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(data))
        }

        const handleRequest = async () => {
          if (req.method !== 'POST') {
            res.setHeader('Allow', 'POST')
            respond(405, { error: 'Method not allowed' })
            return
          }
          if (!isLocalRequest(req)) {
            respond(403, { error: 'Local requests only' })
            return
          }
          const sessionUser = await getSessionUser(req)
          if (!sessionUser) {
            respond(401, { error: 'Please sign in' })
            return
          }

          let body = ''
          for await (const chunk of req) {
            body += chunk
            if (Buffer.byteLength(body, 'utf8') > maxRequestSize) {
              respond(413, { error: 'Request body is too large' })
              return
            }
          }

          let payload
          try {
            payload = JSON.parse(body)
          } catch {
            respond(400, { error: 'Invalid JSON' })
            return
          }
          if (!isValidMutation(payload)) {
            respond(400, { error: 'Invalid data mutation' })
            return
          }

          const persistMutation = async () => {
            const sourceUrl = new URL(pathToFileURL(postsFile))
            sourceUrl.searchParams.set('version', randomUUID())
            const { initialPosts } = await import(sourceUrl.href)
            if (!Array.isArray(initialPosts) || !initialPosts.every(isValidPost)) {
              throw new Error('posts.js contains invalid post data')
            }

            let posts
            if (payload.type === 'create-post') {
              if (initialPosts.some(post => String(post.id) === String(payload.post.id))) {
                return { status: 409, data: { error: 'A post with this id already exists' } }
              }
              posts = [{ ...payload.post, author: sessionUser.name }, ...initialPosts]
            } else {
              const postIndex = initialPosts.findIndex(post => String(post.id) === String(payload.postId))
              if (postIndex === -1) {
                return { status: 404, data: { error: 'Post not found' } }
              }

              const targetPost = initialPosts[postIndex]
              if (payload.type === 'delete-post') {
                posts = initialPosts.filter((post, index) => index !== postIndex)
              } else if (payload.type === 'toggle-like') {
                posts = initialPosts.map((post, index) =>
                  index === postIndex
                    ? {
                        ...post,
                        liked: !post.liked,
                        likes: post.likes + (post.liked ? -1 : 1),
                      }
                    : post
                )
              } else if (payload.type === 'add-comment') {
                if (targetPost.comments.some(comment => String(comment.id) === String(payload.comment.id))) {
                  return { status: 409, data: { error: 'A comment with this id already exists' } }
                }
                posts = initialPosts.map((post, index) =>
                  index === postIndex
                    ? {
                        ...post,
                        comments: [
                          ...post.comments,
                          { ...payload.comment, author: sessionUser.name },
                        ],
                      }
                    : post
                )
              } else {
                if (!targetPost.comments.some(comment => String(comment.id) === String(payload.commentId))) {
                  return { status: 404, data: { error: 'Comment not found' } }
                }
                posts = initialPosts.map((post, index) =>
                  index === postIndex
                    ? {
                        ...post,
                        comments: post.comments.filter(
                          comment => String(comment.id) !== String(payload.commentId)
                        ),
                      }
                    : post
                )
              }
            }

            const source = `export const initialPosts = ${JSON.stringify(posts, null, 2)};\n`
            const temporaryFile = `${postsFile}.${randomUUID()}.tmp`
            try {
              await writeFile(temporaryFile, source, 'utf8')
              await rename(temporaryFile, postsFile)
            } catch (error) {
              await unlink(temporaryFile).catch(() => {})
              throw error
            }

            const savedSourceUrl = pathToFileURL(postsFile)
            savedSourceUrl.searchParams.set('version', randomUUID())
            const { initialPosts: savedPosts } = await import(savedSourceUrl.href)
            if (!Array.isArray(savedPosts) || !savedPosts.every(isValidPost)) {
              throw new Error('Saved posts.js contains invalid post data')
            }

            return { status: 200, data: { posts: savedPosts } }
          }

          const pendingWrite = writeQueue.then(persistMutation, persistMutation)
          writeQueue = pendingWrite.then(() => undefined, () => undefined)
          const result = await pendingWrite
          respond(result.status, result.data)
        }

        handleRequest().catch(error => {
          server.config.logger.error(`Could not save data to posts.js: ${error.message}`)
          if (!res.headersSent) respond(500, { error: 'Could not save data to posts.js' })
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), authPlugin(), persistPostsPlugin()],
  base: '/letters-social-mini/',
})
