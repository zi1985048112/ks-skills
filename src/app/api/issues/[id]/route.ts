import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import type { Issue } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;
    const issue = db.prepare('SELECT * FROM issues WHERE id = ?').get(id) as Issue | undefined;

    if (!issue) {
      return NextResponse.json({ error: '问题单不存在' }, { status: 404 });
    }

    return NextResponse.json({ data: issue });
  } catch (error) {
    console.error('Failed to fetch issue:', error);
    return NextResponse.json({ error: '获取问题单详情失败' }, { status: 500 });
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

    const { template_id, template_title, description, creator_id, creator_name, cc_users, urgency, status } = body;

    const existing = db.prepare('SELECT * FROM issues WHERE id = ?').get(id) as Issue | undefined;
    if (!existing) {
      return NextResponse.json({ error: '问题单不存在' }, { status: 404 });
    }

    const ccUsersStr = Array.isArray(cc_users) ? JSON.stringify(cc_users) : (cc_users || existing.cc_users);

    db.prepare(
      `UPDATE issues SET
        template_id = COALESCE(?, template_id),
        template_title = COALESCE(?, template_title),
        description = COALESCE(?, description),
        creator_id = COALESCE(?, creator_id),
        creator_name = COALESCE(?, creator_name),
        cc_users = ?,
        urgency = COALESCE(?, urgency),
        status = COALESCE(?, status),
        updated_at = datetime('now', 'localtime')
       WHERE id = ?`
    ).run(
      template_id ?? null,
      template_title ?? null,
      description ?? null,
      creator_id ?? null,
      creator_name ?? null,
      ccUsersStr,
      urgency ?? null,
      status ?? null,
      id
    );

    const updated = db.prepare('SELECT * FROM issues WHERE id = ?').get(id) as Issue;
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Failed to update issue:', error);
    return NextResponse.json({ error: '更新问题单失败' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;

    const existing = db.prepare('SELECT * FROM issues WHERE id = ?').get(id) as Issue | undefined;
    if (!existing) {
      return NextResponse.json({ error: '问题单不存在' }, { status: 404 });
    }

    db.prepare('DELETE FROM issues WHERE id = ?').run(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete issue:', error);
    return NextResponse.json({ error: '删除问题单失败' }, { status: 500 });
  }
}
