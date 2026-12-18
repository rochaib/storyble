// Local stand-in for Neon's serverless endpoints, for tests and agents only.
//
// @neondatabase/serverless talks to Neon in two ways:
//   - neon(): HTTP POST /sql with the query as JSON
//   - Pool and Client: a WebSocket at /v2 carrying the Postgres wire protocol
// This server implements both against one local Postgres, so the app and its
// integration tests run unchanged against a throwaway database.
//
// It always connects to PG_HOST:PG_PORT, whatever connection string or
// address the client sends, so it can't be used to reach anything else.

import http from 'node:http'
import net from 'node:net'
import pg from 'pg'
import { WebSocketServer } from 'ws'

const PORT = Number(process.env.PORT ?? 4444)
const PG_HOST = process.env.PG_HOST ?? 'localhost'
const PG_PORT = Number(process.env.PG_PORT ?? 5432)
const PG_USER = process.env.PG_USER ?? 'postgres'
const PG_DATABASE = process.env.PG_DATABASE ?? 'storyble'

const pool = new pg.Pool({ host: PG_HOST, port: PG_PORT, user: PG_USER, database: PG_DATABASE, max: 10 })

// Return every value as Postgres text; the driver parses it by type on the client.
const rawText = { getTypeParser: () => (value) => value }

function toNeonResult(result) {
  return {
    command: result.command,
    rowCount: result.rowCount,
    rowAsArray: true,
    fields: result.fields.map((f) => ({
      name: f.name,
      dataTypeID: f.dataTypeID,
      tableID: f.tableID,
      columnID: f.columnID,
      dataTypeSize: f.dataTypeSize,
      dataTypeModifier: f.dataTypeModifier,
      format: 'text',
    })),
    rows: result.rows,
  }
}

function run(client, { query, params }) {
  return client.query({ text: query, values: params ?? [], rowMode: 'array', types: rawText })
}

const ERROR_FIELDS = [
  'severity', 'code', 'detail', 'hint', 'position', 'internalPosition', 'internalQuery',
  'where', 'schema', 'table', 'column', 'dataType', 'constraint', 'file', 'line', 'routine',
]

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

async function handleSql(req, res) {
  let body = ''
  for await (const chunk of req) body += chunk
  let payload
  try {
    payload = JSON.parse(body)
  } catch {
    return send(res, 400, { message: 'Request body is not valid JSON' })
  }

  const client = await pool.connect()
  try {
    if (Array.isArray(payload.queries)) {
      const isolation = req.headers['neon-batch-isolation-level']
      const readOnly = req.headers['neon-batch-read-only'] === 'true'
      const begin = ['BEGIN']
      if (isolation) begin.push(`ISOLATION LEVEL ${isolation.replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase()}`)
      if (readOnly) begin.push('READ ONLY')
      await client.query(begin.join(' '))
      try {
        const results = []
        for (const q of payload.queries) results.push(toNeonResult(await run(client, q)))
        await client.query('COMMIT')
        return send(res, 200, { results })
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {})
        throw err
      }
    }
    return send(res, 200, toNeonResult(await run(client, payload)))
  } catch (err) {
    const out = { message: err.message }
    for (const field of ERROR_FIELDS) if (err[field] !== undefined) out[field] = err[field]
    return send(res, 400, out)
  } finally {
    client.release()
  }
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url?.startsWith('/sql')) {
    handleSql(req, res).catch((err) => send(res, 500, { message: String(err) }))
  } else if (req.method === 'GET' && req.url === '/health') {
    pool.query('SELECT 1').then(() => send(res, 200, { ok: true }), (err) => send(res, 503, { message: String(err) }))
  } else {
    send(res, 404, { message: 'Not found' })
  }
})

// Pool and Client: pipe the WebSocket's bytes to Postgres and back.
const wss = new WebSocketServer({ noServer: true })
server.on('upgrade', (req, socket, head) => {
  if (!req.url?.startsWith('/v2')) return socket.destroy()
  wss.handleUpgrade(req, socket, head, (ws) => {
    const tcp = net.connect(PG_PORT, PG_HOST)
    const pending = []
    let connected = false
    tcp.on('connect', () => {
      connected = true
      for (const chunk of pending) tcp.write(chunk)
      pending.length = 0
    })
    ws.on('message', (data) => (connected ? tcp.write(data) : pending.push(data)))
    tcp.on('data', (data) => ws.readyState === ws.OPEN && ws.send(data))
    ws.on('close', () => tcp.end())
    ws.on('error', () => tcp.destroy())
    tcp.on('close', () => ws.close())
    tcp.on('error', () => ws.close())
  })
})

server.listen(PORT, () => console.log(`neon-proxy listening on :${PORT}, Postgres at ${PG_HOST}:${PG_PORT}/${PG_DATABASE}`))
