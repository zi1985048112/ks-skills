import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import type { SystemConfig } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = getDb();
    const configs = db.prepare('SELECT * FROM system_config ORDER BY id ASC').all() as SystemConfig[];
    return NextResponse.json({ data: configs });
  } catch (error) {
    console.error('Failed to fetch system config:', error);
    return NextResponse.json({ error: '获取系统配置失败' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const db = getDb();
    const body = await request.json();
    const { configs } = body as { configs: Array<{ key: string; value: string }> };

    if (!configs || !Array.isArray(configs)) {
      return NextResponse.json({ error: '配置数据格式错误' }, { status: 400 });
    }

    const updateStmt = db.prepare('UPDATE system_config SET value = ? WHERE key = ?');
    const updateMany = db.transaction((items: Array<{ key: string; value: string }>) => {
      for (const item of items) {
        updateStmt.run(item.value, item.key);
      }
    });

    updateMany(configs);

    const updated = db.prepare('SELECT * FROM system_config ORDER BY id ASC').all() as SystemConfig[];
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Failed to update system config:', error);
    return NextResponse.json({ error: '更新系统配置失败' }, { status: 500 });
  }
}
