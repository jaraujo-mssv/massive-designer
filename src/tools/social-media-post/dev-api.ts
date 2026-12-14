import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import Papa from 'papaparse'
import type { Connect, ViteDevServer } from 'vite'
import { postKey } from './key'
import type { AuthorProfile, PlanEntry, SheetRow, SocialPosts } from './types'

/**
 * The Social Posts tool's data, dev server only (a build has no such endpoint). The sheets are private, so everything
 * stays in the gitignored output/social/, and only this machine can read it:
 *   config.json          the writers and their sheets
 *   sheets/<writer>.csv  a snapshot of each sheet
 *   plan.json            our layer over the posts, by postKey()
 *   authors.json         each author's LinkedIn name, headline and photo (authors/<handle>.jpg), for the Content Queue
 *   <author>/…           the finished images
 *
 *   GET  /api/social-posts                      → SocialPosts
 *   GET  /api/social-posts/file?path=&w=        → an image of it (w: shrunk to that width; download=1: as a download)
 *   POST /api/social-posts/plan   { key, drive?, blocker?, accept? }
 *   POST /api/social-posts/sheet  { csv }       → { writer, rows }
 */
export function socialPostsPlugin(root: string) {
  const planFile = path.join(root, 'plan.json')
  const sheetFile = (writer: string) => path.join(root, 'sheets', `${writer}.csv`)

  const TYPES: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  }
  const COLUMNS: Record<string, keyof SheetRow> = {
    Week: 'week',
    Writer: 'writer',
    Author: 'author',
    'Post #': 'post',
    Tier: 'tier',
    Pillar: 'pillar',
    'Why this tier': 'why',
    Draft: 'draft',
    'Source link': 'source',
    Media: 'media',
    Asset: 'asset',
    Status: 'status',
    'Clears it': 'clears',
    'Reviewer notes': 'reviewerNotes',
    'Author notes': 'authorNotes',
    'Scheduled date': 'scheduled',
    'Live link': 'live',
  }

  const readJson = <T>(file: string, fallback: T): T =>
    fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as T) : fallback
  /** Through a temp file, so a stopped write never leaves half of one. */
  const write = (file: string, text: string) => {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(`${file}.tmp`, text)
    fs.renameSync(`${file}.tmp`, file)
  }
  const config = () =>
    readJson<{ writers: { id: string; name: string; sheetId: string; gid: number }[] }>(
      path.join(root, 'config.json'),
      { writers: [] },
    )
  const hash = (draft: string) =>
    crypto.createHash('sha1').update(draft.replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 12)

  /** The sheet's rows, or why it isn't one. Empty rows are left out, but still count towards the row numbers. */
  function parse(csv: string): SheetRow[] | string {
    const [header, ...body] = Papa.parse<string[]>(csv.replace(/^﻿/, ''), { skipEmptyLines: false }).data
    const missing = Object.keys(COLUMNS).filter((c) => !header?.map((h) => h.trim()).includes(c))
    if (missing.length) return `Not one of the sheets: no ${missing.join(', ')} column`
    const at = Object.entries(COLUMNS).map(([name, key]) => [key, header.findIndex((h) => h.trim() === name)] as const)
    return body
      .map((cells, i) => {
        const row = { row: i + 2 } as SheetRow
        for (const [key, n] of at) (row as unknown as Record<string, string>)[key] = (cells[n] ?? '').trim()
        row.draftHash = hash(row.draft)
        return row
      })
      .filter((r) => r.author && r.draft)
  }

  /** The image, only if it's one inside root. */
  const imageFile = (rel: string | null) => {
    if (!rel) return null
    const abs = path.resolve(root, rel)
    return abs.startsWith(root + path.sep) && TYPES[path.extname(abs).toLowerCase()] && fs.existsSync(abs) ? abs : null
  }

  function all(): SocialPosts {
    const plan = readJson<Record<string, PlanEntry>>(planFile, {})
    const writers = config().writers.map((w) => {
      const file = sheetFile(w.id)
      const rows = fs.existsSync(file) ? parse(fs.readFileSync(file, 'utf8')) : []
      return {
        ...w,
        takenAt: fs.existsSync(file) ? fs.statSync(file).mtimeMs : null,
        rows: typeof rows === 'string' ? [] : rows,
      }
    })
    // A first name alone ("Ana") is the author whose full name starts with it, if only one does, so their posts stay together.
    const names = [...new Set(writers.flatMap((w) => w.rows.map((r) => r.author)))]
    for (const r of writers.flatMap((w) => w.rows)) {
      const full = r.author.includes(' ') ? [] : names.filter((n) => n.startsWith(`${r.author} `))
      if (full.length === 1) r.author = full[0]
    }
    const files = Object.values(plan).flatMap((p) => (p.file && imageFile(p.file) ? [p.file] : []))
    const authors = Object.fromEntries(
      Object.entries(readJson<Record<string, AuthorProfile>>(path.join(root, 'authors.json'), {})).map(([k, a]) => [
        k,
        { ...a, photo: a.photo && imageFile(a.photo) ? a.photo : undefined },
      ]),
    )
    return { writers, plan, authors, files }
  }

  const readBody = (req: Connect.IncomingMessage) =>
    new Promise<Record<string, unknown>>((resolve, reject) => {
      let data = ''
      req.on('data', (chunk) => (data += chunk))
      req.on('end', () => {
        try {
          resolve(JSON.parse(data || '{}'))
        } catch (err) {
          reject(err)
        }
      })
      req.on('error', reject)
    })

  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    if (url.pathname !== '/api/social-posts' && !url.pathname.startsWith('/api/social-posts/')) return next()
    const fail = (status: number, message: string) => {
      res.statusCode = status
      res.end(message)
    }
    const json = (body: unknown) => {
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.end(JSON.stringify(body))
    }
    // Unpublished posts: not for the rest of the network when the dev server runs with --host.
    if (!/^(127\.|::1$|::ffff:127\.)/.test(req.socket.remoteAddress ?? '')) return fail(403, 'This machine only')

    try {
      if (req.method === 'GET' && url.pathname === '/api/social-posts') return json(all())

      if (req.method === 'GET' && url.pathname === '/api/social-posts/file') {
        const file = imageFile(url.searchParams.get('path'))
        if (!file) return fail(404, 'No such image')
        const ext = path.extname(file).toLowerCase()
        const width = Math.min(Number(url.searchParams.get('w')) || 0, 2000)
        res.setHeader('Cache-Control', 'no-cache')
        if (url.searchParams.has('download')) {
          res.setHeader('Content-Disposition', `attachment; filename="${path.basename(file)}"`)
        }
        if (width > 0 && ext !== '.gif') {
          const sharp = (await import('sharp')).default
          res.setHeader('Content-Type', 'image/jpeg')
          res.end(await sharp(file).resize({ width, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer())
          return
        }
        res.setHeader('Content-Type', TYPES[ext])
        fs.createReadStream(file).pipe(res)
        return
      }

      if (req.method !== 'POST') return fail(405, 'Not that way')
      // JSON only, so another site's form can't post here.
      if (!req.headers['content-type']?.startsWith('application/json')) return fail(415, 'JSON only')
      let body: Record<string, unknown>
      try {
        body = await readBody(req)
      } catch {
        return fail(400, 'Body is not JSON')
      }

      if (url.pathname === '/api/social-posts/plan') {
        const key = String(body.key)
        const row = all()
          .writers.flatMap((w) => w.rows.map((r) => ({ key: postKey(w.name, r), draftHash: r.draftHash })))
          .find((r) => r.key === key)
        if (!row) return fail(404, 'No such post in the snapshots')
        const plan = readJson<Record<string, PlanEntry>>(planFile, {})
        const entry: PlanEntry = { ...plan[key] }
        if (typeof body.drive === 'string') {
          const drive = body.drive.trim()
          if (drive && !/^https:\/\/(drive|docs)\.google\.com\/\S+$/.test(drive)) return fail(400, 'Not a Drive link')
          entry.drive = drive || undefined
        }
        if (typeof body.blocker === 'string') entry.blocker = body.blocker.trim().slice(0, 500) || undefined
        if (body.accept === true) entry.draftHash = row.draftHash
        plan[key] = entry
        write(planFile, `${JSON.stringify(plan, null, 2)}\n`)
        return json(entry)
      }

      if (url.pathname === '/api/social-posts/sheet') {
        if (typeof body.csv !== 'string') return fail(400, 'No CSV in the body')
        const rows = parse(body.csv)
        if (typeof rows === 'string') return fail(400, rows)
        if (!rows.length) return fail(400, 'No posts in that CSV')
        // Whose sheet it is: the writer most of its rows name.
        const count = (name: string) => rows.filter((r) => r.writer === name).length
        const writer = config().writers.find((w) => count(w.name) > rows.length / 2)
        if (!writer) return fail(400, `Not a writer here: ${[...new Set(rows.map((r) => r.writer))].join(', ')}`)
        write(sheetFile(writer.id), body.csv)
        return json({ writer: writer.name, rows: rows.length })
      }

      return fail(404, 'No such endpoint')
    } catch (err) {
      return fail(500, (err as Error).message)
    }
  }

  return {
    name: 'social-posts',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(handler)
    },
  }
}
