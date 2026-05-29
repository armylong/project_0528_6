# 企业知识库与制度阅读确认系统

一个基于 Next.js 14 + TypeScript + Prisma + PostgreSQL 的全栈 MVP 系统，用于企业制度发布、员工阅读确认和阅读统计管理。

## 核心功能

- **制度发布**：管理员可创建并发布制度文档，支持版本管理
- **阅读确认**：员工查看制度后可确认阅读，支持幂等操作（重复点击只生成一条有效记录）
- **阅读统计**：管理员可查看各制度的阅读率和未读人员名单
- **版本管理**：每次发布生成新版本快照，阅读回执绑定版本号
- **搜索功能**：使用 PostgreSQL ILIKE 进行简单搜索

## 技术栈

- **前端**：Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **后端**：Next.js API Routes + Prisma ORM
- **数据库**：PostgreSQL 15
- **容器化**：Docker Compose

## 项目结构

```
next-prisma-mvp/
├── prisma/
│   ├── schema.prisma    # 数据库模型定义
│   └── seed.ts          # 种子数据
├── src/
│   ├── app/
│   │   ├── api/              # API 端点
│   │   │   ├── auth/login/
│   │   │   ├── knowledge/
│   │   │   ├── tasks/
│   │   │   ├── stats/
│   │   │   ├── search/
│   │   │   └── audit-logs/
│   │   ├── knowledge/        # 知识相关页面
│   │   ├── tasks/            # 我的任务页面
│   │   ├── stats/            # 统计页面
│   │   ├── login/            # 登录页面
│   │   ├── layout.tsx        # 根布局
│   │   └── globals.css       # 全局样式
│   ├── components/
│   │   ├── ui/           # shadcn/ui 组件
│   │   └── Layout.tsx    # 应用布局组件
│   ├── contexts/
│   │   └── AuthContext.tsx   # 认证上下文
│   ├── lib/
│   │   ├── prisma.ts     # Prisma 客户端
│   │   ├── auth.ts       # 认证工具
│   │   ├── api.ts        # API 客户端
│   │   └── utils.ts      # 工具函数
│   └── types/
│       └── index.ts      # 类型定义
├── docker-compose.yml    # Docker 配置
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── .env                  # 环境变量
```

## 数据库模型

系统包含 7 个核心数据表：

1. **user_account** - 用户账户表
2. **department** - 部门表
3. **knowledge_doc** - 知识文档表
4. **doc_version** - 文档版本表
5. **read_task** - 阅读任务表
6. **read_receipt** - 阅读回执表
7. **audit_log** - 审计日志表

## 快速开始

### 1. 启动数据库

```bash
docker-compose up -d
```

### 2. 安装依赖

```bash
npm install
```

### 3. 初始化数据库

```bash
# 生成 Prisma 客户端
npm run db:generate

# 推送数据库结构
npm run db:push
```

### 4. 导入种子数据

```bash
npm run db:seed
```

### 5. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 测试账号

### 管理员账号
- 用户名：`admin`
- 密码：`admin123`
- 角色：ADMIN（可发布制度、查看统计）

### 员工账号
| 用户名    | 密码         | 姓名   | 部门         |
|-----------|--------------|--------|--------------|
| employee1 | employee123  | 张三   | 门店运营部   |
| employee2 | employee123  | 李四   | 门店运营部   |
| employee3 | employee123  | 王五   | 技术研发部   |
| employee4 | employee123  | 赵六   | 人力资源部   |

## API 接口

### 1. 登录

**POST** `/api/auth/login`

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

**响应：**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "username": "admin",
      "name": "系统管理员",
      "email": "admin@example.com",
      "role": "ADMIN",
      "departmentId": "uuid"
    },
    "token": "base64-encoded-token"
  }
}
```

---

### 2. 获取知识列表

**GET** `/api/knowledge`

```bash
curl http://localhost:3000/api/knowledge \
  -H "Authorization: Bearer <token>"
```

**查询参数：**
- `status` - 按状态筛选（DRAFT / PUBLISHED）
- `scope` - 按发布范围筛选（ALL / DEPARTMENT）

---

### 3. 获取制度详情

**GET** `/api/knowledge/:id`

```bash
curl http://localhost:3000/api/knowledge/<doc-id> \
  -H "Authorization: Bearer <token>"
```

---

### 4. 创建草稿

**POST** `/api/knowledge`（需要管理员权限）

```bash
curl -X POST http://localhost:3000/api/knowledge \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-token>" \
  -d '{
    "title": "信息安全制度 V2",
    "content": "# 信息安全制度\n\n## 第一章...",
    "summary": "规范信息安全管理"
  }'
```

---

### 5. 发布制度

**POST** `/api/knowledge/:id/publish`（需要管理员权限）

```bash
curl -X POST http://localhost:3000/api/knowledge/<doc-id>/publish \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-token>" \
  -d '{
    "title": "信息安全制度 V2",
    "content": "# 信息安全制度 V2\n\n## 新增条款...",
    "scope": "DEPARTMENT",
    "departmentId": "<department-id>"
  }'
```

**参数说明：**
- `scope` - 发布范围：`ALL`（全公司）或 `DEPARTMENT`（单部门）
- `departmentId` - 当 scope 为 DEPARTMENT 时必填

---

### 6. 我的阅读任务

**GET** `/api/tasks`

```bash
curl http://localhost:3000/api/tasks \
  -H "Authorization: Bearer <token>"
