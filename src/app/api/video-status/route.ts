import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const token = process.env.USEAPI_TOKEN
  if (!token) {
    return NextResponse.json({ error: 'USEAPI_TOKEN chưa được cấu hình.' }, { status: 500 })
  }

  const { searchParams } = new URL(req.url)
  const jobId = searchParams.get('jobId')

  if (!jobId) {
    return NextResponse.json({ error: 'Thiếu jobId.' }, { status: 400 })
  }

  const res = await fetch(
    `https://api.useapi.net/v1/google-flow/jobs/${jobId}`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
    }
  )

  const data = await res.json()

  if (!res.ok) {
    return NextResponse.json({ error: data.error ?? `Poll lỗi ${res.status}` }, { status: 500 })
  }

  const status: string = data.status ?? 'created'

  // Map useapi status to our app status
  // statuses: created | started | completed | failed
  if (status === 'completed') {
    // Extract video URL from media[] array (preferred over deprecated operations[])
    const videoUrl = data.response?.media?.[0]?.videoUrl
      ?? data.response?.operations?.[0]?.operation?.metadata?.video?.fifeUrl
      ?? null
    return NextResponse.json({ status: 'done', videoUrl, progress: 100 })
  }

  if (status === 'failed') {
    return NextResponse.json({ status: 'failed', error: (data.error as string) ?? (data.message as string) ?? 'Generation thất bại.' })
  }

  // created | started = still processing
  const progress = status === 'started' ? 50 : 10
  return NextResponse.json({ status: 'generating', progress })
}
