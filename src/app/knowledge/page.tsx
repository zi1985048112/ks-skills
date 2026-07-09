'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Button, Space, Input, Modal, Form, message, Tag,
  Drawer, Descriptions, Popconfirm, Tooltip, Upload, Select, Row, Col,
} from 'antd';
import {
  PlusOutlined, SearchOutlined, EyeOutlined, EditOutlined,
  DeleteOutlined, UploadOutlined, BookOutlined, ReloadOutlined,
  FileTextOutlined, FileMarkdownOutlined, FileWordOutlined, FilePdfOutlined,
} from '@ant-design/icons';
import type { KnowledgeItem } from '@/lib/types';
import type { ColumnsType } from 'antd/es/table';

const { TextArea } = Input;

const categoryColors: Record<string, string> = {
  '运维手册': 'blue',
  '技术文档': 'green',
  '安全文档': 'red',
  '最佳实践': 'purple',
  '故障案例': 'orange',
};

function getFileIcon(fileType: string) {
  if (fileType?.includes('pdf')) return <FilePdfOutlined style={{ color: '#ff4d4f' }} />;
  if (fileType?.includes('word') || fileType?.includes('doc')) return <FileWordOutlined style={{ color: '#2b579a' }} />;
  if (fileType?.includes('markdown') || fileType?.includes('md')) return <FileMarkdownOutlined style={{ color: '#52c41a' }} />;
  return <FileTextOutlined style={{ color: '#1677ff' }} />;
}

// Simple markdown to HTML converter
function renderMarkdown(content: string): string {
  if (!content) return '';
  let html = content
    // Code blocks
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
    // Headers
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    // Bold and italic
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Inline code
    .replace(/`(.+?)`/g, '<code>$1</code>')
    // Lists
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>')
    // Blockquote
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    // Line breaks
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>');

  // Wrap consecutive li elements in ul
  html = html.replace(/(<li>[\s\S]*?<\/li>)/g, '<ul>$1</ul>');
  html = html.replace(/<\/ul>\s*<ul>/g, '');

  return `<p>${html}</p>`;
}

