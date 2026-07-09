import type { Metadata } from 'next';
import { Inspector } from 'react-dev-inspector';
import './globals.css';
import AntdProvider from '@/components/AntdProvider';
import AppSidebar from '@/components/AppSidebar';

export const metadata: Metadata = {
  title: 'Oncall 工单管理系统',
  description: '企业级运维工单后台管理系统',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

  return (
    <html lang="zh-CN">
      <body className={`antialiased`}>
        {isDev && <Inspector />}
        <AntdProvider>
          <AppSidebar>
            {children}
          </AppSidebar>
        </AntdProvider>
      </body>
    </html>
  );
}
