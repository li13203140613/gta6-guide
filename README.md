# GTA6 Guide

独立静态 MVP：GTA6 攻略中心单页。

## 范围

- 纯静态 `index.html`
- 不接入数据库、支付、登录、后台、统计广告
- 不复用 gpt-plus.ai 项目、环境变量、生产配置或密钥
- 不包含官方/侵权素材
- 对未确认 GTA6 信息使用可信度标签：官方已确认、待官方发布、推测或待验证、待补充

## 本地验证

```bash
node tests/static_page_check.mjs
```

## 部署边界

本项目仅交付 Vercel Preview URL 给魏征验收；Preview/PR 不代表生产上线。
