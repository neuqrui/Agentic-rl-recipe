# Agentic RL 学习笔记 (`Agentic-rl-recipe`)

从真实任务如何变成可验证环境讲起，沿着 harness、rollout、奖励、轨迹到梯度更新梳理 Agentic RL 的核心路线、评测集与系统实现，并以六张 H200 的实验计划与面试复习题收尾。

- **在线阅读（GitHub Pages）**：https://neuqrui.github.io/Agentic-rl-recipe/
- **仓库地址**：https://github.com/neuqrui/Agentic-rl-recipe

## 内容目录

1. **来源与阅读顺序**：核心技术报告与开源项目入口
2. **模型技术报告**：K2-Horizon、MiMo-V2.6、Kimi K3、IQuest-Q1 及后训练路线对照
3. **Benchmark 与真实案例**：Terminal-Bench 2.1/4.0、SWE-bench（Verified / Pro / Multilingual）、DeepSWE v1.1、SWE-Atlas QnA、Toolathlon-Verified、AutomationBench v1.0.6、SkillsBench v1.1、GDPval / GDPval-AA
4. **训练系统与运行环境**：异步 RL 与 partial rollout、Uni-Agent / Gateway / TITO、Harbor 与 OpenCode
5. **六卡项目与面试复习**：六张 H200 的实验设计、办公任务流水线回放与生成模式、高频面试追问

## 项目结构

```text
.
├── index.html   # 主页面与完整笔记内容
├── styles.css   # 排版、响应式布局与打印样式
├── script.js    # 目录滚动高亮与代码块一键复制
├── .nojekyll    # 告知 GitHub Pages 直接发布静态文件
└── README.md
```

## 本地预览

纯静态项目，无需构建工具：

```bash
python3 -m http.server 8080
```

打开浏览器访问 `http://localhost:8080` 即可，或直接双击打开 [`index.html`](index.html)。
