import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const uixSrcPath = fileURLToPath(new URL('../../uix/src/', import.meta.url))
const VIRTUAL_STYLE_PREFIX = 'virtual:msx-theme/'
const RESOLVED_VIRTUAL_STYLE_PREFIX = `\0${VIRTUAL_STYLE_PREFIX}`

type ThemePlugin = {
  name: string
  enforce: 'pre'
  resolveId?: (id: string) => string | null
  load?: (id: string) => string | null
  transform: (code: string, id: string) => { code: string; map: null } | null
}

const importRE = /\bimport\s*\{([^}]*)\}\s*from\s*['"]@msx\/uix['"]/g
const relativeImportRE = /(?:^|\n)\s*import\s+([^'"]+?)\s+from\s*['"](\.[^'"]+)['"]/g
const sideEffectImportRE = /(?:^|\n)\s*import\s*['"](\.[^'"]+)['"]/g
const componentDependencyCache = new Map<string, string[]>()

const getImportedNames = (rawSpecifiers: string) => {
  const names = new Set<string>()

  for (const item of rawSpecifiers.split(',')) {
    const specifier = item.trim()

    if (!specifier || specifier.startsWith('type ')) {
      continue
    }

    const [importedName] = specifier.split(/\s+as\s+/)

    if (importedName) {
      names.add(importedName)
    }
  }

  return names
}

const getComponentStylePath = (importedName: string) => {
  const componentPath = join(uixSrcPath, importedName)
  const stylePath = join(componentPath, 'style.css')

  if (!existsSync(componentPath) || !existsSync(stylePath)) {
    return null
  }

  return stylePath
}

const getVirtualStyleId = (importedName: string) => `${VIRTUAL_STYLE_PREFIX}${importedName}.css`

const getSourceFiles = (directoryPath: string): string[] => {
  if (!existsSync(directoryPath)) {
    return []
  }

  const sourceFiles: string[] = []

  for (const entry of readdirSync(directoryPath, { withFileTypes: true })) {
    const entryPath = join(directoryPath, entry.name)

    if (entry.isDirectory()) {
      sourceFiles.push(...getSourceFiles(entryPath))
      continue
    }

    if (/\.[cm]?[jt]sx?$/.test(entry.name)) {
      sourceFiles.push(entryPath)
    }
  }

  return sourceFiles
}

const isTypeOnlyImport = (rawClause: string) => {
  const clause = rawClause.trim()

  if (!clause) {
    return false
  }

  if (clause.startsWith('type ')) {
    return true
  }

  if (!clause.startsWith('{') || !clause.endsWith('}')) {
    return false
  }

  const specifiers = clause
    .slice(1, -1)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  return specifiers.length > 0 && specifiers.every((item) => item.startsWith('type '))
}

const getStyledComponentNameFromSpecifier = (filePath: string, specifier: string) => {
  const resolvedPath = resolve(dirname(filePath), specifier)
  const relativePath = relative(uixSrcPath, resolvedPath)

  if (!relativePath || relativePath.startsWith('..')) {
    return null
  }

  const [componentName] = relativePath.split(sep)

  if (!componentName) {
    return null
  }

  return getComponentStylePath(componentName) ? componentName : null
}

const getComponentDependencies = (componentName: string) => {
  const cachedDependencies = componentDependencyCache.get(componentName)

  if (cachedDependencies) {
    return cachedDependencies
  }

  const componentPath = join(uixSrcPath, componentName)
  const dependencyNames = new Set<string>()

  for (const filePath of getSourceFiles(componentPath)) {
    const sourceCode = readFileSync(filePath, 'utf8')

    for (const match of sourceCode.matchAll(relativeImportRE)) {
      const rawClause = match[1]
      const specifier = match[2]

      if (!rawClause || !specifier || isTypeOnlyImport(rawClause)) {
        continue
      }

      const dependencyName = getStyledComponentNameFromSpecifier(filePath, specifier)

      if (dependencyName && dependencyName !== componentName) {
        dependencyNames.add(dependencyName)
      }
    }

    for (const match of sourceCode.matchAll(sideEffectImportRE)) {
      const specifier = match[1]

      if (!specifier) {
        continue
      }

      const dependencyName = getStyledComponentNameFromSpecifier(filePath, specifier)

      if (dependencyName && dependencyName !== componentName) {
        dependencyNames.add(dependencyName)
      }
    }
  }

  const dependencies = [...dependencyNames].sort()
  componentDependencyCache.set(componentName, dependencies)

  return dependencies
}

const collectRelatedStyledComponents = (
  componentName: string,
  visited = new Set<string>(),
): string[] => {
  if (visited.has(componentName)) {
    return []
  }

  visited.add(componentName)

  const relatedComponents: string[] = []

  for (const dependencyName of getComponentDependencies(componentName)) {
    relatedComponents.push(...collectRelatedStyledComponents(dependencyName, visited))
  }

  if (getComponentStylePath(componentName)) {
    relatedComponents.push(componentName)
  }

  return relatedComponents
}

export const theme = (): ThemePlugin => ({
  name: 'msx-theme',
  enforce: 'pre',
  resolveId(id) {
    if (!id.startsWith(VIRTUAL_STYLE_PREFIX)) {
      return null
    }

    return `${RESOLVED_VIRTUAL_STYLE_PREFIX}${id.slice(VIRTUAL_STYLE_PREFIX.length)}`
  },
  load(id) {
    if (!id.startsWith(RESOLVED_VIRTUAL_STYLE_PREFIX)) {
      return null
    }

    const importedName = id.slice(RESOLVED_VIRTUAL_STYLE_PREFIX.length).replace(/\.css$/, '')
    const stylePath = getComponentStylePath(importedName)

    if (!stylePath) {
      return null
    }

    return `/* ${importedName} */\n${readFileSync(stylePath, 'utf8')}`
  },
  transform(code, id) {
    const cleanId = id.split('?')[0]?.split('#')[0] ?? id

    if (!/\.[cm]?[jt]sx?$/.test(cleanId) || !code.includes('@msx/uix')) {
      return null
    }

    const styleImports = new Set<string>()

    for (const match of code.matchAll(importRE)) {
      const rawSpecifiers = match[1]

      if (!rawSpecifiers) {
        continue
      }

      for (const importedName of getImportedNames(rawSpecifiers)) {
        for (const componentName of collectRelatedStyledComponents(importedName)) {
          styleImports.add(getVirtualStyleId(componentName))
        }
      }
    }

    if (!styleImports.size) {
      return null
    }

    const injectedCode = [...styleImports].map((stylePath) => `import '${stylePath}'`).join('\n')

    return {
      code: `${injectedCode}\n${code}`,
      map: null,
    }
  },
})
