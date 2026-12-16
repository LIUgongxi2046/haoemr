import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';

export const webRequire = createRequire(new URL('../web/package.json', import.meta.url));
const { parse } = webRequire('vue/compiler-sfc');
const { NodeTypes } = webRequire('@vue/compiler-dom');
const ts = webRequire('typescript');

function declarations(source, file) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  return Object.fromEntries(tree.statements.filter(ts.isVariableStatement)
    .flatMap(s => s.declarationList.declarations).map(d => [d.name.getText(), d.initializer]));
}

// 只读取声明中的常量，构建期间不执行页面脚本。
function literal(node) {
  if (ts.isAsExpression(node)) return literal(node.expression);
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) return Object.fromEntries(node.properties.map(p => [p.name.text, literal(p.initializer)]));
  throw new Error('需要静态设计常量 ' + node.getText());
}

function attr(node, key) {
  return node.props.find(p => p.type === NodeTypes.ATTRIBUTE && p.name === key)?.value?.content;
}
function bound(node, key) {
  return node.props.find(p => p.type === NodeTypes.DIRECTIVE && p.name === 'bind' && p.arg?.content === key)?.exp?.content;
}
function labelOf(node) {
  return node.children.map(child => {
    if (child.type === NodeTypes.TEXT) return child.content;
    if (child.type === NodeTypes.ELEMENT && ['span', 'b', 'strong', 'em'].includes(child.tag)) return labelOf(child);
    return '';
  }).join('').trim();
}
function dialogTitle(node) {
  if (attr(node, 'title')) return attr(node, 'title');
  const source = bound(node, 'title');
  if (!source) return '';
  const expr = declarations('const value = ' + source, 'title.ts').value;
  if (ts.isTemplateExpression(expr)) return expr.head.text.trim().replace(/·$/, '').trim();
  if (ts.isConditionalExpression(expr) && ts.isStringLiteral(expr.whenFalse)) return expr.whenFalse.text;
  return '';
}

function section(title = '') {
  return { title, headings: [], metrics: [], fields: [], actions: [], tables: [], links: [], dialogs: [], children: [] };
}

function collect(root, result, view) {
  function visit(node, group, label = '') {
    if (node.type !== NodeTypes.ELEMENT) return;
    const text = labelOf(node);
    const tag = node.tag;
    if (view && group.trigger === 'Boolean(configDialog)' && tag === 'template') {
      const branch = node.props.find(p => p.type === NodeTypes.DIRECTIVE);
      if (view === 'pathway' && branch?.exp?.content === "configForm.kind === 'CLINICAL_TASK_RULE'") return;
      if (view === 'rules' && branch?.name === 'else') return;
    }
    if (view && /task-module-card|task-overview-grid/.test(attr(node, 'class'))) {
      const condition = node.props.find(p => ['if', 'else-if'].includes(p.name))?.exp?.content;
      if (condition !== (view === 'rules' ? undefined : "activeView === '" + view + "'")) return;
    }
    if (tag === 'label') label = text;
    if (tag.endsWith('Dialog') || tag === 'dialog') {
      const pane = section(dialogTitle(node));
      pane.trigger = bound(node, 'open');
      pane.description = attr(node, 'description');
      pane.confirm = attr(node, 'confirm-label');
      group.dialogs.push(pane);
      group = pane;
    } else if (attr(node, 'class') === 'name' && text) group.metrics.push(text);
    else if (tag === 'h1' && node.children.every(c => c.type === NodeTypes.TEXT)) group.title = text;
    else if (['h2', 'h3', 'legend'].includes(tag) && text && node.children.every(c => c.type === NodeTypes.TEXT)) group.headings.push(text);
    else if (['section', 'aside', 'nav'].includes(tag) && attr(node, 'aria-label')) group.headings.push(attr(node, 'aria-label'));
    else if (tag === 'button' && text && /[\p{L}]/u.test(text)) group.actions.push(text);
    else if (tag === 'RouterLink' && attr(node, 'to')?.startsWith('/')) group.links.push(attr(node, 'to'));
    else if (tag === 'tr') {
      const columns = node.children.filter(c => c.tag === 'th').map(labelOf).filter(Boolean);
      if (columns.length) group.tables.push(columns);
    } else if (['input', 'textarea', 'select'].includes(tag)) {
      const name = attr(node, 'aria-label') || label || attr(node, 'placeholder');
      if (!name || name.length > 70) return;
      const type = attr(node, 'type') || tag;
      if (type === 'hidden') return;
      const options = node.children.filter(c => c.tag === 'option' && !c.props.some(p => p.name === 'disabled')).map(labelOf).filter(Boolean);
      const constraints = Object.fromEntries(node.props.filter(p => ['min', 'max', 'maxlength', 'minlength', 'step', 'placeholder'].includes(p.name))
        .map(p => [p.name, p.value.content]));
      group.fields.push({ name, type, required: node.props.some(p => p.name === 'required'),
        readonly: node.props.some(p => p.name === 'readonly'), options, constraints });
    } else if (/^[A-Z]/.test(tag) && !['ClinicalPageState', 'RouterLink', 'Teleport'].includes(tag)) group.children.push(tag);
    for (const child of node.children) visit(child, group, label);
  }
  for (const node of root.children) visit(node, result);
  result.dialogs = result.dialogs.filter(d => d.title || d.fields.length || d.headings.length);
  return result;
}

export function readDesign(root) {
  const pages = {};
  const constants = {};
  for (const dir of ['views', 'components']) {
    for (const file of readdirSync(join(root, dir)).filter(f => f.endsWith('.vue'))) {
      const fullPath = join(root, dir, file);
      const { descriptor, errors } = parse(readFileSync(fullPath, 'utf8'), { filename: fullPath });
      if (errors.length) throw errors[0];
      if (!descriptor.template) continue;
      const name = basename(file, '.vue');
      const ast = descriptor.template.ast;
      pages[name] = collect(ast, section());
      if (name === 'ClinicalTasksPage') {
        for (const view of ['overview', 'team', 'collaboration', 'notifications', 'pathway', 'rules']) {
          pages[name + '/' + view] = collect(ast, section(), view);
        }
      }
      const keys = {
        OutpatientRecordPage: ['sectionFields'],
        ModelDeploymentPage: ['providerOptions', 'contextScopeOptions', 'residencyPolicyLabels'],
        BusinessConfigurationWorkbench: ['definitions'],
        ClinicalShell: ['navigation'],
      }[name];
      if (keys) {
        const values = declarations(descriptor.scriptSetup.content, file);
        for (const key of keys) constants[key] = literal(values[key]);
      }
    }
  }
  const { nativeComponents } = declarations(readFileSync(join(root, 'router.ts'), 'utf8'), 'router.ts');
  const views = Object.fromEntries(nativeComponents.properties.map(p =>
    [p.name.text, basename(p.initializer.body.arguments[0].text, '.vue')]));
  return { pages, views, constants };
}
