import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import type { User, PaginatedResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const keyword = searchParams.get('keyword') || '';

    let whereStr = '';
    let params: string[] = [];
    if (keyword) {
      whereStr = 'WHERE name LIKE ? OR email LIKE ? OR department LIKE ?';
      const kw = `%${keyword}%`;
      params = [kw, kw, kw];
    }

    const offset = (page - 1) * pageSize;
    const countResult = db.prepare(`SELECT COUNT(*) as total FROM users ${whereStr}`).get(...params) as { total: number };
    const data = db.prepare(`SELECT * FROM users ${whereStr} ORDER BY id ASC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as User[];

    const response: PaginatedResponse<User> = { data, total: countResult.total, page, pageSize };
    return NextResponse.json(response);
  } catch (error) {
    console.error('Failed to fetch users:', error);
    return NextResponse.json({ error: '获取用户列表失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = getDb();
    const body = await request.json();
    const { name, email, role, department } = body;

    if (!name) {
      return NextResponse.json({ error: '用户名不能为空' }, { status: 400 });
    }

    const result = db.prepare(
      'INSERT INTO users (name, email, role, department) VALUES (?, ?, ?, ?)'
    ).run(name, email || '', role || 'user', department || '');

    const newUser = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid) as User;
    return NextResponse.json({ success: true, data: newUser }, { status: 201 });
  } catch (error) {
    console.error('Failed to create user:', error);
    return NextResponse.json({ error: '创建用户失败' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const db = getDb();
    const body = await request.json();
    const { id, name, email, role, department } = body;

    if (!id) {
      return NextResponse.json({ error: '缺少用户ID' }, { status: 400 });
    }

    db.prepare(
      `UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email),
       role = COALESCE(?, role), department = COALESCE(?, department),
       updated_at = datetime('now', 'localtime') WHERE id = ?`
    ).run(name ?? null, email ?? null, role ?? null, department ?? null, id);

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User;
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Failed to update user:', error);
    return NextResponse.json({ error: '更新用户失败' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '缺少用户ID' }, { status: 400 });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete user:', error);
    return NextResponse.json({ error: '删除用户失败' }, { status: 500 });
  }
}
