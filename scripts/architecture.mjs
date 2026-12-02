import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

export function architecture(root, add) {
  const slash = file => path.relative(root, file).replaceAll('\\', '/')
  const graph = new Map()
  function walk(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(item => {
      const name = path.join(dir, item.name)
      if (item.isDirectory()) return ['node_modules', 'dist', '.git'].includes(item.name) ? [] : walk(name)
      return /\.[cm]?[jt]sx?$/.test(name) ? [name] : []
    })
  }
  for (const project of ['api', 'web']) {
    const configFile = path.join(root, project, 'tsconfig.json')
    const config = ts.readConfigFile(configFile, ts.sys.readFile)
    const options = ts.parseJsonConfigFileContent(config.config, ts.sys, path.dirname(configFile)).options
    // Web's boundary includes configuration files as well as src.
    for (const file of walk(path.join(root, project === 'api' ? 'api/src' : 'web'))) {
      const name = slash(file)
      const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
      const inSource = /^(api|web)\/src\//.test(name)
      if (inSource) graph.set(file, [])
      const inConfig = /^(api|web)\/src\/config\//.test(name)
      function dependency(specifier) {
        const resolved = ts.resolveModuleName(specifier, file, options, ts.sys).resolvedModule?.resolvedFileName
        const target = resolved ? slash(path.resolve(resolved)) : ''
        const pkg = specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0]
        if (name.startsWith('api/src/http/') && (pkg === '@prisma/client' || target.startsWith('api/src/repositories/'))) add('G4', file, specifier)
        if (name.startsWith('api/src/services/') && (['express', 'multer'].includes(pkg) || target.startsWith('api/src/http/'))) add('G6', file, specifier)
        if (name.startsWith('api/src/') && !name.startsWith('api/src/integrations/') && pkg === 'openai') add('G7', file, specifier)
        if (name.startsWith('web/') && target.startsWith('api/')) add('G8', file, specifier)
        if (inSource && /^(api|web)\/src\//.test(target)) graph.get(file).push(path.resolve(resolved))
      }
      function visit(node) {
        if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) dependency(node.moduleSpecifier.text)
        if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference) && node.moduleReference.expression && ts.isStringLiteralLike(node.moduleReference.expression)) dependency(node.moduleReference.expression.text)
        if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteralLike(node.argument.literal)) dependency(node.argument.literal.text)
        if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText(source) === 'require') && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) dependency(node.arguments[0].text)
        if (inSource && !inConfig) {
          if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
            const prop = ts.isPropertyAccessExpression(node) ? node.name.text : node.argumentExpression && ts.isStringLiteralLike(node.argumentExpression) ? node.argumentExpression.text : ''
            const owner = node.expression.getText(source).replaceAll(/\s/g, '')
            if (prop === 'env' && ((project === 'api' && /^(globalThis\.)?process$/.test(owner)) || (project === 'web' && owner === 'import.meta'))) add('G5', file, 'ambiente fora de config')
          }
          if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) && node.initializer && ['process', 'import.meta', 'globalThis.process'].includes(node.initializer.getText(source))) {
            if (node.name.elements.some(e => (e.propertyName || e.name).getText(source) === 'env')) add('G5', file, 'desestruturação de ambiente fora de config')
          }
          if ((ts.isStringLiteralLike(node) || ts.isNoSubstitutionTemplateLiteral(node)) && /(?:https?:\/\/)?(?:localhost|127\.0\.0\.1):\d+|\/tmp\/balcao\//.test(node.text)) add('G11', file, 'endereço local fixo fora de config')
        }
        ts.forEachChild(node, visit)
      }
      visit(source)
      if (inSource) {
        const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, source.text)
        for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
          if ([ts.SyntaxKind.SingleLineCommentTrivia, ts.SyntaxKind.MultiLineCommentTrivia].includes(token) && /eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck/.test(scanner.getTokenText())) add('G12', file, 'supressão de verificações')
        }
      }
    }
  }
  // Tarjan finds every member even when several cycles overlap.
  const indices = new Map(), low = new Map(), active = new Set(), stack = [], cyclic = new Set()
  let next = 0
  function visit(file) {
    indices.set(file, next); low.set(file, next++)
    active.add(file); stack.push(file)
    for (const target of graph.get(file) || []) {
      if (!indices.has(target)) { visit(target); low.set(file, Math.min(low.get(file), low.get(target))) }
      else if (active.has(target)) low.set(file, Math.min(low.get(file), indices.get(target)))
    }
    if (low.get(file) !== indices.get(file)) return
    const component = []
    let member
    do { member = stack.pop(); active.delete(member); component.push(member) } while (member !== file)
    if (component.length > 1 || (graph.get(file) || []).includes(file)) {
      for (const item of component) cyclic.add(item)
    }
  }
  for (const file of graph.keys()) if (!indices.has(file)) visit(file)
  for (const file of cyclic) add('G9', file, 'import circular (inclui tipos)')
}
