import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'OPENROUTER_API_KEY chưa được cấu hình.' }, { status: 500 })
  }

  const body = await req.json()
  const { topic, hookStyle } = body

  if (!topic) {
    return NextResponse.json({ error: 'Thiếu chủ đề.' }, { status: 400 })
  }

  const hookInstruction = hookStyle ? `
3. HOOK: Viết 1 câu hook mở đầu video theo style "${hookStyle}". Hook phải bắt ngay từ giây đầu, không có intro, không có "Xin chào", không giải thích. Dựa trên Insight và Angle vừa xác định ở trên.` : ''

  const hookJson = hookStyle ? `,"hook":"câu hook mở đầu video","hook_explain":"giải thích ngắn tại sao hook này hiệu quả"` : ''

  const prompt = `Bạn là chuyên gia content strategy cho mạng xã hội Việt Nam, chuyên về nội dung giáo dục/chia sẻ kiến thức.

Với chủ đề: "${topic}"

Hãy phân tích và đề xuất:
1. OBVIOUS INSIGHT: Điều ai cũng biết/cảm nhận về chủ đề này nhưng chưa ai nói thẳng ra, hoặc biết mà không làm. Phải là sự thật hiển nhiên, gần gũi, người xem gật đầu ngay.
2. ANGLE: Góc tiếp cận độc đáo, bất ngờ, khác với 90% video cùng chủ đề trên TikTok/Reels Việt Nam. Phải tạo sự khác biệt rõ ràng.${hookInstruction}

Trả về JSON, KHÔNG có markdown, KHÔNG có backtick:
{"insight":"nội dung obvious insight","angle":"nội dung angle","insight_explain":"giải thích ngắn tại sao insight này hiệu quả","angle_explain":"giải thích ngắn tại sao angle này khác biệt"${hookJson}}`

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://scriptwriter95.vercel.app',
      'X-Title': 'ScriptWriter 95',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.0-flash-001',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.9,
      max_tokens: 800,
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    return NextResponse.json({ error: `OpenRouter API lỗi: ${err}` }, { status: 500 })
  }

  const data = await response.json()
  const rawText: string = data.choices?.[0]?.message?.content ?? ''

  try {
    const clean = rawText.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(clean)
    return NextResponse.json(parsed)
  } catch {
    return NextResponse.json({ error: 'Không parse được JSON từ AI.', raw: rawText }, { status: 500 })
  }
}