export default function KnowledgePage() {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  // Detail drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<KnowledgeItem | null>(null);

  const categories = ['运维手册', '技术文档', '安全文档', '最佳实践', '故障案例'];

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', String(pageSize));
      if (keyword) params.set('keyword', keyword);
      if (filterCategory) params.set('category', filterCategory);

      const res = await fetch(`/api/knowledge?${params.toString()}`);
      const data = await res.json();
      setItems(data.data || []);
      setTotal(data.total || 0);
    } catch {
      message.error('获取知识库列表失败');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, keyword, filterCategory]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleCreate = () => {
    setEditingItem(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (item: KnowledgeItem) => {
    setEditingItem(item);
    form.setFieldsValue(item);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const url = editingItem ? `/api/knowledge/${editingItem.id}` : '/api/knowledge';
      const method = editingItem ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();

      if (data.success) {
        message.success(editingItem ? '文档更新成功' : '文档创建成功');
        setModalOpen(false);
        fetchItems();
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
      const res = await fetch(`/api/knowledge/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        message.success('删除成功');
        fetchItems();
      }
    } catch {
      message.error('删除失败');
    }
  };

  const handleViewDetail = (item: KnowledgeItem) => {
    setDetailItem(item);
    setDrawerOpen(true);
  };

  const handleFileImport = async (file: File) => {
    try {
      const content = await file.text();
      const ext = file.name.split('.').pop()?.toLowerCase() || '';

      form.setFieldsValue({
        title: file.name.replace(/\.[^.]+$/, ''),
        content: content,
        file_name: file.name,
        file_type: ext,
        file_size: file.size,
      });

      if (ext === 'md' || ext === 'markdown') {
        form.setFieldValue('category', '技术文档');
      }

      message.success(`文件 "${file.name}" 已导入，请补充信息后提交`);
    } catch {
      message.error('文件读取失败');
    }
    return false; // prevent default upload
  };

  const columns: ColumnsType<KnowledgeItem> = [
    {
      title: '文档标题',
      dataIndex: 'title',
      key: 'title',
      width: 250,
      render: (text: string, record: KnowledgeItem) => (
        <Space>
          {getFileIcon(record.file_type)}
          <a onClick={() => handleViewDetail(record)} style={{ fontWeight: 500 }}>{text}</a>
        </Space>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: { showTitle: false },
      render: (text: string) => (
        <Tooltip title={text}><span>{text || '-'}</span></Tooltip>
      ),
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: 120,
      render: (cat: string) => cat ? <Tag color={categoryColors[cat] || 'default'}>{cat}</Tag> : '-',
    },
    {
      title: '文件类型',
      dataIndex: 'file_type',
      key: 'file_type',
      width: 100,
      render: (type: string) => type ? <Tag>{type.toUpperCase()}</Tag> : <Tag>在线文档</Tag>,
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
      width: 120,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看">
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)} />
          </Tooltip>
          <Tooltip title="编辑">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          </Tooltip>
          <Popconfirm title="确定删除此文档？" onConfirm={() => handleDelete(record.id)} okText="确定" cancelText="取消">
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
        <h2>知识库</h2>
        <p>运维知识文档管理与检索</p>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col>
            <Select
              placeholder="文档分类"
              allowClear
              style={{ width: 140 }}
              value={filterCategory || undefined}
              onChange={v => { setFilterCategory(v || ''); setPage(1); }}
              options={categories.map(c => ({ label: c, value: c }))}
            />
          </Col>
          <Col flex="auto">
            <Input
              placeholder="搜索文档标题/内容"
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
              allowClear
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              onPressEnter={() => { setPage(1); fetchItems(); }}
              style={{ maxWidth: 320 }}
            />
          </Col>
          <Col>
            <Space>
              <Button icon={<ReloadOutlined />} onClick={() => fetchItems()}>刷新</Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>新建文档</Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card bodyStyle={{ padding: 0 }}>
        <Table
          columns={columns}
          dataSource={items}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
          size="middle"
        />
      </Card>

      {/* Create/Edit Modal */}
      <Modal
        title={editingItem ? `编辑文档 - ${editingItem.title}` : '新建知识库文档'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        width={720}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          {!editingItem && (
            <Form.Item label="导入文件">
              <Upload
                beforeUpload={handleFileImport}
                showUploadList={false}
                accept=".md,.markdown,.txt,.pdf,.doc,.docx"
              >
                <Button icon={<UploadOutlined />}>选择文件 (支持 Markdown/TXT/PDF/Word)</Button>
              </Upload>
            </Form.Item>
          )}
          <Row gutter={16}>
            <Col span={16}>
              <Form.Item name="title" label="文档标题" rules={[{ required: true, message: '请输入标题' }]}>
                <Input placeholder="输入文档标题" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="category" label="分类">
                <Select
                  placeholder="选择分类"
                  allowClear
                  options={categories.map(c => ({ label: c, value: c }))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="description" label="描述">
            <Input placeholder="简要描述文档内容" />
          </Form.Item>
          <Form.Item name="content" label="文档内容" rules={[{ required: true, message: '请输入文档内容' }]}>
            <TextArea rows={12} placeholder="支持 Markdown 格式" style={{ fontFamily: 'monospace' }} />
          </Form.Item>
          <Form.Item name="file_name" hidden><Input /></Form.Item>
          <Form.Item name="file_type" hidden><Input /></Form.Item>
          <Form.Item name="file_size" hidden><Input /></Form.Item>
        </Form>
      </Modal>

      {/* Detail Drawer */}
      <Drawer
        title={detailItem?.title || '文档详情'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={680}
      >
        {detailItem && (
          <>
            <Descriptions column={2} size="small" style={{ marginBottom: 24 }}>
              <Descriptions.Item label="分类">
                {detailItem.category ? <Tag color={categoryColors[detailItem.category] || 'default'}>{detailItem.category}</Tag> : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="文件类型">
                {detailItem.file_type ? <Tag>{detailItem.file_type.toUpperCase()}</Tag> : <Tag>在线文档</Tag>}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>{detailItem.created_at}</Descriptions.Item>
              {detailItem.description && (
                <Descriptions.Item label="描述" span={2}>{detailItem.description}</Descriptions.Item>
              )}
            </Descriptions>
            <Card
              title={<Space><BookOutlined />文档内容</Space>}
              size="small"
            >
              <div
                className="knowledge-content"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(detailItem.content) }}
              />
            </Card>
          </>
        )}
      </Drawer>
    </div>
  );
}
