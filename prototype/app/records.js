import { computed, shallowRef } from 'vue';
import data from 'virtual:records';
import { configurationStudios } from '@web/vue/configuration-studios';
import { qualityGovernanceDepthDefinitions } from '@web/vue/quality-governance-depth';
import { specialtyExecutionWorkbenches } from '@web/vue/specialty-execution-workbenches';
import { constants, specialties } from './catalog';

export const patient = shallowRef('');
export const admission = shallowRef('');
export const emergencyStay = shallowRef('');
export const pathCode = shallowRef('');
export const previewCase = shallowRef(null);
export const selection = computed(() => ({ subject: patient.value, visit: admission.value, stay: emergencyStay.value }));
export function displayName(id) {
  const name = data.aliases[id];
  if (!name) throw new Error('未登记患者化名 ' + id);
  return name;
}
export function describeCase({ subject, visit, stay }) {
  return [subject && displayName(subject) + '（化名） ' + subject, visit && '住院 ' + visit, stay && '急诊 ' + stay].filter(Boolean).join(' · ');
}
export function select(subject = '', visit = '', stay = '') {
  patient.value = subject;
  admission.value = visit;
  emergencyStay.value = stay;
}

const names = {
  patients: '患者登记', visits: '住院记录', ed: '急诊到离院', triage: '预检分诊', vitalsign: '急诊生命体征',
  diagnosis: '急诊诊断', medrecon: '急诊用药核对', pyxis: '急诊药柜记录', omr: '院外测量记录',
  transfers: '病区流转', services: '诊疗科别', hcpcsevents: '计费项目编码', prescriptions: '住院处方',
  emar: '给药记录', microbiologyevents: '微生物检验', icustays: 'ICU 入出记录', labItems: '检验项目字典',
  lab: '住院检验', procedureevents: 'ICU 操作', chartevents: 'ICU 监护', diagnoses: '住院诊断',
  procedures: '住院操作编码', Radiology: '影像医嘱', Consults: '会诊医嘱', 'Blood Bank': '血库医嘱',
  'IV therapy': '静脉治疗医嘱', Medications: '用药医嘱', Lab: '检验医嘱', 'General Care': '一般护理医嘱',
  Respiratory: '呼吸治疗医嘱',
};
export const labels = {
  subject_id: '患者编号', hadm_id: '住院编号', stay_id: '留院编号', gender: '性别', anchor_age: '基准年龄',
  anchor_year: '基准年', anchor_year_group: '实际年份区间', admittime: '入院时间', dischtime: '出院时间',
  admission_type: '入院类型', admission_location: '入院来源', discharge_location: '出院去向', insurance: '支付类别',
  intime: '进入时间', outtime: '离开时间', arrival_transport: '到达方式', disposition: '去向', acuity: '分诊等级',
  chiefcomplaint: '分诊主诉', heartrate: '心率', o2sat: '血氧饱和度', sbp: '收缩压', dbp: '舒张压',
  temperature: '体温（°F）', resprate: '呼吸频率', pain: '疼痛', rhythm: '心律', seq_num: '顺序',
  icd_code: 'ICD 编码', icd_version: 'ICD 版本', icd_title: '诊断名称', charttime: '记录时间', chartdate: '记录日期',
  name: '药品', etcdescription: '药品分类', result_name: '测量项目', result_value: '原始结果', careunit: '病区',
  eventtype: '事件', transfer_id: '转运编号', transfertime: '转科时间', curr_service: '接收科别', prev_service: '转出科别',
  hcpcs_cd: 'HCPCS', short_description: '项目说明', starttime: '开始时间', drug: '药品', dose_val_rx: '处方剂量',
  dose_unit_rx: '剂量单位', route: '途径', stoptime: '停止时间', poe_id: '医嘱编号', medication: '药品',
  event_txt: '执行事件', emar_id: '给药编号', spec_type_desc: '标本类型', test_name: '检验名称', org_name: '微生物',
  ab_name: '抗菌药物', interpretation: '原始判读', microevent_id: '事件编号', first_careunit: '首次病区',
  last_careunit: '末次病区', ordertime: '开立时间', order_subtype: '医嘱子类', transaction_type: '操作',
  order_status: '医嘱状态', order_type: '医嘱类型', itemid: '项目编号', label: '项目名称', fluid: '标本',
  category: '分类', value: '结果', valueuom: '单位', flag: '标记', labevent_id: '检验编号', specimen_id: '标本编号',
  statusdescription: '状态', endtime: '结束时间', long_title: '编码名称',
};
const sheets = new Map();
export function sheet(key) {
  if (!sheets.has(key)) throw new Error('未登记数据来源 ' + key);
  return sheets.get(key);
}
function add(key, title, source, columns, rows, kind = '项目定义', limit = 0) {
  if (sheets.has(key) || !rows.length || rows.some(row => row.length !== columns.length)) throw new Error(key);
  sheets.set(key, { key, title, source, columns, rows, kind, limit });
}
function domain(key, title, paths) {
  const prefixes = paths.split(' ').map(s => '/' + s);
  const rows = data.api.filter(([path]) => prefixes.some(p => path === p || path.startsWith(p + '/')));
  add(key, title, 'contracts/openapi.json', ['资源路径', '方法', '操作名称', '请求类型', '必填字段'], rows);
}
const records = {
  clinical: ['patients', 'visits', 'ed', 'omr'], 'unified-home': ['totals', 'patients', 'ed', 'visits'],
  'patient-registry': ['patients', 'visits', 'ed'], 'patient-merge': ['patients', 'matches'],
  'appointment-registration': ['omr', 'appointments'], outpatient: ['omr', 'patients'],
  'opd-record': ['omr', 'diagnosis', 'diagnoses'], 'opd-diagnosis': ['diagnoses', 'diagnosis', 'omr'],
  'opd-orders': ['omr', 'medrecon', 'prescriptions'], 'opd-results': ['omr', 'lab'],
  'opd-consult': ['omr', 'Consults'], 'opd-followup': ['omr', 'followup'],
  'patient-timeline': ['timeline', 'omr', 'ed', 'visits', 'transfers'], 'emergency-access': ['access'],
  emergency: ['ed', 'triage', 'vitalsign', 'diagnosis'], 'er-triage': ['triage', 'ed'],
  'er-record': ['diagnosis', 'triage', 'vitalsign'], 'er-observation': ['ed', 'vitalsign'],
  'er-nursing': ['vitalsign', 'pyxis', 'medrecon'], 'er-handoff': ['ed', 'diagnosis', 'medrecon'],
  'er-patient-overview': ['triage', 'diagnosis', 'ed', 'medrecon'], 'er-clinical-timeline': ['edTimeline', 'vitalsign', 'pyxis'],
  'er-safety-gates': ['triage', 'medrecon', 'identity'], 'er-transfer-readiness': ['ed', 'vitalsign', 'diagnosis'],
  'er-evidence-ledger': ['edTimeline', 'triage', 'vitalsign', 'diagnosis', 'pyxis'],
  'admission-bed': ['transfers', 'visits'], inpatient: ['visits', 'transfers', 'services', 'diagnoses'],
  'inpatient-overview': ['visits', 'diagnoses', 'lab', 'prescriptions', 'icustays'],
  'inpatient-course': ['transfers', 'services', 'procedures', 'lab'], 'inpatient-discharge': ['visits', 'diagnoses', 'procedures'],
  'inpatient-doc-editor': ['diagnoses', 'procedures', 'services'], 'inpatient-doc-qc': ['documentRules', 'diagnoses'],
  'inpatient-doc-versions': ['documents', 'visits'], 'ip-orders': ['Medications', 'Lab', 'Consults', 'Radiology', 'General Care'],
  ward: ['transfers', 'General Care', 'emar', 'chartevents'], 'ip-results': ['lab', 'microbiologyevents'],
  'ip-consult': ['Consults', 'services'], 'ip-pathway': ['paths', 'pathwayApi'],
  'care-operations': ['emar', 'procedureevents', 'lab'], billing: ['hcpcsevents', 'visits'],
  'outpatient-pharmacy': ['medrecon', 'pyxis', 'dispense'], 'inpatient-pharmacy': ['prescriptions', 'emar'],
  'lab-workbench': ['lab', 'Lab', 'microbiologyevents'], 'lis-report': ['lab', 'microbiologyevents'],
  'imaging-workbench': ['Radiology'], 'pacs-viewer': ['Radiology'], 'pathology-workbench': ['PATHOLOGY', 'procedures'],
  'surgery-schedule': ['procedures', 'procedureevents'], 'anesthesia-workbench': ['ANESTHESIA', 'procedures'],
  'therapy-workbench': ['IV therapy', 'Respiratory', 'THERAPY'], transfusion: ['Blood Bank', 'transfusionApi'],
  'device-monitoring': ['chartevents', 'icustays', 'deviceApi'], devices: ['deviceApi', 'chartevents'],
  record: ['visits', 'ed', 'diagnoses', 'documents'], 'record-editor': ['diagnoses', 'omr', 'lab', 'documents'],
  'record-sources': ['lab', 'diagnoses', 'procedures', 'sourceRefs'], 'record-qc': ['qcSkills', 'documentRules'],
  'record-sign': ['signatures', 'policies'], 'record-versions': ['documents', 'sourceRefs'], 'record-diff': ['diff', 'documents'],
  'archive-assets': ['archiveRules', 'assets', 'visits'], 'archive-catalog': ['visits', 'diagnoses', 'assets'],
  'archive-scan': ['ocr', 'assets'], 'archive-borrow': ['borrows', 'archiveRules'], 'archive-integrity': ['integrity', 'archiveRules'],
  'archive-preservation': ['preservation', 'archiveRules'], 'asset-detail': ['assets', 'archiveRules'],
  'infection-events': ['microbiologyevents', 'infectionRules'], 'infection-event-clues': ['microbiologyevents', 'infectionRules'],
  'knowledge-center': ['paths', 'pathwayApi'], 'pathway-graph': ['paths', 'graph'], 'pathway-review': ['review', 'paths'],
  'pathway-versions': ['versions', 'paths'], 'clinical-tasks': ['tasks', 'taskSkills'],
  'data-center': ['totals', 'departments', 'labItems'], 'data-quality': ['completeness', 'qualityChecks'],
  'research': ['totals', 'study'], 'research-dataset': ['totals', 'patients', 'study'],
  'cohort-builder': ['patients', 'diagnoses', 'visits'], 'research-stats': ['stats', 'departments', 'totals'],
  'opensource': ['packages'], 'integration': ['events', 'interfaces'], 'integration-connectors': ['interfaces'],
  'integration-mapping': ['mapping', 'labItems'], 'integration-messages': ['events', 'messages'], migration: ['batches'],
  'mock-interfaces': ['interfaceApi'], 'capability-pack': ['capabilities', 'specialties'], 'specialty-center': ['specialties'],
  'specialty-coverage': ['specialties', 'capabilities'], 'login-context': ['session'], admin: ['studios', 'policies'],
  'admin-org': ['departments', 'org'], 'admin-users': ['users'], 'admin-auth': ['session', 'access'],
  'admin-roles': ['roles', 'access'], 'admin-permissions': ['policies', 'access'], 'admin-audit': ['audit', 'events'],
  'admin-master-data': ['labItems', 'departments', 'studio-admin-master-data'], 'admin-dictionaries': ['labItems', 'dictionary'],
  'admin-templates': ['templates', 'sections'], 'ai-assistant': ['patients', 'ed', 'triage', 'visits', 'lab', 'prescriptions', 'skills', 'tools', 'agents'], 'ai-center': ['skills', 'agents'],
  'ai-capture': ['run', 'events'], agent: ['run', 'agents'], 'agent-catalog': ['agents', 'skills'],
  'skill-catalog': ['skills'], 'tool-catalog': ['tools'], 'ai-reminder-detail': ['reminders', 'taskSkills'],
  aiops: ['budget', 'run'], models: ['providers', 'modelApi'], 'model-connection': ['providers', 'modelApi'],
  'model-evaluation': ['evaluate', 'providers'], 'model-routing': ['modelApi', 'providers'],
};

