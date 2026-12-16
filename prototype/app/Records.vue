<script setup>
import { computed, ref, watch, watchEffect, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { admission, caseFor, choose, context, displayName, emergencyStay, labels, license, patient, previewCase, scoped, select, sources } from './records';

const props = defineProps({ id: String, detail: String });
const route = useRoute();
const tables = computed(() => sources(props.id, route.query.view));
const active = ref(0);
const table = computed(() => tables.value[active.value]);
const registry = props.id === 'patient-registry';
const search = ref(registry && typeof route.query.q === 'string' ? route.query.q : '');
const page = ref(0);
const selected = ref(null);
const dialog = ref();
const size = props.id === 'clinical' ? 3 : 5;
const clinical = computed(() => table.value.kind === '脱敏记录');
const stats = computed(() => ['编码参考', '样本统计'].includes(table.value.kind));
const columns = computed(() => table.value.columns.map(key => key === 'subject_id' ? '姓名（化名） / 编号' : labels[key] ?? key));
const rows = computed(() => {
  const needle = search.value.trim().toLowerCase();
  const list = registry && needle ? table.value.rows : scoped(table.value);
  return needle ? list.filter(row => (clinical.value && displayName(row[0]).includes(needle)) ||
    row.join(' ').toLowerCase().includes(needle)) : list;
});
const shown = computed(() => rows.value.slice(page.value * size, (page.value + 1) * size));
watchEffect(() => {
  previewCase.value = clinical.value && shown.value.length ? caseFor(table.value, shown.value[0]) : null;
});
onBeforeUnmount(() => { previewCase.value = null; });
const count = computed(() => Math.ceil(rows.value.length / size));
const note = computed(() => {
  if (props.detail) return '下列为所属模块的来源资料。查看指定对象需要联机授权。';
  if (['births', 'newborns'].includes(table.value.key)) return '美国出生登记抽样 · DOI 10.3886/ICPSR36461.v1 · 保留原始分类，NA 表示缺失。';
  if (table.value.key === 'children') return '美国公开调查 · 选取 2 至 17 岁且体格测量完整的样本，未加权。';
  if (table.value.key === 'fertility') return 'CC BY 4.0 · DOI 10.24432/C5Z01Z · 选取原始编码字段，N 表示 normal，O 表示 altered。';
  if (table.value.key === 'trials') return '美国国家医学图书馆公开登记信息，仅供查阅研究项目。';
  if (stats.value) return '统计与编码供研究参考，不代表院内业务量。';
  if (!clinical.value) return '项目内置资料，未接入机构业务流水。';
  if (table.value.key.endsWith('Dx')) return '按 ICD-10 编码筛选相关住院诊断，未确认专科接诊或处置。';
  if (table.value.key === 'omr') return '按患者汇集测量值，来源未提供门诊就诊编号。';
  if (table.value.key === 'Radiology') return '仅含影像医嘱，未收录影像文件及报告正文。';
  return '历史资料用于原型浏览，未接入本院业务。';
});
function inspect(row) {
  selected.value = row;
  dialog.value.showModal();
}
function focus(row) {
  choose(table.value, row);
  search.value = '';
  dialog.value.close();
}
watch([search, context, active], () => { page.value = 0; });
watch(active, () => { search.value = ''; });
</script>

<template>
  <section class="card pt-panel pt-data" :data-records="id" :data-kind="table.kind" :data-source="table.source"
    :data-count="rows.length" :data-has-cases="tables.some(s => s.kind === '脱敏记录')" :data-detail="detail">
    <div class="pt-data-bar">
      <div><strong>{{ table.title }}</strong><span class="pt-data-kind">{{ table.kind }}</span>
        <small>{{ rows.length }} 条 · {{ table.source }}</small></div>
      <input v-model="search" type="search" aria-label="搜索收录数据" :placeholder="clinical ? '搜索姓名、编号或内容' : '搜索编号、名称或内容'" />
    </div>
    <nav v-if="tables.length > 1" class="pt-tabs" aria-label="数据分类">
      <button v-for="(s, i) in tables" :key="s.key" class="btn" :aria-pressed="active === i" @click="active = i">{{ s.title }}</button>
    </nav>
    <div v-if="clinical && patient" class="pt-data-context">
      <b>{{ context }}</b>
      <span>{{ registry && search.trim() ? '正在搜索全部患者' : table.source.startsWith('ed/') ? '急诊范围' : table.columns.includes('hadm_id') ? '住院范围' : '患者全部历史' }}</span>
      <button v-if="admission || emergencyStay" class="btn" @click="select(patient)">该患者全部就诊</button>
      <button class="btn" @click="select()">全部患者</button>
    </div>
    <p v-if="['公开样本','研究登记'].includes(table.kind)">独立公开来源 · 未关联当前患者或本院专科业务。</p>
    <div v-if="shown.length" class="pt-table">
      <table class="table">
        <thead><tr><th v-for="name in columns.slice(0, 7)" :key="name">{{ name }}</th><th>查看</th></tr></thead>
        <tbody><tr v-for="(row, i) in shown" :key="i">
          <td v-for="(cell, j) in row.slice(0, 7)" :key="j">
            <template v-if="clinical && j === 0"><button class="pt-patient-name" @click="inspect(row)">{{ displayName(cell) }}</button><small class="pt-patient-id">{{ cell }}</small></template>
            <template v-else>{{ cell === '' ? '—' : cell }}</template>
          </td>
          <td><button class="btn" @click="inspect(row)">明细</button>
            <button v-if="clinical" class="btn" @click="focus(row)">选中</button></td>
        </tr></tbody>
      </table>
    </div>
    <p v-else role="status">当前条件下没有收录记录。<button class="btn" @click="search = ''; select()">清空筛选</button></p>
    <div class="pt-data-bar">
      <small>{{ clinical || stats ? 'MIMIC-IV 2.2 · 日期已按患者平移 · ' : '' }}{{ note }}
        {{ table.limit ? '每次住院按源表顺序最多选取 ' + table.limit + ' 条。' : '' }}</small>
      <div v-if="count > 1"><button class="btn" :disabled="!page" @click="page--">上一页</button>
        <small>{{ page + 1 }} / {{ count }}</small><button class="btn" :disabled="page + 1 >= count" @click="page++">下一页</button></div>
    </div>
    <details v-if="clinical || stats" class="pt-attribution">
      <summary>数据出处与许可</summary>
      <p>美国 BIDMC 历史脱敏数据。不同患者的日期不可直接比较。基准年龄对应基准年，空白值显示为「—」。记录按原始编号关联，未补写病历。仅供研究与原型评审。</p>
      <p>Johnson et al. · PhysioNet · MIMIC-IV Clinical Database Demo 2.2 (10.13026/dp1f-ex47) · MIMIC-IV-ED Demo 2.2 (10.13026/jzz5-vs76) · MIMIC-IV (10.13026/s6n6-xd98) · MIMIC-IV-ED (10.13026/5ntk-km72) · Pollard et al. (10.1038/s44360-026-00096-z)</p>
      <details><summary>数据子集适用 ODbL 1.0</summary><pre>{{ license }}</pre></details>
    </details>
    <dialog ref="dialog" class="pt-directory" aria-label="来源明细">
      <header><strong>{{ table.title }} · {{ table.source }}</strong><button class="btn" @click="dialog.close()">关闭明细</button></header>
      <div v-if="selected" class="pt-body">
        <dl class="pt-spec"><template v-if="clinical"><dt>患者姓名</dt><dd>{{ displayName(selected[0]) }}（演示化名）</dd></template>
          <template v-for="(name, i) in columns" :key="name"><dt>{{ clinical && i === 0 ? '患者编号' : name }}<small v-if="labels[table.columns[i]]"> {{ table.columns[i] }}</small></dt>
          <dd>{{ selected[i] === '' ? '未提供' : selected[i] }}</dd></template></dl>
        <button v-if="clinical" class="btn primary" @click="focus(selected)">选中患者并查看关联资料</button>
      </div>
    </dialog>
  </section>
</template>
