import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import type { KnowledgeItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;
    const item = db.prepare('SELECT * FROM knowledge_base WHERE id = ?').get(id) as KnowledgeItem | undefined;

    if (!item) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    return NextResponse.json({ data: item });
  } catch (error) {
    console.error('Failed to fetch knowledge item:', error);
    return NextResponse.json({ error: '获取文档详情失败' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;
    const body = await request.json();

    const { title, description, category, content } = body;

    const existing = db.prepare('SELECT * FROM knowledge_base WHERE id = ?').get(id) as KnowledgeItem | undefined;
    if (!existing) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    db.prepare(
      `UPDATE knowledge_base SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        category = COALESCE(?, category),
        content = COALESCE(?, content),
        updated_at = datetime('now', 'localtime')
       WHERE id = ?`
    ).run(
      title ?? null,
      description ?? null,
      category ?? null,
      content ?? null,
      id
    );

    const updated = db.prepare('SELECT * FROM knowledge_base WHERE id = ?').get(id) as KnowledgeItem;
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Failed to update knowledge item:', error);
    return NextResponse.json({ error: '更新文档失败' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;

    const existing = db.prepare('SELECT * FROM knowledge_base WHERE id = ?').get(id) as KnowledgeItem | undefined;
    if (!existing) {
      return NextResponse.json({ error: '文档不存在' }, { status: 404 });
    }

    db.prepare('DELETE FROM knowledge_base WHERE id = ?').run(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete knowledge item:', error);
    return NextResponse.json({ error: '删除文档失败' }, { status: 500 });
  }
}
