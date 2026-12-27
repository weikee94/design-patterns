# design-patterns

## 模式游乐园（教学管理端）

教别人学设计模式用。直接用浏览器打开 `index.html` 即可，不用安装或构建。

### 双模式

侧边栏一键切换，两种模式的学习进度分开记录。先用正常模式弄懂，再用启蒙模式讲给别人听。

| 模式 | 五步 |
|---|---|
| 启蒙 | 听故事 → 玩一玩 → 看代码 → 用在哪 → 考一考 |
| 正常 | 问题 → 结构 → 实现 → 取舍 → 自测 |

### 功能

- 首次打开选讲法，直接进第一课
- 新手引导：第一次进课程页和首页时逐步高亮讲解，点“?”可以重看
- 每课第三步附“在你的项目里上手”：找信号、改一处、验证
- 首页：下一课或接着学、当前关卡、8 关学习路线
- 上课：按当前模式走五步，答对后结算进度；支持投屏模式和左右方向键
- 示例代码直接在页面里改：停下就自动运行，⌘/Ctrl + 回车立即运行，报错指到行，可一键还原。改动只存在本机，不进备份。React、Vue 等依赖框架的示例只读
- 课程库按关键词查找；门诊从遇到的问题反查模式
- 闯关测验：8 道情景题，启蒙模式用生活场景
- 代码评审：读代码选模式，或判断“不用改”
- 间隔复习：学会后第 7 天、再隔 14 天和 30 天提醒
- 老师工具：多学员进度、改比喻和备注、隐藏或新增课程、备份与恢复

### 内容来源

课程依据本仓库的 Issues 改编，并订正了部分示例代码。没有对应笔记的课（策略、命令、组合等）是新写的，课程页上没有 Issue 链接。

### 结构

| 文件 | 作用 |
|---|---|
| `js/tour.js` | 新手引导 |
| `js/steps.js` | 每课的上手步骤 |
| `js/easy.js` | 启蒙模式的大白话内容和生活情景题 |
| `js/review.js` | 代码评审题 |
| `js/core.js` | 课程注册表、分类和关卡顺序 |
| `js/lessons-*.js` | 课程数据和启蒙模式内容，一课一个对象 |
| `js/pro-*.js` | 正常模式内容，按课程 id 对应 |
| `js/clinic.js` | 症状和处方 |
| `js/store.js` | 进度存储（本机或云端适配器） |
| `js/editor.js` | 代码编辑器：着色、快捷键，在 Worker 里运行 |
| `js/app.js` | 页面渲染和交互 |

加一课：在 `js/core.js` 的关卡里登记 id、在 `js/easy.js` 补启蒙内容、在 `js/steps.js` 补上手步骤，在某个 `lessons-*.js` 里添加一个对象，再到 `pro-*.js` 里用同样的 id 补正常模式内容。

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
