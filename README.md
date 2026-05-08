# Project Graveyard AI | 项目坟场

![GitHub last commit](https://img.shields.io/github/last-commit/defaultuser233/Project-Graveyard)
![GitHub repo size](https://img.shields.io/github/repo-size/defaultuser233/Project-Graveyard)
![Build Status](https://img.shields.io/badge/build-passing-brightgreen)

> **"生命以负熵为生，但你的代码库熵增严重"**  
> —— 由阿里云百炼 qwen-max-latest 智能生成的 GitHub 项目验尸报告

[效果展示](project-graveyard.netlify.app) · [报告问题](../../issues) · [贡献代码](../../pulls)

---

## 🪦 这是什么？

一个**赛博朋克风格**的静态网站，自动分析你的 GitHub 仓库，用 AI 生成毒舌但专业的项目健康报告。

**核心功能：**
- 🔥 **实时 GitHub 数据拉取** - 仓库、提交、语言统计
- 🤖 **AI 智能分析** - 阿里云百炼 qwen-max-latest 生成毒舌评价
- 💀 **烂尾率计算** - 自动识别弃坑项目（>30天未更新）
- ⚡ **本地缓存优化** - 24小时 AI 结果缓存，避免重复调用
- 🎨 **赛博朋克 UI** - CRT 扫描线、故障艺术、霓虹配色

---

## 🚀 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/defaultuser233/Project-Graveyard.git
cd Project-Graveyard
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

创建 `.env` 文件：

```env
# GitHub 配置（可选但建议）
GITHUB_TOKEN=ghp_你的token
GITHUB_USERNAME=你的用户名

# 阿里云百炼平台的密钥（用于进行AI分析）
DASHSCOPE_API_KEY=sk-你的key
```

**获取 Token：**
- GitHub Token: Settings → Developer settings → Personal access tokens → Tokens (classic) → `public_repo` 权限
- 百炼 Key: [阿里云控制台](https://dashscope.console.aliyun.com/) → API-KEY 管理

### 4. 获取数据并运行开发服务器

```bash
npm run fetch && npm run dev
```

访问 `http://localhost:5173`

---

## 📦 构建与部署

### 本地构建

```bash
# 拉取数据并构建
npm fetch && npm run build

# 预览生产版本
npm run preview
```

### 部署到 Netlify

注册Netlify账户，授权Netlify访问你的GitHub仓库（为了从仓库部署网站）

**环境变量设置：**
Netlify 后台 → Site settings → Environment variables → Add variables
- `GITHUB_TOKEN` 你的Token
- `GITHUB_USERNAME` 你的GitHub用户名
- `DASHSCOPE_API_KEY` 密钥(API Key)

---

## 🛠️ 命令说明

| 命令 | 说明 |
|------|------|
| `npm run fetch` | 拉取 GitHub 数据并生成 AI 分析（有缓存用缓存）|
| `npm run force-fetch` | 强制刷新，忽略缓存 |
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 生产构建（自动执行 fetch）|
| `npm run preview` | 预览生产构建 |

---

## 🧠 AI 分析示例

输入你的 GitHub 数据后，qwen-max-latest 会生成类似这样的报告：

> 💀 **总体评价**：你的烂尾率高达 75%，GitHub 是一片数字荒原，适合拍末日电影。  
>   
> 🔥 **项目点评**：  
> - "CatchFox" 已沉睡 53 天，建议申报吉尼斯"最快遗忘"纪录  
> - "DecemChat" 2月仅2次提交，显然热情已被 Decem 吸干  
>   
> 💡 **忠告**：停止开新坑，先把 Decem 做完。  
>   
> **完成度评分: 3/10** —— 脉冲式提交者，爆发→昏迷→爆发。

---

## 🏗️ 项目结构

```
graveyard-ai/
├── scripts/
│   └── fetch-and-analyze.js    # 数据拉取 + AI 分析脚本
├── src/
│   ├── data/
│   │   └── analysis.json       # 生成的分析数据（提交到仓库）
│   ├── main.js                 # 前端渲染逻辑
│   └── style.css               # 赛博朋克样式
├── .cache/                     # 本地缓存（gitignore）
├── .env                        # 环境变量（gitignore）
├── index.html                  # 入口页面
├── netlify.toml                # Netlify 配置
└── README.md                   # 本文件
```

---

## 🔒 安全说明

| 位置 | 处理方式 |
|------|---------|
| `.env` 文件 | 加入 `.gitignore`，永不提交 |
| GitHub Token | 仅用于构建时 API 调用，不暴露到前端 |
| 百炼 API Key | 仅用于构建时 AI 分析，不暴露到前端 |
| 构建产物 | 纯静态文件，无敏感信息 |

**⚠️ 警告：** 永远不要将 `.env` 文件提交到 Git 仓库！

---

## 🎨 自定义

### 修改毒舌程度

编辑 `scripts/fetch-and-analyze.js` 中的 prompt：

```javascript
const prompt = `
请分析以下 GitHub 用户的项目状况...
// 修改这里的 system prompt 调整语气
`;
```

### 调整缓存时间

```javascript
// scripts/fetch-and-analyze.js
const TTL = 24 * 60 * 60 * 1000;  // 默认24小时，可修改
```

### 更换 AI 模型

```javascript
// 默认使用 qwen-max-latest，可更换为其他百炼模型
model: 'qwen-turbo',  // 更快更便宜
```

---

## 🐛 常见问题

**Q: 为什么需要 GitHub Token？**  
A: 公开 API 每小时限流 60 次，Token 可提高到 5000 次，且能访问私有仓库（如果配置）。

**Q: 没有百炼 API Key 能用吗？**  
A: 可以！会用提前写好的句子，生成基础毒舌报告。（阿里云百炼平台只要注册就送一百万tokens,申请一个 API Key 也不是难事）

**Q: 数据多久更新一次？**  
A: 每次构建时拉取。GitHub 数据变化后，重新部署即可更新。

**Q: 缓存怎么清除？**  
A: 运行 `npm run force-fetch` 或删除 `.cache/ai-responses.json`。

---

## 📄 许可证

MIT License © 2026 CatAlyst

---

> **"你的项目还没死，只是在冬眠——冬眠了三年。"** 🪦

声明：该项目由 Moonshot AI (Kimi) 生成
