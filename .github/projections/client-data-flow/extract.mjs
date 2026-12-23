// Extract a narrowly scoped client storage-flow graph from TypeScript syntax.
// This intentionally does not execute Listy's application code. It uses the
// installed TypeScript parser, so extraction is still subject to --trust.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { request, result } from '@githubnext/projections-sdk/extractor';

const files = new Set(request.files());
const uiPath = 'client/src/ui/App.tsx';
const storePath = 'client/src/storage/list-store.ts';
if (!files.has(uiPath)) {
  throw new Error(`Expected client UI at ${uiPath}`);
}

// Load the installed parser, never the examined revision's application code.
// A different revision may use the checkout's parser; this is a syntax view,
// not a TypeScript type-check or a precise call graph.
const requireClient = createRequire(join(request.checkout, 'client/package.json'));
const ts = requireClient('typescript-parser');
const readSource = (path) => ts.createSourceFile(
  path,
  readFileSync(join(request.root, path), 'utf8'),
  ts.ScriptTarget.Latest,
  true,
  path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
);
const entities = {};
const relationships = {};
const evidence = (source) => [{ kind: 'file', source }];
function entity(id, kind, label, source, data = {}) {
  entities[id] = { kind, label, data, evidence: evidence(source) };
}
function edge(from, to, kind, source, data = {}) {
  const id = `${kind}:${from}->${to}`;
  relationships[id] = { id, kind, from, to, data, evidence: evidence(source) };
}
function walk(node, visit) {
  visit(node);
  ts.forEachChild(node, (child) => walk(child, visit));
}
function nameOf(node) {
  return node && (ts.isIdentifier(node) || ts.isStringLiteral(node)) ? node.text : undefined;
}
function propertyCall(node) {
  if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return;
  const member = node.expression;
  if (!ts.isPropertyAccessExpression(member.expression)) return;
  const object = member.expression.expression;
  if (object.kind !== ts.SyntaxKind.ThisKeyword && !ts.isIdentifier(object)) return;
  return { receiver: object.getText(), table: member.expression.name.text, method: member.name.text };
}

const ui = readSource(uiPath);
entity('ui:App', 'ui', 'Shopping list UI', uiPath);
if (files.has(storePath)) {
  const source = readSource(storePath);
  let storeClass;
  walk(source, (node) => {
    if (ts.isClassDeclaration(node) && node.name?.text === 'ListStore') storeClass = node;
  });
  if (!storeClass) throw new Error('Expected ListStore class in list-store.ts');
  entity('store:ListStore', 'storage', 'ListStore', storePath);

  // Read the Dexie stores declaration, rather than assuming table names.
  const tables = new Set();
  walk(storeClass, (node) => {
    if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression) ||
        node.expression.name.text !== 'stores' || !node.arguments[0] ||
        !ts.isObjectLiteralExpression(node.arguments[0])) return;
    for (const property of node.arguments[0].properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const name = nameOf(property.name);
      if (!name) continue;
      tables.add(name);
      entity(`table:${name}`, 'database', `IndexedDB: ${name}`, storePath);
    }
  });

  const methods = new Set();
  for (const member of storeClass.members) {
    if (!ts.isMethodDeclaration(member) || !member.body) continue;
    const name = nameOf(member.name);
    if (!name) continue;
    methods.add(name);
    const id = `method:ListStore.${name}`;
    entity(id, 'function', `ListStore.${name}`, storePath);
    edge('store:ListStore', id, 'contains', storePath);
    walk(member.body, (node) => {
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
          node.expression.expression.kind === ts.SyntaxKind.ThisKeyword &&
          node.expression.name.text === 'transaction') {
        const tx = `transaction:ListStore.${name}`;
        entity(tx, 'transaction', `${name} transaction`, storePath);
        edge(id, tx, 'starts', storePath, { confidence: 'inferred' });
      }
      const call = propertyCall(node);
      if (!call || call.receiver !== 'this' || !tables.has(call.table)) return;
      const kind = ['add', 'put', 'update', 'delete', 'clear', 'bulkAdd', 'bulkPut', 'bulkDelete'].includes(call.method)
        ? 'writes' : 'reads';
      let ancestor = node.parent;
      let withinTransaction = false;
      while (ancestor && ancestor !== member.body) {
        if (ts.isCallExpression(ancestor) && ts.isPropertyAccessExpression(ancestor.expression) &&
            ancestor.expression.expression.kind === ts.SyntaxKind.ThisKeyword &&
            ancestor.expression.name.text === 'transaction') {
          // Only statements within the callback, not transaction arguments, run inside it.
          withinTransaction = ancestor.arguments.some((arg) =>
            (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg)) &&
            node.pos >= arg.pos && node.end <= arg.end);
          break;
        }
        ancestor = ancestor.parent;
      }
      edge(withinTransaction ? `transaction:ListStore.${name}` : id,
        `table:${call.table}`, kind, storePath, { confidence: 'inferred' });
    });
  }

  // Resolve the exported ListStore instance names syntactically.
  const instances = new Set();
  walk(source, (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer &&
        ts.isNewExpression(node.initializer) && ts.isIdentifier(node.initializer.expression) &&
        node.initializer.expression.text === 'ListStore') instances.add(node.name.text);
  });
  const aliases = new Set();
  for (const statement of ui.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) ||
        !statement.moduleSpecifier.text.endsWith('/storage/list-store')) continue;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const specifier of bindings.elements) {
      if (instances.has((specifier.propertyName ?? specifier.name).text)) aliases.add(specifier.name.text);
    }
  }
  walk(ui, (node) => {
    if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return;
    const receiver = node.expression.expression;
    if (ts.isIdentifier(receiver) && aliases.has(receiver.text) && methods.has(node.expression.name.text)) {
      edge('ui:App', `method:ListStore.${node.expression.name.text}`, 'calls', uiPath, { confidence: 'inferred' });
    }
    const call = propertyCall(node);
    if (call && aliases.has(call.receiver) && tables.has(call.table)) {
      edge('ui:App', `table:${call.table}`, 'reads', uiPath, { confidence: 'inferred' });
    }
  });
}

result({ schema: 'architecture/v0', entities, relationships });
