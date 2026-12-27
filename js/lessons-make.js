PP.add('base', [
{
  id: 'module', pic: '🍱', name: '模块模式', en: 'Module', level: 1, issue: 3,
  one: '便当盒分格子：盖着的自己吃，打开的才分给别人。',
  story: ['小美有一个便当盒。', '有些格子盖着盖子，别人拿不到。', '打开的格子写着“可以分享”，朋友才能夹。'],
  play: '每人发一张纸，折起来的一半写秘密，露出的一半写可以给别人看的。',
  toy: {
    start: function () { return { got: [] }; },
    acts: [
      ['夹打开的寿司', function (s) { s.got.push('🍣 寿司'); return '夹到了！寿司写了 export，大家都能用。'; }],
      ['偷拿盖着的糖', function () { return '拿不到。糖没有 export，只有盒子里面的人能用。'; }]
    ],
    view: function (s) { return [['便当盒', ['🍣 寿司 (export)', '~🍬 糖果 (私有)']], ['你的盘子', s.got]]; }
  },
  map: [['便当盒', '一个文件'], ['打开的格子', 'export'], ['盖着的格子', '没导出的变量']],
  code: function (log) {
    // 用函数模拟一个模块文件
    const math = (function () {
      const secret = '草稿纸';          // 没导出，外面拿不到
      const sum = (a, b) => a + b;
      return { sum };                  // 相当于 export
    })();

    log(math.sum(1, 2));
    log(math.secret || '拿不到 secret');
  },
  use: '每一个 import / export 都是模块模式。',
  ai: '给 AI 的工具和技能按模块拆开，一次只让它看需要的那一格，上下文更省。',
  avoid: '只有十几行的脚本，不用硬拆成好几个文件。',
  say: '把这个文件按职责拆成模块，只导出外部真正用到的函数，其余保持私有。',
  case: '一个文件里几百个变量互相乱改，想只公开两个函数，其他藏起来。'
},
{
  id: 'inherit', pic: '👨‍👧', name: '继承', en: 'Inheritance', level: 1, issue: 8,
  one: '小猫生来就有猫爸爸的本领，还能学自己的新本领。',
  story: ['猫爸爸会走路、会吃饭。', '小猫一出生，这些就会了。', '小猫还自己学会了翻跟斗。'],
  play: '说出一个爸爸妈妈有、你也有的特点，再说一个只有你有的。',
  toy: {
    start: function () { return { born: false, flip: false }; },
    acts: [
      ['生一只小猫', function (s) { s.born = true; return '小猫自动会走路和吃饭，不用再教一遍。'; }],
      ['教小猫翻跟斗', function (s) { if (!s.born) return '先生一只小猫。'; s.flip = true; return '翻跟斗是小猫自己的，猫爸爸不会。'; }]
    ],
    view: function (s) { return [['猫爸爸', ['🚶 走路', '🍚 吃饭']], ['小猫', s.born ? ['🚶 走路', '🍚 吃饭'].concat(s.flip ? ['*🤸 翻跟斗'] : []) : ['~还没出生']]]; }
  },
  map: [['猫爸爸', '父类'], ['小猫', '子类'], ['生下来就会', 'extends']],
  code: function (log) {
    class Cat {
      eat() { return '吃饭'; }
    }
    class Kitten extends Cat {
      flip() { return '翻跟斗'; }
    }

    const k = new Kitten();
    log(k.eat());   // 从爸爸那里来的
    log(k.flip());  // 自己的
  },
  use: '自定义错误类 class ApiError extends Error。',
  ai: 'AI 很爱写深层继承。你要会喊停：优先组合，少用继承。',
  avoid: '超过两层就很难懂。能“装一个零件”解决的，就别“认一个爸爸”。',
  say: '检查这里的继承层级，能改成组合的地方请改成组合，并说明理由。',
  case: '几个类有一样的基础方法，子类只想多加一点自己的东西。'
}
]);

