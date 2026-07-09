import { NextRequest, NextResponse } from 'next/server';
import getDb from '@/lib/db';
import ExcelJS from 'exceljs';
import type { Issue } from '@/lib/types';

export const dynamic = 'force-dynamic';

const urgencyMap: Record<string, string> = {
  urgent: '紧急',
  medium: '中等',
  low: '较低',
};

const statusMap: Record<string, string> = {
  pending: '待处理',
  processing: '处理中',
  resolved: '已解决',
  closed: '已关闭',
};

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);

    const urgency = searchParams.get('urgency') || undefined;
    const status = searchParams.get('status') || undefined;
    const startDate = searchParams.get('start_date') || undefined;
    const endDate = searchParams.get('end_date') || undefined;

    let whereClauses: string[] = [];
    let params: (string | number)[] = [];

    if (urgency) {
      whereClauses.push('urgency = ?');
      params.push(urgency);
    }
    if (status) {
      whereClauses.push('status = ?');
      params.push(status);
    }
    if (startDate) {
      whereClauses.push('created_at >= ?');
      params.push(startDate);
    }
    if (endDate) {
      whereClauses.push('created_at <= ?');
      params.push(endDate + ' 23:59:59');
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const issues = db.prepare(`SELECT * FROM issues ${whereStr} ORDER BY created_at DESC`).all(...params) as Issue[];

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('问题单列表');

    sheet.columns = [
      { header: '问题单编号', key: 'issue_number', width: 15 },
      { header: '模版标题', key: 'template_title', width: 18 },
      { header: '问题描述', key: 'description', width: 40 },
      { header: '发起人', key: 'creator_name', width: 12 },
      { header: '抄送人', key: 'cc_users', width: 20 },
      { header: '紧急程度', key: 'urgency', width: 12 },
      { header: '状态', key: 'status', width: 12 },
      { header: '创建时间', key: 'created_at', width: 20 },
      { header: '更新时间', key: 'updated_at', width: 20 },
    ];

    // Style header row
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE8E8E8' },
    };

    // Add data rows
    for (const issue of issues) {
      let ccNames: string[] = [];
      try {
        ccNames = JSON.parse(issue.cc_users);
      } catch {
        ccNames = [];
      }
      sheet.addRow({
        issue_number: issue.issue_number,
        template_title: issue.template_title,
        description: issue.description,
        creator_name: issue.creator_name,
        cc_users: ccNames.join(', '),
        urgency: urgencyMap[issue.urgency] || issue.urgency,
        status: statusMap[issue.status] || issue.status,
        created_at: issue.created_at,
        updated_at: issue.updated_at,
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="issues_${new Date().toISOString().slice(0, 10)}.xlsx"`,
      },
    });
  } catch (error) {
    console.error('Failed to export issues:', error);
    return NextResponse.json({ error: '导出失败' }, { status: 500 });
  }
}
