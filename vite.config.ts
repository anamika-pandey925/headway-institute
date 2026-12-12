import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function localSendEmailPlugin(mode: string): Plugin {
  return {
    name: 'local-send-email-api',
    configureServer(server) {
      // Load server-only env vars from root .env* into Node process.env only
      // (never exposed to browser code because they do not use the VITE_ prefix).
      const appEnv = loadEnv(mode, process.cwd(), '')
      for (const key of ['EMAIL_USER', 'EMAIL_APP_PASSWORD', 'EMAIL_TO']) {
        if (!process.env[key] && appEnv[key]) {
          process.env[key] = appEnv[key]
        }
      }
      const missingEmailVars = ['EMAIL_USER', 'EMAIL_APP_PASSWORD'].filter(
        (key) => !(process.env[key] || '').trim()
      )
      if (missingEmailVars.length > 0) {
        server.config.logger.info(
          `[local-send-email-api] Email delivery is disabled locally (missing: ${missingEmailVars.join(', ')}). ` +
            'Add EMAIL_USER, EMAIL_APP_PASSWORD, and EMAIL_TO to .env.local and restart the dev server to test email sending. ' +
            'Firestore submissions continue to work without email credentials.'
        )
      }

      server.middlewares.use('/api/send-email', async (req, res, next) => {
        if (!req.url || req.url.split('?')[0] !== '/') {
          return next()
        }
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
          }
          const rawBody = Buffer.concat(chunks).toString('utf8')
          const vercelReq = Object.assign(req, {
            body: rawBody || undefined,
          })
          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code
              return vercelRes
            },
            json(payload: unknown) {
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(payload))
              return vercelRes
            },
          })
          const handlerUrl = pathToFileURL(path.resolve(process.cwd(), 'api/send-email.js')).href
          const { default: handler } = await import(/* @vite-ignore */ handlerUrl)
          await handler(vercelReq, vercelRes)
        } catch (err) {
          console.error('Local /api/send-email middleware error:', err)
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: 'Local email middleware error.' }))
          }
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localSendEmailPlugin(mode)],
  // 127.0.0.1 and port 3000 avoid Windows 'EACCES' errors on the default port 5173
  server: { host: '127.0.0.1', port: 3000 },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@firebase/firestore') || id.includes('firebase/firestore')) return 'firebase-firestore'
            if (id.includes('@firebase/auth') || id.includes('firebase/auth')) return 'firebase-auth'
            if (id.includes('firebase')) return 'firebase-core'
            if (id.includes('framer-motion')) return 'framer-motion'
            if (id.includes('lucide-react')) return 'icons'
            if (id.includes('react-router')) return 'router'
          }
        },
      },
    },
  },
}))
