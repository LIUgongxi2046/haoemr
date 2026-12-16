<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useIsFetching } from '@tanstack/vue-query';
import App from '@web/vue/App.vue';
import { catalog, groups, flows, guardNames, roleNames, stateNames, taskViews } from './catalog';
import Records from './Records.vue';

const router = useRouter();
const connected = location.protocol !== 'file:';
const pending = useIsFetching();
const route = useRoute();
const entries = catalog(router);
const current = computed(() => entries.get(route.name));
const groupName = computed(() => route.name === 'clinical-tasks' && ['rules', 'pathway'].includes(route.query.view) ?
  groups.CONFIG : groups[current.value?.group]);
const references = computed(() => current.value?.spec?.requirement_refs.filter(ref => !ref.startsWith('Prototype SPEC')) ?? []);
const directory = ref();
const tab = ref('pages');
const search = ref('');
const input = ref();
const group = ref('');
const matches = computed(() => [...entries.values()].filter(item => {
  const target = [item.id, item.title, item.view, item.spec?.title, item.spec?.screen_id, ...item.spec?.requirement_refs ?? [], ...item.review.flatMap(r => [r.fr, r.ac])];
  return (!group.value || group.value === item.group) && target.join(' ').toLowerCase().includes(search.value.trim().toLowerCase());
}));
const details = computed(() => router.getRoutes().filter(r => r.name !== 'safe-not-found' && !r.aliasOf && r.name && !entries.has(r.name)));
const parent = item => entries.get(item.meta.contractId === 'mock-interface-workbench' ? 'mock-interfaces' : item.meta.contractId);
const source = computed(() => current.value ?? parent(route) ?? entries.get('clinical'));
const minimized = ref(false);
async function open(page) {
  tab.value = page;
  if (!directory.value.open) directory.value.showModal();
  await nextTick();
  if (page === 'pages') input.value.focus();
}
function navigate(path) {
  directory.value.close();
  router.push(path);
}
watch(() => route.fullPath, () => {
  document.title = (current.value?.title ?? '页面目录') + ' · HaoEMR 交互原型';
  document.getElementById('root').dataset.screenId = current.value?.spec?.screen_id ?? String(route.name);
  directory.value?.close();
}, { immediate: true });
</script>