function register() {
  for (const [key, { source, columns, rows, limit }] of Object.entries(data.clinical)) {
    const kind = columns.includes('subject_id') ? '脱敏记录' : '编码参考';
    add(key, names[key] ?? 'ICD-10 编码参考', source, columns, rows, kind, limit);
  }
  const clinical = [...sheets.values()].filter(s => s.kind === '脱敏记录');
  const count = rows => new Set(rows.map(r => r[0])).size;
  add('totals', '研究数据表', 'MIMIC-IV 2.2', ['内容', '来源表', '收录行数', '患者人数'], clinical.map(s =>
    [s.title, s.source, s.rows.length, count(s.rows)]), '样本统计');
  add('completeness', '字段完整性', 'MIMIC-IV 2.2', ['内容', '字段', '收录行数', '空值行数'], clinical.flatMap(s =>
    s.columns.map((col, i) => [s.title, col, s.rows.length, s.rows.filter(row => row[i] === '').length])), '样本统计');
  for (const [key, tab, column, title] of [['departments', 'transfers', 'careunit', '历史病区'], ['stats', 'visits', 'admission_type', '入院类型']]) {
    const pos = sheet(tab).columns.indexOf(column);
    add(key, title, sheet(tab).source, [title, '记录数', '患者人数'], Object.entries(Object.groupBy(sheet(tab).rows.filter(r => r[pos]), r => r[pos]))
      .map(([name, rows]) => [name, rows.length, count(rows)]).sort((a, b) => b[1] - a[1]), '样本统计');
  }
  const byTime = (a, b) => a[0].localeCompare(b[0]) || a[2].localeCompare(b[2]);
  const ed = sheet('ed').rows.flatMap(([id, stay, start, end, via, result]) =>
    [[id, stay, start, '急诊到达', via], [id, stay, end, '急诊离开', result]]);
  add('edTimeline', '急诊事件', 'ed/edstays + vitalsign + pyxis', ['subject_id', 'stay_id', '时间', '事件', '内容'],
    [...ed, ...sheet('vitalsign').rows.map(([id, stay, time, pulse]) => [id, stay, time, '心率', pulse]),
      ...sheet('pyxis').rows.map(([id, stay, time, drug]) => [id, stay, time, '药柜记录', drug])].filter(r => r[2]).sort(byTime), '脱敏记录');
  add('timeline', '患者事件', 'hosp/omr + admissions + ed/edstays', ['subject_id', '关联编号', '时间', '事件', '内容'],
    [...ed, ...sheet('omr').rows.map(([id, date, label, value]) => [id, '', date, label, value]),
      ...sheet('visits').rows.flatMap(([id, visit, start, end, type, , target]) =>
        [[id, visit, start, '入院', type], [id, visit, end, '出院', target]])].filter(r => r[2]).sort(byTime), '脱敏记录');
  add('paths', '临床路径目录', 'V355__seed_pathway_knowledge.sql', ['路径编码', '病种与路径', '路径标识'], data.paths, '项目目录');
  const governance = 'contracts/governance.source.json';
  add('agents', '医助职责', governance, ['医助', '目标', '资料范围', '允许工具'], data.agents.map(r => [r.agent_id, r.goal, r.data_scope, r.allowed_tools.join(' · ')]));
  add('events', '系统事件定义', governance, ['主题', '生产方', '消费方', '顺序要求'], data.events.map(r => [r.topic, r.producer, r.consumers.join(' · '), r.ordering]));
  add('policies', '操作授权条件', governance, ['操作', '调用方', '授权条件', '超时（毫秒）'], Object.entries(data.policies).map(([k, r]) => [k, r.caller, r.auth, r.timeout_ms]));
  add('tools', '医助工具', 'medical-agents/tools-v1.json', ['名称', '工具编码'], data.tools.map(r => [r.name, r.code]));
  const skills = (key, title, selected) => add(key, title, 'medical-agents/skills-v1.json', ['能力', '工作步骤', '关联页面', '版本', '能力编码'],
    selected.map(r => [r.title, r.workflow, r.handoff_route, r.version, r.agent_code]));
  skills('skills', '医助能力', data.skills);
  skills('qcSkills', '质控能力', data.skills.filter(r => r.handoff_route === 'record-qc'));
  skills('taskSkills', '任务能力', data.skills.filter(r => r.handoff_route === 'clinical-tasks'));
  skills('tcm', '中医医助能力', data.skills.filter(r => r.handoff_route === 'tcm-record'));
  add('packages', '前端依赖', 'web/package.json', ['依赖名称', '声明版本'], Object.entries(data.packages));
  add('sections', '门诊文书章节', 'web/src/vue', ['章节编码', '名称', '输入行数'], constants.sectionFields);
  add('providers', '内置提供方', 'web/src/vue', ['提供方', '默认模型', '地址', '编码'],
    constants.providerOptions.map(p => [p.label, p.model, p.endpoint, p.code]));
  const studios = Object.values(configurationStudios);
  add('studios', '业务配置目录', 'configuration-studios.ts', ['名称', '类型', '发布条件'], studios.map(r => [r.title, r.configType, r.safetyNote]));
  for (const studio of studios) {
    const key = 'studio-' + studio.routeId;
    add(key, '配置字段', 'configuration-studios.ts', ['字段', '标识', '类型', '可选值'], studio.fields.map(f =>
      [f.label, f.key, f.kind, f.options?.map(o => o.label).join(' · ') ?? '']));
    if (studio.routeId !== 'admin-master-data') records[studio.routeId] = [key, 'studios'];
  }
  for (const { domain: key, entityLabel, fields } of Object.values(specialtyExecutionWorkbenches)) {
    add(key, entityLabel + '核对项', 'specialty-execution-workbenches.ts', ['名称', '字段', '说明'], fields.map(r => [r.label, r.key, r.help ?? '']));
  }
  for (const [key, r] of Object.entries(qualityGovernanceDepthDefinitions)) {
    const id = ({ 'infection-events': 'infectionRules', 'archive-assets': 'archiveRules' })[key] ?? key + 'Rules';
    add(id, '制度选项', 'quality-governance-depth.ts', ['业务', '参考内容', '模块'], r.chinaPolicyOptions.map(p => [r.title, p, r.moduleCode]));
    if (!records[key]) records[key] = [id, 'quality'];
  }
  for (const [key, parent] of Object.entries({ 'quality-initiatives': 'quality-center', 'department-qc-cases': 'department-qc',
    'quality-rating-assessments': 'quality-rating', 'credential-grants': 'credentials' })) records[key] = records[parent];
  registerDomains();
}

