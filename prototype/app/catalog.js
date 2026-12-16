import { routeRegistry, routeById, specialtyGuardRouteIds } from '@web/vue/route-registry';
import { configurationStudios } from '@web/vue/configuration-studios';
import { executionRouteConfigs } from '@web/vue/execution-patient-flow';
import review from '../review-requirements.json';

export const { pages, views, constants } = __DESIGN__;
export const groups = {
  CLINICAL: '临床工作域', SPECIALTY: '专科工作台', RECORD: '病历与病案', QUALITY: '医疗质量',
  COLLABORATION: '业务协同', AI: 'AI 中心', DATA: '数据中心', CONFIG: '业务配置', ADMIN: '系统管理',
  KNOWLEDGE: '知识中心', SYSTEM: '登录与身份',
};
export const stateNames = {
  default: '默认', loading: '加载中', empty: '空数据', partial: '资料不全', stale: '数据过期', permission: '权限不足',
  timeout: '请求超时', conflict: '版本冲突', approval: '审批中', publishing: '发布中', failed: '操作失败',
  rollback: '恢复版本', success: '成功', offline: '离线', 'session-expired': '会话过期', 'patient-switch': '切换患者',
  blocked: '操作受阻', recovery: '恢复', duplicate: '重复操作', verification: '核验', 'hard-block': '强制阻止',
  compensation: '补偿处理', autosaving: '自动保存中', saved: '已保存', 'concurrent-conflict': '并发冲突',
  'rule-blocked': '规则阻止', signed: '已签署', corrected: '已更正', 'device-offline': '设备离线',
  'identity-or-site-conflict': '身份或部位冲突', error: '错误',
};
const otherPages = {
  'er-patient-overview': '急诊患者全景', 'er-clinical-timeline': '急诊临床时间线',
  'er-safety-gates': '急诊安全门禁', 'er-transfer-readiness': '急诊去向与转运就绪度',
  'er-evidence-ledger': '急诊证据台账', 'quality-initiatives': '质量改进项目',
  'department-qc-cases': '院科质控个案', 'quality-rating-assessments': '评级评估',
  'infection-event-clues': '院感线索', 'credential-grants': '资质授权', 'mock-interfaces': '模拟接口',
};
const childViews = {
  'quality-initiatives': 'QualityOperationsRoutePage', 'department-qc-cases': 'QualityOperationsRoutePage',
  'quality-rating-assessments': 'QualityRatingPage', 'infection-event-clues': 'InfectionEventsPage',
  'credential-grants': 'CredentialsPage', 'mock-interfaces': 'MockInterfacePage',
};
export const taskViews = {
  overview: '任务总览', team: '团队队列', collaboration: '委托协作', notifications: '消息通知',
  pathway: '临床路径配置', rules: '任务规则',
};
export const guardNames = {
  SESSION: '有效会话', ROLE: '岗位权限', SCOPE: '数据范围', SEPARATION_OF_DUTIES: '职责分离',
  PURPOSE: '使用目的', MODEL_POLICY: '模型策略', AI_USE_CASE: 'AI 使用场景', PATIENT_CONTEXT: '患者信息',
  ENCOUNTER_OR_PURPOSE: '就诊或用途', ENCOUNTER_CONTEXT: '本次就诊', DEPARTMENT_SUPPORT: '专科支持', SOURCE_STATUS: '来源状态',
};
export const roleNames = {
  ADMIN_OR_AUTHORIZED_GOVERNANCE_ROLE: '管理员或授权管理人员', AUTHORIZED_ROLE: '授权岗位',
  AUTHORIZED_CLINICAL_OR_AI_GOVERNANCE_ROLE: '临床或 AI 管理人员', AUTHORIZED_SPECIALTY_CLINICAL_ROLE: '专科临床人员',
  AUTHORIZED_CLINICAL_OR_INTEGRATION_ROLE: '临床或集成人员',
};
export const flows = [
  ['门诊接诊', 'patient-registry', 'appointment-registration', 'outpatient', 'opd-record', 'opd-diagnosis', 'opd-orders', 'opd-results', 'opd-consult', 'opd-followup'],
  ['急诊交接', 'emergency', 'er-triage', 'er-record', 'er-observation', 'er-nursing', 'er-handoff'],
  ['急诊证据', 'emergency', 'er-patient-overview', 'er-clinical-timeline', 'er-safety-gates', 'er-transfer-readiness', 'er-evidence-ledger'],
  ['住院诊疗', 'admission-bed', 'inpatient', 'inpatient-overview', 'inpatient-course', 'inpatient-doc-editor', 'inpatient-doc-qc', 'inpatient-doc-versions', 'ip-orders', 'ward', 'ip-results', 'ip-consult', 'ip-pathway', 'inpatient-discharge'],
  ['病历审签', 'record', 'record-editor', 'record-sources', 'record-qc', 'record-sign', 'record-versions', 'record-diff'],
  ['病案管理', 'archive-assets', 'archive-catalog', 'archive-scan', 'archive-integrity', 'asset-detail', 'archive-borrow', 'archive-preservation'],
  ['执行队列', ...Object.keys(executionRouteConfigs)],
  ['知识审核', 'knowledge-center', 'pathway-graph', 'pathway-review', 'pathway-versions'],
  ['医助复核', 'ai-assistant', 'ai-reminder-detail', 'ai-capture', 'agent-catalog', 'skill-catalog', 'tool-catalog', 'agent-compose', 'agent-context', 'agent-evals', 'aiops'],
  ['模型管理', 'models', 'model-connection', 'model-evaluation', 'model-routing', 'ai-assistant'],
  ['配置发布', 'workflow', 'capability-pack', 'specialty-coverage', 'form-designer', 'rule-center', 'scope-designer', 'config-release', 'config-upgrade'],
  ['集成与迁移', 'data-center', 'integration', 'integration-connectors', 'integration-mapping', 'integration-messages', 'migration', 'data-quality', 'devices'],
  ['科研申请', 'research', 'cohort-builder', 'research-stats', 'research-dataset'],
  ['质量管理', 'quality-center', 'quality-initiatives', 'department-qc', 'department-qc-cases', 'quality-rating', 'quality-rating-assessments', 'infection-events', 'infection-event-clues', 'credentials', 'credential-grants'],
  ['部署运维', 'install', 'admin', 'backup', 'operations', 'release-gates', 'opensource'],
];
export const specialties = [...specialtyGuardRouteIds].filter(id => id.endsWith('-workbench')).map(id => id.split('-')[0]);
for (const prefix of specialties) {
  flows.push([routeById.get(prefix + '-workbench').title, 'specialty-center',
    ...['workbench', 'record', 'evidence', 'treatment', 'care', 'followup', 'qc'].map(mode => prefix + '-' + mode)]);
}

