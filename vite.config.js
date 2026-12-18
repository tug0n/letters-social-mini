import { randomUUID } from 'node:crypto'
import { rename, unlink, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const postsFile = fileURLToPath(new URL('./src/data/posts.js', import.meta.url))
const postsApiPath = '/__api/posts'
const maxRequestSize = 2_000_000

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isValidComment(comment) {
  return isRecord(comment)
    && (typeof comment.id === 'number' || typeof comment.id === 'string')
    && typeof comment.author === 'string'
    && typeof comment.content === 'string'
    && typeof comment.time === 'string'
}

function isValidSharedPost(post) {
  return isRecord(post)
    && (typeof post.id === 'number' || typeof post.id === 'string')
    && typeof post.author === 'string'
    && typeof post.content === 'string'
    && (typeof post.topic === 'string' || post.topic === undefined)
    && (typeof post.time === 'string' || post.time === undefined)
}

function isValidPost(post) {
  return isRecord(post)
    && (typeof post.id === 'number' || typeof post.id === 'string')
    && typeof post.author === 'string'
    && typeof post.content === 'string'
    && (typeof post.topic === 'string' || post.topic === undefined)
    && typeof post.time === 'string'
    && (post.kind === 'post' || post.kind === 'share')
    && Number.isFinite(post.likes)
    && typeof post.liked === 'boolean'
    && Array.isArray(post.comments)
    && post.comments.every(isValidComment)
    && (post.sharedPost === undefined || isValidSharedPost(post.sharedPost))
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

          let body = ''
          for await (const chunk of req) {
            body += chunk
            if (body.length > maxRequestSize) {
              respond(413, { error: 'Request body is too large' })
              return
            }
          }

          let posts
          try {
            posts = JSON.parse(body)
          } catch {
            respond(400, { error: 'Invalid JSON' })
            return
          }

          if (!Array.isArray(posts) || posts.length > 500 || !posts.every(isValidPost)) {
            respond(400, { error: 'Invalid posts data' })
            return
          }

          const source = `export const initialPosts = ${JSON.stringify(posts, null, 2)};\n`
          const temporaryFile = `${postsFile}.${randomUUID()}.tmp`
          const writeFileAtomically = async () => {
            try {
              await writeFile(temporaryFile, source, 'utf8')
              await rename(temporaryFile, postsFile)
            } catch (error) {
              await unlink(temporaryFile).catch(() => {})
              throw error
            }
          }

          const pendingWrite = writeQueue.then(writeFileAtomically, writeFileAtomically)
          writeQueue = pendingWrite
          await pendingWrite
          respond(200, { saved: true })
        }

        handleRequest().catch(error => {
          server.config.logger.error(`Could not save posts.js: ${error.message}`)
          if (!res.headersSent) respond(500, { error: 'Could not save posts.js' })
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), persistPostsPlugin()],
  base: '/letters-social-mini/',
})