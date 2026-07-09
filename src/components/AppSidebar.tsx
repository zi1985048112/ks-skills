'use client';

import React, { useState, useEffect } from 'react';
import { Layout, Menu, Select, Space, Typography } from 'antd';
import {
  FileTextOutlined,
  BookOutlined,
  SettingOutlined,
  AlertOutlined,
} from '@ant-design/icons';
import { useRouter, usePathname } from 'next/navigation';
import type { User } from '@/lib/types';

const { Header, Sider } = Layout;
const { Text } = Typography;

const menuItems = [
  {
    key: '/issues',
    icon: <FileTextOutlined />,
    label: '问题单管理',
  },
  {
    key: '/knowledge',
    icon: <BookOutlined />,
    label: '知识库',
  },
  {
    key: '/settings',
    icon: <SettingOutlined />,
    label: '系统设置',
  },
];

export default function AppSidebar({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  useEffect(() => {
    fetch('/api/settings/users?pageSize=100')
      .then(res => res.json())
      .then(data => {
        setUsers(data.data || []);
        const saved = localStorage.getItem('currentUserId');
        if (saved && data.data?.some((u: User) => u.id === parseInt(saved))) {
          setCurrentUserId(saved);
        } else if (data.data?.length > 0) {
          setCurrentUserId(String(data.data[0].id));
          localStorage.setItem('currentUserId', String(data.data[0].id));
        }
      })
      .catch(() => {});
  }, []);

  const handleUserChange = (value: string) => {
    setCurrentUserId(value);
    localStorage.setItem('currentUserId', value);
  };

  const currentUser = users.find(u => String(u.id) === currentUserId);

  // Determine selected menu key based on pathname
  const selectedKey = menuItems.find(item => pathname.startsWith(item.key))?.key || '/issues';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="dark"
        width={220}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 100,
        }}
      >
        <div style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
        }}>
          <AlertOutlined style={{ fontSize: 24, color: '#1677ff', marginRight: collapsed ? 0 : 10 }} />
          {!collapsed && (
            <Text strong style={{ color: '#fff', fontSize: 16, whiteSpace: 'nowrap' }}>
              Oncall 工单系统
            </Text>
          )}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => router.push(key)}
          style={{ borderRight: 0, marginTop: 8 }}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : 220, transition: 'margin-left 0.2s' }}>
        <Header style={{
          background: '#fff',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
          position: 'sticky',
          top: 0,
          zIndex: 99,
        }}>
          <Space>
            <Text type="secondary" style={{ fontSize: 13 }}>当前用户：</Text>
            <Select
              value={currentUserId}
              onChange={handleUserChange}
              style={{ width: 160 }}
              size="small"
              options={users.map(u => ({
                label: `${u.name} (${u.department})`,
                value: String(u.id),
              }))}
            />
          </Space>
        </Header>
        <div style={{ padding: 24, minHeight: 'calc(100vh - 64px)' }}>
          {children}
        </div>
      </Layout>
    </Layout>
  );
}
