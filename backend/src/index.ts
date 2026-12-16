import { serve } from '@hono/node-server'
import { createNodeWebSocket } from '@hono/node-ws'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, FRONTEND_URL } from './auth.js'
import { boards } from './boards.js'
import { liveBoard } from './live.js'
import { type Env, requireLogin } from './middleware.js'

const PORT = 3001

const app = new Hono<Env>()
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app })

// The frontend runs on another port, so the browser needs permission to call this API.
// credentials: the browser may send the login cookies along.
app.use('*', cors({ origin: FRONTEND_URL, credentials: true }))

app.get('/', c => c.json({ status: 'ok' }))
app.route('/auth', auth)

// One place, before all board and object routes: without a login, nothing gets through.
app.use('/boards/*', requireLogin)
app.route('/boards', boards)

// Objects are changed live over a WebSocket. The route lies under /boards/:id/,
// so the middleware above checks login and membership during the handshake.
app.get('/boards/:id/live', upgradeWebSocket(c => liveBoard(c.req.param('id')!, c.get('user'))))

const server = serve({ fetch: app.fetch, port: PORT }, info => {
  console.log(`Backend running on http://localhost:${info.port}`)
})
injectWebSocket(server)