```

**查询参数：**
- `isCompleted` - 是否完成（true / false）

---

### 7. 确认阅读

**POST** `/api/tasks/confirm`

```bash
curl -X POST http://localhost:3000/api/tasks/confirm \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "docId": "<doc-id>",
    "versionId": "<version-id>"
  }'
```

**特性：** 幂等操作，员工重复点击确认只保留一条有效 read_receipt

---

### 8. 阅读统计

**GET** `/api/stats/read-rate`（需要管理员权限）

```bash
curl http://localhost:3000/api/stats/read-rate \
  -H "Authorization: Bearer <admin-token>"
```

**查询参数：**
- `docId` - 按文档筛选
- `versionId` - 按版本筛选

---

### 9. 未读名单

**GET** `/api/stats/unread`（需要管理员权限）

```bash
curl "http://localhost:3000/api/stats/unread?docId=<doc-id>&versionId=<version-id>" \
  -H "Authorization: Bearer <admin-token>"
```

**查询参数（必填）：**
- `docId` - 文档 ID
- `versionId` - 版本 ID

---

### 10. 版本列表

**GET** `/api/knowledge/:id/versions`

```bash
curl http://localhost:3000/api/knowledge/<doc-id>/versions \
  -H "Authorization: Bearer <token>"
```

---

### 11. 搜索制度

**GET** `/api/search`

```bash
curl "http://localhost:3000/api/search?q=信息安全" \
  -H "Authorization: Bearer <token>"
```

**说明：** 使用 PostgreSQL ILIKE 进行模糊搜索，支持标题、摘要和内容搜索

---

### 12. 审计日志

**GET** `/api/audit-logs`（需要管理员权限）

```bash
curl http://localhost:3000/api/audit-logs \
  -H "Authorization: Bearer <admin-token>"
```

**查询参数：**
- `limit` - 返回数量限制（默认 100，最大 500）
- `action` - 按操作类型筛选

---

## 前端页面

| 页面路径               | 功能描述                     | 权限要求 |
|------------------------|------------------------------|----------|
| `/login`               | 登录页面                     | 公开     |
| `/knowledge`           | 知识首页（文档列表、搜索）  | 登录用户 |
| `/knowledge/new`       | 新建制度页面                 | 管理员   |
| `/knowledge/:id/read`  | 阅读制度页面（确认阅读）     | 登录用户 |
| `/tasks`               | 我的阅读任务页面             | 登录用户 |
| `/stats`               | 阅读统计页面                 | 管理员   |

## 验收步骤

按照以下步骤验证核心闭环流程：

### 步骤 1：管理员发布制度

1. 使用管理员账号登录（admin / admin123）
2. 点击「新建制度」
3. 填写标题：`信息安全制度 V1`
4. 填写内容（支持简单 Markdown）
5. 选择发布范围：`指定部门` → 选择「门店运营部」
6. 点击「立即发布」

### 步骤 2：员工阅读并确认

1. 使用员工账号登录（employee1 / employee123）
2. 查看「我的任务」，应该能看到新发布的「信息安全制度 V1」
3. 点击进入阅读页面
4. 浏览文档内容
5. 点击「确认已阅读」按钮
6. 状态变为「已确认阅读」

### 步骤 3：管理员查看阅读率变化

1. 切换回管理员账号登录
2. 进入「统计分析」页面
3. 查看「信息安全制度 V1」的阅读率
4. 应该显示 50%（张三已读，李四未读）
5. 点击该制度，右侧显示未读人员「李四」

### 步骤 4：发布 V2 版本后员工出现新任务

1. 管理员在「知识库」找到「信息安全制度 V1」
2. 点击「新建制度」或直接通过 API 发布新版本
3. 新版本发布后，门店运营部的员工会收到新的阅读任务
4. 使用 employee1 登录，在「我的任务」中应该能看到新的任务

### 步骤 5：重复确认不产生重复回执

1. employee1 再次点击「确认已阅读」
2. 系统提示已确认，不会产生新的 read_receipt 记录
3. 阅读统计中仍然只显示一次确认

## 企业级特性

### 版本快照
- 每次发布制度都会生成新的 `doc_version` 记录
- 阅读回执绑定具体版本号，确保历史可追溯
- 员工可查看历史版本内容

### 阅读确认幂等
- 使用数据库唯一约束 `userId_docId_versionId`
- 员工重复点击确认只保留一条有效 `read_receipt`
- API 使用 `upsert` 操作确保幂等性

### 发布范围控制
- 支持「全公司」发布
- 支持「单部门」发布
- 不支持复杂岗位和自定义人群

### 审计日志
- 记录关键操作：登录、创建草稿、发布制度、确认阅读
- 记录操作人、操作时间、操作详情
- 仅管理员可查看

## 可用命令

```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 启动生产服务器
npm run start

# 代码检查
npm run lint

# 数据库操作
npm run db:generate   # 生成 Prisma 客户端
npm run db:push       # 推送数据库结构
npm run db:seed       # 导入种子数据
npm run db:studio     # 打开 Prisma Studio
```

## 环境变量

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/knowledge_db?schema=public"
NEXTAUTH_SECRET="your-secret-key-here-change-in-production"
NEXTAUTH_URL="http://localhost:3000"
```

## License

MIT
