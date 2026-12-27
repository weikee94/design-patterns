// 正常模式内容（React、Vue、性能、渲染），字段含义见 pro-patterns.js
PP.deep = PP.deep || {};

Object.assign(PP.deep, {
  container: {
    intent: '把数据获取与界面呈现分开，让展示组件只依赖 props。',
    pain: '一个组件既请求接口又处理样式，换数据源或做视觉稿都要动同一个文件。',
    bad: "function Listings() {\n  const [data, setData] = useState([]);\n  useEffect(() => { fetch('/api/listings').then(r => r.json()).then(setData); }, []);\n  return <ul className=\"grid\">{data.map(d => <li key={d.id}>{d.title}</li>)}</ul>;\n}",
    roles: [['容器', '取数、状态'], ['props', '两者的契约'], ['展示组件', '只负责渲染']],
    pros: '展示组件可复用、易测试、易做组件文档。',
    cons: '文件和传参变多；Hook 出现后很多场景不必再分容器组件。',
    vs: [['hooks', '自定义 Hook 能分离逻辑而不增加组件层级。'], ['hoc', 'HOC 也能注入数据，但来源更隐蔽。']],
    ask: '有了 Hook，这个模式过时了吗？',
    answer: '分离关注点没过时，只是实现从“容器组件”变成“自定义 Hook”。React Server Components 里服务端取数、客户端展示又是同一思路。'
  },
  hoc: {
    intent: '接收一个组件，返回增强后的新组件，用于复用横切逻辑。',
    pain: '很多页面都要写同样的登录判断、加载状态和埋点。',
    bad: "function Profile() {\n  if (!useUser()) return <Login />;\n  return <p>资料</p>;\n}\nfunction Orders() {\n  if (!useUser()) return <Login />;\n  return <p>订单</p>;\n}",
    roles: [['原组件', '只关心业务界面'], ['HOC', '包装并注入 props'], ['新组件', '对外使用']],
    pros: '一次编写，多处套用，原组件不改。',
    cons: '嵌套深、props 来源不清、可能重名覆盖，类型标注麻烦。',
    vs: [['decorator', '同一思想在组件上的应用。'], ['hooks', 'Hook 显式返回值，通常是更好的选择。']],
    ask: '为什么不能在另一个组件的 render 里调用 HOC？',
    answer: '每次渲染都生成一个新的组件类型，React 会卸载旧子树再挂载新子树，状态丢失。应在模块顶层调用。'
  },
  'render-props': {
    intent: '组件通过函数类型的 prop 把状态交给调用方决定如何渲染。',
    pain: '交互逻辑相同但外观不同，只能复制组件或堆叠大量样式开关。',
    bad: "<Toggle\n  showIcon\n  iconPosition=\"left\"\n  variant=\"compact\"\n  showLabel={false}\n/>  // 每个新外观再加一个开关",
    roles: [['逻辑组件', '持有状态'], ['渲染函数', '调用方提供'], ['参数', '组件暴露的状态和方法']],
    pros: '渲染完全开放，数据来源清楚。',
    cons: '嵌套回调可读性差；内联函数会让 memo 失效。',
    vs: [['hooks', '多数场景 Hook 更简洁。'], ['compound', '复合组件用结构组合，render props 用函数组合。']],
    ask: '现在什么场景仍适合 render props？',
    answer: '需要组件控制 DOM 结构或时机、同时让调用方决定内容时，例如虚拟列表的行渲染、无样式组件库。'
  },
  hooks: {
    intent: '把有状态逻辑提取成函数，在组件间复用而不改变组件层级。',
    pain: '同样的请求、订阅、定时器代码复制在多个组件里，清理逻辑还常写漏。',
    bad: "// 三个组件里各有一份\nconst [w, setW] = useState(innerWidth);\nuseEffect(() => {\n  const on = () => setW(innerWidth);\n  addEventListener('resize', on);\n  return () => removeEventListener('resize', on);\n}, []);",
    roles: [['自定义 Hook', '封装状态与副作用'], ['组件', '使用返回值'], ['每次调用', '状态彼此独立']],
    pros: '逻辑可组合、可测试，返回值来源清晰。',
    cons: '受调用规则限制；依赖数组写错会产生过期闭包。',
    vs: [['hoc', 'Hook 不增加组件层级。'], ['provider', 'Hook 复用逻辑，不共享状态；要共享得配合 Context 或外部 store。']],
    ask: '两个组件调用同一个自定义 Hook，会共享状态吗？',
    answer: '不会。每次调用都有独立的 state，复用的是逻辑。'
  },
  provider: {
    intent: '在组件树上层提供值，后代按需读取，避免逐层透传。',
    pain: '中间层组件被迫接收并转交自己不用的 props。',
    bad: "<App user={user}>\n  <Layout user={user}>\n    <Header user={user}>\n      <Avatar user={user} />",
    roles: [['Provider', '持有并提供值'], ['中间层', '无需知情'], ['消费者', 'useContext 读取']],
    pros: '去掉透传，依赖在使用处声明。',
    cons: '值一变所有消费者重新渲染；组件对外部上下文产生隐式依赖。',
    vs: [['singleton', 'Context 的值可按子树替换，便于测试和服务端渲染；单例不能。'], ['observer', 'Context 更新本质是订阅通知。']],
    ask: '怎样减少 Context 引起的重复渲染？',
    answer: '按变化频率拆成多个 Context，memo 传入的 value；高频数据改用支持选择器订阅的外部 store。'
  },
  compound: {
    intent: '一组组件通过共享的隐式状态协作，对外用声明式结构组合。',
    pain: '一个组件靠几十个 props 控制各部分，越加越难用。',
    bad: "<Dropdown\n  items={items}\n  itemRender={renderItem}\n  headerText=\"搜索\"\n  showClear\n  clearPosition=\"right\"\n  footer={footer}\n/>",
    roles: [['根组件', '持有状态，提供 Context'], ['子组件', '读取 Context 各司其职'], ['使用者', '自由排布结构']],
    pros: '接口直观灵活，扩展靠加子组件。',
    cons: '子组件脱离根组件无法使用；实现比单组件复杂。',
    vs: [['provider', '复合组件内部就用 Provider。'], ['composite', '名字像但不同：复合组件是 React 协作写法，组合模式是树形结构统一接口。']],
    ask: '为什么不用 React.Children.map 传状态？',
    answer: '它只能处理直接子元素，中间包一层就失效，还要 cloneElement 注入。Context 不受层级限制。'
  },
  wrapper: {
    intent: '在第三方组件外建立自己的接口层。',
    pain: '几十个页面直接依赖某个库的组件和属性名，升级或换库成本极高。',
    bad: "<!-- 每个页面都这样写 -->\n<VendorModal :visible=\"open\" :mask-closable=\"false\" width=\"480px\" />",
    roles: [['业务页面', '只用自家组件'], ['封装组件', '固定默认值、收窄接口'], ['第三方组件', '可替换']],
    pros: '风格统一，替换库只改一处。',
    cons: '要维护封装层，库的新能力需要手动放开。',
    vs: [['adapter', '这就是组件层面的适配器。'], ['transparent', '透明封装尽量原样转发；适配型封装刻意收窄接口。']],
    ask: '封装时应该透传全部属性吗？',
    answer: '看目标。要保留换库自由就收窄接口；只是加默认样式可以透传。全部透传等于业务仍依赖原库。'
  },
  transparent: {
    intent: '包装组件把属性和事件原样交给内部目标元素，使用起来像原生元素。',
    pain: '封装输入框后，placeholder、type、事件监听都落在外层容器上，不生效。',
    bad: "<template>\n  <label class=\"field\">\n    <input />  <!-- 外部传的 placeholder 到了 label 上 -->\n  </label>\n</template>",
    roles: [['父组件', '像用原生元素一样传参'], ['包装层', '关闭自动继承'], ['目标元素', '接收 $attrs']],
    pros: '不用逐个声明属性，原生能力保留。',
    cons: '接口不显式，类型提示和文档要额外补。',
    vs: [['wrapper', '透明组件扩大接口，适配型封装收窄接口。'], ['proxy', '思路类似：对外表现得和目标一致。']],
    ask: 'Vue 3 里 $listeners 去哪了？',
    answer: '并入 $attrs，事件监听是 onXxx 形式的属性，v-bind="$attrs" 一次传完。'
  },
  bundling: {
    intent: '把模块依赖图转换成浏览器能高效加载的产物，并删掉没用到的代码。',
    pain: '源码模块太多请求太碎，整库引入让产物膨胀。',
    bad: "import _ from 'lodash';        // 整个库进包\n_.debounce(save, 300);",
    roles: [['打包器', '解析依赖图'], ['编译器', '语法转换'], ['摇树', '删除未引用导出'], ['压缩器', '缩小体积']],
    pros: '请求少、体积小、兼容性好。',
    cons: '配置复杂；副作用声明错误会误删代码。',
    vs: [['route-split', '打包是合并，分包是有意拆开。']],
    ask: '为什么 CommonJS 模块很难摇树？',
    answer: 'require 是运行时调用，导出可动态改写，打包器无法静态确定哪些没用到；ES Module 的结构是静态的。'
  },
  'static-import': {
    intent: '在模块顶层声明依赖，构建时打进同一依赖链。',
    pain: '首屏必需的代码如果延后加载，会出现闪烁和请求瀑布。',
    bad: "const Header = React.lazy(() => import('./Header'));\n// 首屏一定要显示的东西被懒加载，多一次往返还会闪",
    roles: [['入口', '起点'], ['import 声明', '静态依赖边'], ['首屏包', '全部一起下载']],
    pros: '简单、可静态分析、用时即有。',
    cons: '全部计入首屏体积。',
    vs: [['dynamic-import', '静态是构建期确定，动态是运行时按需。']],
    ask: 'import 语句写在文件中间会延迟加载吗？',
    answer: '不会。静态 import 会被提升，并在模块执行前解析。要延迟必须用 import() 表达式。'
  },
  'dynamic-import': {
    intent: '用 import() 在运行时按需加载模块，打包器据此拆出独立 chunk。',
    pain: '很少用到的重组件拖慢了所有人的首屏。',
    bad: "import EmojiPicker from './EmojiPicker';  // 300KB\n// 大多数人从不点开表情",
    roles: [['触发点', '交互或条件'], ['import()', '返回 Promise'], ['Suspense', '加载中占位']],
    pros: '首屏更小。',
    cons: '首次使用有等待；要处理加载失败。',
    vs: [['on-visibility', '可见时导入是以“进入视口”为触发点的动态导入。'], ['hints', 'prefetch 能提前抵消动态导入的等待。']],
    ask: '发布新版本后，动态导入突然报加载失败，常见原因？',
    answer: '旧页面引用的带哈希 chunk 已被删除。保留上一版静态资源，或捕获错误后提示刷新。'
  },
  'on-visibility': {
    intent: '组件进入或接近视口时才加载。',
    pain: '页面底部的重组件即使没人看到也照样下载执行。',
    bad: "import HeavyMap from './HeavyMap';\nreturn (<><Article /><HeavyMap /></>);",
    roles: [['占位元素', '保留高度'], ['IntersectionObserver', '判断可见'], ['动态导入', '真正加载']],
    pros: '节省流量和主线程时间。',
    cons: '滚动快时看到占位；占位尺寸不对会布局偏移。',
    vs: [['dynamic-import', '这是它的一种触发策略。'], ['observer', 'IntersectionObserver 正是观察者模式。']],
    ask: '怎样让用户几乎感觉不到加载？',
    answer: '给 rootMargin 提前触发，例如距离视口几百像素就开始加载，并用同尺寸骨架占位。'
  },
  'route-split': {
    intent: '按页面路由切分代码，访问哪页加载哪页。',
    pain: '单页应用把所有页面打成一个包，打开登录页也要下载报表页。',
    bad: "import Home from './Home';\nimport Report from './Report';\nimport Admin from './Admin';",
    roles: [['路由表', '页面与模块对应'], ['懒加载', '每页一个 chunk'], ['公共包', '共享依赖']],
    pros: '改动小、收益大，切分点天然清晰。',
    cons: '首次切页有加载；公共依赖划分不当会重复打包。',
    vs: [['dynamic-import', '路由分包是最常见的应用场景。']],
    ask: '如何避免切换路由时整页闪成加载状态？',
    answer: '把 Suspense 放在布局内部只包内容区，配合过渡更新，并对常去页面做预取。'
  },
  hints: {
    intent: '提前告诉浏览器资源的优先级和用途。',
    pain: '关键字体和大图发现得太晚，下一页要点了才开始下载。',
    bad: "/* CSS 里才引用字体：要等样式下载解析后才发现 */\n@font-face { font-family: X; src: url(/font.woff2); }",
    roles: [['preload', '当前页马上要'], ['prefetch', '之后可能要'], ['preconnect', '提前建连接']],
    pros: '不改业务逻辑就能改善体感速度。',
    cons: '滥用会抢占带宽，预取了没用就是浪费。',
    vs: [['dynamic-import', '动态导入推迟加载，prefetch 提前缓存，两者互补。']],
    ask: 'preload 字体为什么要加 crossorigin？',
    answer: '字体按匿名跨域模式请求。预加载不加该属性，缓存匹配不上，会下载两次。'
  },
  csr: {
    intent: '服务器返回空壳 HTML，界面由浏览器执行 JavaScript 生成。',
    pain: '交互密集的应用不需要每次切换都向服务器要整页。',
    bad: "// 内部系统也做服务端渲染：\n// 多一套服务器、水合问题，却没有 SEO 需求",
    roles: [['静态服务器', '发 HTML 和 JS'], ['浏览器', '渲染与路由'], ['API', '提供数据']],
    pros: '部署简单，切页流畅，服务器压力小。',
    cons: '首屏白屏，收录依赖爬虫执行脚本。',
    vs: [['ssr', 'CSR 在浏览器生成 HTML，SSR 在服务器生成。'], ['ssg', '静态渲染把生成提前到构建时。']],
    ask: 'CSR 应用首屏慢，先做什么？',
    answer: '先分析瓶颈：按路由分包、减小依赖、避免请求瀑布、加骨架屏，再考虑换渲染方式。'
  },
  ssg: {
    intent: '构建时生成 HTML，请求时直接返回文件。',
    pain: '内容很少变化，却每次请求都重新查询和渲染。',
    bad: "// 每个访问者都查一次数据库，结果完全相同\nexport async function getServerSideProps() {\n  return { props: { posts: await db.posts() } };\n}",
    roles: [['构建', '取数并生成页面'], ['CDN', '分发'], ['浏览器', '水合后可交互']],
    pros: '最快、最稳、最省钱。',
    cons: '内容更新要重新构建；页面很多时构建很慢。',
    vs: [['isr', 'ISR 在静态基础上支持按需更新。'], ['ssr', 'SSR 每次请求生成。']],
    ask: '静态页面里怎样放个性化内容？',
    answer: '静态输出公共部分，个性化区域在客户端请求后填充，并预留尺寸。'
  },
  isr: {
    intent: '静态页面过期后在后台重新生成，期间继续返回旧页面。',
    pain: '页面太多无法全量构建，又不想每次请求都渲染。',
    bad: "export async function getStaticPaths() {\n  const all = await db.allIds();   // 十万个\n  return { paths: all.map(toPath), fallback: false };\n}",
    roles: [['缓存页', '立即返回'], ['过期时间', '触发再生成'], ['后台任务', '生成新版本']],
    pros: '接近静态的速度，内容能自动更新。',
    cons: '用户可能看到旧数据；缓存行为依赖部署平台。',
    vs: [['ssg', 'ISR 可以更新单页而不重新构建整站。'], ['ssr', 'ISR 生成后缓存一段时间，SSR 每次请求都生成。']],
    ask: '过期后的第一个访问者看到什么？',
    answer: '看到旧页面，同时触发后台再生成；成功后之后的访问者才看到新页面。生成失败则继续用旧页面。'
  },
  ssr: {
    intent: '每次请求在服务器生成 HTML，浏览器再水合接上交互。',
    pain: '内容因人因时而异，又要求首屏可见和可收录。',
    bad: "// CSR 的商品页：爬虫和慢网用户先看到空白\n<div id=\"root\"></div>\n<script src=\"/app.js\"></script>",
    roles: [['服务器', '取数并渲染'], ['HTML', '先可见'], ['水合', '后可交互']],
    pros: '首屏内容快、利于收录、数据实时。',
    cons: 'TTFB 受数据查询拖累，服务器成本高，可能有水合不一致。',
    vs: [['streaming', '流式分块发送，不必等全部数据。'], ['ssg', '静态在构建时生成。']],
    ask: '什么原因会导致水合不一致？',
    answer: '服务端和客户端首次渲染结果不同：用了当前时间、随机数、window 或本地存储。把这类内容放到挂载后再渲染。'
  },
  streaming: {
    intent: '把 HTML 分块发送，先给外壳，慢数据就绪后再补。',
    pain: '一个慢接口让整页都等着，用户长时间白屏。',
    bad: "const [a, b, slow] = await Promise.all([getA(), getB(), getSlow()]);\nres.send(renderToString(<Page a={a} b={b} slow={slow} />));  // 全等最慢的",
    roles: [['外壳', '立刻发送'], ['Suspense 边界', '划分区块'], ['数据流', '就绪即发送']],
    pros: 'TTFB 和首次绘制更早，慢区块互不拖累。',
    cons: '状态码和响应头发出后不能再改；需要运行环境支持流。',
    vs: [['ssr', '这是 SSR 的增量版本。'], ['iterator', '消费端逐块处理，思路一致。']],
    ask: '流已经开始后某个区块出错，能返回 500 吗？',
    answer: '不能，状态码已发出。要靠错误边界显示局部降级内容，关键校验应放在开始发送外壳之前。'
  }
});
