// 课程注册表：每门课是一份数据，页面由同一套引擎渲染。
window.PP = { lessons: [] };

PP.cats = {
  base:  { name: '基本功',     pro: '基础', tip: '先学会收拾积木', color: '#64748b' },
  make:  { name: '造东西',     pro: '创建型', tip: '创建型模式',     color: '#e4572e' },
  build: { name: '拼东西',     pro: '结构型', tip: '结构型模式',     color: '#2f6bd8' },
  act:   { name: '做事情',     pro: '行为型', tip: '行为型模式',     color: '#2b9b68' },
  react: { name: 'React 积木', pro: 'React', tip: 'React 模式',     color: '#0e8fa8' },
  vue:   { name: 'Vue 积木',   pro: 'Vue', tip: 'Vue 模式',       color: '#41865f' },
  speed: { name: '跑得快',     pro: '性能', tip: '性能模式',       color: '#c98a00' },
  paint: { name: '画页面',     pro: '渲染', tip: '渲染模式',       color: '#8a4fc7' }
};

// 学习顺序：先学最常见、最好玩的
PP.chapters = [
  ['认识积木', ['factory', 'singleton', 'observer', 'strategy', 'adapter']],
  ['包装与复用', ['decorator', 'proxy', 'module', 'inherit', 'prototype']],
  ['指挥行动', ['command', 'state', 'chain', 'template', 'iterator']],
  ['大场面', ['composite', 'mediator', 'flyweight']],
  ['React 积木', ['container', 'hooks', 'hoc', 'render-props', 'provider', 'compound']],
  ['Vue 积木', ['wrapper', 'transparent']],
  ['跑得快', ['bundling', 'static-import', 'dynamic-import', 'on-visibility', 'route-split', 'hints']],
  ['画页面', ['csr', 'ssg', 'ssr', 'isr', 'streaming']]
];

PP.add = function (cat, list) {
  list.forEach(function (l) { l.cat = cat; PP.lessons.push(l); });
};
