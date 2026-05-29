import { PrismaClient, UserRole, DocStatus, PublishScope } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("开始播种数据...");

  // 清理现有数据
  await prisma.readReceipt.deleteMany({});
  await prisma.readTask.deleteMany({});
  await prisma.docVersion.deleteMany({});
  await prisma.knowledgeDoc.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.userAccount.deleteMany({});
  await prisma.department.deleteMany({});

  console.log("创建部门...");
  
  // 创建部门
  const deptAdmin = await prisma.department.create({
    data: {
      name: "行政管理部",
      description: "负责公司行政事务和制度管理",
    },
  });

  const deptStore = await prisma.department.create({
    data: {
      name: "门店运营部",
      description: "负责门店日常运营管理",
    },
  });

  const deptTech = await prisma.department.create({
    data: {
      name: "技术研发部",
      description: "负责公司技术研发工作",
    },
  });

  const deptHR = await prisma.department.create({
    data: {
      name: "人力资源部",
      description: "负责人力资源管理",
    },
  });

  console.log("创建用户...");

  // 创建密码
  const adminPassword = await bcrypt.hash("admin123", 10);
  const employeePassword = await bcrypt.hash("employee123", 10);

  // 创建管理员
  const adminUser = await prisma.userAccount.create({
    data: {
      username: "admin",
      passwordHash: adminPassword,
      name: "系统管理员",
      email: "admin@example.com",
      role: UserRole.ADMIN,
      departmentId: deptAdmin.id,
    },
  });

  // 创建员工用户
  const employee1 = await prisma.userAccount.create({
    data: {
      username: "employee1",
      passwordHash: employeePassword,
      name: "张三",
      email: "zhangsan@example.com",
      role: UserRole.EMPLOYEE,
      departmentId: deptStore.id,
    },
  });

  const employee2 = await prisma.userAccount.create({
    data: {
      username: "employee2",
      passwordHash: employeePassword,
      name: "李四",
      email: "lisi@example.com",
      role: UserRole.EMPLOYEE,
      departmentId: deptStore.id,
    },
  });

  const employee3 = await prisma.userAccount.create({
    data: {
      username: "employee3",
      passwordHash: employeePassword,
      name: "王五",
      email: "wangwu@example.com",
      role: UserRole.EMPLOYEE,
      departmentId: deptTech.id,
    },
  });

  const employee4 = await prisma.userAccount.create({
    data: {
      username: "employee4",
      passwordHash: employeePassword,
      name: "赵六",
      email: "zhaoliu@example.com",
      role: UserRole.EMPLOYEE,
      departmentId: deptHR.id,
    },
  });

  console.log("创建制度文档...");

  // 创建信息安全制度
  const securityDoc = await prisma.knowledgeDoc.create({
    data: {
      title: "信息安全制度",
      summary: "规范公司信息安全管理，保护公司信息资产安全",
      status: DocStatus.PUBLISHED,
      createdById: adminUser.id,
      publishScope: PublishScope.ALL,
    },
  });

  const securityVersion = await prisma.docVersion.create({
    data: {
      docId: securityDoc.id,
      version: 1,
      title: "信息安全制度",
      content: `# 信息安全管理制度

## 第一章 总则

### 第一条 目的
为规范公司信息安全管理，保护公司信息资产的安全性、完整性和可用性，特制定本制度。

### 第二条 适用范围
本制度适用于公司全体员工、 contractors 以及其他访问公司信息系统的人员。

## 第二章 密码管理

### 第三条 密码强度要求
所有系统账户密码必须满足以下要求：
- 长度不少于 8 位
- 包含大小写字母
- 包含数字
- 包含特殊字符

### 第四条 密码更新
- 密码每 90 天必须更换
- 新密码不能与最近 5 次使用的密码相同
- 禁止使用与用户名相同的密码

## 第三章 网络安全

### 第五条 办公网络使用
- 禁止在办公网络上进行与工作无关的活动
- 禁止访问非法、违规网站
- 禁止下载未经授权的软件

### 第六条 远程访问
- 远程办公必须使用公司指定的 VPN 连接
- 禁止使用公共 WiFi 访问公司内部系统
- 远程访问日志将被定期审计

## 第四章 数据安全

### 第七条 数据分类
公司数据分为以下等级：
1. **绝密**：公司核心机密信息
2. **机密**：重要商业信息
3. **内部**：仅限内部使用的信息
4. **公开**：可对外公开的信息

### 第八条 数据保护
- 敏感数据必须加密存储和传输
- 定期进行数据备份
- 禁止将敏感数据复制到个人设备

## 第五章 附则

### 第九条 违规处理
违反本制度的员工将受到以下处罚：
- 首次违规：口头警告并记录
- 二次违规：书面警告并扣除绩效
- 严重违规：解除劳动合同并追究法律责任

### 第十条 生效日期
本制度自发布之日起生效，由行政管理部负责解释和修订。`,
      publishedAt: new Date(),
      publishedById: adminUser.id,
    },
  });

  // 更新文档的当前版本
  await prisma.knowledgeDoc.update({
    where: { id: securityDoc.id },
    data: { currentVersionId: securityVersion.id },
  });

  // 创建员工行为规范
  const conductDoc = await prisma.knowledgeDoc.create({
    data: {
      title: "员工行为规范",
      summary: "规范员工日常工作行为，树立良好的公司形象",
      status: DocStatus.PUBLISHED,
      createdById: adminUser.id,
      publishScope: PublishScope.ALL,
    },
  });

  const conductVersion = await prisma.docVersion.create({
    data: {
      docId: conductDoc.id,
      version: 1,
      title: "员工行为规范",
      content: `# 员工行为规范

## 一、职业道德规范

### 1.1 忠于职守
- 热爱本职工作，认真履行岗位职责
- 维护公司利益，保守公司机密
- 不利用职务之便谋取私利

### 1.2 诚信正直
- 言行一致，实事求是
- 不弄虚作假，不欺上瞒下
- 勇于承担责任，知错必改

## 二、工作纪律规范

### 2.1 考勤制度
- 严格遵守上下班时间
- 因公外出需提前报备
- 请假需按规定流程审批

### 2.2 工作秩序
- 保持办公环境整洁有序
- 工作时间不做与工作无关的事
- 不在办公区域大声喧哗

## 三、仪容仪表规范

### 3.1 着装要求
- 工作时间着装整洁、得体
- 重要场合需着正装
- 不穿奇装异服

### 3.2 仪表要求
- 保持个人卫生
- 发型整齐，不做怪异造型
- 男士不留长发，女士淡妆为宜

## 四、沟通协作规范

### 4.1 内部沟通
- 使用礼貌用语，尊重他人
- 及时回复工作消息
- 主动沟通，避免误解

### 4.2 团队协作
- 积极配合团队工作
- 主动分享知识和经验
- 不推诿责任，不揽功诿过

## 五、客户服务规范

### 5.1 服务态度
- 热情接待每一位客户
- 耐心解答客户疑问
- 不与客户发生争执

### 5.2 服务效率
- 及时响应客户需求
- 按时完成客户委托
- 主动跟进服务进度

## 六、奖惩规定

### 6.1 奖励
对模范遵守本规范的员工，公司将给予：
- 通报表扬
- 绩效加分
- 年度评优优先考虑

### 6.2 处罚
对违反本规范的员工，公司将视情节轻重给予：
- 口头警告
- 书面警告
- 绩效扣分
- 解除劳动合同

本规范自发布之日起执行，由人力资源部负责监督和解释。`,
      publishedAt: new Date(),
      publishedById: adminUser.id,
    },
  });

  await prisma.knowledgeDoc.update({
    where: { id: conductDoc.id },
    data: { currentVersionId: conductVersion.id },
  });

  // 创建门店运营规范（只发布到门店运营部）
  const storeDoc = await prisma.knowledgeDoc.create({
    data: {
      title: "门店运营规范",
      summary: "规范门店日常运营流程，提升服务质量",
      status: DocStatus.PUBLISHED,
      createdById: adminUser.id,
      publishScope: PublishScope.DEPARTMENT,
    },
  });

  const storeVersion = await prisma.docVersion.create({
    data: {
      docId: storeDoc.id,
      version: 1,
      title: "门店运营规范",
      content: `# 门店运营规范

## 第一章 门店日常管理

### 第一节 开店准备
1. **提前到店**：门店负责人需提前 30 分钟到店
2. **环境检查**：检查门店整体环境、设备状态
3. **备货检查**：核对当日所需商品和物料
4. **人员到位**：确保所有当班人员准时到岗

### 第二节 闭店流程
1. **商品盘点**：核对当日销售商品数量
2. **收银结算**：完成当日收银对账
3. **清洁整理**：做好门店清洁卫生
4. **安全检查**：检查水电、门窗是否关闭
5. **日志记录**：填写当日运营日志

## 第二章 客户服务规范

### 第一节 接待流程
1. **主动迎接**：客户进店时主动问好
2. **需求了解**：耐心询问客户需求
3. **专业介绍**：准确介绍产品和服务
4. **促成交易**：协助客户完成购买
5. **礼貌送别**：客户离店时礼貌道别

### 第二节 服务标准
- **微笑服务**：始终保持微笑
- **耐心细致**：不厌其烦解答客户问题
- **专业高效**：快速准确处理客户需求
- **诚实可信**：不夸大、不误导客户

## 第三章 商品管理规范

### 第一节 商品陈列
- 按类别分区陈列
- 保持陈列整洁有序
- 畅销商品放在显眼位置
- 定期检查商品保质期

### 第二节 库存管理
- 建立库存台账
- 定期盘点库存
- 及时补充缺货商品
- 做好滞销商品处理

## 第四章 应急处理规范

### 第一节 常见问题处理
1. **客户投诉**：耐心倾听，及时解决，记录反馈
2. **设备故障**：立即停用，上报维修，做好记录
3. **商品退换**：按规定流程办理，态度友好

### 第二节 紧急情况处理
1. **火灾**：立即疏散人员，拨打 119
2. **盗窃**：保护现场，拨打 110，通知上级
3. **人员受伤**：立即拨打 120，进行必要急救

本规范由门店运营部负责解释和修订，自发布之日起执行。`,
      publishedAt: new Date(),
      publishedById: adminUser.id,
    },
  });

  await prisma.knowledgeDoc.update({
    where: { id: storeDoc.id },
    data: { currentVersionId: storeVersion.id },
  });

  // 为门店运营部的员工创建阅读任务
  const storeEmployees = await prisma.userAccount.findMany({
    where: { departmentId: deptStore.id, role: UserRole.EMPLOYEE },
  });

  for (const employee of storeEmployees) {
    await prisma.readTask.create({
      data: {
        docId: storeDoc.id,
        versionId: storeVersion.id,
        userId: employee.id,
        scope: PublishScope.DEPARTMENT,
      },
    });
  }

  // 为所有员工创建信息安全制度的阅读任务
  const allEmployees = await prisma.userAccount.findMany({
    where: { role: UserRole.EMPLOYEE },
  });

  for (const employee of allEmployees) {
    await prisma.readTask.create({
      data: {
        docId: securityDoc.id,
        versionId: securityVersion.id,
        userId: employee.id,
        scope: PublishScope.ALL,
      },
    });

    await prisma.readTask.create({
      data: {
        docId: conductDoc.id,
        versionId: conductVersion.id,
        userId: employee.id,
        scope: PublishScope.ALL,
      },
    });
  }

  console.log("播种数据完成！");
  console.log("");
  console.log("=== 测试账号 ===");
  console.log("管理员: admin / admin123");
  console.log("员工1: employee1 / employee123 (门店运营部 - 张三)");
  console.log("员工2: employee2 / employee123 (门店运营部 - 李四)");
  console.log("员工3: employee3 / employee123 (技术研发部 - 王五)");
  console.log("员工4: employee4 / employee123 (人力资源部 - 赵六)");
  console.log("");
  console.log("=== 初始制度 ===");
  console.log("1. 信息安全制度 (全公司)");
  console.log("2. 员工行为规范 (全公司)");
  console.log("3. 门店运营规范 (门店运营部)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
