import { NextRequest, NextResponse } from 'next/server'

// ─── TOOL CONFIGS ────────────────────────────────────────────────────────────
// Each tool has its own prompt format based on what the model actually understands

const TOOL_CONFIGS: Record<string, {
  name: string
  promptInstruction: string
  styleConfigs: Record<string, string>
}> = {
  veo: {
    name: 'Veo (Google)',
    promptInstruction: `Veo prompt format: [Shot type] + [Subject description] + [Action] + [Setting/Environment] + [Visual style/Mood]. 
Write in natural English sentences, 50–100 words per prompt. 
Always specify shot type (close-up, medium shot, wide shot, overhead, etc.), camera movement if any (slow dolly-in, static, handheld tracking, etc.), and lighting.
NO text overlays, NO subtitles, NO captions in the scene.
Add "no subtitles, no text" at the end of every prompt.`,
    styleConfigs: {
      '2d-cartoon': '2D cartoon animation style, flat pastel colors, thick outlines, soft rounded shapes, friendly educational look,',
      'cinematic': 'cinematic realism, shallow depth of field, dramatic natural lighting, film-grade color, photorealistic,',
      'infographic': 'clean motion graphic style, bold flat icons, minimal white background, smooth animated elements, no people,',
      'lofi': 'lo-fi aesthetic, warm vintage film grain, muted earthy tones, soft vignette, nostalgic mood,',
      'flat-design': 'flat vector illustration, bold solid colors, geometric minimal shapes, clean modern design,',
      'pov': 'first-person POV, handheld camera feel, immersive perspective, natural everyday lighting, no visible face,',
    },
  },
  kling: {
    name: 'Kling AI',
    promptInstruction: `Kling prompt format: concise and action-focused, 30–60 words per prompt.
Lead with the main subject and action. Include camera movement and visual style.
Kling responds well to: motion verbs, specific camera angles, lighting descriptors.
Keep each prompt focused on ONE clear visual moment.
NO text, NO subtitles.`,
    styleConfigs: {
      '2d-cartoon': '2D cartoon style, pastel colors, flat animation, cute educational aesthetic,',
      'cinematic': 'cinematic shot, dramatic lighting, film color grade, realistic,',
      'infographic': 'motion graphic, flat design, bold icons, clean minimal style,',
      'lofi': 'lo-fi vintage, film grain, warm muted tones, nostalgic feel,',
      'flat-design': 'flat vector style, bold colors, geometric shapes, minimal,',
      'pov': 'POV shot, first person perspective, handheld, immersive,',
    },
  },
  imagegen: {
    name: 'Image Gen (Midjourney/SD)',
    promptInstruction: `Image generation prompt format: keyword-based, comma-separated descriptors.
Structure: [subject] + [action/pose] + [setting] + [style keywords] + [lighting] + [quality tags].
Include the style lock prompt at the START of every prompt — do not modify it.
End with quality boosters: highly detailed, sharp focus, professional.
NO narrative text, just visual descriptors.`,
    styleConfigs: {
      '2d-cartoon': '2D cartoon style, flat pastel colors, thick outline, soft rounded shapes, clean minimal shading, friendly educational animation, consistent design, no dialogue, no subtitle,',
      'cinematic': 'cinematic photography, shallow depth of field, dramatic lighting, film grain, color graded, 4K, professional,',
      'infographic': 'motion infographic design, clean white background, bold typography, flat icons, data visualization, modern UI,',
      'lofi': 'lo-fi aesthetic, film grain texture, muted vintage colors, soft vignette, 35mm film, warm tones, nostalgic,',
      'flat-design': 'flat design illustration, bold solid colors, geometric shapes, minimal shadows, vector art, high contrast,',
      'pov': 'first person POV, immersive viewpoint, handheld camera, natural lighting, realistic environment, no faces,',
    },
  },
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'OPENROUTER_API_KEY chưa được cấu hình.' }, { status: 500 })
  }

  const body = await req.json()
  const { script, style, tool, pace } = body

  if (!script || !style || !tool) {
    return NextResponse.json({ error: 'Thiếu kịch bản, style hoặc tool.' }, { status: 400 })
  }

  const toolConfig = TOOL_CONFIGS[tool]
  if (!toolConfig) {
    return NextResponse.json({ error: 'Tool không hợp lệ.' }, { status: 400 })
  }

  const stylePrefix = toolConfig.styleConfigs[style] ?? ''

  const paceConfig: Record<string, string> = {
    fast: 'NHỊP NHANH: Cắt cảnh liên tục, mỗi ý nhỏ nhất = 1 scene riêng. Ưu tiên tối đa số scene. Mỗi scene chỉ 1 hành động/chi tiết duy nhất. Ý dài chia thành 3–5 scene nhỏ. Không gộp dù có vẻ liên quan.',
    normal: 'NHỊP BÌNH THƯỜNG: Cân bằng giữa số lượng và nội dung. Mỗi ý hoàn chỉnh = 1 scene. Ý dài chia 2–3 scene. Không quá nhiều cũng không quá ít.',
    slow: 'NHỊP CHẬM: Mỗi scene có không gian thở, không vội. Gộp các ý nhỏ liên quan vào 1 scene. Ưu tiên chiều sâu hình ảnh hơn số lượng. Ý dài tối đa chia 2 scene.',
  }
  const paceInstruction = paceConfig[pace] ?? paceConfig['normal']

  const systemPrompt = `Bạn là chuyên gia tạo video prompt cho ${toolConfig.name}.

${toolConfig.promptInstruction}

Style prefix bắt buộc cho tool này: "${stylePrefix}"
${tool === 'imagegen' ? 'Mỗi prompt PHẢI bắt đầu bằng style prefix trên, không được thay đổi.' : 'Tích hợp style prefix tự nhiên vào đầu mỗi prompt.'}

NGUYÊN TẮC CHIA SCENE:
- ${paceInstruction}
- Mỗi scene là 1 shot độc lập, không cần liên tục về nhân vật
- CHỈ dùng nội dung từ kịch bản để diễn giải bằng hình ảnh, không thêm thông tin mới
- Ưu tiên visual metaphor và hình ảnh trực quan thay vì literal

OUTPUT: JSON duy nhất, không markdown, không backtick:
{"scene_count": 18, "scene1_prompt": "...", "scene2_prompt": "...", ...}`

  const userPrompt = `KỊCH BẢN:
${script}

Hãy tạo scene prompts cho kịch bản trên.`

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
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.75,
      max_tokens: 4000,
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

    // Extract scenes into array for easier frontend handling
    const count: number = parsed.scene_count ?? 0
    const scenes: string[] = []
    for (let i = 1; i <= count; i++) {
      if (parsed[`scene${i}_prompt`]) scenes.push(parsed[`scene${i}_prompt`])
    }

    return NextResponse.json({ scene_count: scenes.length, scenes })
  } catch {
    return NextResponse.json({ error: 'Không parse được JSON từ AI.', raw: rawText }, { status: 500 })
  }
}
