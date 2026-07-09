import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import type { Issue, PaginatedResponse, IssueFilters } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);

    const filters: IssueFilters = {
      urgency: searchParams.get('urgency') || undefined,
      status: searchParams.get('status') || undefined,
      creator_name: searchParams.get('creator_name') || undefined,
      start_date: searchParams.get('start_date') || undefined,
      end_date: searchParams.get('end_date') || undefined,
      keyword: searchParams.get('keyword') || undefined,
      page: parseInt(searchParams.get('page') || '1'),
      pageSize: parseInt(searchParams.get('pageSize') || '10'),
    };

    let whereClauses: string[] = [];
    let params: (string | number)[] = [];

    if (filters.urgency) {
      whereClauses.push('i.urgency = ?');
      params.push(filters.urgency);
    }
    if (filters.status) {
      whereClauses.push('i.status = ?');
      params.push(filters.status);
    }
    if (filters.creator_name) {
      whereClauses.push('i.creator_name = ?');
      params.push(filters.creator_name);
    }
    if (filters.start_date) {
      whereClauses.push('i.created_at >= ?');
      params.push(filters.start_date);
    }
    if (filters.end_date) {
      whereClauses.push('i.created_at <= ?');
      params.push(filters.end_date + ' 23:59:59');
    }
    if (filters.keyword) {
      whereClauses.push('(i.issue_number LIKE ? OR i.template_title LIKE ? OR i.description LIKE ? OR i.creator_name LIKE ?)');
      const kw = `%${filters.keyword}%`;
      params.push(kw, kw, kw, kw);
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const countResult = db.prepare(`SELECT COUNT(*) as total FROM issues i ${whereStr}`).get(...params) as { total: number };
    const total = countResult.total;

    const data = db.prepare(
      `SELECT i.* FROM issues i ${whereStr} ORDER BY i.created_at DESC LIMIT ? OFFSET ?`
    ).all(...params, pageSize, offset) as Issue[];

    const response: PaginatedResponse<Issue> = { data, total, page, pageSize };
    return NextResponse.json(response);
  } catch (error) {
    console.error('Failed to fetch issues:', error);
    return NextResponse.json({ error: '获取问题单列表失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = getDb();
    const body = await request.json();

    const { template_id, template_title, description, creator_id, creator_name, cc_users, urgency, status } = body;

    // Generate issue number
    const maxResult = db.prepare("SELECT MAX(CAST(SUBSTR(issue_number, 4) AS INTEGER)) as max_num FROM issues WHERE issue_number LIKE 'OC-%'").get() as { max_num: number | null };
    const nextNum = (maxResult.max_num || 0) + 1;
    const issue_number = `OC-${String(nextNum).padStart(3, '0')}`;

    const ccUsersStr = Array.isArray(cc_users) ? JSON.stringify(cc_users) : '[]';

    const result = db.prepare(
      `INSERT INTO issues (issue_number, template_id, template_title, description, creator_id, creator_name, cc_users, urgency, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      issue_number,
      template_id || null,
      template_title || '',
      description || '',
      creator_id || null,
      creator_name || '',
      ccUsersStr,
      urgency || 'medium',
      status || 'pending'
    );

    const newIssue = db.prepare('SELECT * FROM issues WHERE id = ?').get(result.lastInsertRowid) as Issue;
    return NextResponse.json({ success: true, data: newIssue }, { status: 201 });
  } catch (error) {
    console.error('Failed to create issue:', error);
    return NextResponse.json({ error: '创建问题单失败' }, { status: 500 });
  }
}
