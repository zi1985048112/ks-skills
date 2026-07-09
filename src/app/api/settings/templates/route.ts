import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import type { Template, PaginatedResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const keyword = searchParams.get('keyword') || '';

    let whereStr = '';
    let params: string[] = [];
    if (keyword) {
      whereStr = 'WHERE title LIKE ? OR description LIKE ? OR category LIKE ?';
      const kw = `%${keyword}%`;
      params = [kw, kw, kw];
    }

    const offset = (page - 1) * pageSize;
    const countResult = db.prepare(`SELECT COUNT(*) as total FROM templates ${whereStr}`).get(...params) as { total: number };
    const data = db.prepare(`SELECT * FROM templates ${whereStr} ORDER BY id ASC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Template[];

    const response: PaginatedResponse<Template> = { data, total: countResult.total, page, pageSize };
    return NextResponse.json(response);
  } catch (error) {
    console.error('Failed to fetch templates:', error);
    return NextResponse.json({ error: '获取模版列表失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = getDb();
    const body = await request.json();
    const { title, description, category } = body;

    if (!title) {
      return NextResponse.json({ error: '模版标题不能为空' }, { status: 400 });
    }

    const result = db.prepare(
      'INSERT INTO templates (title, description, category) VALUES (?, ?, ?)'
    ).run(title, description || '', category || '');

    const newTemplate = db.prepare('SELECT * FROM templates WHERE id = ?').get(result.lastInsertRowid) as Template;
    return NextResponse.json({ success: true, data: newTemplate }, { status: 201 });
  } catch (error) {
    console.error('Failed to create template:', error);
    return NextResponse.json({ error: '创建模版失败' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const db = getDb();
    const body = await request.json();
    const { id, title, description, category } = body;

    if (!id) {
      return NextResponse.json({ error: '缺少模版ID' }, { status: 400 });
    }

    db.prepare(
      `UPDATE templates SET title = COALESCE(?, title), description = COALESCE(?, description),
       category = COALESCE(?, category), updated_at = datetime('now', 'localtime') WHERE id = ?`
    ).run(title ?? null, description ?? null, category ?? null, id);

    const updated = db.prepare('SELECT * FROM templates WHERE id = ?').get(id) as Template;
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Failed to update template:', error);
    return NextResponse.json({ error: '更新模版失败' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '缺少模版ID' }, { status: 400 });
    }

    db.prepare('DELETE FROM templates WHERE id = ?').run(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete template:', error);
    return NextResponse.json({ error: '删除模版失败' }, { status: 500 });
  }
}
