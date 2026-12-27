// 模式门诊：从“哪里疼”找到“用什么”
PP.symptoms = [
  { ai: false, q: 'if else 越写越长，每加一种情况就改一次', to: ['strategy', 'factory'] },
  { ai: false, q: '到处 new，换个实现要改十几个文件', to: ['factory'] },
  { ai: false, q: '一件事发生后要通知好几个地方', to: ['observer'] },
  { ai: false, q: '别人的接口长得和我需要的不一样', to: ['adapter', 'wrapper'] },
  { ai: false, q: '想加日志、重试，又不想改原函数', to: ['decorator', 'proxy'] },
  { ai: false, q: '组件之间互相牵扯，改一个坏三个', to: ['mediator', 'observer'] },
  { ai: false, q: '几个布尔开关打架，出现不可能的状态', to: ['state'] },
  { ai: false, q: '同样的逻辑在三个组件里复制粘贴', to: ['hooks', 'template'] },
  { ai: false, q: '首屏太慢，白屏好几秒', to: ['dynamic-import', 'route-split', 'ssr'] },
  { ai: false, q: '需要撤销和重做', to: ['command'] },
  { ai: true, q: '换一家大模型，业务代码要到处改', to: ['adapter', 'factory'] },
  { ai: true, q: '模型调用又贵又慢，想缓存和限流', to: ['proxy'] },
  { ai: true, q: 'Agent 要执行危险操作前先让人点头', to: ['command', 'chain'] },
  { ai: true, q: '多个 Agent 互相发消息，乱成一团', to: ['mediator'] },
  { ai: true, q: '长任务中断后不知道做到哪一步', to: ['state'] },
  { ai: true, q: '回答要等很久，用户以为卡住了', to: ['iterator', 'streaming'] },
  { ai: true, q: '输入输出要过好几道安全检查', to: ['chain'] },
  { ai: true, q: '简单问题也用最贵的模型', to: ['strategy'] }
];