PP.add('make', [
{
  id: 'factory', pic: '🍦', name: '工厂模式', en: 'Factory', level: 1, issue: 2,
  one: '冰淇淋机：你只说口味，机器负责做出来。',
  story: ['你想吃草莓冰淇淋。', '你不用自己挤牛奶、切草莓。', '按一下“草莓”，机器就递给你。'],
  play: '一个孩子当机器，别人喊口味，机器用纸团“做”出来递给他。',
  toy: {
    start: function () { return { cups: [] }; },
    acts: [
      ['要草莓味', function (s) { s.cups.push('🍓 草莓'); return '机器做好了。你不用知道里面怎么做。'; }],
      ['要巧克力味', function (s) { s.cups.push('🍫 巧克力'); return '换个口味，还是同一台机器。'; }],
      ['要抹茶味', function (s) { s.cups.push('🍵 抹茶'); return '新口味只改机器里面，点单的人不用改。'; }]
    ],
    view: function (s) { return [['冰淇淋机', ['🏭 create(口味)']], ['做出来的', s.cups]]; }
  },
  map: [['冰淇淋机', 'Creator 工厂'], ['冰淇淋', 'Product 产品'], ['喊口味', 'create(type)']],
  code: function (log) {
    class IceCream {
      constructor(flavor) { this.flavor = flavor; }
    }
    const machine = {
      create(flavor) { return new IceCream(flavor); }
    };

    log(machine.create('草莓').flavor);
    log(machine.create('抹茶').flavor);
  },
  fix: '笔记里 React 例子的 className="profile" 要写成 className: "profile"。',
  use: 'React.createElement 就是工厂：给它标签和属性，还给你一个虚拟节点。',
  ai: '按配置创建不同厂商的模型客户端：createModel("claude")，业务代码不用改。',
  avoid: '只有一种东西、以后也不会变，直接 new 就好。',
  say: '用工厂函数集中创建这些对象，调用方只传类型名，不直接 new。',
  case: '代码里到处 new 不同的支付类，新增一种支付要改十几个地方。'
},
{
  id: 'singleton', pic: '📺', name: '单例模式', en: 'Singleton', level: 1, issue: 1,
  one: '全家只有一个电视遥控器，谁来要都是同一个。',
  story: ['爸爸想看电视，去拿遥控器。', '妈妈也想看，拿到的是同一个。', '要是每人一个，电视就乱套了。'],
  play: '教室里只放一支“发言棒”，想说话的人都要用同一支。',
  toy: {
    start: function () { return { people: [], made: 0 }; },
    acts: [
      ['爸爸要遥控器', function (s) { s.made = 1; s.people.push('👨 拿到 📺1号'); return '第一次才造遥控器。'; }],
      ['妈妈要遥控器', function (s) { var first = !s.made; s.made = 1; s.people.push('👩 拿到 📺1号'); return first ? '造好了 1 号。' : '没有造新的，还是 1 号。'; }]
    ],
    view: function (s) { return [['家里造了几个', [s.made ? '*📺 1 个' : '~还没造']], ['谁拿到了什么', s.people]]; }
  },
  map: [['遥控器', '唯一的实例'], ['跟妈妈要', 'getInstance()'], ['全家', '整个程序']],
  code: function (log) {
    class Remote {
      static #one = null;
      static getInstance() {
        if (!Remote.#one) Remote.#one = new Remote();
        return Remote.#one;
      }
    }

    const dad = Remote.getInstance();
    const mom = Remote.getInstance();
    log(dad === mom);
  },
  use: 'Redux / Vuex 的 store、全局 eventBus。',
  ai: '模型客户端、向量库连接池整个服务只建一次，避免重复连接。',
  avoid: '它其实是全局变量，测试时难替换。普通模块导出一个对象往往就够了。',
  say: '这个连接应该全局只初始化一次，请用模块级单例，并让测试能替换它。',
  case: '每个页面都新建一个数据库连接，连接数很快爆了。'
},
{
  id: 'prototype', pic: '🍪', name: '原型模式', en: 'Prototype', level: 2, issue: 10,
  one: '饼干模具：照着一个样子，压出很多个。',
  story: ['妈妈有一个星星模具。', '压一下，就有一块星星饼干。', '本领记在模具上，饼干们一起用。'],
  play: '用同一个杯口在纸上画圈，画完各自涂不同颜色。',
  toy: {
    start: function () { return { list: [] }; },
    acts: [
      ['压一块饼干', function (s) { s.list.push('⭐ 饼干' + (s.list.length + 1)); return '新饼干不用自己背菜谱，向模具借就行。'; }],
      ['给模具加“撒糖”本领', function (s) { s.sugar = true; return '模具学会了，所有饼干马上都会。'; }]
    ],
    view: function (s) { return [['模具 prototype', ['变脆'].concat(s.sugar ? ['*撒糖'] : [])], ['饼干', s.list]]; }
  },
  map: [['模具', 'prototype'], ['饼干', '对象实例'], ['借本领', '原型链']],
  code: function (log) {
    class User {
      constructor(name) { this.name = name; }
      hello() { return '我是' + this.name; }
    }

    const a = new User('小明');
    const b = new User('小红');
    log(a.hello());
    log(a.hello === b.hello);  // 方法只有一份，在原型上
  },
  fix: '笔记里 sendEmail 用了 email，应该是 this.email。',
  use: 'JavaScript 的 class 底层就是原型链。',
  ai: '复制一份基础 Agent 配置再改两项，得到新角色，不用从零写。',
  avoid: '不要改 Array.prototype 这类公共模具，全部代码都会受影响。',
  say: '这些对象共享的方法请放在类上，不要每个实例都重新创建。',
  case: '要生成一万个用户对象，每个都复制一份相同的方法，内存很浪费。'
}
]);
