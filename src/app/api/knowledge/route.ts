import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import type { KnowledgeItem, PaginatedResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);

    const keyword = searchParams.get('keyword') || '';
    const category = searchParams.get('category') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');

    let whereClauses: string[] = [];
    let params: string[] = [];

    if (keyword) {
      whereClauses.push('(title LIKE ? OR description LIKE ? OR content LIKE ?)');
      const kw = `%${keyword}%`;
      params.push(kw, kw, kw);
    }
    if (category) {
      whereClauses.push('category = ?');
      params.push(category);
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const offset = (page - 1) * pageSize;

    const countResult = db.prepare(`SELECT COUNT(*) as total FROM knowledge_base ${whereStr}`).get(...params) as { total: number };
    const total = countResult.total;

    const data = db.prepare(
      `SELECT * FROM knowledge_base ${whereStr} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    ).all(...params, pageSize, offset) as KnowledgeItem[];

    const response: PaginatedResponse<KnowledgeItem> = { data, total, page, pageSize };
    return NextResponse.json(response);
  } catch (error) {
    console.error('Failed to fetch knowledge base:', error);
    return NextResponse.json({ error: '获取知识库列表失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = getDb();
    const body = await request.json();

    const { title, description, category, content, file_name, file_type, file_size } = body;

    if (!title) {
      return NextResponse.json({ error: '标题不能为空' }, { status: 400 });
    }

    const result = db.prepare(
      `INSERT INTO knowledge_base (title, description, category, content, file_name, file_type, file_size)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      title,
      description || '',
      category || '',
      content || '',
      file_name || '',
      file_type || '',
      file_size || 0
    );

    const newItem = db.prepare('SELECT * FROM knowledge_base WHERE id = ?').get(result.lastInsertRowid) as KnowledgeItem;
    return NextResponse.json({ success: true, data: newItem }, { status: 201 });
  } catch (error) {
    console.error('Failed to create knowledge item:', error);
    return NextResponse.json({ error: '创建知识库文档失败' }, { status: 500 });
  }
}
