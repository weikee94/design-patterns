(function () {
  // 前端课的玩具大多是“点一下看一步”
  function steps(list) {
    return {
      start: function () { return { i: 0 }; },
      acts: [
        ['走下一步', function (s) { if (s.i >= list.length) return '走完了，可以重来。'; return list[s.i++][1]; }],
        ['重来', function (s) { s.i = 0; return '从头开始。'; }]
      ],
      view: function (s) { return [['过程', list.map(function (x, n) { return (n < s.i ? (n === s.i - 1 ? '*' : '') : '~') + x[0]; })]]; }
    };
  }

  PP.add('react', [
  {
    id: 'container', pic: '🍽️', name: '容器 / 展示组件', en: 'Container / Presentational', level: 1, issue: 11,
    one: '厨师负责做菜，服务员负责摆盘端菜。',
    story: ['厨师在后面把菜做好。', '服务员把菜摆得漂漂亮亮。', '两个人各干各的。'],
    play: '两人一组：一个只找材料，一个只摆造型。',
    toy: steps([['👨‍🍳 容器：去拿数据', '容器只关心数据从哪来。'], ['📨 把数据传下去', '通过 props 传给展示组件。'], ['🧑‍💼 展示：画列表', '展示组件只管长什么样。']]),
    map: [['厨师', '容器组件（取数据）'], ['服务员', '展示组件（画界面）']],
    lang: 'jsx',
    code: "function ListingsContainer() {\n  const [data, setData] = React.useState(null);\n  React.useEffect(() => {\n    fetch('/api/listings').then(r => r.json()).then(setData);\n  }, []);\n  if (!data) return null;\n  return <Listings listings={data.listings} />;\n}\n\nfunction Listings({ listings }) {\n  return <ul>{listings.map(l => <li key={l.id}>{l.title}</li>)}</ul>;\n}",
    use: '同一个列表组件，换个容器就能接不同数据。',
    ai: '让 AI 改界面时只给它展示组件，数据逻辑不会被顺手改坏。',
    avoid: '现在用 Hook 就能分开逻辑，不必每个组件都拆两层。',
    say: '把取数逻辑和展示分开，展示组件只接收 props。',
    case: '一个组件既请求接口又写了一大堆样式，没法复用。'
  },
  {
    id: 'hoc', pic: '🧥', name: '高阶组件', en: 'HOC', level: 2, issue: 12,
    one: '穿上雨衣：你还是你，但不怕下雨了。',
    story: ['小明本来怕淋雨。', '套上雨衣，多了一个本领。', '雨衣谁都能穿。'],
    play: '一件披风轮流穿，穿上的人获得“会飞”台词。',
    toy: steps([['🙂 普通组件', '它只会画列表。'], ['🧥 套上 withLoader', '外面包一层。'], ['⏳ 自动显示加载中', '包出来的新组件多了加载能力。']]),
    map: [['雨衣', 'HOC 函数'], ['小明', '原组件'], ['穿好的小明', '返回的新组件']],
    lang: 'jsx',
    code: "function withLoader(Element, url) {\n  return function WithLoader(props) {\n    const [data, setData] = React.useState(null);\n    React.useEffect(() => {\n      fetch(url).then(r => r.json()).then(setData);\n    }, []);\n    if (!data) return <Spinner />;\n    return <Element {...props} data={data} />;\n  };\n}\n\nexport default withLoader(Listings, '/api/listings');",
    use: '权限校验、埋点、加载状态。',
    ai: '这就是装饰者模式的 React 版。认出母题，新名词就不难。',
    avoid: '多层 HOC 容易撞属性名，新代码优先用 Hook。',
    say: '这个 HOC 嵌套太深，请改写成自定义 Hook。',
    case: '很多页面都要先判断登录状态，才能显示内容。'
  },
  {
    id: 'render-props', pic: '🖼️', name: 'Render Props', en: 'Render Props', level: 2, issue: 13,
    one: '相框给你照片，挂哪里、怎么装饰由你决定。',
    story: ['机器算出了温度。', '它不决定怎么显示。', '你给它一个画法，它照着画。'],
    play: '老师报一个数字，每个孩子用自己的方式画出来。',
    toy: steps([['🌡️ 组件算出数值', '逻辑在组件里。'], ['✏️ 调用你给的画法', '把数值作为参数交给你。'], ['🖼️ 显示你画的样子', '同一份逻辑，多种外观。']]),
    map: [['算温度', '组件内部状态'], ['你的画法', '函数类型的 prop']],
    lang: 'jsx',
    code: "function Temperature({ children }) {\n  const [c, setC] = React.useState(0);\n  return (\n    <div>\n      <input type=\"number\" onChange={e => setC(Number(e.target.value))} />\n      {children({ kelvin: c + 273.15, fahrenheit: c * 9 / 5 + 32 })}\n    </div>\n  );\n}\n\n<Temperature>\n  {({ kelvin }) => <p>{kelvin} K</p>}\n</Temperature>",
    use: '表格列的自定义渲染、无样式组件库。',
    ai: '生成式界面：逻辑固定，显示方式按模型结果来挑。',
    avoid: '嵌套几层后缩进很深，多数情况 Hook 更简单。',
    say: '组件只管状态，用函数 children 让调用方决定渲染。',
    case: '同样的鼠标追踪逻辑，不同地方要画成不同样子。'
  },
  {
    id: 'hooks', pic: '🪝', name: 'Hook 模式', en: 'Hooks', level: 1, issue: 14,
    one: '把本领挂在钩子上，谁需要谁取下来用。',
    story: ['墙上挂着一个工具钩。', '钩上是“取数据”的本领。', '哪个组件要用，摘下来就行。'],
    play: '准备几张“技能卡”，孩子抽到哪张就能做哪件事。',
    toy: steps([['🪝 useListings', '本领写一次。'], ['🏠 首页拿来用', '一行代码。'], ['🔍 搜索页也拿来用', '逻辑复用，各自有各自的状态。']]),
    map: [['钩子上的本领', '自定义 Hook'], ['摘下来用', '在组件里调用']],
    lang: 'jsx',
    code: "function useListings() {\n  const [listings, setListings] = React.useState(null);\n  React.useEffect(() => {\n    fetch('/api/listings').then(r => r.json()).then(r => setListings(r.listings));\n  }, []);\n  return listings;\n}\n\nfunction Listings() {\n  const listings = useListings();\n  if (!listings) return null;\n  return <ul>{listings.map(l => <li key={l.id}>{l.title}</li>)}</ul>;\n}",
    use: 'useState、useDebounce、useQuery。',
    ai: 'useChat 这类 Hook 把流式对话的复杂状态收在一处。',
    avoid: 'Hook 不能放在 if 或循环里调用。',
    say: '把这段有状态逻辑抽成自定义 Hook，组件里只剩渲染。',
    case: '三个组件里复制了一样的 useState 加 useEffect。'
  },
  {
    id: 'provider', pic: '📻', name: 'Provider 模式', en: 'Provider', level: 2, issue: 15,
    one: '教室广播：不用一个传一个，坐在教室里就听得到。',
    story: ['老师想通知最后一排。', '一个个传话太慢。', '打开广播，全教室都能听。'],
    play: '先玩传话，再玩老师直接广播，比一比。',
    toy: steps([['📻 Provider 包住应用', '数据放进广播。'], ['🚪 中间层什么都不传', '中间组件不用当快递员。'], ['👂 深层组件直接收听', 'useContext 一行拿到。']]),
    map: [['广播站', 'Context.Provider'], ['收音机', 'useContext'], ['教室', 'Provider 包住的范围']],
    lang: 'jsx',
    code: "const ThemeContext = React.createContext('light');\n\nfunction App() {\n  return (\n    <ThemeContext.Provider value=\"dark\">\n      <Page />\n    </ThemeContext.Provider>\n  );\n}\n\nfunction DeepButton() {\n  const theme = React.useContext(ThemeContext);\n  return <button className={theme}>OK</button>;\n}",
    use: '主题、语言、登录用户。',
    ai: '把会话和模型设置放进 Provider，聊天界面各处直接读取。',
    avoid: '频繁变化的大对象放进去，会让很多组件一起重画。',
    say: '这个 prop 传了五层，请改用 Context，并拆分变化频率不同的值。',
    case: '用户信息要一层层传五层组件才能用到。'
  },
  {
    id: 'compound', pic: '🧱', name: '复合组件', en: 'Compound', level: 3, issue: 16,
    one: '一套积木：零件分开拿，拼在一起自然会配合。',
    story: ['盒子里有车身和轮子。', '它们是一套的。', '你决定怎么摆，拼上就能跑。'],
    play: '用积木拼小车，位置随意，但轮子和车身要同一套。',
    toy: steps([['🧱 FlyOut 外壳', '保存“开没开”。'], ['⌨️ FlyOut.Input', '点它就告诉外壳打开。'], ['📋 FlyOut.List', '自动知道该显示了。']]),
    map: [['一套积木', '父组件 + 子组件'], ['暗中配合', '共享 Context']],
    lang: 'jsx',
    code: "<FlyOut>\n  <FlyOut.Input placeholder=\"搜索\" />\n  <FlyOut.List>\n    <FlyOut.ListItem value=\"苹果\">苹果</FlyOut.ListItem>\n    <FlyOut.ListItem value=\"香蕉\">香蕉</FlyOut.ListItem>\n  </FlyOut.List>\n</FlyOut>",
    use: 'Select、Tabs、Menu 这类组件库。',
    ai: '积木式组件接口清楚，AI 拼页面时不容易传错一堆配置。',
    avoid: '只有固定一种布局时，一个组件加几个 props 就够。',
    say: '这个组件的 props 太多了，请改成复合组件写法。',
    case: '下拉框有三十个 props 控制每个部分，越来越难用。'
  }
  ]);

  PP.add('vue', [
  {
    id: 'wrapper', pic: '🎁', name: '第三方组件封装', en: 'Vendor Wrapper', level: 2, issue: 19,
    one: '给别人的玩具套个自己的盒子，按钮按你的习惯装。',
    story: ['朋友送你一个复杂的遥控车。', '你做个外壳，只留两个大按钮。', '以后换车芯，按钮还是那两个。'],
    play: '把复杂玩具的说明书缩成两张图卡。',
    toy: steps([['📦 第三方日期组件', '接口又多又特别。'], ['🎁 包成 MyDatePicker', '只露出项目需要的部分。'], ['🔁 换一个库', '只改这个包装文件。']]),
    map: [['别人的玩具', '第三方组件'], ['你的盒子', '自己的包装组件']],
    lang: 'vue',
    code: "<!-- MyDatePicker.vue -->\n<script setup>\nimport VendorPicker from 'some-date-lib'\nconst model = defineModel()\n</script>\n\n<template>\n  <VendorPicker v-model=\"model\" format=\"YYYY-MM-DD\" />\n</template>",
    use: '统一全站的日期、弹窗、表格组件。',
    ai: '告诉 AI “只准用我们的包装组件”，生成的页面风格就统一了。',
    avoid: '原样转发所有 props 的包装没有价值。',
    say: '为这个第三方组件做一层封装，只暴露我们需要的属性。',
    case: '五十个页面直接用了某个组件库的弹窗，现在要换库。'
  },
  {
    id: 'transparent', pic: '🪟', name: '透明组件', en: 'Transparent Component', level: 3, issue: 19,
    one: '透明玻璃罩：外面递的东西，能直接送到里面。',
    story: ['盒子里坐着一个输入框。', '你递给盒子一张纸条。', '盒子是透明的，纸条直接到输入框手里。'],
    play: '中间的人什么都不看，原样把信交给最后一个人。',
    toy: steps([['✉️ 父组件传 placeholder', '传给了包装组件。'], ['🪟 inheritAttrs: false', '外层不自己收下。'], ['⌨️ v-bind="$attrs"', '全部交给里面的 input。']]),
    map: [['玻璃罩', '包装组件'], ['纸条', 'attrs 和事件监听'], ['直接送达', 'v-bind="$attrs"']],
    lang: 'vue',
    code: "<script setup>\ndefineOptions({ inheritAttrs: false })\n</script>\n\n<template>\n  <label class=\"field\">\n    <input v-bind=\"$attrs\" />\n  </label>\n</template>",
    use: '表单控件封装。',
    ai: '让 AI 封装输入框时点名要求透传 attrs，它就不会漏掉事件。',
    avoid: '根元素就是目标元素时，默认行为已经够了。',
    say: '封装这个输入组件，要求属性和事件透传到内部 input。',
    case: '包了一层输入框后，placeholder 跑到了外层 div 上。'
  }
  ]);

  PP.add('speed', [
  {
    id: 'bundling', pic: '🧳', name: '打包与摇树', en: 'Bundling / Tree Shaking', level: 1, issue: 17,
    one: '收行李：叠小一点，不穿的衣服不带。',
    story: ['出门前把衣服装进一个箱子。', '卷起来，更省地方。', '冬天的外套用不上，拿出来。'],
    play: '给一堆物品和一个小盒子，只挑用得上的装。',
    toy: steps([['📄📄📄 很多源文件', '打包器顺着 import 找到它们。'], ['🔄 编译', '翻译成浏览器认识的写法。'], ['✂️ 摇树', '没人用的代码丢掉。'], ['🗜️ 压缩', '去掉空格，缩短名字。']]),
    map: [['箱子', 'bundle'], ['卷衣服', 'minify 压缩'], ['不带外套', 'tree shaking']],
    lang: 'js',
    code: "// input.js\nexport function validate(s) { return s.length > 10; }\nexport function format(s) { return s.toLowerCase(); }\n\n// index.js\nimport { validate } from './input';\nvalidate('hello');\n\n// 打包结果里不会有 format",
    use: 'Vite、webpack、Rollup、esbuild、SWC。',
    ai: 'AI 爱顺手装大依赖。你要会看打包体积。',
    avoid: '有副作用的模块不能随便摇掉。',
    say: '分析打包体积，指出哪些依赖最大、哪些可以按需引入。',
    case: '只用了工具库里一个函数，整个库却都进了包。'
  },
  {
    id: 'static-import', pic: '🎒', name: '静态导入', en: 'Static Import', level: 1, issue: 17,
    one: '出门前把所有东西一次装进书包。',
    story: ['你把课本全装上。', '书包很重，走得慢。', '但要用时马上就有。'],
    play: '背着全部课本走一圈，再只背一本走一圈。',
    toy: steps([['🎒 装 Card1', '进首屏包。'], ['🎒 装 Card2', '进首屏包。'], ['🎒 装很少用的弹窗', '也进首屏包，打开页面变慢。']]),
    map: [['书包', '首屏 bundle'], ['出门前装好', 'import ... from']],
    lang: 'js',
    code: "import Header from './Header';\nimport Card from './Card';\nimport Chart from './Chart';  // 即使暂时不用也会下载",
    use: '首屏一定要用的东西。',
    ai: '默认生成的代码全是静态导入，大组件要你提醒它拆。',
    avoid: '很少打开的大组件别放进首屏。',
    say: '哪些静态导入不是首屏必需的？请列出来。',
    case: '导航栏每个页面一打开就要显示，应该怎么引入？'
  },
  {
    id: 'dynamic-import', pic: '🛵', name: '动态导入', en: 'Dynamic Import', level: 2, issue: 17,
    one: '玩具先放在家里，想玩的时候再去拿。',
    story: ['你只带了必需品。', '想玩球时，才回去取。', '取的时候要等一小会儿。'],
    play: '积木放在另一张桌子，需要哪块才去拿哪块。',
    toy: steps([['🖥️ 页面先打开', '包小，很快。'], ['👆 用户点“表情包”', '这时才开始下载。'], ['⏳ 显示加载中', 'Suspense 的 fallback。'], ['😀 表情包出现', '下次打开就不用再下。']]),
    map: [['去拿', 'import()'], ['等待时看的', 'fallback']],
    lang: 'jsx',
    code: "const Picker = React.lazy(() => import('./EmojiPicker'));\n\nfunction Chat({ open }) {\n  return (\n    <React.Suspense fallback={<p>加载中…</p>}>\n      {open && <Picker />}\n    </React.Suspense>\n  );\n}",
    use: '弹窗、编辑器、图表库。',
    ai: 'Markdown 渲染、代码高亮这些大库，聊天页按需加载。',
    avoid: '首屏马上要看的内容别懒加载。',
    say: '把点击后才用到的组件改成动态导入，并给合适大小的占位。',
    case: '一个很大的富文本编辑器，只有点“编辑”才需要。'
  },
  {
    id: 'on-visibility', pic: '👀', name: '可见时导入', en: 'Import on Visibility', level: 2, issue: 17,
    one: '走到哪个展台，哪个展台才开灯。',
    story: ['博物馆有很多房间。', '没人的房间关着灯。', '你走到门口，灯才亮。'],
    play: '蒙住画，走到面前才掀开。',
    toy: steps([['🔝 只加载屏幕里的', '下面的先不管。'], ['👇 向下滚动', '快要看到了。'], ['👀 进入视口', '开始下载并显示。']]),
    map: [['走到门口', 'IntersectionObserver'], ['开灯', '动态 import']],
    lang: 'jsx',
    code: "const Listing = React.lazy(() => import('./Listing'));\n\nfunction ListingCard() {\n  const { ref, inView } = useInView({ triggerOnce: true });\n  return (\n    <div ref={ref} style={{ minHeight: 200 }}>\n      <React.Suspense fallback={null}>{inView && <Listing />}</React.Suspense>\n    </div>\n  );\n}",
    fix: '加了 triggerOnce，滚出屏幕后组件不会被卸载。',
    use: '长页面底部的评论区、地图、推荐列表。',
    ai: '长对话里的历史图表，滚到才渲染。',
    avoid: '占位没留高度会让页面跳动。',
    say: '页面下方的重组件改为进入视口时加载，并预留高度。',
    case: '页面最底下的地图很大，很多人根本滚不到那里。'
  },
  {
    id: 'route-split', pic: '🗺️', name: '按路由分包', en: 'Route Splitting', level: 2, issue: 17,
    one: '去动物园只带动物园的地图。',
    story: ['你要去三个地方。', '每个地方一本小地图。', '到哪儿拿哪本，不用背一大本。'],
    play: '三个房间三盒积木，进哪间开哪盒。',
    toy: steps([['🏠 打开首页', '只下载首页的代码。'], ['ℹ️ 点“关于”', '下载关于页。'], ['📞 点“联系”', '下载联系页。']]),
    map: [['每个地方的地图', '每个页面一个包'], ['换地方', '路由切换']],
    lang: 'jsx',
    code: "const Home = React.lazy(() => import('./Home'));\nconst About = React.lazy(() => import('./About'));\n\n<React.Suspense fallback={<p>加载中…</p>}>\n  <Routes>\n    <Route path=\"/\" element={<Home />} />\n    <Route path=\"/about\" element={<About />} />\n  </Routes>\n</React.Suspense>",
    use: 'Next.js 默认就按页面分包。',
    ai: '管理后台页面多，这是性价比最高的一刀。',
    avoid: '页面很小时，切太碎反而多次请求。',
    say: '按路由做代码分割，并说明首屏包减少了多少。',
    case: '后台有三十个页面，打开登录页却下载了全部。'
  },
  {
    id: 'hints', pic: '🔮', name: '浏览器提示', en: 'Preload / Prefetch', level: 3, issue: 17,
    one: '告诉妈妈：这个现在就要，那个等会儿可能要。',
    story: ['马上要穿的鞋，先放门口。', '明天的衣服，有空再准备。', '妈妈就知道先忙哪个。'],
    play: '把卡片分成“现在要”和“等会儿要”两堆。',
    toy: steps([['⚡ preload 字体', '当前页马上要，优先下载。'], ['🖥️ 页面显示', '关键资源没迟到。'], ['💤 prefetch 下一页', '浏览器空闲时再拿。'], ['👆 点下一页', '从缓存里直接用。']]),
    map: [['现在就要', 'preload'], ['可能会要', 'prefetch']],
    lang: 'html',
    code: "<link rel=\"preload\" href=\"/font.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"prefetch\" href=\"/about.bundle.js\">\n\n<script>\n  // webpack 写法\n  // import(/* webpackPrefetch: true */ './About')\n</script>",
    use: '首屏大图、字体、下一步页面。',
    ai: '能预测用户下一步时，提前取数据让回答更跟手。',
    avoid: '什么都 preload 等于什么都没优先。',
    say: '检查首屏关键资源，建议该 preload 和 prefetch 的项目。',
    case: '用户大概率会点“下一步”，想让下一页秒开。'
  }
  ]);

  PP.add('paint', [
  {
    id: 'csr', pic: '🧩', name: '客户端渲染', en: 'CSR', level: 1, issue: 18,
    one: '收到一盒积木和图纸，自己在家拼。',
    story: ['快递送来的是零件。', '你打开盒子自己拼。', '拼好之前桌上是空的。'],
    play: '发零件让孩子现场拼，记下多久能看到小车。',
    toy: steps([['📄 收到空网页', '到得很快。'], ['📦 下载 JS', '屏幕还是白的。'], ['🧩 浏览器拼页面', '这时才看得见，也能点了。']]),
    map: [['零件', 'JavaScript'], ['在家拼', '浏览器渲染']],
    lang: 'html',
    code: "<div id=\"root\"></div>\n<script type=\"module\">\n  document.getElementById('root').textContent = '我是浏览器画出来的';\n</script>",
    use: '登录后的管理后台。',
    ai: '纯聊天应用常用；首屏和搜索收录要另想办法。',
    avoid: '需要搜索引擎收录的内容页。',
    say: '这个页面需要 SEO 吗？不需要的话用客户端渲染即可。',
    case: '公司内部后台，登录后才能看，不需要搜索收录。'
  },
  {
    id: 'ssg', pic: '🖨️', name: '静态渲染', en: 'Static Rendering', level: 1, issue: 18,
    one: '提前拼好摆在货架上，来了直接拿走。',
    story: ['开店前就把车拼好。', '客人一来马上拿走。', '但车不会自己换颜色。'],
    play: '课前先叠好纸飞机，上课直接发。',
    toy: steps([['🏗️ 发布时生成 HTML', '只做一次。'], ['🌍 放到 CDN', '离用户很近。'], ['⚡ 用户秒开', '服务器不用现做。']]),
    map: [['开店前拼好', '构建时生成'], ['货架', 'CDN']],
    lang: 'js',
    code: "// Next.js Pages Router\nexport async function getStaticProps() {\n  const posts = await getPosts();\n  return { props: { posts } };\n}",
    use: '博客、文档、官网。',
    ai: '用 AI 批量生成的文章，构建时生成一次，访问时不再花钱。',
    avoid: '每个人看到的内容都不同的页面。',
    say: '这些内容很少变化，请改为构建时静态生成。',
    case: '产品文档网站，一周才更新一次。'
  },
  {
    id: 'isr', pic: '🔄', name: '增量静态再生', en: 'ISR', level: 3, issue: 18,
    one: '货架上的面包先给你，后厨同时做新的换上。',
    story: ['面包摆久了。', '你照样能马上拿到。', '店员悄悄做新的，下一个人拿新鲜的。'],
    play: '黑板报旧的先看着，值日生同时画新的。',
    toy: steps([['👤 第一位访客', '拿到缓存页，很快。'], ['⏰ 发现过期了', '仍然先给旧页面。'], ['🔧 后台重新生成', '访客不用等。'], ['👥 下一位访客', '看到新页面。']]),
    map: [['旧面包先给', 'stale-while-revalidate'], ['多久算旧', 'revalidate 秒数']],
    lang: 'js',
    code: "export async function getStaticPaths() {\n  const listings = await getTop20();\n  return {\n    paths: listings.map(l => ({ params: { id: String(l.id) } })),\n    fallback: 'blocking'   // 其余页面第一次访问时生成\n  };\n}\n\nexport async function getStaticProps({ params }) {\n  const listing = await getListing(params.id);\n  return { props: { listing }, revalidate: 60 };\n}",
    fix: '笔记里 getStaticPaths 少了 async，应返回 paths；按需生成要设 fallback 和 revalidate。',
    use: '商品页、房源页。',
    ai: 'AI 摘要先用旧的，后台慢慢重新生成。',
    avoid: '价格、库存这类一秒都不能旧的数据。',
    say: '这个页面允许一分钟延迟，请用 ISR。',
    case: '十万个商品页，不能全部提前生成，偶尔更新价格说明。'
  },
  {
    id: 'ssr', pic: '🧑‍🍳', name: '服务端渲染', en: 'SSR', level: 2, issue: 18,
    one: '点餐后厨房现做，端上来就是一整盘。',
    story: ['每来一位客人，厨房做一份。', '端上桌马上能看。', '要等筷子来了才能吃。'],
    play: '孩子点图案，老师现场画好再递给他。',
    toy: steps([['📞 请求到服务器', '现查数据。'], ['🍳 服务器生成 HTML', '这步要花时间。'], ['👀 看得见了', '但按钮还点不动。'], ['💧 水合完成', 'JS 接上事件，可以点了。']]),
    map: [['厨房现做', '服务器生成 HTML'], ['送筷子', 'hydration 水合']],
    lang: 'jsx',
    code: "// server\nconst html = renderToString(<App user={user} />);\n\n// client\nhydrateRoot(document.getElementById('root'), <App user={user} />);",
    use: '内容因人而异又需要收录的页面。',
    ai: '服务端调用模型，密钥不会暴露给浏览器。',
    avoid: '服务器压力大、内容又不变时用静态生成。',
    say: '这个页面需要按用户实时生成并支持收录，请用 SSR。',
    case: '搜索结果页，每次都不同，还希望被搜索引擎看到。'
  },
  {
    id: 'streaming', pic: '🚿', name: '流式服务端渲染', en: 'Streaming SSR', level: 3, issue: 18,
    one: '像回转寿司：做好一盘上一盘，不用等全部做完。',
    story: ['你点了很多菜。', '先做好的先端来。', '边吃边等下一道。'],
    play: '老师分段讲故事，每讲一段就画一格。',
    toy: steps([['🧱 先送页面框架', '很快看到东西。'], ['🍣 商品列表到了', '插进框架。'], ['💬 评论到了', '慢的部分不拖累别人。']]),
    map: [['一盘盘上', 'HTML 分块发送'], ['空盘占位', 'Suspense fallback']],
    lang: 'jsx',
    code: "const { pipe } = renderToPipeableStream(<App />, {\n  onShellReady() {\n    res.setHeader('content-type', 'text/html');\n    pipe(res);\n  }\n});",
    use: '有一部分数据特别慢的页面。',
    ai: 'AI 回答逐字出现，和这里是同一个思路。',
    avoid: '运行环境不支持 HTTP 流时用不了。',
    say: '把慢的区块用 Suspense 包起来，做流式输出。',
    case: '页面大部分很快，只有推荐区要三秒。'
  }
  ]);
})();