function registerDomains() {
  const definitions = {
    matches: ['患者匹配', 'patient-match-candidates patient-merge-cases'], appointments: ['预约与队列', 'appointments waiting-queue'],
    followup: ['随访字段', 'outpatient-followups'], identity: ['身份核验', 'emergency-identity-verifications'],
    documentRules: ['文书规则', 'inpatient/document-rules documents/{document_id}/quality-checks'],
    documents: ['文书版本', 'documents/{document_id}/versions documents/{document_id}/corrections'],
    sourceRefs: ['来源引用', 'documents/{document_id}/source-references'], signatures: ['签署与验证', 'documents/{document_id}/signatures documents/{document_id}/signature-verifications'],
    diff: ['差异查询', 'documents/{document_id}/diff'], dispense: ['发药流程', 'pharmacy-dispensings'],
    transfusionApi: ['输血流程', 'blood-transfusions'], deviceApi: ['设备接口', 'devices device-telemetry device-alerts'],
    assets: ['资产目录', 'medical-record-assets'], ocr: ['扫描与识别', 'medical-record-assets/ingestions medical-record-assets/{asset_id}/ocr-runs'],
    borrows: ['借阅与归还', 'medical-record-assets/{asset_id}/borrows medical-record-assets/{asset_id}/borrow medical-record-assets/{asset_id}/returns'],
    integrity: ['完整性核验', 'medical-record-assets/{asset_id}/integrity-events'], preservation: ['存储核验', 'medical-record-assets/{asset_id}/storage-verifications'],
    pathwayApi: ['路径知识', 'pathway-knowledge inpatient/pathways'], graph: ['图谱查询', 'knowledge-graph'],
    review: ['审核流程', 'pathway-review-queue pathway-versions'], versions: ['版本管理', 'pathway-versions'],
    tasks: ['任务操作', 'clinical-tasks'], team: ['团队队列', 'clinical-task-team-queues'], notifications: ['消息投递', 'clinical-task-notifications'],
    collaboration: ['委托协作', 'clinical-tasks/collaborators clinical-tasks/{task_id}/delegations'],
    qualityChecks: ['检查规则', 'data-quality-rules'], study: ['研究项目', 'research-projects research-dataset-requests'],
    interfaces: ['来源系统', 'source-systems'], mapping: ['字段映射', 'source-field-mappings'], messages: ['消息处理', 'integration-messages'],
    batches: ['迁移批次', 'historical-migration-batches historical-migration-checkpoints'], interfaceApi: ['接口定义', 'mock-interfaces'],
    capabilities: ['专科支持', 'capability-packs specialty-support'], session: ['会话管理', 'session'], org: ['组织结构', 'admin/organization-units'],
    users: ['人员管理', 'admin/workforce'], access: ['访问权限', 'admin/access-policies emergency-access-grants'],
    roles: ['角色分配', 'admin/workforce/role-assignments'], audit: ['审计查询', 'audit-events documents/{document_id}/audit-events'],
    dictionary: ['字典项目', 'dictionary-items'], templates: ['文书模板', 'admin/document-templates'],
    run: ['运行与候选', 'ai/runs ai/proposals'], reminders: ['临床提醒', 'clinical-reminders'], quality: ['质量管理', 'quality-governance'],
    budget: ['调用预算', 'agent-run-budgets agent-run-budget-consumptions'], modelApi: ['模型部署', 'model-deployments'],
    evaluate: ['评测定义', 'model-evaluations'],
  };
  for (const [key, values] of Object.entries(definitions)) domain(key, ...values);
  const relevant = { mental: /^F/, ophthalmology: /^H[0-5]/, ent: /^(H[6-9]|J3)/, dental: /^K0/, dermatology: /^L/ };
  const { births, children, fertility, trials } = data.specialty;
  const natality = 'CDC/NCHS · OpenIntro births14 · 2014';
  add('births', '妊娠与分娩', natality, ['源表序号', '产妇年龄', '孕周', '孕期就诊次数', '增重（磅）', '出生体重（磅）', '早产分类', '出生体重分类'], births, '公开样本');
  add('newborns', '新生儿出生记录', natality, ['源表序号', '出生体重（磅）', '出生体重分类', '孕周', '早产分类'],
    births.map(r => [r[0], r[5], r[7], r[2], r[6]]), '公开样本');
  add('children', '儿童体格测量', 'CDC/NCHS · NHANES 2017–2018 · DEMO_J + BMX_J',
    ['调查编号', '筛查年龄（岁）', '身高（cm）', '体重（kg）', 'BMI（kg/m²）'], children, '公开样本');
  add('fertility', '生殖健康研究', 'Gil & Girela · UCI Fertility · 2012',
    ['源表序号', '季节编码', '年龄归一化值', '久坐时长归一化值', '原始分类'], fertility, '公开样本');
  add('trials', '针灸研究登记', 'ClinicalTrials.gov · Acupuncture', ['登记编号', '研究标题', '研究类型', '完成日期', '状态'], trials, '研究登记');
  const specialtySources = { obgyn: 'births', neonatal: 'newborns', pediatrics: 'children', reproductive: 'fertility', tcm: 'trials' };
  const codes = [];
  for (const key of specialties) {
    const prefix = ({ obgyn: 'obstetric', reproductive: 'art', mental: 'mental-health', pediatrics: 'pediatric' })[key] ?? key;
    const routes = data.api.filter(([path]) => path.startsWith('/' + prefix + '-') || path.startsWith('/' + key + '-'));
    const matches = relevant[key] ? sheet('diagnoses').rows.filter(row => row[5] === '10' && relevant[key].test(row[4])) : [];
    if (matches.length) add(key + 'Dx', '相关住院诊断', sheet('diagnoses').source, sheet('diagnoses').columns, matches, '脱敏记录');
    const primary = sheet(matches.length ? key + 'Dx' : specialtySources[key]);
    codes.push([prefix, primary.title, primary.rows.length, routes.length]);
    for (const [layer, pattern] of Object.entries({ workbench: /./, record: /-records/, care: /care|screen|wristband|crisis|airway|growth|preop|examination/,
      treatment: /treatment|delivery|cycle|embryo|prescription|preop|screen|growth|airway/, followup: /followup|outcome/,
      qc: /-qc-/, evidence: /evidence|exam|screen|cycle/ })) {
      const id = key + '-' + layer;
      const rows = routes.filter(([path]) => pattern.test(path));
      const keys = [];
      if (rows.length) {
        add(id, '专科接口定义', 'contracts/openapi.json', ['资源路径', '方法', '操作名称', '请求类型', '必填字段'], rows);
        keys.push(id);
      }
      keys.push(key);
      keys.unshift(primary.key);
      records[id] = keys;
    }
  }
  add('specialties', '专科资料目录', '公开研究资料 · OpenAPI', ['模块', '内容', '资料条数', '接口操作数'], codes, '项目目录');
}
register();

