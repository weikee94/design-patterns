# design-patterns

## 模式游乐园（教学管理端）

教别人学设计模式用。直接用浏览器打开 `index.html` 即可，不用安装或构建。

### 功能

- 总览：下一课、学员积木塔、积木地图
- 课程库：37 课，可按分类和关键词查找
- 上课：听故事 → 玩一玩 → 看代码 → 用在哪（含 AI 时代场景和提示语）→ 考一考，支持投屏模式和左右方向键
- 模式门诊：从遇到的问题反查该用哪个模式
- 闯关测验：8 道情景题
- 学员：添加学员，记录每人学会了哪些
- 备课室：改比喻和备注、隐藏课程、新增课程、备份与恢复

### 内容来源

课程依据本仓库的 Issues 改编，并订正了部分示例代码。没有对应笔记的课（策略、命令、组合等）是新写的，课程页上没有 Issue 链接。

### 结构

| 文件 | 作用 |
|---|---|
| `js/core.js` | 课程注册表和分类 |
| `js/lessons-*.js` | 课程数据，一课一个对象 |
| `js/clinic.js` | 症状和处方 |
| `js/store.js` | 进度存储（本机或云端适配器） |
| `js/app.js` | 页面渲染和交互 |

加一课只需在某个 `lessons-*.js` 里添加一个对象。

### 测试

需要 Playwright。

```bash
node test/smoke.js
```

## 学习清单：design-patterns

- [x] 工厂模式 
- [x] 单例模式
- [x] 原型模式
- [x] 代理模式
- [x] 发布-订阅模式
- [ ] 策略模式
- [ ] 迭代器模式
- [ ] 命令模式
- [ ] 组合模式
- [ ] 模版方法模式
- [ ] 享元模式
- [ ] 职责链模式
- [ ] 中介者模式
- [ ] 装饰者模式
- [ ] 状态模式
- [ ] 适配器模式

## react-patterns
- [x] container/presentation pattern
- [x] hoc pattern
- [x] render props
- [x] hook pattern
- [x] provider pattern
- [x] compound pattern

## performance-patterns
- [x] bundlig and compiling
- [x] static import
- [x] dynamic import
- [x] import on visibility
- [x] route based splitting
- [x] brower hints 

## rendering-patterns 
- [x] client-side rendering
- [x] static rendering
- [x] incremental static regeneration
- [x] server side rendering
- [x] streaming ssr

## vue-patterns
- [x] vendor component wrapper
- [x] transparent component

## Links

| Author | Links |
| ------ | ----- |
| fbeline | https://github.com/fbeline/design-patterns-JS |
