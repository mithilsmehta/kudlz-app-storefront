#!/usr/bin/env node
/**
 * ============================================================
 * H1 CHECK — every route should render exactly one <h1>
 * ============================================================
 *
 * A static check, not a real render: for each route's `page.tsx` it builds the
 * set of files that can end up on that page (the page, the layouts above it,
 * and every local module they import) and counts the <h1>s across that set.
 *
 * The files are parsed with the TypeScript compiler already in
 * devDependencies, not scraped with regexes, so it:
 *
 *   - follows `import`, `export ... from` re-exports and dynamic `import()`
 *     (which is what `next/dynamic(() => import("..."))` compiles to), and
 *     skips `import type`, which can never render anything;
 *   - ignores <h1> inside comments and strings;
 *   - counts `<h1>`, any `<X as="h1">`, and components whose heading level is
 *     a prop that DEFAULTS to "h1" (ScreenHeader's `as: Heading = 'h1'`),
 *     found by reading the component rather than by a hardcoded name — such a
 *     component counts unless the call site passes a literal non-h1 `as`.
 *
 * It cannot tell that two <h1>s live in mutually-exclusive branches (an
 * empty-cart state vs. a full one, a not-found state vs. the loaded page).
 * Those legitimately contain more than one <h1> in source while rendering one
 * at a time, so a route documents its own expected count inline, in its
 * `page.tsx`:
 *
 *   // h1-check: expected 2 (empty-cart vs. full-cart are separate returns)
 *
 * Anything without that comment is expected to have exactly one. A failure
 * lists which files the <h1>s came from.
 *
 * Run with: npm run check:h1
 */

