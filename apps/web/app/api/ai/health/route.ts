import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function GET(_request: NextRequest) {
  try {
    // Check Claude CLI availability
    try {
      await execAsync('claude --help', { timeout: 3000 });
    } catch (e) {
      return NextResponse.json({ ok: false, provider: 'claude', available: false }, { status: 200 });
    }

    return NextResponse.json({ ok: true, provider: 'claude', available: true }, { status: 200 });
  } catch (error) {
    console.error('AI health check failed:', error);
    return NextResponse.json({ ok: false, error: 'health_check_failed' }, { status: 500 });
  }
}

