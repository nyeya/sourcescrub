import fs from "fs"
import path from "path"
import { promisify } from "util"

const mkdir = promisify(fs.mkdir)
const stat = promisify(fs.stat)
const writeFile = promisify(fs.writeFile)
const unlink = promisify(fs.unlink)
const access = promisify(fs.access)

const DEFAULT_DIR = path.join(process.cwd(), "data", "processed")
const STORAGE_DIR = process.env.PROCESSED_STORAGE_DIR || DEFAULT_DIR

function sanitizeJobId(jobId: string) {
  // allow only safe chars: letters, numbers, dash, underscore, dot
  return jobId.replace(/[^a-zA-Z0-9._-]/g, "_")
}

async function ensureStorageDir() {
  try {
    await access(STORAGE_DIR, fs.constants.F_OK)
  } catch {
    await mkdir(STORAGE_DIR, { recursive: true })
  }
}

export function processedFileName(jobId: string) {
  return `${sanitizeJobId(jobId)}.zip`
}

export function processedFilePath(jobId: string) {
  return path.join(STORAGE_DIR, processedFileName(jobId))
}

export async function storeProcessedFile(jobId: string, buffer: Buffer | Uint8Array) {
  await ensureStorageDir()
  const filePath = processedFilePath(jobId)
  await writeFile(filePath, buffer)
  try { fs.chmodSync(filePath, 0o600) } catch {}
  try {
    const s = await stat(filePath)
    console.log(`[download-store] stored file for job=${jobId} path=${filePath} bytes=${s.size}`)
  } catch (e) {
    console.log(`[download-store] stored file for job=${jobId} path=${filePath}`)
  }
  return filePath
}

export async function getProcessedFilePathIfExists(jobId: string): Promise<string | undefined> {
  const filePath = processedFilePath(jobId)
  try {
    const s = await stat(filePath)
    if (s.isFile()) return filePath
  } catch {
    return undefined
  }
  return undefined
}

export async function clearProcessedFile(jobId: string) {
  const filePath = processedFilePath(jobId)
  try {
    await unlink(filePath)
    return true
  } catch {
    return false
  }
}
