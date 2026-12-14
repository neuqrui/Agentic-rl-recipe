# Agentic RL 学习笔记 (`Agentic-rl-recipe`)

关于长程 Agent RL 的中文技术文档，覆盖训练方法、常用评测集、异步训练系统与六卡复现方案。

- **在线阅读（GitHub Pages）**：https://neuqrui.github.io/Agentic-rl-recipe/
- **仓库地址**：https://github.com/neuqrui/Agentic-rl-recipe

## 特性与内容

- **文档阅读体验**：三栏式文档布局（章节导航 + 正文 + 右侧本页大纲）、浅色 / 深色主题切换、按 `/` 打开全文搜索、章节翻页、小节直达链接与代码块一键复制。
- **[技术报告](https://neuqrui.github.io/Agentic-rl-recipe/#compare)** 对照 K2-Horizon、MiMo-V2.6、Kimi K3、IQuest-Q1 和 MiniMax-M4 的任务构建、奖励设计、专家训练与能力整合方法。
- **[Agent Benchmarks](https://neuqrui.github.io/Agentic-rl-recipe/#benchmarks)** 按编程、工具调用与自动化、搜索与研究、电脑操作、专业工作五类任务介绍评测协议与评分方式，附 11 个公开题例和运行环境说明。
- **系统与实现**：[Harbor 任务目录与执行流程](https://neuqrui.github.io/Agentic-rl-recipe/#harbor)、Agent Harness、Harness RL、Async RL、Partial Rollout 与 [Loss Aggregation](https://neuqrui.github.io/Agentic-rl-recipe/#loss-aggregation)。
- **[Algorithm](https://neuqrui.github.io/Agentic-rl-recipe/#algorithm)** 从 PPO、GRPO 和 DAPO 讲到 GSPO、CISPO、IcePop、直接双侧重要性采样与 SAPO。各节结合原论文介绍方法与优化目标，另有奖励设计、SFT、On-Policy Distillation 和 Model Merging 专题。
- **最小复现实践**：面向办公任务的最小 Agent 后训练复现蓝图（数据构造 → SFT → RL），现已完整记录办公任务四阶段合成、离线轨迹采集、双层验证器架构、27B vs 4B 基线实测与 7 条一线工程排坑经验（含 3 张自适应深浅主题 SVG 流程图与对比图）。
- **项目与面试**：六张 H200 实验复现规划、办公文件任务示例与面试复习题。

## 项目结构

```text
.
├── index.html   # 文档结构与完整正文内容
├── styles.css   # 三栏布局、深浅主题、响应式抽屉与打印样式
├── script.js    # 章节路由、全文搜索、大纲联动、主题切换与代码复制
├── .nojekyll    # 告知 GitHub Pages 直接发布静态文件
└── README.md
```

## 本地预览

纯静态项目，无需构建工具：

```bash
python3 -m http.server 8080
```

打开浏览器访问 `http://localhost:8080`，或直接双击打开 [`index.html`](index.html)。
