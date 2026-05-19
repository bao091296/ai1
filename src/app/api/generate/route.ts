import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'OPENROUTER_API_KEY chưa được cấu hình.' }, { status: 500 })
  }

  const body = await req.json()
  const { topic, insight, angle, notes, styleLabel, voiceLabel, platformLabel, durationLabel, hookText, ctaLabel, ctaPosition } = body

  if (!topic || !insight || !angle) {
    return NextResponse.json({ error: 'Thiếu thông tin bắt buộc.' }, { status: 400 })
  }

  const ctaPositionMap: Record<string, string> = {
    end: 'Cuối video — CTA xuất hiện sau phần BODY',
    start: 'Đầu video — CTA xuất hiện ngay sau HOOK, trước BODY',
    both: 'Cả hai đầu — CTA ngắn sau HOOK, CTA đầy đủ sau BODY',
  }
  const ctaPositionLabel = ctaPositionMap[ctaPosition] ?? ctaPositionMap['end']

  const hookInstruction = hookText
    ? `- HOOK đã được suggest sẵn: "${hookText}" — hãy dùng hook này làm mở đầu, có thể tinh chỉnh nhẹ cho tự nhiên hơn nhưng giữ ý chính`
    : '- Tự tạo hook phù hợp với chủ đề và style'

  const ctaPositionInstruction = ctaPosition === 'both'
    ? `- Vị trí CTA: CẢ HAI ĐẦU. Trả về field "cta_start" (CTA ngắn 1 câu đặt sau hook) và "cta_end" (CTA đầy đủ đặt cuối video). Field "cta" = cta_end`
    : `- Vị trí CTA: ${ctaPositionLabel}`

  const jsonFormat = ctaPosition === 'both'
    ? '{"hook":"phần hook","cta_start":"CTA ngắn sau hook","body":"phần body","cta_end":"CTA đầy đủ cuối video","cta":"CTA đầy đủ cuối video"}'
    : '{"hook":"phần hook","body":"phần body","cta":"phần cta"}'

  const prompt = `Bạn là chuyên gia viết kịch bản video và voice-over nội dung giáo dục/chia sẻ kiến thức cho mạng xã hội Việt Nam.

Hãy tạo một kịch bản voice-over LIỀN MẠCH, tự nhiên. Toàn bộ kịch bản phải cùng một giọng điệu nhất quán, như một người nói xuyên suốt.

THÔNG TIN ĐẦU VÀO:
- Chủ đề: ${topic}
- Obvious Insight: ${insight}
- Angle: ${angle}
${notes ? `- Ghi chú thêm: ${notes}` : ''}

PRESET ĐÃ CHỌN:
- Style kịch bản: ${styleLabel}
- Giọng voice-over: ${voiceLabel}
- Nền tảng: ${platformLabel}
- Độ dài mục tiêu: ${durationLabel}
- CTA style: ${ctaLabel}

YÊU CẦU:
${hookInstruction}
${ctaPositionInstruction}
1. Kịch bản phải phù hợp văn hóa, ngữ điệu Việt Nam theo vùng miền đã chọn
2. HOOK phải bắt ngay từ giây đầu, không có intro dài dòng
3. BODY phải chứa insight thực sự, tránh nói chung chung
4. CTA phải tự nhiên, không sượng sùng, liền mạch với nội dung
5. Tính từ Angle để tạo sự khác biệt với video cùng chủ đề
6. Viết như người nói thật sự, không phải đọc văn bản

LƯU Ý STYLE ĐẶC BIỆT:
- Hook "Tâm linh / Lời nguyền nhẹ": yếu tố may rủi nhẹ, KHÔNG dọa nạt quá mức
- CTA "Ritual / Cầu may mắn": gắn hành động với kết quả tốt liên quan chủ đề, tự nhiên vui vẻ

Trả về JSON, KHÔNG có markdown, KHÔNG có backtick:
${jsonFormat}`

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
      temperature: 0.8,
      max_tokens: 1500,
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
