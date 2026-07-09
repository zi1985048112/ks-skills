# Oncall 工单后台管理系统

## 版本技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: Ant Design 5.x + @ant-design/icons
- **Styling**: Tailwind CSS 4 + Ant Design ConfigProvider 主题
- **Database**: SQLite (better-sqlite3)
- **Excel 导出**: exceljs

## 目录结构

```
├── data/                   # SQLite 数据库文件（运行时生成）
│   └── oncall.db
├── public/                 # 静态资源
├── scripts/                # 构建与启动脚本
├── src/
│   ├── app/
│   │   ├── api/            # API 路由（后端）
│   │   │   ├── issues/     # 问题单 CRUD + 导出
│   │   │   ├── knowledge/  # 知识库 CRUD
│   │   │   └── settings/   # 用户/模版/配置管理
│   │   ├── issues/         # 问题单管理页面
│   │   ├── knowledge/      # 知识库页面
│   │   ├── settings/       # 系统设置页面
│   │   ├── layout.tsx      # 根布局（AntdProvider + 侧边栏）
│   │   ├── page.tsx        # 首页（重定向到 /issues）
│   │   └── globals.css     # 全局样式
│   ├── components/
│   │   ├── AntdProvider.tsx # Ant Design SSR 适配 + 主题配置
│   │   ├── AppSidebar.tsx   # 侧边栏导航 + 顶栏用户切换
│   │   └── ui/             # Shadcn UI 组件库（保留）
│   ├── lib/
│   │   ├── db.ts           # SQLite 数据库初始化 + 种子数据
│   │   ├── types.ts        # TypeScript 类型定义
│   │   └── utils.ts        # 通用工具函数
│   └── server.ts           # 自定义服务端入口
├── next.config.ts          # Next.js 配置（含 serverExternalPackages）
├── DESIGN.md               # 设计规范
├── package.json
└── tsconfig.json
```

## 核心功能模块

### 1. 问题单管理 (/issues)
- 列表展示、分页、筛选（紧急程度/状态/发起人/关键词）
- 创建/编辑/删除问题单
- 查看详情（Drawer）
- 导出 Excel（/api/issues/export）

### 2. 知识库 (/knowledge)
- 文档列表、搜索、分类筛选
- 新建文档（支持 Markdown/TXT 文件导入）
- 查看详情（Markdown 渲染）
- 编辑/删除

### 3. 系统设置 (/settings)
- 用户管理（Tab: 用户管理）
- 模版管理（Tab: 模版管理）
- 系统配置（Tab: 系统配置）

## API 接口清单

| 路径 | 方法 | 说明 |
|------|------|------|
| /api/issues | GET | 问题单列表（支持分页+筛选） |
| /api/issues | POST | 创建问题单 |
| /api/issues/[id] | GET/PUT/DELETE | 问题单详情/编辑/删除 |
| /api/issues/export | GET | 导出问题单 Excel |
| /api/knowledge | GET | 知识库列表 |
| /api/knowledge | POST | 创建知识库文档 |
| /api/knowledge/[id] | GET/PUT/DELETE | 文档详情/编辑/删除 |
| /api/settings/users | GET/POST/PUT/DELETE | 用户管理 |
| /api/settings/templates | GET/POST/PUT/DELETE | 模版管理 |
| /api/settings/config | GET/PUT | 系统配置 |

## 包管理规范

**仅允许使用 pnpm** 作为包管理器。

## 开发规范

- TypeScript strict 模式
- Ant Design 组件优先，使用 ConfigProvider 统一主题
- 所有 API 路由使用 `export const dynamic = 'force-dynamic'` 禁用静态优化
- SQLite 数据库文件存储在 `data/oncall.db`，首次访问自动建表和种子数据
- better-sqlite3 已在 next.config.ts 中配置为 serverExternalPackages