export function sources(id, view) {
  if (id === 'clinical-tasks') {
    if (['team', 'notifications', 'collaboration'].includes(view)) return [sheet(view), sheet('tasks')];
    if (view === 'pathway') return [sheet('paths'), sheet('pathwayApi')];
    if (view === 'rules') return [sheet('studio-rule-center'), sheet('tasks')];
  }
  if (id === 'admin-parameters' && view === 'initialization') return [sheet('capabilities'), sheet('studios')];
  if (!records[id]) throw new Error('缺少页面数据 ' + id);
  return records[id].map(sheet);
}

export function scoped(s, { subject, visit, stay } = selection.value) {
  if (!subject || s.kind !== '脱敏记录') return s.rows;
  const ed = s.source.startsWith('ed/');
  const pos = s.columns.indexOf(ed ? 'stay_id' : 'hadm_id');
  const selected = ed ? stay : visit;
  if (ed && !selected && visit) {
    const stays = new Set(sheet('ed').rows.filter(r => r[6] === visit).map(r => r[1]));
    return s.rows.filter(r => r[0] === subject && stays.has(r[pos]));
  }
  if (!ed && pos >= 0 && !selected && stay) return [];
  return s.rows.filter(r => r[0] === subject && (!selected || pos < 0 || selected === r[pos]));
}
export function caseFor(s, row) {
  const subject = row[0];
  if (s.key === 'timeline' && row[1]) {
    const source = sheet(['入院', '出院'].includes(row[3]) ? 'visits' : 'ed');
    return caseFor(source, source.rows.find(r => r[0] === subject && r[1] === row[1]));
  }
  const stay = s.source.startsWith('ed/') ? row[s.columns.indexOf('stay_id')] : '';
  const visit = stay ? sheet('ed').rows.find(r => r[1] === stay && r[0] === subject)[6] :
    (s.columns.includes('hadm_id') ? row[s.columns.indexOf('hadm_id')] : '');
  return { subject, visit, stay };
}
export function choose(s, row) {
  if (s.key === 'paths') pathCode.value = row[0];
  if (s.kind !== '脱敏记录') return;
  const { subject, visit, stay } = caseFor(s, row);
  select(subject, visit, stay);
}
export const context = computed(() => describeCase(selection.value));
export const metrics = computed(() => ({
  outpatient: [['患者人数', new Set(sheet('omr').rows.map(r => r[0])).size], ['测量记录', sheet('omr').rows.length], ['测量项目', new Set(sheet('omr').rows.map(r => r[2])).size]],
  emergency: [['急诊就诊', sheet('ed').rows.length], ['分诊记录', sheet('triage').rows.length], ['生命体征', sheet('vitalsign').rows.length]],
  inpatient: [['住院记录', sheet('visits').rows.length], ['病区流转', sheet('transfers').rows.length], ['ICU 记录', sheet('icustays').rows.length]],
}));
export const license = data?.license;