import { readFileSync, readdirSync, statSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript"

const __dirname = dirname(fileURLToPath(import.meta.url))
const SRC = resolve(__dirname, "../src")
const APP = join(SRC, "app")

const EXTENSIONS = [".tsx", ".ts", ".jsx", ".js"]

/* ------------------------------------------------------------------ */
/* Resolution                                                          */
/* ------------------------------------------------------------------ */

function fileExists(path) {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

function resolveWithExtensions(basePath) {
  if (fileExists(basePath)) return basePath
  for (const ext of EXTENSIONS) {
    if (fileExists(basePath + ext)) return basePath + ext
  }
  for (const ext of EXTENSIONS) {
    const candidate = join(basePath, "index" + ext)
    if (fileExists(candidate)) return candidate
  }
  return null
}

function resolveImport(fromFile, specifier) {
  if (specifier.startsWith("@/")) return resolveWithExtensions(join(SRC, specifier.slice(2)))
  if (specifier.startsWith(".")) return resolveWithExtensions(join(dirname(fromFile), specifier))
  return null // a package — not this app's own source
}

/* ------------------------------------------------------------------ */
/* Per-file analysis (cached)                                          */
/* ------------------------------------------------------------------ */

const analysisCache = new Map()

const tagName = (node) => node.tagName.getText()

function literalAs(attributes) {
  for (const prop of attributes.properties) {
    if (!ts.isJsxAttribute(prop) || prop.name.getText() !== "as") continue
    const init = prop.initializer
    if (!init) return null
    if (ts.isStringLiteral(init)) return init.text
    if (ts.isJsxExpression(init) && init.expression && ts.isStringLiteralLike(init.expression)) {
      return init.expression.text
    }
    return "dynamic"
  }
  return undefined
}

/** A destructured `as` (or `as: Alias`) prop defaulting to "h1". */
function declaresH1DefaultAs(sourceFile) {
  let found = false
  const visit = (node) => {
    if (found) return
    if (
      ts.isBindingElement(node) &&
      (node.propertyName ?? node.name).getText() === "as" &&
      node.initializer &&
      ts.isStringLiteralLike(node.initializer) &&
      node.initializer.text === "h1"
    ) {
      found = true
      return
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return found
}

function analyse(file) {
  if (analysisCache.has(file)) return analysisCache.get(file)

  const source = readFileSync(file, "utf8")
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

  const imports = [] // resolved files
  const localToFile = new Map() // imported local name -> resolved file
  const elements = [] // { tag, as }

  const visit = (node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause
      if (!clause?.isTypeOnly) {
        const resolved = resolveImport(file, node.moduleSpecifier.text)
        if (resolved) {
          imports.push(resolved)
          if (clause?.name) localToFile.set(clause.name.text, resolved)
          if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
            for (const el of clause.namedBindings.elements) {
              if (!el.isTypeOnly) localToFile.set(el.name.text, resolved)
            }
          }
        }
      }
    } else if (
      ts.isExportDeclaration(node) &&
      !node.isTypeOnly &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const resolved = resolveImport(file, node.moduleSpecifier.text)
      if (resolved) imports.push(resolved)
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      const resolved = resolveImport(file, node.arguments[0].text)
      if (resolved) imports.push(resolved)
    } else if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      elements.push({ tag: tagName(node), as: literalAs(node.attributes) })
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)

  const result = { source, imports, localToFile, elements, h1DefaultAs: declaresH1DefaultAs(sourceFile) }
  analysisCache.set(file, result)
  return result
}

/** <h1>s this file renders itself. */
function countHeadings(file) {
  const { elements, localToFile } = analyse(file)
  let count = 0

  for (const { tag, as } of elements) {
    if (tag === "h1") {
      count += 1
    } else if (as === "h1") {
      count += 1
    } else if (/^[A-Z]/.test(tag) && (as === undefined || as === "dynamic")) {
      // No `as`, or one that isn't a literal: the h1 default can't be ruled out.
      const target = localToFile.get(tag.split(".")[0])
      if (target && analyse(target).h1DefaultAs) count += 1
    }
  }

  return count
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

function collectClosure(entryFiles) {
  const visited = new Set()
  const stack = [...entryFiles]

  while (stack.length > 0) {
    const file = stack.pop()
    if (!file || visited.has(file)) continue
    visited.add(file)
    for (const next of analyse(file).imports) if (!visited.has(next)) stack.push(next)
  }

  return visited
}

/** app/layout.tsx down to the route's own folder — every layout wrapping the page. */
function layoutsFor(routeFile) {
  const layouts = []
  let dir = dirname(routeFile)
  while (dir.startsWith(APP)) {
    const layout = resolveWithExtensions(join(dir, "layout"))
    if (layout) layouts.push(layout)
    if (dir === APP) break
    dir = dirname(dir)
  }
  return layouts
}

function findRouteFiles(dir) {
  const routes = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) routes.push(...findRouteFiles(path))
    else if (/^page\.(tsx|ts|jsx|js)$/.test(entry.name)) routes.push(path)
  }
  return routes
}

function expectedCount(entrySource) {
  const match = entrySource.match(/h1-check:\s*expected\s+(\d+)/i)
  return match ? Number(match[1]) : 1
}

function main() {
  const routeFiles = findRouteFiles(APP).sort()
  const failures = []

  for (const routeFile of routeFiles) {
    const expected = expectedCount(analyse(routeFile).source)
    const closure = collectClosure([routeFile, ...layoutsFor(routeFile)])

    let total = 0
    const sources = []
    for (const file of closure) {
      const count = countHeadings(file)
      if (count) {
        total += count
        sources.push(`${relative(SRC, file).replace(/\\/g, "/")} (${count})`)
      }
    }

    if (total !== expected) {
      failures.push({ routeName: routeFile.slice(APP.length).replace(/\\/g, "/"), expected, total, sources })
    }
  }

  if (failures.length === 0) {
    console.log(`h1 check passed — ${routeFiles.length} routes, each matching its expected <h1> count.`)
    return
  }

  console.error(`h1 check failed for ${failures.length} route(s):\n`)
  for (const { routeName, expected, total, sources } of failures) {
    console.error(`  ${routeName}: found ${total}, expected ${expected}`)
    for (const source of sources) console.error(`      from ${source}`)
  }
  console.error(
    `\nIf a route genuinely renders more than one <h1> only across mutually\n` +
      `exclusive branches, document it inline in that page.tsx:\n` +
      `  // h1-check: expected N (why)\n`,
  )
  process.exitCode = 1
}

main()
