PP.add('build', [
{
  id: 'proxy', pic: '🕶️', name: '代理模式', en: 'Proxy', level: 2, issue: 4,
  one: '大明星有经纪人：要找明星，先过经纪人这一关。',
  story: ['你想给大明星打电话。', '经纪人先接起来。', '能办的他帮忙办，不能给的号码他不给。'],
  play: '一个孩子当明星，一个当经纪人，别人提要求只能对经纪人说。',
  toy: {
    start: function () { return { log: [] }; },
    acts: [
      ['问明星名字', function (s) { s.log.push('名字 → 张星星'); return '经纪人直接转告。'; }],
      ['要明星电话', function (s) { s.log.push('电话 → 经纪人的号码'); return '经纪人给了自己的号码，保护明星。'; }],
      ['出价 1 块钱', function (s) { s.log.push('出价 1 元 → 拒绝'); return '太低了，根本到不了明星那里。'; }]
    ],
    view: function (s) { return [['你', ['🙋']], ['经纪人', ['*🕶️ 检查每个请求']], ['明星', ['🌟']], ['结果', s.log]]; }
  },
  map: [['经纪人', 'Proxy 对象'], ['明星', '真正的对象'], ['过一关', 'get / set 拦截']],
  code: function (log) {
    const star = { name: '张星星', phone: '186-真号码' };

    const agent = new Proxy(star, {
      get(target, key) {
        if (key === 'phone') return '139-经纪人';
        return Reflect.get(target, key);
      }
    });

    log(agent.name);
    log(agent.phone);
  },
  fix: '笔记里事件代理要判断 target.nodeName；图片代理应在第一次 display 时才加载。',
  use: 'Vue 3 响应式、DOM 事件代理、开发服务器代理、Nginx 反向代理。',
  ai: 'LLM 网关：在模型前面做鉴权、限流、缓存、记录花费。',
  avoid: '只是简单读一个属性，加代理只会让人找不到逻辑。',
  say: '在调用模型的客户端外面加一层代理，做缓存和限流，接口保持不变。',
  case: '不想让前端直接拿到真接口和密钥，中间要有人挡一下、检查一下。'
},
{
  id: 'adapter', pic: '🔌', name: '适配器模式', en: 'Adapter', level: 1, issue: 6,
  one: '转换插头：两个圆脚也能插进三个扁孔。',
  story: ['你带着充电器去旅行。', '墙上的插座长得不一样。', '套一个转换头，就能充电了。'],
  play: '一个孩子只会说“喵”，一个只懂“汪”，中间站一个翻译。',
  toy: {
    start: function () { return { on: false, last: '' }; },
    acts: [
      ['直接插', function (s) { s.last = '~插不进去'; return '接口对不上。'; }],
      ['套上转换头再插', function (s) { s.last = '*⚡ 充电中'; return '充电器和插座都没改，只加了中间那一层。'; }]
    ],
    view: function (s) { return [['充电器', ['🔌 两圆脚']], ['墙', ['三扁孔']], ['结果', s.last ? [s.last] : []]]; }
  },
  map: [['转换头', 'Adapter'], ['墙上插座', '旧接口 / 别人的接口'], ['充电器', '你的代码']],
  code: function (log) {
    const oldApi = { getUserInfo: () => ({ user_name: '小明' }) };

    const userAdapter = {
      getUser() {
        const data = oldApi.getUserInfo();
        return { name: data.user_name };
      }
    };

    log(userAdapter.getUser().name);
  },
  use: '把后端返回的字段转成前端组件要的格式。',
  ai: '各家模型接口格式不同，写适配器统一成一种，换模型只换适配器。',
  avoid: '两边代码都是你的，直接改一致更好。',
  say: '为这个第三方接口写一个适配器，业务代码只依赖我们自己的数据格式。',
  case: '换了一个地图服务商，字段名全不一样，但不想改业务代码。'
},
{
  id: 'decorator', pic: '🎂', name: '装饰者模式', en: 'Decorator', level: 2, issue: 7,
  one: '蛋糕上加草莓、加蜡烛，蛋糕还是那个蛋糕。',
  story: ['有一个白蛋糕。', '放上草莓，更好看了。', '再插蜡烛。想加几层就加几层。'],
  play: '给一个孩子依次戴帽子、围巾、眼镜，他还是他。',
  toy: {
    start: function () { return { top: [] }; },
    acts: [
      ['加草莓', function (s) { s.top.push('🍓'); return '外面包了一层。'; }],
      ['加蜡烛', function (s) { s.top.push('🕯️'); return '再包一层，蛋糕本身没改。'; }],
      ['全拿掉', function (s) { s.top = []; return '原来的蛋糕还好好的。'; }]
    ],
    view: function (s) { return [['蛋糕', ['🎂 原味'].concat(s.top)]]; }
  },
  map: [['白蛋糕', '原函数 / 原对象'], ['草莓', '装饰器'], ['一层层加', '函数包函数']],
  code: function (log) {
    const cake = () => '蛋糕';
    const withBerry = (make) => () => make() + ' + 草莓';
    const withCandle = (make) => () => make() + ' + 蜡烛';

    log(cake());
    log(withCandle(withBerry(cake))());
  },
  fix: '笔记里 setRedBorder(circle) 应传 this.circle；定义了 add 却用了 @log；mixins 要传普通对象，类的原型方法拷不过去。',
  use: 'HOC 组件、TypeScript 装饰器、给请求函数加日志。',
  ai: '给模型调用一层层加上重试、超时、日志、费用统计。',
  avoid: '包太多层后，报错时很难知道是哪一层。',
  say: '不要改原函数，用装饰器给它加上重试和日志。',
  case: '二十个函数都要加耗时统计，但不想改它们内部。'
},
{
  id: 'composite', pic: '📦', name: '组合模式', en: 'Composite', level: 2, issue: null,
  one: '大盒子里装小盒子，数糖果时一个办法数到底。',
  story: ['盒子里可以放糖果。', '也可以放另一个盒子。', '你问大盒子“有几颗糖”，它会一层层问下去。'],
  play: '孩子们站成一棵树，老师问最上面的人，他再往下问，答案一层层传回来。',
  toy: {
    start: function () { return { a: 1, b: 2, said: '' }; },
    acts: [
      ['往小盒放一颗糖', function (s) { s.b++; return '小盒多了一颗。'; }],
      ['问大盒一共几颗', function (s) { s.said = '*' + (s.a + s.b) + ' 颗'; return '大盒数自己的，再问小盒，加起来。'; }]
    ],
    view: function (s) { return [['大盒', ['🍬×' + s.a, '📦 小盒 (🍬×' + s.b + ')']], ['回答', s.said ? [s.said] : []]]; }
  },
  map: [['糖果', '叶子节点'], ['盒子', '组合节点'], ['问数量', '同一个方法']],
  code: function (log) {
    const candy = () => ({ count: () => 1 });
    const box = (...items) => ({
      count: () => items.reduce((n, i) => n + i.count(), 0)
    });

    const big = box(candy(), box(candy(), candy()));
    log(big.count());
  },
  use: '文件夹树、组件树、多级菜单。',
  ai: '把大任务拆成子任务树，单个任务和一组任务用同样的方式执行。',
  avoid: '数据本来就是一层列表，不需要树。',
  say: '这是树形结构，请让叶子和分支实现同一个接口，用递归处理。',
  case: '菜单里有菜单项也有子菜单，想用同一种方式渲染它们。'
},
{
  id: 'flyweight', pic: '🌲', name: '享元模式', en: 'Flyweight', level: 3, issue: null,
  one: '画一千棵树，只要一个树印章。',
  story: ['你要画一片森林。', '每棵树都重新画，手会累坏。', '刻一个印章，只记下每棵树盖在哪里。'],
  play: '全班共用一盒蜡笔，每人只记自己画在哪。',
  toy: {
    start: function () { return { n: 0 }; },
    acts: [
      ['种 100 棵树', function (s) { s.n += 100; return '树变多了，树的图片还是只有一份。'; }]
    ],
    view: function (s) { return [['内存里的树图片', ['*🌲 1 份']], ['记下的位置', [s.n + ' 个坐标']]]; }
  },
  map: [['印章', '共享的部分'], ['盖在哪', '每个对象自己的部分'], ['印章盒', '缓存池']],
  code: function (log) {
    const cache = new Map();
    const getTreeType = (kind) => {
      if (!cache.has(kind)) cache.set(kind, { kind });
      return cache.get(kind);
    };

    const forest = [];
    for (let x = 0; x < 1000; x++) forest.push({ x, type: getTreeType('松树') });

    log(forest.length);
    log(cache.size);
  },
  use: '长列表、地图上的大量图标、事件委托。',
  ai: '大量请求共用同一段系统提示词，配合提示缓存省钱。',
  avoid: '对象只有几十个时，省下的内存不值得增加的复杂度。',
  say: '这里创建了大量重复对象，请把不变的部分抽出来共享。',
  case: '页面上两万个地图标记，每个都带一份相同的图标数据，很卡。'
}
]);
