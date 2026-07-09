'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Space, Tag, Select, Input, DatePicker, Card, Modal,
  Form, message, Tooltip, Popconfirm, Drawer, Descriptions, Badge, Row, Col,
} from 'antd';
import {
  PlusOutlined, ExportOutlined, ReloadOutlined, EyeOutlined,
  EditOutlined, DeleteOutlined, SearchOutlined, FilterOutlined,
} from '@ant-design/icons';
import type { Issue, User, Template } from '@/lib/types';
import type { ColumnsType } from 'antd/es/table';

const { RangePicker } = DatePicker;
const { TextArea } = Input;

const urgencyOptions = [
  { label: '紧急', value: 'urgent', color: 'red' },
  { label: '中等', value: 'medium', color: 'orange' },
  { label: '较低', value: 'low', color: 'green' },
];

const statusOptions = [
  { label: '待处理', value: 'pending', color: 'red' },
  { label: '处理中', value: 'processing', color: 'blue' },
  { label: '已解决', value: 'resolved', color: 'green' },
  { label: '已关闭', value: 'closed', color: 'default' },
];

const urgencyMap = Object.fromEntries(urgencyOptions.map(o => [o.value, o]));
const statusMap = Object.fromEntries(statusOptions.map(o => [o.value, o]));

export default function IssuesPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [users, setUsers] = useState<User[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);

  // Filters
  const [filterUrgency, setFilterUrgency] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterCreator, setFilterCreator] = useState<string>('');
  const [filterKeyword, setFilterKeyword] = useState<string>('');

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState<Issue | null>(null);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  // Detail drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailIssue, setDetailIssue] = useState<Issue | null>(null);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', String(pageSize));
      if (filterUrgency) params.set('urgency', filterUrgency);
      if (filterStatus) params.set('status', filterStatus);
      if (filterCreator) params.set('creator_name', filterCreator);
      if (filterKeyword) params.set('keyword', filterKeyword);

      const res = await fetch(`/api/issues?${params.toString()}`);
      const data = await res.json();
      setIssues(data.data || []);
      setTotal(data.total || 0);
    } catch {
      message.error('获取问题单列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filterUrgency, filterStatus, filterCreator, filterKeyword]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  useEffect(() => {
    // Load users and templates for filters and form
    fetch('/api/settings/users?pageSize=100').then(r => r.json()).then(d => setUsers(d.data || [])).catch(() => {});
    fetch('/api/settings/templates?pageSize=100').then(r => r.json()).then(d => setTemplates(d.data || [])).catch(() => {});
  }, []);

  const handleCreate = () => {
    setEditingIssue(null);
    form.resetFields();
    const savedUserId = localStorage.getItem('currentUserId');
    const currentUser = users.find(u => String(u.id) === savedUserId);
    if (currentUser) {
      form.setFieldsValue({ creator_id: currentUser.id, creator_name: currentUser.name });
    }
    setModalOpen(true);
  };

  const handleEdit = (issue: Issue) => {
    setEditingIssue(issue);
    let ccUsers: string[] = [];
    try { ccUsers = JSON.parse(issue.cc_users); } catch { ccUsers = []; }
    form.setFieldsValue({
      ...issue,
      cc_users: ccUsers,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const url = editingIssue ? `/api/issues/${editingIssue.id}` : '/api/issues';
      const method = editingIssue ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();

      if (data.success) {
        message.success(editingIssue ? '问题单更新成功' : '问题单创建成功');
        setModalOpen(false);
        fetchIssues();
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
      const res = await fetch(`/api/issues/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        message.success('删除成功');
        fetchIssues();
      }
    } catch {
      message.error('删除失败');
    }
  };

  const handleViewDetail = (issue: Issue) => {
    setDetailIssue(issue);
    setDrawerOpen(true);
  };

  const handleExport = async () => {
    try {
      const params = new URLSearchParams();
      if (filterUrgency) params.set('urgency', filterUrgency);
      if (filterStatus) params.set('status', filterStatus);

      const res = await fetch(`/api/issues/export?${params.toString()}`);
      if (!res.ok) throw new Error('Export failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `问题单_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);
      message.success('导出成功');
    } catch {
      message.error('导出失败');
    }
  };

  const columns: ColumnsType<Issue> = [
    {
      title: '问题单编号',
      dataIndex: 'issue_number',
      key: 'issue_number',
      width: 120,
      render: (text: string, record: Issue) => (
        <a onClick={() => handleViewDetail(record)} style={{ fontWeight: 500 }}>{text}</a>
      ),
    },
    {
      title: '模版标题',
      dataIndex: 'template_title',
      key: 'template_title',
      width: 130,
      ellipsis: true,
    },
    {
      title: '问题描述',
      dataIndex: 'description',
      key: 'description',
      width: 250,
      ellipsis: { showTitle: false },
      render: (text: string) => (
        <Tooltip title={text} placement="topLeft">
          <span>{text}</span>
        </Tooltip>
      ),
    },
    {
      title: '发起人',
      dataIndex: 'creator_name',
      key: 'creator_name',
      width: 100,
    },
    {
      title: '抄送人',
      dataIndex: 'cc_users',
      key: 'cc_users',
      width: 150,
      render: (text: string) => {
        try {
          const arr: string[] = JSON.parse(text);
          return arr.length > 0 ? arr.join(', ') : '-';
        } catch {
          return '-';
        }
      },
    },
    {
      title: '紧急程度',
      dataIndex: 'urgency',
      key: 'urgency',
      width: 100,
      filters: urgencyOptions.map(o => ({ text: o.label, value: o.value })),
      onFilter: (value, record) => record.urgency === value,
      render: (val: string) => {
        const opt = urgencyMap[val];
        return opt ? <Tag color={opt.color}>{opt.label}</Tag> : val;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      filters: statusOptions.map(o => ({ text: o.label, value: o.value })),
      onFilter: (value, record) => record.status === value,
      render: (val: string) => {
        const opt = statusMap[val];
        return opt ? <Badge status={val === 'pending' ? 'error' : val === 'processing' ? 'processing' : val === 'resolved' ? 'success' : 'default'} text={opt.label} /> : val;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      sorter: (a, b) => a.created_at.localeCompare(b.created_at),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看">
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)} />
          </Tooltip>
          <Tooltip title="编辑">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          </Tooltip>
          <Popconfirm title="确定删除此问题单？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
            <Tooltip title="删除">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>问题单管理</h2>
        <p>管理和追踪所有运维问题单</p>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col>
            <Select
              placeholder="紧急程度"
              allowClear
              style={{ width: 120 }}
              value={filterUrgency || undefined}
              onChange={v => { setFilterUrgency(v || ''); setPage(1); }}
              options={urgencyOptions.map(o => ({ label: o.label, value: o.value }))}
            />
          </Col>
          <Col>
            <Select
              placeholder="状态"
              allowClear
              style={{ width: 120 }}
              value={filterStatus || undefined}
              onChange={v => { setFilterStatus(v || ''); setPage(1); }}
              options={statusOptions.map(o => ({ label: o.label, value: o.value }))}
            />
          </Col>
          <Col>
            <Select
              placeholder="发起人"
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 140 }}
              value={filterCreator || undefined}
              onChange={v => { setFilterCreator(v || ''); setPage(1); }}
              options={users.map(u => ({ label: u.name, value: u.name }))}
            />
          </Col>
          <Col flex="auto">
            <Input
              placeholder="搜索编号/标题/描述"
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
              allowClear
              value={filterKeyword}
              onChange={e => setFilterKeyword(e.target.value)}
              onPressEnter={() => { setPage(1); fetchIssues(); }}
              style={{ maxWidth: 280 }}
            />
          </Col>
          <Col>
            <Space>
              <Button icon={<ReloadOutlined />} onClick={() => fetchIssues()}>刷新</Button>
              <Button icon={<ExportOutlined />} onClick={handleExport}>导出</Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>创建问题单</Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card bodyStyle={{ padding: 0 }}>
        <Table
          columns={columns}
          dataSource={issues}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1300 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
          size="middle"
        />
      </Card>

      {/* Create/Edit Modal */}
      <Modal
        title={editingIssue ? `编辑问题单 ${editingIssue.issue_number}` : '创建问题单'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        width={640}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="template_id" label="模版标题" rules={[{ required: true, message: '请选择模版' }]}>
            <Select
              placeholder="选择问题模版"
              showSearch
              optionFilterProp="label"
              onChange={(val, opt) => {
                form.setFieldValue('template_title', (opt as { label: string })?.label || '');
              }}
              options={templates.map(t => ({ label: t.title, value: t.id }))}
            />
          </Form.Item>
          <Form.Item name="template_title" hidden>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="问题描述" rules={[{ required: true, message: '请输入问题描述' }]}>
            <TextArea rows={4} placeholder="请详细描述问题现象、影响范围、已尝试的排查步骤等" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="creator_id" label="发起人" rules={[{ required: true, message: '请选择发起人' }]}>
                <Select
                  placeholder="选择发起人"
                  showSearch
                  optionFilterProp="label"
                  onChange={(val) => {
                    const user = users.find(u => u.id === val);
                    form.setFieldValue('creator_name', user?.name || '');
                  }}
                  options={users.map(u => ({ label: `${u.name} (${u.department})`, value: u.id }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="creator_name" hidden>
                <Input />
              </Form.Item>
              <Form.Item name="cc_users" label="抄送人">
                <Select
                  mode="multiple"
                  placeholder="选择抄送人"
                  showSearch
                  optionFilterProp="label"
                  options={users.map(u => ({ label: u.name, value: u.name }))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="urgency" label="紧急程度" initialValue="medium" rules={[{ required: true }]}>
                <Select options={urgencyOptions.map(o => ({ label: o.label, value: o.value }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="状态" initialValue="pending" rules={[{ required: true }]}>
                <Select options={statusOptions.map(o => ({ label: o.label, value: o.value }))} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Detail Drawer */}
      <Drawer
        title={detailIssue ? `问题单详情 - ${detailIssue.issue_number}` : '问题单详情'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={560}
      >
        {detailIssue && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="问题单编号">{detailIssue.issue_number}</Descriptions.Item>
            <Descriptions.Item label="模版标题">{detailIssue.template_title || '-'}</Descriptions.Item>
            <Descriptions.Item label="问题描述">
              <div style={{ whiteSpace: 'pre-wrap', maxHeight: 200, overflow: 'auto' }}>
                {detailIssue.description || '-'}
              </div>
            </Descriptions.Item>
            <Descriptions.Item label="发起人">{detailIssue.creator_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="抄送人">
              {(() => {
                try {
                  const arr: string[] = JSON.parse(detailIssue.cc_users);
                  return arr.length > 0 ? arr.join(', ') : '-';
                } catch { return '-'; }
              })()}
            </Descriptions.Item>
            <Descriptions.Item label="紧急程度">
              {urgencyMap[detailIssue.urgency] ? (
                <Tag color={urgencyMap[detailIssue.urgency].color}>{urgencyMap[detailIssue.urgency].label}</Tag>
              ) : detailIssue.urgency}
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              {statusMap[detailIssue.status] ? (
                <Badge
                  status={detailIssue.status === 'pending' ? 'error' : detailIssue.status === 'processing' ? 'processing' : detailIssue.status === 'resolved' ? 'success' : 'default'}
                  text={statusMap[detailIssue.status].label}
                />
              ) : detailIssue.status}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">{detailIssue.created_at}</Descriptions.Item>
            <Descriptions.Item label="更新时间">{detailIssue.updated_at}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
