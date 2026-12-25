# 个人动态简历 · GitHub Pages

这是一个内容驱动的静态个人网站，包含个人信息、项目专题站、博客、经历时间线、荣誉奖项与联系方式。

## 站点结构

- `index.html` — 动态简历首页
- `blog.html` — 博客列表
- `projects/<slug>/index.html` — 每个项目的独立专题站（基本介绍 / 使用方式 / 配套文档 / 使用案例 / 媒体画廊）
- `blog/<slug>/index.html` — 博客文章页
- `content/*.json` — 所有内容数据（个人信息、项目、博客、经历与荣誉、站点设置）
- `assets/media/` — 图片与视频资源
- `feed.xml` — RSS 订阅

## 本地编辑与发布

不要直接修改本仓库 JSON 后手动拼页面。请在上一层目录的 `studio/` 启动本地编辑工具：

```bash
cd ../studio
node server.js
```

打开 http://127.0.0.1:4173/ 即可可视化编辑个人信息、项目经历与博客，上传图片/视频，一键构建并推送到 GitHub。

## 手动构建

```bash
cd ../studio
node build.js ../portfolio-site
```

## 发布

仓库命名为 `<GitHub账号名>.github.io`，推送到 `main` 分支后，GitHub Pages 会自动发布到：
`https://<GitHub账号名>.github.io/`
