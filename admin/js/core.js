// 课程注册表：每门课是一份数据，页面由同一套引擎渲染。
window.PP = { lessons: [] };

PP.cats = {
  base:  { name: '基本功',     tip: '先学会收拾积木', color: '#64748b' },
  make:  { name: '造东西',     tip: '创建型模式',     color: '#e4572e' },
  build: { name: '拼东西',     tip: '结构型模式',     color: '#2f6bd8' },
  act:   { name: '做事情',     tip: '行为型模式',     color: '#2b9b68' },
  react: { name: 'React 积木', tip: 'React 模式',     color: '#0e8fa8' },
  vue:   { name: 'Vue 积木',   tip: 'Vue 模式',       color: '#41865f' },
  speed: { name: '跑得快',     tip: '性能模式',       color: '#c98a00' },
  paint: { name: '画页面',     tip: '渲染模式',       color: '#8a4fc7' }
};

PP.add = function (cat, list) {
  list.forEach(function (l) { l.cat = cat; PP.lessons.push(l); });
};
