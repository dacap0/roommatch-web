import { NextResponse } from 'next/server';
const coolsms = require('coolsms-node-sdk').default;

// User provided keys
const messageService = new coolsms('NCSQZNL5B72XH5GG', 'TMTW1GKHIFH0IREEF2M4VHLPZN69RKUD');

export async function POST(request: Request) {
  const { phone, code } = await request.json();

  try {
    const response = await messageService.sendOne({
      to: phone,
      from: '01032292824', // Updated sender number
      text: `[우리앱] 인증번호는 [${code}] 입니다.`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error }, { status: 500 });
  }
}
