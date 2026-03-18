# 部署指南

## 方法1: GitHub Pages + Cloudflare Pages (免费)

### 步骤:
1. **推送代码到GitHub**
   - 在GitHub创建新仓库
   - 添加remote并推送:
   ```
   git remote add origin https://github.com/你的用户名/bonfire.git
   git push -u origin master
   ```

2. **部署到Cloudflare Pages (推荐)**
   - 访问 https://pages.cloudflare.com
   - 用GitHub登录
   - 选择 bonfire 仓库
   - 构建命令: `npm run build`
   - 输出目录: `dist`
   - 即可获得免费HTTPS域名

## 方法2: Vercel (推荐)

1. 安装Vercel CLI:
   ```
   npm i -g vercel
   ```

2. 登录并部署:
   ```
   vercel login
   vercel --prod
   ```

## 方法3: 手动部署 (不推荐)

需要公网可访问的服务器。

---

## 当前状态

✅ **后端**: Supabase 已配置完成
- URL: https://xyjbkfsxzbukczzpiiur.supabase.co
- 数据库表: rooms, participants, messages
- 实时订阅已启用

✅ **本地开发**: npm run dev (http://localhost:5178)

⚠️ **公网访问**: 需要部署
