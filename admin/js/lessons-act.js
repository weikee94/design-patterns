PP.add('act', [
{
  id: 'observer', pic: '🔔', name: '观察者 / 发布订阅', en: 'Observer', level: 1, issue: 5,
  one: '下课铃一响，想听的人全都知道了。',
  story: ['小朋友们告诉铃铛：“响了叫我。”', '铃铛记下名字。', '叮铃铃！记下的人一起跑出去。'],
  play: '想听故事的孩子举手登记，老师拍手时，只有登记的人站起来。',
  toy: {
    start: function () { return { subs: [], got: [] }; },
    acts: [
      ['小明订阅', function (s) { if (s.subs.indexOf('👦 小明') < 0) s.subs.push('👦 小明'); return '铃铛记住小明了。'; }],
      ['小红订阅', function (s) { if (s.subs.indexOf('👧 小红') < 0) s.subs.push('👧 小红'); return '铃铛记住小红了。'; }],
      ['小明退订', function (s) { s.subs = s.subs.filter(function (x) { return x !== '👦 小明'; }); return '下次铃响不再叫小明。'; }],
      ['摇铃', function (s) { s.got = s.subs.map(function (x) { return '*' + x + ' 听到了'; }); return s.subs.length ? '一次摇铃，所有订阅者都收到。' : '没人订阅，没人听到。'; }]
    ],
    view: function (s) { return [['订阅名单', s.subs], ['刚才谁收到', s.got]]; }
  },
  map: [['铃铛', 'Subject / 事件中心'], ['记名字', 'subscribe'], ['摇铃', 'notify / emit']],
  code: function (log) {
    const bell = {
      subs: new Set(),
      subscribe(fn) { this.subs.add(fn); return () => this.subs.delete(fn); },
      ring(msg) { this.subs.forEach((fn) => fn(msg)); }
    };

    const stop = bell.subscribe((m) => log('小明:' + m));
    bell.subscribe((m) => log('小红:' + m));
    bell.ring('下课啦');
    stop();
    bell.ring('上课啦');
  },
  fix: '观察者是铃铛直接认识订阅者；发布订阅中间还有一个“广播站”，双方互不认识。',
  use: 'addEventListener、Node 的 EventEmitter、状态管理库。',
  ai: '模型流式输出时，界面、日志、计费都订阅同一个事件。',
  avoid: '事件满天飞以后，很难查“是谁触发的”。记得退订。',
  say: '用事件订阅解耦这些模块，并返回取消订阅函数避免内存泄漏。',
  case: '订单一完成，要发邮件、记日志、更新库存，以后还会加别的。'
},
{
  id: 'strategy', pic: '🚲', name: '策略模式', en: 'Strategy', level: 1, issue: null,
  one: '上学可以走路、骑车、坐车，今天挑一个就行。',
  story: ['目的地都是学校。', '下雨了坐车，天晴了骑车。', '换个办法去，学校不用变。'],
  play: '同一个任务“到门口去”，让三个孩子用三种走法完成。',
  toy: {
    start: function () { return { way: '' }; },
    acts: [
      ['走路', function (s) { s.way = '*🚶 30 分钟'; return '换了策略，目标没变。'; }],
      ['骑车', function (s) { s.way = '*🚲 10 分钟'; return '换了策略，目标没变。'; }],
      ['坐车', function (s) { s.way = '*🚌 5 分钟'; return '以后加“滑板”，只要多写一个策略。'; }]
    ],
    view: function (s) { return [['目的地', ['🏫 学校']], ['今天怎么去', s.way ? [s.way] : []]]; }
  },
  map: [['走路/骑车/坐车', '一个个策略函数'], ['挑一个', '按 key 取出'], ['学校', '不变的调用方']],
  code: function (log) {
    const ways = {
      walk: () => '走 30 分钟',
      bike: () => '骑 10 分钟',
      bus:  () => '坐 5 分钟'
    };
    const goToSchool = (way) => ways[way]();

    log(goToSchool('bike'));
    log(goToSchool('bus'));
  },
  use: '表单校验规则、排序方式、计价规则，干掉一长串 if else。',
  ai: '按任务难度切换模型：简单题用小模型，难题用大模型。',
  avoid: '只有两个分支而且很稳定，一个 if 更清楚。',
  say: '把这串 if else 改成策略对象，新增类型时只加一条。',
  case: '计算运费的函数里有十几个 if else，每加一个地区就更长。'
},
{
  id: 'iterator', pic: '🚂', name: '迭代器模式', en: 'Iterator', level: 2, issue: 9,
  one: '小火车一节一节看，按“下一个”就好。',
  story: ['火车有很多节车厢。', '你不用知道车厢怎么连的。', '只要一直问：“下一节呢？”'],
  play: '翻绘本：每次只翻一页，翻完合上。',
  toy: {
    start: function () { return { i: 0 }; },
    acts: [
      ['下一节 next()', function (s) { if (s.i >= 4) return 'done: true，看完了。'; s.i++; return '拿到第 ' + s.i + ' 节。'; }],
      ['重新开始', function (s) { s.i = 0; return '回到车头。'; }]
    ],
    view: function (s) { return [['火车', [1, 2, 3, 4].map(function (n) { return (n === s.i ? '*' : n < s.i ? '~' : '') + '🚃 ' + n; })]]; }
  },
  map: [['下一节', 'next()'], ['看完了', 'done: true'], ['自动看完', 'for...of']],
  code: function (log) {
    const train = {
      cars: ['苹果', '香蕉', '葡萄'],
      *[Symbol.iterator]() { yield* this.cars; }
    };

    for (const car of train) log(car);
  },
  use: 'for...of、Map、Set、分页加载。',
  ai: '流式回答就是一个个取下一段文字：for await (const chunk of stream)。',
  avoid: '普通数组直接 forEach / map，别自己造迭代器。',
  say: '把这个分页接口封装成异步迭代器，调用方用 for await 读取。',
  case: '数据很多不能一次拿完，想用统一的方式一个一个处理。'
},
{
  id: 'command', pic: '🧾', name: '命令模式', en: 'Command', level: 2, issue: null,
  one: '点菜写小纸条：纸条能排队，也能撕掉。',
  story: ['服务员把你点的菜写在纸条上。', '纸条送进厨房排队。', '点错了？拿回纸条就撤销。'],
  play: '把动作写在卡片上，按顺序照做；抽掉最后一张就撤销。',
  toy: {
    start: function () { return { q: [] }; },
    acts: [
      ['点汉堡', function (s) { s.q.push('🍔'); return '动作变成了一张可保存的纸条。'; }],
      ['点果汁', function (s) { s.q.push('🧃'); return '又排了一张。'; }],
      ['撤销', function (s) { return s.q.pop() ? '撕掉最后一张。' : '没有可撤销的。'; }]
    ],
    view: function (s) { return [['纸条队列', s.q]]; }
  },
  map: [['纸条', '命令对象'], ['照纸条做', 'execute()'], ['撕纸条', 'undo()']],
  code: function (log) {
    const table = [];
    const history = [];
    const order = (dish) => ({
      execute: () => table.push(dish),
      undo: () => table.pop()
    });

    for (const dish of ['汉堡', '果汁']) {
      const cmd = order(dish);
      cmd.execute();
      history.push(cmd);
    }
    history.pop().undo();
    log(table.join(','));
  },
  use: '撤销 / 重做、快捷键、任务队列。',
  ai: 'AI 的工具调用就是命令：有名字、有参数，可记录、可审批、可撤销。',
  avoid: '不需要排队、记录或撤销时，直接调函数。',
  say: '把 Agent 的每个操作做成命令对象，执行前可审批，执行后可撤销。',
  case: '画图软件要支持撤销和重做。'
},
{
  id: 'template', pic: '🧃', name: '模版方法模式', en: 'Template Method', level: 2, issue: null,
  one: '做饮料步骤一样：烧水、放料、倒杯，只是料不同。',
  story: ['泡茶：烧水、放茶叶、倒杯。', '冲奶：烧水、放奶粉、倒杯。', '步骤写一次，只换中间那一步。'],
  play: '全班按同一张步骤卡做手工，只有“装饰”那步自由发挥。',
  toy: {
    start: function () { return { steps: [] }; },
    acts: [
      ['泡茶', function (s) { s.steps = ['1 烧水', '*2 放茶叶', '3 倒杯']; return '只有第 2 步是茶特有的。'; }],
      ['冲牛奶', function (s) { s.steps = ['1 烧水', '*2 放奶粉', '3 倒杯']; return '第 1、3 步完全复用。'; }]
    ],
    view: function (s) { return [['步骤', s.steps]]; }
  },
  map: [['固定步骤', '模版方法'], ['放什么料', '留给各自实现的钩子']],
  code: function (log) {
    const makeDrink = (addStuff) => ['烧水', addStuff(), '倒杯'].join(' → ');

    log(makeDrink(() => '放茶叶'));
    log(makeDrink(() => '放奶粉'));
  },
  use: '框架的生命周期、统一的请求流程。',
  ai: 'Agent 循环是固定骨架：想、调用工具、看结果、再想。换的只是工具。',
  avoid: '步骤顺序经常变时，固定骨架反而碍事。',
  say: '这几个流程步骤相同，请抽出公共骨架，把不同的步骤作为参数传入。',
  case: '导出 PDF、Excel、CSV 都是“查数据、转格式、下载”，只有转格式不同。'
},
{
  id: 'chain', pic: '🙋', name: '职责链模式', en: 'Chain of Responsibility', level: 2, issue: null,
  one: '有事先找组长，组长办不了找老师，再不行找校长。',
  story: ['小明想借东西。', '小事组长就能答应。', '大事一层层往上传，直到有人能办。'],
  play: '传话游戏：能回答的人截住问题，不能的往后传。',
  toy: {
    start: function () { return { path: [] }; },
    acts: [
      ['借一支笔', function (s) { s.path = ['*组长：可以']; return '组长就处理了，后面的人不用知道。'; }],
      ['请一天假', function (s) { s.path = ['组长：传下去', '*老师：批准']; return '传到老师为止。'; }],
      ['把操场改成泳池', function (s) { s.path = ['组长：传下去', '老师：传下去', '*校长：不行']; return '一直传到最后一环。'; }]
    ],
    view: function (s) { return [['传递过程', s.path]]; }
  },
  map: [['组长/老师/校长', '处理节点'], ['传下去', 'next()'], ['有人接住', '停止传递']],
  code: function (log) {
    const handlers = [
      (days) => days <= 1 ? '组长批准' : null,
      (days) => days <= 5 ? '老师批准' : null,
      (days) => '校长处理'
    ];
    const ask = (days) => {
      for (const h of handlers) {
        const result = h(days);
        if (result) return result;
      }
    };

    log(ask(1));
    log(ask(3));
    log(ask(30));
  },
  use: 'Express / Koa 中间件、事件冒泡。',
  ai: '安全护栏流水线：查敏感词、查权限、查预算，任一关拦下就停。',
  avoid: '固定只有一个处理者时，链条只会绕路。',
  say: '把这些检查改成中间件链，每个检查独立，可以增删和调整顺序。',
  case: '请求进来要依次过登录、权限、限流，顺序还可能调整。'
},
{
  id: 'mediator', pic: '🗼', name: '中介者模式', en: 'Mediator', level: 3, issue: null,
  one: '飞机不互相喊话，都听塔台的。',
  story: ['很多飞机想降落。', '要是互相商量，会撞在一起。', '大家只跟塔台说话，塔台来安排。'],
  play: '孩子们传球只能先传给老师，老师决定给谁。',
  toy: {
    start: function () { return { q: [] }; },
    acts: [
      ['A 机请求降落', function (s) { s.q.push('✈️ A → ' + (s.q.length ? '等待' : '降落')); return '只跟塔台说。'; }],
      ['B 机请求降落', function (s) { s.q.push('🛩️ B → ' + (s.q.length ? '等待' : '降落')); return '塔台知道跑道有没有空，飞机不用知道彼此。'; }],
      ['清空跑道', function (s) { s.q = []; return '跑道空了。'; }]
    ],
    view: function (s) { return [['塔台记录', s.q]]; }
  },
  map: [['塔台', 'Mediator'], ['飞机', '各个模块'], ['只跟塔台说', '模块间零直接依赖']],
  code: function (log) {
    const tower = {
      busy: false,
      request(plane) {
        if (this.busy) return plane + ' 请等待';
        this.busy = true;
        return plane + ' 可以降落';
      }
    };

    log(tower.request('A机'));
    log(tower.request('B机'));
  },
  use: '聊天室服务器、表单里字段之间的联动。',
  ai: '多 Agent 编排：子 Agent 不互相对话，由主控分派和汇总。',
  avoid: '中介者容易长成什么都管的大胖子。',
  say: '这些组件互相引用太乱，请引入一个协调者，组件只和它通信。',
  case: '五个表单控件两两联动，改一个要动另外四个。'
},
{
  id: 'state', pic: '🚦', name: '状态模式', en: 'State', level: 2, issue: null,
  one: '红灯停绿灯行：灯是什么状态，就做什么事。',
  story: ['路口有一盏灯。', '红色时大家停。', '到时间变绿，规矩也跟着变。'],
  play: '老师举色卡，孩子按颜色做动作，换卡就换动作。',
  toy: {
    start: function () { return { i: 0 }; },
    acts: [
      ['时间到', function (s) { s.i = (s.i + 1) % 3; return '只能按固定顺序变，不会从红直接乱跳。'; }]
    ],
    view: function (s) { return [['现在的灯', [['*🔴 停', '*🟢 走', '*🟡 慢'][s.i]]]]; }
  },
  map: [['灯的颜色', '当前状态'], ['每种颜色的规矩', '状态对象'], ['时间到', '状态转移']],
  code: function (log) {
    const lights = {
      red:    { action: '停', next: 'green' },
      green:  { action: '走', next: 'yellow' },
      yellow: { action: '慢', next: 'red' }
    };

    let now = 'red';
    for (let i = 0; i < 4; i++) {
      log(now + ':' + lights[now].action);
      now = lights[now].next;
    }
  },
  use: '按钮的加载/成功/失败、订单流转、XState。',
  ai: 'Agent 任务状态机：排队、执行、等人审批、完成、失败。',
  avoid: '只有开和关两种状态，一个布尔值就够。',
  say: '这里多个布尔值会组合出不可能的状态，请改成状态机。',
  case: '页面有 isLoading、isError、isDone 三个开关，经常同时为真。'
}
]);
