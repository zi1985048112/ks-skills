import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'oncall.db');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Singleton database connection
let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initTables(db);
    seedData(db);
  }
  return db;
}

function initTables(database: Database.Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      role TEXT DEFAULT 'user',
      department TEXT DEFAULT '',
      avatar TEXT DEFAULT '',
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT DEFAULT '',
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      issue_number TEXT UNIQUE NOT NULL,
      template_id INTEGER,
      template_title TEXT DEFAULT '',
      description TEXT DEFAULT '',
      creator_id INTEGER,
      creator_name TEXT DEFAULT '',
      cc_users TEXT DEFAULT '[]',
      urgency TEXT DEFAULT 'medium',
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE SET NULL,
      FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS knowledge_base (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT DEFAULT '',
      content TEXT DEFAULT '',
      file_name TEXT DEFAULT '',
      file_type TEXT DEFAULT '',
      file_size INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS system_config (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT DEFAULT '',
      description TEXT DEFAULT ''
    );
  `);
}

function seedData(database: Database.Database): void {
  // Check if data already exists
  const userCount = database.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count > 0) return;

  // Seed users
  const insertUser = database.prepare(
    'INSERT INTO users (name, email, role, department) VALUES (?, ?, ?, ?)'
  );
  insertUser.run('张管理', 'admin@oncall.com', 'admin', '运维部');
  insertUser.run('李工程', 'ligongcheng@oncall.com', 'user', '运维部');
  insertUser.run('王开发', 'wangkaifa@oncall.com', 'user', '研发部');
  insertUser.run('赵测试', 'zhaoceshi@oncall.com', 'user', '质量部');
  insertUser.run('孙产品', 'sunpinchan@oncall.com', 'user', '产品部');

  // Seed templates
  const insertTemplate = database.prepare(
    'INSERT INTO templates (title, description, category) VALUES (?, ?, ?)'
  );
  insertTemplate.run('网络故障', '网络设备或连接异常导致服务不可用', '网络');
  insertTemplate.run('服务器异常', '服务器硬件或操作系统异常', '基础设施');
  insertTemplate.run('应用Bug', '应用程序功能缺陷或性能问题', '应用');
  insertTemplate.run('安全事件', '安全漏洞、入侵检测或数据泄露', '安全');
  insertTemplate.run('数据库故障', '数据库服务异常或性能问题', '基础设施');
  insertTemplate.run('监控告警', '监控系统触发的告警事件', '监控');

  // Seed issues
  const insertIssue = database.prepare(
    `INSERT INTO issues (issue_number, template_id, template_title, description, creator_id, creator_name, cc_users, urgency, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertIssue.run('OC-001', 1, '网络故障', '核心交换机出现丢包现象，影响办公网络稳定性。已持续30分钟，多个楼层反馈网络卡顿。', 2, '李工程', '["张管理","王开发"]', 'urgent', 'processing');
  insertIssue.run('OC-002', 3, '应用Bug', '用户登录页面在Safari浏览器下出现样式错乱，部分按钮无法点击。影响约10%的用户。', 3, '王开发', '["李工程"]', 'medium', 'pending');
  insertIssue.run('OC-003', 2, '服务器异常', '生产环境Web-03服务器CPU使用率持续超过90%，疑似内存泄漏。需要排查并重启服务。', 2, '李工程', '["张管理","赵测试"]', 'urgent', 'resolved');
  insertIssue.run('OC-004', 4, '安全事件', 'WAF检测到针对API接口的SQL注入攻击尝试，来源IP已封禁。需要评估是否有数据泄露风险。', 1, '张管理', '["李工程","王开发","赵测试"]', 'urgent', 'processing');
  insertIssue.run('OC-005', 5, '数据库故障', 'MySQL主从复制延迟超过5分钟，可能导致读写不一致。需要检查复制链路和网络状况。', 2, '李工程', '["张管理"]', 'medium', 'pending');
  insertIssue.run('OC-006', 6, '监控告警', 'Redis集群节点redis-02内存使用率达到85%，触发预警阈值。需要评估扩容方案。', 4, '赵测试', '["李工程"]', 'low', 'closed');
  insertIssue.run('OC-007', 3, '应用Bug', '订单导出功能在数据量超过1万条时超时，需要优化查询性能或改为异步导出。', 5, '孙产品', '["王开发","李工程"]', 'medium', 'pending');
  insertIssue.run('OC-008', 1, '网络故障', 'CDN节点华南区域回源率异常升高，可能导致页面加载缓慢。需要联系CDN服务商排查。', 2, '李工程', '["张管理"]', 'low', 'closed');

  // Seed knowledge base
  const insertKB = database.prepare(
    `INSERT INTO knowledge_base (title, description, category, content, file_name, file_type)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  insertKB.run('网络故障排查手册', '常见网络故障的排查步骤和解决方案', '运维手册', '# 网络故障排查手册\n\n## 1. 物理层排查\n- 检查网线连接是否正常\n- 检查交换机指示灯状态\n- 确认光纤链路是否正常\n\n## 2. 网络层排查\n- ping 测试连通性\n- traceroute 定位故障节点\n- 检查路由表配置\n\n## 3. 应用层排查\n- DNS 解析测试\n- 端口连通性测试\n- 防火墙规则检查\n\n## 4. 常见解决方案\n- 重启网络设备\n- 更换故障网线/光模块\n- 调整ACL规则', '', '');
  insertKB.run('服务器运维规范', '服务器日常运维操作规范和最佳实践', '运维手册', '# 服务器运维规范\n\n## 1. 日常巡检\n- CPU/内存/磁盘使用率检查\n- 系统日志审查\n- 安全补丁更新状态\n\n## 2. 变更管理\n- 变更前备份\n- 变更窗口选择\n- 回滚方案准备\n\n## 3. 应急响应\n- 故障分级标准\n- 响应时间要求\n- 升级流程', '', '');
  insertKB.run('MySQL主从复制故障处理', 'MySQL主从复制常见问题和处理方法', '技术文档', '# MySQL主从复制故障处理\n\n## 常见错误\n\n### 1. 复制延迟\n```sql\nSHOW SLAVE STATUS;\n-- 检查 Seconds_Behind_Master\n```\n\n### 2. 复制中断\n```sql\n-- 查看错误信息\nSHOW SLAVE STATUS\\G\n-- 跳过错误（谨慎使用）\nSET GLOBAL sql_slave_skip_counter = 1;\nSTART SLAVE;\n```\n\n### 3. 数据不一致\n- 使用 pt-table-checksum 校验\n- 重新同步指定表', '', '');
  insertKB.run('安全事件应急响应流程', '安全事件的分级标准和应急响应流程', '安全文档', '# 安全事件应急响应流程\n\n## 事件分级\n- P0: 核心数据泄露/系统被入侵\n- P1: 服务被DDoS/漏洞被利用\n- P2: 异常访问/可疑行为\n- P3: 安全扫描/低风险告警\n\n## 响应流程\n1. 发现与报告\n2. 初步评估\n3. 遏制措施\n4. 根因分析\n5. 修复与恢复\n6. 复盘总结', '', '');

  // Seed system config
  const insertConfig = database.prepare(
    'INSERT INTO system_config (key, value, description) VALUES (?, ?, ?)'
  );
  insertConfig.run('system_name', 'Oncall工单管理系统', '系统名称');
  insertConfig.run('issue_prefix', 'OC', '问题单编号前缀');
  insertConfig.run('default_urgency', 'medium', '默认紧急程度');
  insertConfig.run('notification_enabled', 'true', '是否启用通知');
  insertConfig.run('auto_close_days', '30', '自动关闭天数');
}

export default getDb;
