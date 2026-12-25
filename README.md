# student-git-record

英语课错题收集的记录仓库。

- 设计说明：[docs/superpowers/specs/2026-12-25-mistake-collection-design.md](docs/superpowers/specs/2026-12-25-mistake-collection-design.md)
- 当前网页是 Cloudflare 预览，页面上的学生、作业和错题都是示例数据。
- 界面交互使用 Sonner、cmdk、TanStack Table 等现成组件，不手写同类控件。

本地预览：

```bash
npm install
npm run dev
```

构建后部署预览：

```bash
npm run cf-preview
```
