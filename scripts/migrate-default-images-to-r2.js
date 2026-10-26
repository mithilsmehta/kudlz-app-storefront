/**
 * One-shot migration: uploads every static image under
 * apps/storefront/public/images/ to the shared kudlz-media R2 bucket under
 * default_images/, preserving the existing subfolder structure (e.g.
 * public/images/banners/x.png -> default_images/banners/x.png).
 *
 * These are generic site assets (banners, blog, brand logos, breed photos,
 * founder photos, hero images, home page images, life-stage images, the
 * logo, pet images) currently bundled into the Docker image and served by
 * Next.js directly. Moving them to R2 + Bunny CDN keeps the image smaller
 * and gets them edge-cached, same reasoning as the product/CMS images that
 * already live there.
 *
 * Credentials are read from apps/backend/.env (S3_* vars) rather than
 * duplicated here -- that file is this repo's one source of truth for R2
 * access (see apps/backend/medusa-config.ts's useS3 gate).
 *
 * Dry-run unless `apply` is passed:
 *   node apps/storefront/scripts/migrate-default-images-to-r2.js
 *   node apps/storefront/scripts/migrate-default-images-to-r2.js apply
 *
 * On `apply`, each file is uploaded, then immediately deleted locally once
 * the upload succeeds (your working tree is a git checkout, so the deleted
 * files remain fully recoverable from history if anything goes wrong).
 * A failed upload leaves that one file in place and the script keeps going
 * -- safe to re-run, already-uploaded files are skipped (checked against the
 * mapping file, not against R2 itself, so re-running after an interrupted
 * run resumes rather than re-uploading everything).
 *
 * Writes apps/storefront/scripts/default-images-mapping.json: a
 * { "images/banners/x.png": "https://.../default_images/banners/x.png" }
 * map of the OLD /public-relative path (as referenced in code, e.g.
 * src="/images/banners/x.png") to the NEW R2/CDN URL. The follow-up code
 * rewiring step reads this file to replace every reference.
 */
require("dotenv").config({ path: require("path").join(__dirname, "../../backend/.env") })

const fs = require("node:fs")
const path = require("node:path")
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3")

const apply = process.argv.includes("apply")

const IMAGES_DIR = path.join(__dirname, "..", "public", "images")
const MAPPING_PATH = path.join(__dirname, "default-images-mapping.json")
const R2_PREFIX = "default_images"

const S3_BUCKET = process.env.S3_BUCKET
const S3_FILE_URL = (process.env.S3_FILE_URL || "").replace(/\/+$/, "")

const useR2 = Boolean(
  process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY && S3_BUCKET && process.env.S3_ENDPOINT && S3_FILE_URL,
)

if (!useR2) {
  console.error(
    "R2 is not configured (need S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_BUCKET, S3_ENDPOINT, S3_FILE_URL in apps/backend/.env). Aborting.",
  )
  process.exit(1)
}

const s3 = new S3Client({
  region: process.env.S3_REGION || "auto",
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  },
})

const MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
}

function walk(dir) {
  let files = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files = files.concat(walk(full))
    else if (MIME_BY_EXT[path.extname(entry.name).toLowerCase()]) files.push(full)
  }
  return files
}

function loadMapping() {
  if (!fs.existsSync(MAPPING_PATH)) return {}
  return JSON.parse(fs.readFileSync(MAPPING_PATH, "utf8"))
}

function saveMapping(mapping) {
  fs.writeFileSync(MAPPING_PATH, JSON.stringify(mapping, null, 2) + "\n")
}

async function main() {
  if (!fs.existsSync(IMAGES_DIR)) {
    console.error(`No such directory: ${IMAGES_DIR}`)
    process.exit(1)
  }

  const files = walk(IMAGES_DIR)
  const mapping = loadMapping()

  const pending = files.filter((file) => {
    const codePath = "images/" + path.relative(IMAGES_DIR, file).split(path.sep).join("/")
    return !mapping[codePath]
  })

  console.log(
    JSON.stringify(
      {
        apply,
        totalLocalImages: files.length,
        alreadyMigrated: files.length - pending.length,
        toMigrate: pending.length,
      },
      null,
      2,
    ),
  )

  if (!apply) {
    console.log("\nDry run only -- pass `apply` to actually upload and delete.")
    return
  }

  let uploaded = 0
  let failed = 0

  for (const file of pending) {
    const relative = path.relative(IMAGES_DIR, file).split(path.sep).join("/")
    const codePath = "images/" + relative
    const key = `${R2_PREFIX}/${relative}`
    const ext = path.extname(file).toLowerCase()

    try {
      await s3.send(
        new PutObjectCommand({
          Bucket: S3_BUCKET,
          Key: key,
          Body: fs.readFileSync(file),
          ContentType: MIME_BY_EXT[ext] || "application/octet-stream",
        }),
      )

      const url = `${S3_FILE_URL}/${key}`
      mapping[codePath] = url
      saveMapping(mapping) // after every file, so an interrupted run loses no progress

      fs.unlinkSync(file)
      uploaded++
      console.log(`  uploaded + deleted  ${codePath} -> ${url}`)
    } catch (error) {
      failed++
      console.error(`  FAILED  ${codePath}: ${error.message}`)
    }
  }

  // Clean up now-empty subdirectories left behind under public/images/.
  function removeEmptyDirs(dir) {
    if (!fs.existsSync(dir)) return
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) removeEmptyDirs(path.join(dir, entry.name))
    }
    if (fs.readdirSync(dir).length === 0 && dir !== IMAGES_DIR) fs.rmdirSync(dir)
  }
  removeEmptyDirs(IMAGES_DIR)

  console.log(`\nDone. Uploaded ${uploaded}, failed ${failed}. Mapping written to ${MAPPING_PATH}`)
  if (failed > 0) {
    console.log("Re-run the same command to retry only the failed/remaining files.")
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