export function catalog(router) {
  const routes = router.getRoutes().filter(r => r.name && !r.aliasOf && r.name !== 'safe-not-found');
  const entries = new Map();
  for (const r of routes) {
    const id = r.name;
    const spec = routeById.get(id);
    if (!spec && r.path.includes(':')) continue;
    const view = r.meta.implementation === 'NOT_AVAILABLE' ? 'PlannedRoutePage' : views[id] ?? childViews[id];
    const title = otherPages[id] ?? (id === 'ai-center' ? 'AI 中心（规划页）' :
      executionRouteConfigs[id]?.title ?? configurationStudios[id]?.title ?? (pages[view]?.title || spec?.title));
    if (!title || (!pages[view] && r.meta.implementation === 'VUE_NATIVE')) throw new Error('缺少页面说明 ' + id);
    entries.set(id, {
      id, view, title, spec, path: router.resolve({ name: id, params: {} }).path,
      review: review.filter(row => row.routes.includes(id)),
      group: specialtyGuardRouteIds.has(id) ? 'SPECIALTY' :
        ['knowledge-center', 'pathway-graph', 'pathway-review', 'pathway-versions'].includes(id) ? 'KNOWLEDGE' : r.meta.primaryDomain,
      guards: r.meta.guards, state: r.meta.implementation,
      details: routes.filter(child => child.meta.contractId === id && child.path.includes(':') && child.name !== id),
    });
  }
  for (const r of routeRegistry) if (!entries.has(r.route_id)) throw new Error(r.route_id);
  for (const [, ...ids] of flows) for (const id of ids) if (!entries.has(id)) throw new Error(id);
  return entries;
}

export function describe(entry, query) {
  const id = entry.id;
  const task = id === 'clinical-tasks' ? (Object.hasOwn(taskViews, query.view) ? query.view : 'overview') : '';
  const selected = id === 'admin-parameters' && ['branding', 'initialization'].includes(query.view) ? query.view : '';
  const key = selected ? (selected === 'branding' ? 'BrandSettingsPanel' : 'ConfigurationPackPanel') :
    task ? entry.view + '/' + task : entry.view;
  const source = pages[key];
  const studio = !selected && configurationStudios[id];
  const parts = [source];
  for (const name of source.children) {
    if (['BrandSettingsPanel', 'ConfigurationPackPanel'].includes(name) && id === 'admin-parameters') continue;
    if (pages[name] && !['AgentInlineReview', 'AgentCandidateReview', 'AgentAdoptionUndo', 'InpatientPrototypeRail'].includes(name)) parts.push(pages[name]);
  }
  const list = key => [...new Set(parts.flatMap(p => p[key]))];
  const fields = new Map(list('fields').map(f => [f.name, f]));
  if (studio) for (const f of studio.fields) fields.set(f.label, { name: f.label,
    type: ({ list: 'textarea', boolean: 'checkbox' })[f.kind] ?? f.kind,
    constraints: { min: f.minimum, max: f.maximum }, options: f.options?.map(o => o.label) ?? [] });
  const dialogs = list('dialogs').filter(d => !task || ({
    overview: ["taskDialog === 'process'"], team: ["taskDialog === 'enqueue'", 'Boolean(queueDialog)'],
    collaboration: ["taskDialog === 'collaborate'"], notifications: ["taskDialog === 'notification'", 'Boolean(notificationDialog)'],
    rules: ['Boolean(configDialog)'], pathway: ['Boolean(configDialog)'],
  })[task].includes(d.trigger));
  return { title: taskViews[task] ?? ({ branding: '品牌与名称', initialization: '模块初始化' })[selected] ?? entry.title,
    subtitle: studio?.subtitle ?? executionRouteConfigs[id]?.subtitle, task,
    fields: [...fields.values()], dialogs, links: list('links'), tables: list('tables'),
    headings: list('headings').filter(s => !s.includes('暂无')), actions: list('actions') };
}
