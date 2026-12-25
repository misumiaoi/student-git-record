# MistakeHub · A2UI 实验

在 [官方快速入门](https://a2ui.org/quickstart/agent.md) 的 Travel A2UI 上加一条独立教学流程。上游采用 Apache-2.0 许可，固定提交见 run.sh。配置脚本修改隔离副本的两个入口、字体和构建清单。没有修改 Cloudflare 或 Google Classroom。

Linux 需要 Python 3.11+、Node 20+、Flutter 3.47+ 和 Git。测试版本为 Python 3.12、Node 24、Flutter 3.50.4。配置脚本会下载并校验 Adobe 思源宋体简体中文及日文版和 SIL OFL 许可，两端共享 Flutter 静态字体文件。在本目录执行 `bash run.sh`。只在本机或受保护的个人预览运行。

| 路径 | 用途 |
| --- | --- |
| /mistakehub | React 错题再练，展开 Wire 查看消息和点击事件 |
| /flutter/ | 同一服务的 Flutter Web 练习页 |
| /catalog | 上游组件目录 |
| / | 官方 React 旅行示例及 Wire |
| /flutter/?travel | 上游 Flutter 旅行示例 |
| /api/healthz | 服务检查 |

默认日语和英语题使用固定样例。不需要密钥。填写知识点及 DeepSeek 密钥后，点击出题才会调用 deepseek-flash。密钥以独立请求头传到 Python 服务，转发至 api.deepseek.com，不写入代码、持久存储或 Wire。使用 HTTPS 或本机回环地址。请勿输入学生隐私。官方旅行页仍采用上游 Gemini 逻辑，勿在旅行页输入 DeepSeek 密钥。

教学流程使用 JSON 请求响应。模型只返回题目、两个选项和解析。服务端构造受限的 A2UI 1.0 createSurface，两端用官方 MessageProcessor 与目录渲染。点击选项回传 action，服务器用样题或上次出题的数据生成解析，不再次计费。答案在客户端可见，适合练习，不用于考试。原版旅行示例保留官方流式协议。

验收时切换英语和日语，分别选择正确及错误答案，检查 Wire 中的 action 和新卡片。测试用 `python -m unittest test_lesson`，使用上述虚拟环境并将上游 apps/server/src 加入 PYTHONPATH。
