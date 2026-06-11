# 世界杯竞猜积分榜 Web 版

这是一个可直接部署到 GitHub Pages 的静态网页版本，不需要注册微信小程序，也不需要 npm 构建。

## 功能

- 群成员填写昵称并提交比分竞猜。
- 比赛开始前自动锁定竞猜。
- 录入赛果后自动计算积分。
- 支持总榜和分轮榜。
- 支持导出“我的竞猜码”，群主导入后统一生成排行榜。
- 支持导出/导入房间快照，方便把群主本地数据备份或迁移。

## 纯静态版的协作方式

GitHub Pages 没有数据库，所以这个版本用“竞猜码”协作：

1. 群主把 GitHub Pages 链接发到微信群。
2. 每个人打开网页、填写昵称、提交竞猜。
3. 每个人在“管理”里生成并复制“我的竞猜码”，发给群主。
4. 群主在“管理”里导入群友竞猜码。
5. 群主录入赛果后，排行榜会自动汇总。

如果你希望所有人实时同步，不想手动导入竞猜码，需要再接一个后端服务，例如 Supabase、Firebase、LeanCloud 或 Cloudflare Worker + D1。

## GitHub Pages 部署

1. 新建一个 GitHub 仓库。
2. 把本目录下的所有文件上传到仓库根目录。
3. 进入仓库 `Settings` -> `Pages`。
4. `Build and deployment` 选择 `Deploy from a branch`。
5. Branch 选择 `main`，目录选择 `/root`。
6. 保存后等待 GitHub 生成 Pages 地址。

## 修改赛程

赛程数据在 `app.js` 顶部的 `seedMatches` 数组里。替换队名、开赛时间、锁定时间即可。

```js
{
  id: 'm003',
  round: '小组赛第2轮',
  stage: 'group',
  group: 'A',
  home: '主队',
  away: '客队',
  kickoff: '2026-06-12 21:00',
  lockAt: '2026-06-12 20:50',
  status: 'open'
}
```

积分规则在 `scorePrediction` 函数里：比分全中 6 分；胜平负 3 分；净胜球 1 分；总进球 1 分。
