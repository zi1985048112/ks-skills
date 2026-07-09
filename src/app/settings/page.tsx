'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, Tabs, Table, Button, Space, Input, Modal, Form, message, Tag,
  Popconfirm, Tooltip, Select, Row, Col, Switch, Descriptions,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined,
  FileTextOutlined, SettingOutlined, SearchOutlined, ReloadOutlined,
} from '@ant-design/icons';
import type { User, Template, SystemConfig } from '@/lib/types';
import type { ColumnsType } from 'antd/es/table';

const { TextArea } = Input;

// ============ Users Tab ============
function UsersTab() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', String(pageSize));
      if (keyword) params.set('keyword', keyword);

      const res = await fetch(`/api/settings/users?${params.toString()}`);
      const data = await res.json();
      setUsers(data.data || []);
      setTotal(data.total || 0);
    } catch {
      message.error('获取用户列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, keyword]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleCreate = () => {
    setEditingUser(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    form.setFieldsValue(user);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const url = '/api/settings/users';
      const method = editingUser ? 'PUT' : 'POST';
      const body = editingUser ? { ...values, id: editingUser.id } : values;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success) {
        message.success(editingUser ? '用户更新成功' : '用户创建成功');
        setModalOpen(false);
        fetchUsers();
      } else {
        message.error(data.error || '操作失败');
      }
    } catch {
      // validation error
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/settings/users?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        message.success('删除成功');
        fetchUsers();
      }
    } catch {
      message.error('删除失败');
    }
  };

  const columns: ColumnsType<User> = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '姓名', dataIndex: 'name', key: 'name', width: 120 },
    { title: '邮箱', dataIndex: 'email', key: 'email', width: 200 },
    {
      title: '角色', dataIndex: 'role', key: 'role', width: 100,
      render: (role: string) => <Tag color={role === 'admin' ? 'blue' : 'default'}>{role === 'admin' ? '管理员' : '普通用户'}</Tag>,
    },
    { title: '部门', dataIndex: 'department', key: 'department', width: 120 },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at', width: 170 },
    {
      title: '操作', key: 'action', width: 100,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="编辑">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          </Tooltip>
          <Popconfirm title="确定删除此用户？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Tooltip title="删除">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Col>
          <Space>
            <Input
              placeholder="搜索用户"
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
              allowClear
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              onPressEnter={() => { setPage(1); fetchUsers(); }}
              style={{ width: 240 }}
            />
            <Button icon={<ReloadOutlined />} onClick={() => fetchUsers()}>刷新</Button>
          </Space>
        </Col>
        <Col>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>添加用户</Button>
        </Col>
      </Row>
      <Table
        columns={columns}
        dataSource={users}
        rowKey="id"
        loading={loading}
        pagination={{
          current: page, pageSize, total, showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
        size="middle"
      />
      <Modal
        title={editingUser ? '编辑用户' : '添加用户'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="输入用户姓名" />
          </Form.Item>
          <Form.Item name="email" label="邮箱">
            <Input placeholder="输入邮箱地址" />
          </Form.Item>
          <Form.Item name="role" label="角色" initialValue="user">
            <Select options={[{ label: '管理员', value: 'admin' }, { label: '普通用户', value: 'user' }]} />
          </Form.Item>
          <Form.Item name="department" label="部门">
            <Input placeholder="输入所属部门" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

// ============ Templates Tab ============
function TemplatesTab() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const categories = ['网络', '基础设施', '应用', '安全', '监控', '其他'];

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', String(pageSize));
      if (keyword) params.set('keyword', keyword);

      const res = await fetch(`/api/settings/templates?${params.toString()}`);
      const data = await res.json();
      setTemplates(data.data || []);
      setTotal(data.total || 0);
    } catch {
      message.error('获取模版列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, keyword]);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const handleCreate = () => {
    setEditingTemplate(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (tpl: Template) => {
    setEditingTemplate(tpl);
    form.setFieldsValue(tpl);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const url = '/api/settings/templates';
      const method = editingTemplate ? 'PUT' : 'POST';
      const body = editingTemplate ? { ...values, id: editingTemplate.id } : values;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success) {
        message.success(editingTemplate ? '模版更新成功' : '模版创建成功');
        setModalOpen(false);
        fetchTemplates();
      } else {
        message.error(data.error || '操作失败');
      }
    } catch {
      // validation error
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/settings/templates?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        message.success('删除成功');
        fetchTemplates();
      }
    } catch {
      message.error('删除失败');
    }
  };

  const columns: ColumnsType<Template> = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '模版标题', dataIndex: 'title', key: 'title', width: 180 },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    {
      title: '分类', dataIndex: 'category', key: 'category', width: 100,
      render: (cat: string) => cat ? <Tag>{cat}</Tag> : '-',
    },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at', width: 170 },
    {
      title: '操作', key: 'action', width: 100,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="编辑">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          </Tooltip>
          <Popconfirm title="确定删除此模版？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Tooltip title="删除">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Col>
          <Space>
            <Input
              placeholder="搜索模版"
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
              allowClear
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              onPressEnter={() => { setPage(1); fetchTemplates(); }}
              style={{ width: 240 }}
            />
            <Button icon={<ReloadOutlined />} onClick={() => fetchTemplates()}>刷新</Button>
          </Space>
        </Col>
        <Col>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>新建模版</Button>
        </Col>
      </Row>
      <Table
        columns={columns}
        dataSource={templates}
        rowKey="id"
        loading={loading}
        pagination={{
          current: page, pageSize, total, showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
        size="middle"
      />
      <Modal
        title={editingTemplate ? '编辑模版' : '新建模版'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="title" label="模版标题" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="输入模版标题" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <TextArea rows={3} placeholder="描述模版适用场景" />
          </Form.Item>
          <Form.Item name="category" label="分类">
            <Select
              placeholder="选择分类"
              allowClear
              options={categories.map(c => ({ label: c, value: c }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

// ============ Config Tab ============
function ConfigTab() {
  const [configs, setConfigs] = useState<SystemConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editValues, setEditValues] = useState<Record<string, string>>({});

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/config');
      const data = await res.json();
      const items: SystemConfig[] = data.data || [];
      setConfigs(items);
      const vals: Record<string, string> = {};
      items.forEach(c => { vals[c.key] = c.value; });
      setEditValues(vals);
    } catch {
      message.error('获取配置失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchConfigs(); }, [fetchConfigs]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const configsArr = Object.entries(editValues).map(([key, value]) => ({ key, value }));
      const res = await fetch('/api/settings/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs: configsArr }),
      });
      const data = await res.json();
      if (data.success) {
        message.success('配置保存成功');
        fetchConfigs();
      }
    } catch {
      message.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 16, textAlign: 'right' }}>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchConfigs()}>刷新</Button>
          <Button type="primary" onClick={handleSave} loading={saving}>保存配置</Button>
        </Space>
      </div>
      <Card loading={loading}>
        {configs.map(config => (
          <Row key={config.key} gutter={16} align="middle" style={{ marginBottom: 16 }}>
            <Col span={6}>
              <strong>{config.description || config.key}</strong>
              <br />
              <span style={{ fontSize: 12, color: '#8c8c8c' }}>{config.key}</span>
            </Col>
            <Col span={12}>
              {config.key === 'notification_enabled' ? (
                <Switch
                  checked={editValues[config.key] === 'true'}
                  onChange={v => setEditValues(prev => ({ ...prev, [config.key]: String(v) }))}
                  checkedChildren="开启"
                  unCheckedChildren="关闭"
                />
              ) : (
                <Input
                  value={editValues[config.key] || ''}
                  onChange={e => setEditValues(prev => ({ ...prev, [config.key]: e.target.value }))}
                  placeholder={config.description}
                />
              )}
            </Col>
            <Col span={6}>
              <Tag color="blue">{config.key === 'notification_enabled' ? '布尔值' : '文本'}</Tag>
            </Col>
          </Row>
        ))}
      </Card>
    </div>
  );
}

// ============ Main Settings Page ============
export default function SettingsPage() {
  return (
    <div>
      <div className="page-header">
        <h2>系统设置</h2>
        <p>管理用户、模版和系统配置</p>
      </div>
      <Card>
        <Tabs
          defaultActiveKey="users"
          items={[
            {
              key: 'users',
              label: <span><UserOutlined /> 用户管理</span>,
              children: <UsersTab />,
            },
            {
              key: 'templates',
              label: <span><FileTextOutlined /> 模版管理</span>,
              children: <TemplatesTab />,
            },
            {
              key: 'config',
              label: <span><SettingOutlined /> 系统配置</span>,
              children: <ConfigTab />,
            },
          ]}
        />
      </Card>
    </div>
  );
}