<template>
  <App v-if="connected" />
  <main v-else class="pt-library">
    <h1>{{ source.title }} · 离线资料</h1>
    <p>业务页面和 EVA 历史需要本机服务。可双击 prototype 目录中的「启动原型.command」。</p>
    <a class="btn primary" :href="'http://127.0.0.1:4173/#' + route.fullPath">打开当前业务页面</a>
    <a class="btn" href="http://127.0.0.1:4173/#/ai-assistant">打开 EVA 工作台</a>
    <Records :key="route.fullPath" :id="source.id" />
  </main>
  <nav class="pt-dock" aria-label="原型评审" :data-route="route.name" :data-pending="pending">
    <button @click="minimized = !minimized">{{ minimized ? '原型评审' : '收起' }}</button>
    <template v-if="!minimized">
    <span>{{ connected ? '演示库 · 合成病例' : '离线资料' }}</span>
    <button @click="navigate('/ai-assistant')">EVA</button>
    <button @click="open('pages')">页面目录</button>
    <button v-if="connected" @click="open('data')">关联资料</button>
    <button @click="open('flows')">业务流程</button>
    <button v-if="current" @click="open('spec')">设计说明</button>
    </template>
  </nav>
  <dialog ref="directory" class="pt-directory" aria-label="原型评审面板">
    <header><strong>HaoEMR · 原型评审</strong><button class="btn" @click="directory.close()">关闭</button></header>
    <nav>
      <button v-for="(name, id) in { pages: '页面目录', flows: '业务流程', spec: '设计说明', details: '详情路径', data: '关联资料' }"
        :key="id" :aria-pressed="tab === id" :disabled="id === 'spec' && !current" @click="open(id)">{{ name }}</button>
    </nav>
    <div class="pt-body" :key="tab">
      <template v-if="tab === 'data' && connected">
        <h2>{{ source.title }} · 关联资料</h2>
        <p>公开脱敏病例使用化名。资料筛选独立于系统患者，不会改变 EVA 当前就诊。项目配置与公开资料按来源分别展示。</p>
        <Records :id="source.id" />
      </template>
      <p v-if="tab === 'data' && !connected">关闭评审面板即可浏览当前页面的资料。</p>
      <template v-if="tab === 'pages'">
        <div class="pt-filter">
          <input ref="input" v-model="search" type="search" aria-label="搜索页面" placeholder="页面名称、路由、需求编号" @keydown.enter="matches.length === 1 && navigate(matches[0].path)" />
          <select v-model="group" aria-label="选择业务域"><option value="">全部业务域</option><option v-for="(label, key) in groups" :key="key" :value="key">{{ label }}</option></select>
        </div>
        <p role="status">{{ matches.length }} / {{ entries.size }} 个页面 · {{ connected ? '当前使用本机业务服务，提交会写入系统。' : '离线浏览不连接医疗系统，请勿输入患者资料或密钥。' }}</p>
        <button v-if="!matches.length" class="btn" @click="search = ''; group = ''">清空筛选条件</button>
        <div class="pt-pages">
          <button v-for="item in matches" :key="item.id" :data-page="item.id" :data-path="item.path" :aria-current="item === current ? 'page' : undefined" @click="navigate(item.path)">
            <strong>{{ item.title }}</strong><small>{{ groups[item.group] }} · {{ item.id }}</small>
          </button>
        </div>
      </template>
      <template v-if="tab === 'flows'">
        <p>按业务场景浏览相关页面。各项操作仍受岗位、患者、就诊和业务状态限制。</p>
        <section v-for="[name, ...ids] in flows" :key="name" class="pt-flow">
          <h3>{{ name }}</h3><button v-for="id in ids" :key="id" class="btn" :aria-current="id === current?.id ? 'page' : undefined" @click="navigate(entries.get(id).path)">{{ entries.get(id).title }}</button>
        </section>
        <section class="pt-flow"><h3>任务与规则</h3><button v-for="(label, view) in taskViews" :key="view" class="btn" @click="navigate('/clinical-tasks?view=' + view)">{{ label }}</button></section>
      </template>
      <template v-if="tab === 'spec' && current">
        <h2>{{ current.title }}</h2>
        <dl class="pt-spec">
          <dt>当前入口</dt><dd>{{ groupName }} · #{{ current.path }}{{ route.query.view ? '?view=' + route.query.view : '' }}</dd>
          <dt>页面来源</dt><dd>{{ current.view ?? 'PlannedRoutePage' }}.vue</dd>
          <dt>使用角色</dt><dd>{{ current.id === 'login-context' ? '登录前' : current.spec?.roles.map(r => roleNames[r] ?? r).join('、') ?? '按入口岗位授权' }}</dd>
          <dt>访问条件</dt><dd>{{ current.guards.map(g => guardNames[g] ?? g).join('、') || '公开登录入口' }}</dd>
          <dt>需求与验收</dt><dd>{{ references.join(' · ') || '未单独关联需求编号' }}</dd>
          <template v-for="row in current.review" :key="row.fr"><dt>部分关联</dt><dd>{{ row.fr }} · {{ row.ac }}　{{ row.scope }}</dd></template>
          <dt>设计状态</dt><dd>{{ current.spec?.states.map(s => stateNames[s] ?? s).join(' · ') ?? '随上级业务记录和访问权限变化' }}</dd>
          <dt>交互边界</dt><dd>{{ connected ? '当前使用项目的登录、授权与业务服务，操作写入独立演示库。' : '离线可查阅收录资料。业务页面需要启动本机服务。' }}</dd>
          <dt>关联详情</dt><dd><code v-for="item in current.details" :key="item.name">{{ item.path }}</code>{{ current.details.length ? '' : '无独立参数路径' }}</dd>
        </dl>
        <button class="btn" @click="navigate('/clinical')">返回临床业务门户</button>
      </template>
      <template v-if="tab === 'details'">
        <p>{{ details.length }} 条详情路径需要业务标识。进入所属页面后，选择具体记录查看详情。</p>
        <section v-for="item in details" :key="item.name" class="pt-flow">
          <button class="btn" :data-reference="item.name" @click="navigate(parent(item).path)">{{ parent(item).title }}</button>
          <code>{{ item.path }}</code><small>{{ item.meta.guards.map(g => guardNames[g] ?? g).join(' · ') }}</small>
        </section>
      </template>
    </div>
  </dialog>
</template>
