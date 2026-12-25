# MistakeHub 英语与日语错题管理

[打开预览](https://kitaku.org/mistakehub) · [进入复核](https://kitaku.org/mistakehub/review) · [English](https://kitaku.org/mistakehub/?lang=en)

面向一位教师、两位助教与约十位学生。学生按答案自批，教师对照原答、红笔订正与知识点，优先跟进重复错误。公开预览只含虚构样例，请勿输入真实学生信息。样例修改通过 sessionStorage 在当前标签页暂存，可在设置页重置。

前端使用原生 CSS、内联 SVG 和 JavaScript。工作台使用布面笔记本与索引签，复核页以横线纸呈现原答。图标与插画不依赖外部字体或组件服务。

## 预览验收

所有路径均以 /mistakehub 为前缀。直接打开子页或刷新应保留该页面。英文版使用 ?lang=en。首页带查询参数时使用 /mistakehub/。

| 路径 | 当前可试内容 |
| --- | --- |
| / | 查看作业清单和进度，继续待复核的作业 |
| /review | 对照模拟摘录，修改原答、订正和知识点。确认 Amy 的助词题后切到 Jason 的过去式题，第二次确认后显示 2/2 |
| /students、/homework | 查看样例名单与作业目录 |
| /mistakes、/analytics | 查看修改后的知识点、订正和分科复核进度 |
| /settings | 切换中英文或重置本标签页样例 |
| /login | 全站右上角统一登录，成功进入教师课堂，教师菜单可退出 |
| /verify | 单独测试 Turnstile，成功后也不创建登录会话 |

桌面并排展示原答和复核表单，手机纵向排列。验收需覆盖 360 px、键盘操作、日文混排、长文本和网络失败重试。页面用蓝字标记原答，红色叉号标记订正，同时保留文字标签。

## 正式版计划

1. 学生以 Google 登录，通过已验证的账号标识匹配 Classroom 名单，冲突由教师确认。教师单独授权读取所选课程、提交和附件。按课程、作业、提交及版本去重，保留历史订正。
2. 手机照片及可读取的 Classroom 附件按学生内部编号、科目、作业归档到教师的 Drive。已有文件优先保留链接。学生仅看自己，助教仅限分配班级，服务端逐条检查权限。上线前确认同意、保留周期和删除流程。
3. 提取题号、原答、订正、图片位置及置信度。涂改或缺失进入人工复核。英语按时态、搭配等分类，日语按助词、活用等分类。保存复核人和时间。只有获得总题数时才计算正确率。
4. 按知识点跟踪订正、复测与掌握。团队通过 ChatGPT Business 应用按成员身份查询已授权数据。Drive 文件读写、AI、数据库及团队应用尚未接入。

## Worker 运维

在本目录使用 Node.js 22 运行 `node check.mjs`。测试覆盖双语路由、脚本语法、路径隔离和模拟 Siteverify 响应。使用 `npx wrangler dev` 预览页面。正式验证仅允许 https://kitaku.org 同源请求，本地勿使用生产密钥。

使用有目标区域权限的账号执行 `npx wrangler deploy` 更新 kitaku-mistakehub。首次配置用 `npx wrangler secret put TURNSTILE_SECRET_KEY` 交互输入 MistakeHub Managed 组件的密钥。公开 sitekey 位于 worker.mjs。严禁提交密钥、学生资料或令牌。手动部署与 PR 合并相互独立。

仅匹配 kitaku.org/mistakehub 和 kitaku.org/mistakehub/*。不改 DNS、主站或其他 Worker。POST /mistakehub/api/verify 检查来源、令牌、主机和 mistakehub_login 动作。成功返回 204，缺少令牌返回 400，校验拒绝返回 403，密钥缺失或上游不可用返回 503。发布后从 /verify 完成人机验证，确认浏览器显示验证通过。预览不提供访问控制。

回滚时先将此 Worker 恢复到上一版本。首次部署若需撤下预览，仅移除上述两条指向 kitaku-mistakehub 的路由，使请求回到原站。

## 教师只读课堂

[连接 Classroom](https://kitaku.org/mistakehub/classroom) 只供指定教师使用，与样例和 Turnstile 测试独立。先启用 Classroom API，创建 External 网页 OAuth 客户端，添加教师测试用户。精确登记回调 https://kitaku.org/mistakehub/auth/google/callback 。

Worker Secret 需要 GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET、MH_TEACHER_EMAIL（唯一允许的教师邮箱）、MH_SESSION_SECRET（独立高熵随机值，轮换会使旧会话失效）。请只在 Cloudflare 写入。未配置时只显示说明。检查实际部署版本的绑定，保存草稿不会立即生效。

Google 授权使用 openid、email 及 classroom.courses.readonly、classroom.rosters.readonly、classroom.coursework.students.readonly。采用 state 和 PKCE。会话使用 AES-GCM 加密的 Secure、HttpOnly Cookie，最长 55 分钟。退出清除本浏览器的会话，撤销应用授权需前往 Google 账号设置。没有刷新令牌或定时任务。

仅展示任教的活跃课程。选课后实时读取名单、作业，点作业按用户 ID 匹配提交及 Drive 链接。查看文件仍需 Google 原有权限。未写入数据库，不自动下载附件。课堂页退出后再交还共享设备。测试覆盖模拟授权、非教师拒绝、令牌篡改及跨课程访问拒绝。正式验收请以指定账号登录，核对一门课及一份作业后退出。
