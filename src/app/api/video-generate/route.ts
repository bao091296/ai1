import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 30 // Vercel Pro: cho phép route chạy tối đa 30s

export async function POST(req: NextRequest) {
  const token = process.env.USEAPI_TOKEN
  if (!token) {
    return NextResponse.json({ error: 'USEAPI_TOKEN chưa được cấu hình.' }, { status: 500 })
  }

  const body = await req.json()
  const { prompt, aspectRatio, duration } = body

  if (!prompt) {
    return NextResponse.json({ error: 'Thiếu prompt.' }, { status: 400 })
  }

  const validDuration = [4, 6, 8].includes(Number(duration)) ? Number(duration) : 8

  let res: Response
  try {
    res = await fetch('https://api.useapi.net/v1/google-flow/videos', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        model: 'veo-3.1-fast',
        aspectRatio: aspectRatio === '9:16' ? 'portrait' : 'landscape',
        duration: validDuration,
        async: true,
      }),
    })
  } catch {
    return NextResponse.json({ error: 'Không kết nối được useapi.net' }, { status: 500 })
  }

  let data: Record<string, unknown> = {}
  try { data = await res.json() } catch { /* non-JSON response */ }

  if (!res.ok) {
    const baseMsg = (data.error as string) ?? (data.message as string) ?? `Lỗi ${res.status}`
    const hint = res.status === 403
      ? ' — USEAPI_TOKEN không hợp lệ hoặc tài khoản chưa có quyền dùng Veo'
      : res.status === 402
      ? ' — Tài khoản useapi.net hết credits'
      : ''
    return NextResponse.json({ error: baseMsg + hint }, { status: 500 })
  }

  const jobId = (data.jobid ?? data.jobId) as string | undefined
  if (!jobId) {
    return NextResponse.json({ error: 'useapi.net không trả về jobId.' }, { status: 500 })
  }

  return NextResponse.json({ jobId })
}
