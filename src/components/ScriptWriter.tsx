'use client'

import { useState, useEffect, useRef } from 'react'
import JSZip from 'jszip'
import styles from './ScriptWriter.module.css'

const STYLE_OPTIONS = [
  { value: 'chem-gio', label: 'Chém gió gần gũi' },
  { value: 'chuyen-gia', label: 'Chuyên gia nghiêm túc' },
  { value: 'ke-chuyen', label: 'Kể chuyện cuốn hút' },
  { value: 'hai-huoc', label: 'Hài hước bông lơn' },
  { value: 'triet-ly', label: 'Triết lý sâu sắc' },
  { value: 'dong-cam', label: 'Đồng cảm chạm tâm' },
  { value: 'gay-can', label: 'Gay cấn hồi hộp' },
  { value: 'tham-khao', label: 'Tham khảo thực tế' },
]
const VOICE_OPTIONS = [
  { value: 'nu-mien-nam', label: 'Nữ — Sài Gòn phóng khoáng' },
  { value: 'nam-mien-nam', label: 'Nam — Sài Gòn phóng khoáng' },
  { value: 'nu-ha-noi', label: 'Nữ — Hà Nội lịch sự' },
  { value: 'nam-ha-noi', label: 'Nam — Hà Nội lịch sự' },
  { value: 'nu-mien-tay', label: 'Nữ — Miền Tây sông nước' },
  { value: 'nam-mien-tay', label: 'Nam — Miền Tây sông nước' },
  { value: 'nu-trung', label: 'Nữ — Trung bộ mộc mạc' },
  { value: 'nam-bac', label: 'Nam — Bắc bộ chân chất' },
]
const PLATFORM_OPTIONS = [
  { value: 'tiktok', label: 'TikTok' },
  { value: 'facebook-reels', label: 'Facebook Reels' },
  { value: 'instagram', label: 'Instagram Reels' },
  { value: 'youtube-shorts', label: 'YouTube Shorts' },
  { value: 'youtube', label: 'YouTube dài' },
  { value: 'facebook-watch', label: 'Facebook Watch' },
]
const DURATION_OPTIONS = [
  { value: '15-30s', label: '15–30 giây' },
  { value: '30-60s', label: '30–60 giây' },
  { value: '60-90s', label: '60–90 giây' },
  { value: '2-3min', label: '2–3 phút' },
  { value: '4-5min', label: '4–5 phút' },
]
const HOOK_OPTIONS = [
  { value: 'cau-hoi-to-mo', label: 'Câu hỏi gây tò mò' },
  { value: 'shock-fact', label: 'Shock fact bất ngờ' },
  { value: 'phan-truc-giac', label: 'Phản trực giác' },
  { value: 'ke-chuyen-giua', label: 'Kể chuyện giữa chừng' },
  { value: 'dung-xem-neu', label: 'Đừng xem nếu bạn...' },
  { value: 'so-lieu', label: 'Số liệu gây sốc' },
  { value: 'canh-bao', label: 'Cảnh báo / Alert' },
  { value: 'dong-nhat', label: 'Đồng nhất với vấn đề' },
  { value: 'tam-linh', label: 'Tâm linh / Lời nguyền nhẹ' },
]
const CTA_OPTIONS = [
  { value: 'comment-y-kien', label: 'Comment ý kiến của bạn' },
  { value: 'tag-ban-be', label: 'Tag bạn bè liên quan' },
  { value: 'follow-xem-tiep', label: 'Follow để xem tiếp' },
  { value: 'luu-lai', label: 'Lưu lại dùng sau' },
  { value: 'share-dong-y', label: 'Share nếu đồng ý' },
  { value: 'hoi-tro-lai', label: 'Hỏi ngược lại người xem' },
  { value: 'link-bio', label: 'Trỏ về link bio' },
  { value: 'thach-thuc', label: 'Thử thách người xem' },
  { value: 'ritual-may-man', label: 'Ritual / Cầu may mắn' },
]
const FOOTAGE_FORMATS = [
  { value: '2d-cartoon', label: '🎨 2D Cartoon Giáo Dục', desc: 'Hoạt hình pastel, nhân hoá nhẹ, dễ thương' },
  { value: 'cinematic', label: '🎬 Cinematic Realistic', desc: 'Điện ảnh, ánh sáng kịch tính, tone trầm' },
  { value: 'infographic', label: '📊 Infographic Motion', desc: 'Số liệu, icon, data visualization' },
  { value: 'lofi', label: '🎞️ Lo-fi Aesthetic', desc: 'Film grain, vintage, chuyển cảnh chậm' },
  { value: 'flat-design', label: '🟦 Flat Design Modern', desc: 'Vector 2D tối giản, màu bold' },
  { value: 'pov', label: '👁️ POV / First Person', desc: 'Góc nhìn thứ nhất, trải nghiệm thật' },
]
const FOOTAGE_TOOLS = [
  { value: 'veo', label: 'Veo (Google)', desc: 'Van xuoi tu nhien, 50-100 tu/scene' },
  { value: 'kling', label: 'Kling AI', desc: 'Action-focused, 30-60 tu/scene' },
  { value: 'imagegen', label: 'Image Gen', desc: 'Keyword-based, Midjourney/SD' },
]

interface ResearchResult { insight: string; angle: string; insight_explain: string; angle_explain: string; hook?: string; hook_explain?: string }
interface ScriptResult { hook: string; body: string; cta: string; cta_start?: string; cta_end?: string }
interface HistoryItem { id: string; topic: string; insight: string; angle: string; created_at: string }
interface SceneData { prompt: string }
type VideoStatus = 'idle' | 'pending' | 'generating' | 'done' | 'failed' | 'retrying'
interface SceneVideo {
  status: VideoStatus
  jobId?: string
  videoUrl?: string
  error?: string
  progress: number
}
type Tab = 'research' | 'script' | 'footage'
type CopyState = 'idle' | 'hook' | 'body' | 'cta' | 'all'
const getLabel = (options: { value: string; label: string }[], val: string) =>
  options.find((o) => o.value === val)?.label ?? val


// ─── SOUND ────────────────────────────────────────────────────────────────
function playCompletionSound() {
  try { new Audio('/complete.mp3').play() } catch { /* no audio support */ }
}
function playWarningSound() {
  try { new Audio('/warning.mp3').play() } catch { /* no audio support */ }
}

// ─── LAZY VIDEO COMPONENT ──────────────────────────────────────────────────
function LazyVideo({ url }: { url: string }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div style={{ marginTop: 6 }}>
      {!loaded ? (
        <button
          onClick={() => setLoaded(true)}
          style={{
            width: '100%',
            padding: '8px',
            background: '#000080',
            color: '#fff',
            border: '2px solid',
            borderColor: '#5555ff #000033 #000033 #5555ff',
            cursor: 'pointer',
            fontSize: 11,
            fontFamily: 'inherit',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}>
          ▶ Xem video
        </button>
      ) : (
        <video
          src={url}
          controls
          autoPlay
          style={{
            width: '100%',
            border: '2px solid #808080',
            maxHeight: 220,
            background: '#000',
            display: 'block',
          }}
        />
      )}
    </div>
  )
}

export default function ScriptWriter() {
  const [activeTab, setActiveTab] = useState<Tab>('research')

  // Tab 1
  const [researchTopic, setResearchTopic] = useState('')
  const [hookStyle, setHookStyle] = useState('cau-hoi-to-mo')
  const [researching, setResearching] = useState(false)
  const [researchResult, setResearchResult] = useState<ResearchResult | null>(null)
  const [researchError, setResearchError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  // Tab 2
  const [topic, setTopic] = useState('')
  const [insight, setInsight] = useState('')
  const [angle, setAngle] = useState('')
  const [notes, setNotes] = useState('')
  const [topicSource, setTopicSource] = useState<'manual' | 'suggested'>('manual')
  const [insightSource, setInsightSource] = useState<'manual' | 'suggested'>('manual')
  const [angleSource, setAngleSource] = useState<'manual' | 'suggested'>('manual')
  const [style, setStyle] = useState('chem-gio')
  const [voice, setVoice] = useState('nu-mien-nam')
  const [platform, setPlatform] = useState('tiktok')
  const [duration, setDuration] = useState('15-30s')
  const [hookText, setHookText] = useState('')
  const [hookSource, setHookSource] = useState<'manual' | 'suggested'>('manual')
  const [cta, setCta] = useState('comment-y-kien')
  const [ctaPosition, setCtaPosition] = useState<'end' | 'start' | 'both'>('end')
  const [generating, setGenerating] = useState(false)
  const [scriptResult, setScriptResult] = useState<ScriptResult | null>(null)
  const [scriptError, setScriptError] = useState<string | null>(null)
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const [statusText, setStatusText] = useState('')

  // Tab 3
  const [footageScript, setFootageScript] = useState('')
  const [footageFormat, setFootageFormat] = useState('2d-cartoon')
  const [footageTool, setFootageTool] = useState('veo')
  const [footagePace, setFootagePace] = useState<'fast' | 'normal' | 'slow'>('normal')
  const [footageDuration, setFootageDuration] = useState<4 | 6 | 8>(8)
  const [footageGenerating, setFootageGenerating] = useState(false)
  const [scenes, setScenes] = useState<SceneData[]>([])
  const [sceneMeta, setSceneMeta] = useState<{ count: number } | null>(null)
  const [footageError, setFootageError] = useState<string | null>(null)
  const [copiedScene, setCopiedScene] = useState<number | null>(null)
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('9:16')
  const [sceneVideos, setSceneVideos] = useState<SceneVideo[]>([])
  const [isRunningAll, setIsRunningAll] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [downloadReady, setDownloadReady] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const pollTimers = useRef<Record<number, NodeJS.Timeout>>({})
  const isPausedRef = useRef(false)

  useEffect(() => { loadHistory() }, [])

  useEffect(() => {
    return () => { Object.values(pollTimers.current).forEach(clearInterval) }
  }, [])

  async function loadHistory() {
    setHistoryLoading(true)
    try {
      const res = await fetch('/api/history')
      if (res.ok) { const data = await res.json(); setHistory(data) }
    } catch { /* silent */ }
    finally { setHistoryLoading(false) }
  }

  async function saveHistory(t: string, i: string, a: string) {
    try {
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: t, insight: i, angle: a }),
      })
      loadHistory()
    } catch { /* silent */ }
  }

  async function handleResearch() {
    if (!researchTopic.trim()) { setResearchError('Vui lòng nhập chủ đề!'); return }
    setResearchError(null); setResearchResult(null); setResearching(true)
    try {
      const res = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: researchTopic, hookStyle: getLabel(HOOK_OPTIONS, hookStyle) }),
      })
      const data = await res.json()
      if (!res.ok) { setResearchError(data.error ?? 'Lỗi khi research.'); return }
      setResearchResult(data)
    } catch { setResearchError('Kết nối thất bại.') }
    finally { setResearching(false) }
  }

  function handleConfirmResearch() {
    if (!researchResult) return
    setTopic(researchTopic); setInsight(researchResult.insight); setAngle(researchResult.angle)
    setTopicSource('suggested'); setInsightSource('suggested'); setAngleSource('suggested')
    if (researchResult.hook) { setHookText(researchResult.hook); setHookSource('suggested') }
    setActiveTab('script')
  }

  async function handleGenerate() {
    if (!topic.trim() || !insight.trim() || !angle.trim()) {
      setScriptError('Vui lòng điền đầy đủ: Chủ đề, Obvious Insight, và Angle!'); return
    }
    setScriptError(null); setScriptResult(null); setGenerating(true); setStatusText('Đang tạo kịch bản...')
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic, insight, angle, notes,
          styleLabel: getLabel(STYLE_OPTIONS, style),
          voiceLabel: getLabel(VOICE_OPTIONS, voice),
          platformLabel: getLabel(PLATFORM_OPTIONS, platform),
          durationLabel: getLabel(DURATION_OPTIONS, duration),
          hookText: hookText,
          ctaLabel: getLabel(CTA_OPTIONS, cta),
          ctaPosition: ctaPosition,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setScriptError(data.error ?? 'Lỗi.'); return }
      setScriptResult(data)
      setStatusText('✓ Tạo thành công!')
      if (topicSource === 'suggested' && insightSource === 'suggested' && angleSource === 'suggested') {
        await saveHistory(topic, insight, angle)
      }
    } catch { setScriptError('Kết nối thất bại.') }
    finally { setGenerating(false) }
  }

  function handleReset() {
    setTopic(''); setInsight(''); setAngle(''); setNotes(''); setHookText('')
    setTopicSource('manual'); setInsightSource('manual'); setAngleSource('manual'); setHookSource('manual')
    setScriptResult(null); setScriptError(null); setStatusText('')
  }

  function copyText(text: string, key: CopyState, label: string) {
    navigator.clipboard.writeText(text)
    setCopyState(key); setStatusText(`✓ Đã copy ${label}!`)
    setTimeout(() => { setCopyState('idle'); setStatusText('') }, 2000)
  }

  function copyAll() {
    if (!scriptResult) return
    let full: string
    if (ctaPosition === 'both') {
      full = `[HOOK]\n${scriptResult.hook}\n\n[CTA ĐẦU]\n${scriptResult.cta_start ?? ''}\n\n[BODY]\n${scriptResult.body}\n\n[CTA CUỐI]\n${scriptResult.cta_end ?? scriptResult.cta}`
    } else if (ctaPosition === 'start') {
      full = `[HOOK]\n${scriptResult.hook}\n\n[CTA]\n${scriptResult.cta}\n\n[BODY]\n${scriptResult.body}`
    } else {
      full = `[HOOK]\n${scriptResult.hook}\n\n[BODY]\n${scriptResult.body}\n\n[CTA]\n${scriptResult.cta}`
    }
    copyText(full, 'all', 'toàn bộ kịch bản')
  }

  function handleUseCurrentScript() {
    if (scriptResult) {
      setFootageScript(`[HOOK]\n${scriptResult.hook}\n\n[BODY]\n${scriptResult.body}\n\n[CTA]\n${scriptResult.cta}`)
    }
  }

  async function handleGenerateFootage() {
    if (!footageScript.trim()) { setFootageError('Vui long nhap kich ban!'); return }
    setFootageError(null); setScenes([]); setSceneMeta(null); setFootageGenerating(true)
    try {
      const res = await fetch('/api/footage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: footageScript, style: footageFormat, tool: footageTool, pace: footagePace }),
      })
      const data = await res.json()
      if (!res.ok) { setFootageError(data.error ?? 'Loi.'); return }
      const scenesArr: SceneData[] = (data.scenes ?? []).map((p: string) => ({ prompt: p }))
      setScenes(scenesArr); setSceneMeta({ count: scenesArr.length }); setSceneVideos([]); setDownloadReady(false)
    } catch { setFootageError('Ket noi that bai.') }
    finally { setFootageGenerating(false) }
  }

  // ── Video generation ──
  function initSceneVideos(count: number) {
    setSceneVideos(Array.from({ length: count }, () => ({ status: 'idle', progress: 0 })))
    setDownloadReady(false)
  }

  function updateSceneVideo(idx: number, update: Partial<SceneVideo>) {
    setSceneVideos(prev => {
      const next = [...prev]
      next[idx] = { ...next[idx], ...update }
      return next
    })
  }

  async function generateScene(idx: number, prompt: string, ratio: string): Promise<boolean> {
    updateSceneVideo(idx, { status: 'pending', progress: 0, error: undefined, videoUrl: undefined })
    try {
      const res = await fetch('/api/video-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspectRatio: ratio, duration: footageDuration }),
      })
      const data = await res.json()
      if (!res.ok || !data.jobId) {
        updateSceneVideo(idx, { status: 'failed', error: data.error ?? 'Lỗi submit job.' })
        return false
      }
      updateSceneVideo(idx, { status: 'generating', jobId: data.jobId, progress: 5 })
      pollScene(idx, data.jobId)
      return true
    } catch {
      updateSceneVideo(idx, { status: 'failed', error: 'Kết nối thất bại.' })
      return false
    }
  }

  function pollScene(idx: number, jobId: string) {
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/video-status?jobId=${encodeURIComponent(jobId)}`)
        const data = await res.json()
        if (data.status === 'done' && data.videoUrl) {
          clearInterval(timer)
          delete pollTimers.current[idx]
          setSceneVideos(prev => {
            const next = [...prev]
            next[idx] = { ...next[idx], status: 'done', videoUrl: data.videoUrl, progress: 100 }
            setDownloadReady(true)
            if (next.length > 0 && next.every(s => s.status === 'done')) playCompletionSound()
            return next
          })
        } else if (data.status === 'failed') {
          clearInterval(timer)
          delete pollTimers.current[idx]
          updateSceneVideo(idx, { status: 'failed', error: 'Generation thất bại.' })
        } else {
          updateSceneVideo(idx, { progress: data.progress ?? 50 })
        }
      } catch {
        // Keep polling on network error
      }
    }, 5000)
    pollTimers.current[idx] = timer
  }

  async function waitWhilePaused() {
    while (isPausedRef.current) await new Promise(r => setTimeout(r, 300))
  }

  function togglePause() {
    const next = !isPausedRef.current
    isPausedRef.current = next
    setIsPaused(next)
  }

  async function runAll() {
    if (scenes.length === 0) return
    setIsRunningAll(true)
    setIsPaused(false)
    isPausedRef.current = false
    initSceneVideos(scenes.length)

    // Cảnh báo sau 30 phút nếu chưa xong
    const warningTimer = setTimeout(() => playWarningSound(), 30 * 60 * 1000)

    for (let i = 0; i < scenes.length; i++) {
      let success = false
      let attempt = 0
      while (!success) {
        await waitWhilePaused()
        if (attempt > 0) {
          for (let s = 10; s > 0; s--) {
            await waitWhilePaused()
            updateSceneVideo(i, { status: 'retrying', error: `Thử lại sau ${s}s` })
            await new Promise(r => setTimeout(r, 1000))
          }
        }
        success = await generateScene(i, scenes[i].prompt, aspectRatio)
        attempt++
      }
      if (i < scenes.length - 1) {
        await waitWhilePaused()
        await new Promise(r => setTimeout(r, 3000))
      }
    }

    clearTimeout(warningTimer)
    setIsRunningAll(false)
    setIsPaused(false)
    isPausedRef.current = false
  }

  async function downloadAllZip() {
    setDownloading(true)
    try {
      const JSZipLib = (await import('jszip')).default
      const zip = new JSZipLib()
      const doneScenes = sceneVideos.map((sv, i) => ({ sv, i })).filter(({ sv }) => sv.status === 'done' && sv.videoUrl)
      await Promise.all(doneScenes.map(async ({ sv, i }) => {
        const res = await fetch(sv.videoUrl!)
        const blob = await res.blob()
        const num = String(i + 1).padStart(2, '0')
        zip.file(`scene_${num}.mp4`, blob)
      }))
      const zipBlob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(zipBlob)
      const a = document.createElement('a')
      a.href = url; a.download = 'scenes.zip'; a.click()
      URL.revokeObjectURL(url)
    } catch { /* silent */ }
    finally { setDownloading(false) }
  }

  function copyScene(idx: number, text: string) {
    navigator.clipboard.writeText(text)
    setCopiedScene(idx)
    setTimeout(() => setCopiedScene(null), 2000)
  }

  function copyAllScenes() {
    const text = scenes.map((s, i) => `Scene ${i + 1}:\n${s.prompt}`).join('\n\n')
    navigator.clipboard.writeText(text)
  }

  const wordCount = scriptResult
    ? [scriptResult.hook, scriptResult.body, scriptResult.cta].join(' ').split(/\s+/).filter(Boolean).length : 0
  const readTime = wordCount > 0
    ? (() => { const s = Math.round(wordCount / 2.5); return s >= 60 ? `${Math.floor(s / 60)}p ${s % 60}s` : `${s}s` })()
    : '—'

  return (
    <div className={styles.desktop}>
      <div className={styles.window}>
        <div className={styles.titleBar}>
          <div className={styles.titleBarLeft}>
            <span className={styles.titleIcon}>📝</span>
            ScriptWriter 95 — Trình Tạo Kịch Bản Voice-Over
          </div>
          <div className={styles.titleButtons}>
            <button className={styles.titleBtn}>_</button>
            <button className={styles.titleBtn}>□</button>
            <button className={styles.titleBtn}>✕</button>
          </div>
        </div>
        <div className={styles.menuBar}>
          {['File', 'Edit', 'View', 'Preset', 'Help'].map((m) => (
            <span key={m} className={styles.menuItem}>{m}</span>
          ))}
        </div>

        {/* Tab Bar */}
        <div className={styles.tabBar}>
          {([
            { key: 'research', label: '🔍 Research' },
            { key: 'script', label: '📝 Kịch Bản' },
            { key: 'footage', label: '🎬 Footage' },
          ] as { key: Tab; label: string }[]).map(({ key, label }) => (
            <button key={key}
              className={`${styles.tab} ${activeTab === key ? styles.tabActive : ''}`}
              onClick={() => setActiveTab(key)}>{label}</button>
          ))}
        </div>

        <div className={styles.windowBody}>

          {/* ── TAB 1: RESEARCH ── */}
          {activeTab === 'research' && (
            <div>
              <div className={styles.panel}>
                <div className={styles.panelTitle}>🔍 RESEARCH CHỦ ĐỀ</div>
                <div className={styles.formRow}>
                  <label className={styles.formLabel}>Chủ đề:</label>
                  <input className={styles.winInput} value={researchTopic}
                    onChange={(e) => setResearchTopic(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleResearch()}
                    placeholder="Ví dụ: Sức khoẻ đường ruột, Học tiếng Anh, Quản lý tiền..." />
                </div>
                <div className={styles.formRow}>
                  <label className={styles.formLabel}>Hook Style:</label>
                  <select className={styles.winSelect} value={hookStyle} onChange={(e) => setHookStyle(e.target.value)}>
                    {HOOK_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className={styles.actions}>
                  <button className={`${styles.winBtn} ${styles.winBtnPrimary}`}
                    onClick={handleResearch} disabled={researching}>
                    {researching ? '⏳ Đang research...' : '🔍 RESEARCH'}
                  </button>
                </div>
                {researching && (
                  <div className={styles.progressOuter}>
                    <div className={styles.progressInner} style={{ width: '100%' }}>AI đang phân tích chủ đề...</div>
                  </div>
                )}
                {researchError && (
                  <div className={styles.errorBox}>
                    <span className={styles.errorIcon}>⚠️</span><span>{researchError}</span>
                    <button className={styles.winBtn} onClick={() => setResearchError(null)}>OK</button>
                  </div>
                )}
              </div>

              {researchResult && (
                <div className={styles.outputWindow}>
                  <div className={styles.outputTitleBar}>
                    <span>💡 Kết Quả Research — {researchTopic}</span>
                  </div>
                  <div className={styles.outputBody}>
                    <div className={styles.scriptSection}>
                      <div className={styles.sectionHeader}>
                        <span className={styles.sectionBadge}>OBVIOUS INSIGHT</span>
                      </div>
                      <div className={styles.scriptText}>{researchResult.insight}</div>
                      {researchResult.insight_explain && (
                        <div className={styles.explainText}>💬 {researchResult.insight_explain}</div>
                      )}
                    </div>
                    <div className={styles.scriptSection}>
                      <div className={styles.sectionHeader}>
                        <span className={styles.sectionBadge} style={{ background: '#006400' }}>ANGLE</span>
                      </div>
                      <div className={styles.scriptText}>{researchResult.angle}</div>
                      {researchResult.angle_explain && (
                        <div className={styles.explainText}>💬 {researchResult.angle_explain}</div>
                      )}
                    </div>
                    <div className={styles.divider} />
                    {researchResult.hook && (
                      <div className={styles.scriptSection}>
                        <div className={styles.sectionHeader}>
                          <span className={styles.sectionBadge} style={{ background: '#8b0000' }}>HOOK</span>
                        </div>
                        <div className={styles.scriptText}>{researchResult.hook}</div>
                        {researchResult.hook_explain && (
                          <div className={styles.explainText}>💬 {researchResult.hook_explain}</div>
                        )}
                      </div>
                    )}
                    <div className={styles.copyActions}>
                      <button className={`${styles.winBtn} ${styles.winBtnPrimary}`} onClick={handleConfirmResearch}>
                        ✓ Dùng kết quả này → Tạo kịch bản
                      </button>
                      <button className={styles.winBtn} onClick={handleResearch}>🔄 Research lại</button>
                    </div>
                  </div>
                </div>
              )}

              <div className={styles.panel} style={{ marginTop: 8 }}>
                <div className={styles.panelTitle}>📚 LỊCH SỬ ĐÃ DÙNG</div>
                <div className={styles.explainText} style={{ marginBottom: 6 }}>
                  Chỉ lưu khi dùng Insight/Angle từ Research mà không chỉnh sửa thủ công.
                </div>
                {historyLoading && <div className={styles.explainText}>Đang tải...</div>}
                {!historyLoading && history.length === 0 && (
                  <div className={styles.explainText}>Chưa có lịch sử.</div>
                )}
                {history.map((item) => (
                  <div key={item.id} className={styles.historyItem}
                    onClick={() => {
                      setResearchTopic(item.topic)
                      setResearchResult({ insight: item.insight, angle: item.angle, insight_explain: '', angle_explain: '' })
                    }}>
                    <div className={styles.historyTopic}>{item.topic}</div>
                    <div className={styles.historyMeta}>{new Date(item.created_at).toLocaleDateString('vi-VN')}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB 2: SCRIPT ── */}
          {activeTab === 'script' && (
            <div>
              <div className={styles.panel}>
                <div className={styles.panelTitle}>📋 THÔNG TIN NỘI DUNG</div>
                {[
                  { label: 'Chủ đề:', val: topic, setVal: setTopic, source: topicSource, setSource: setTopicSource, placeholder: 'Ví dụ: Học tiếng Anh mỗi ngày 15 phút' },
                  { label: 'Obvious Insight:', val: insight, setVal: setInsight, source: insightSource, setSource: setInsightSource, placeholder: 'Điều ai cũng biết nhưng không ai làm...' },
                  { label: 'Angle:', val: angle, setVal: setAngle, source: angleSource, setSource: setAngleSource, placeholder: 'Góc tiếp cận độc đáo của bạn...' },
                  { label: 'Hook:', val: hookText, setVal: setHookText, source: hookSource, setSource: setHookSource, placeholder: 'Câu hook mở đầu video...' },
                ].map(({ label, val, setVal, source, setSource, placeholder }) => (
                  <div key={label} className={styles.formRow}>
                    <label className={styles.formLabel}>{label}</label>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <input className={styles.winInput} value={val} placeholder={placeholder}
                        onChange={(e) => { setVal(e.target.value); setSource('manual') }} />
                      {source === 'suggested' && <span className={styles.statusSuggested}>✨ Được suggest từ Research</span>}
                      {source === 'manual' && val && <span className={styles.statusWarning}>⚠️ Nhập thủ công</span>}
                    </div>
                  </div>
                ))}
                <div className={styles.formRow}>
                  <label className={styles.formLabel}>Ghi chú thêm:</label>
                  <textarea className={styles.winTextarea} value={notes} rows={2}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Thông tin bổ sung, ví dụ, số liệu..." />
                </div>
              </div>

              <div className={styles.panel}>
                <div className={styles.panelTitle}>⚙️ PRESET CÀI ĐẶT</div>
                <div className={styles.presetsGrid}>
                  {[
                    { label: '🎭 Style Kịch Bản', value: style, setter: setStyle, options: STYLE_OPTIONS },
                    { label: '🗣️ Giọng Voice-Over', value: voice, setter: setVoice, options: VOICE_OPTIONS },
                    { label: '📱 Nền tảng', value: platform, setter: setPlatform, options: PLATFORM_OPTIONS },
                    { label: '⏱️ Độ Dài', value: duration, setter: setDuration, options: DURATION_OPTIONS },
                  ].map(({ label, value, setter, options }) => (
                    <div key={label} className={styles.presetGroup}>
                      <span className={styles.presetLabel}>{label}</span>
                      <select className={styles.winSelect} value={value} onChange={(e) => setter(e.target.value)}>
                        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.panel}>
                <div className={styles.panelTitle}>📣 CTA</div>
                <div className={styles.ctaRow}>
                  <div className={styles.ctaStyleGroup}>
                    <span className={styles.presetLabel}>Phong cách</span>
                    <select className={styles.winSelect} value={cta} onChange={(e) => setCta(e.target.value)} style={{ width: '100%' }}>
                      {CTA_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div className={styles.ctaDivider} />
                  <div className={styles.ctaPositionGroup}>
                    <span className={styles.presetLabel}>Vị trí</span>
                    <div className={styles.ctaPositionBtns}>
                      {([
                        { value: 'end', label: '⬇ Cuối' },
                        { value: 'start', label: '⬆ Đầu' },
                        { value: 'both', label: '↕ Cả hai' },
                      ] as { value: 'end' | 'start' | 'both'; label: string }[]).map(({ value, label }) => (
                        <button key={value}
                          className={`${styles.winBtn} ${ctaPosition === value ? styles.winBtnPrimary : ''}`}
                          style={{ flex: 1, padding: '3px 6px', fontSize: 11 }}
                          onClick={() => setCtaPosition(value)}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.actions}>
                <button className={`${styles.winBtn} ${styles.winBtnPrimary}`} onClick={handleGenerate} disabled={generating}>
                  {generating ? '⏳ Đang tạo...' : '▶ TẠO KỊCH BẢN'}
                </button>
                <button className={styles.winBtn} onClick={handleReset} disabled={generating}>🔄 Reset</button>
                {statusText && <span className={styles.statusText}>{statusText}</span>}
              </div>

              {generating && (
                <div className={styles.progressOuter}>
                  <div className={styles.progressInner} style={{ width: '100%' }}>AI đang viết kịch bản...</div>
                </div>
              )}
              {scriptError && (
                <div className={styles.errorBox}>
                  <span className={styles.errorIcon}>⚠️</span><span>{scriptError}</span>
                  <button className={styles.winBtn} onClick={() => setScriptError(null)}>OK</button>
                </div>
              )}
              {scriptResult && (
                <div className={styles.outputWindow}>
                  <div className={styles.outputTitleBar}><span>📄 script_output.txt</span></div>
                  <div className={styles.outputBody}>
                    {ctaPosition === 'both' ? (
                      <>
                        <div className={styles.scriptSection}>
                          <div className={styles.sectionHeader}><span className={styles.sectionBadge} style={{ background: '#000080' }}>HOOK</span></div>
                          <div className={styles.scriptText}>{scriptResult.hook}</div>
                        </div>
                        <div className={styles.scriptSection}>
                          <div className={styles.sectionHeader}><span className={styles.sectionBadge} style={{ background: '#8b0000' }}>CTA ĐẦU</span></div>
                          <div className={styles.scriptText}>{scriptResult.cta_start ?? ''}</div>
                        </div>
                        <div className={styles.scriptSection}>
                          <div className={styles.sectionHeader}><span className={styles.sectionBadge} style={{ background: '#006400' }}>BODY</span></div>
                          <div className={styles.scriptText}>{scriptResult.body}</div>
                        </div>
                        <div className={styles.scriptSection}>
                          <div className={styles.sectionHeader}><span className={styles.sectionBadge} style={{ background: '#8b0000' }}>CTA CUỐI</span></div>
                          <div className={styles.scriptText}>{scriptResult.cta_end ?? scriptResult.cta}</div>
                        </div>
                      </>
                    ) : (
                      <>
                        {ctaPosition === 'start' && (
                          <>
                            <div className={styles.scriptSection}>
                              <div className={styles.sectionHeader}><span className={styles.sectionBadge} style={{ background: '#000080' }}>HOOK</span></div>
                              <div className={styles.scriptText}>{scriptResult.hook}</div>
                            </div>
                            <div className={styles.scriptSection}>
                              <div className={styles.sectionHeader}><span className={styles.sectionBadge} style={{ background: '#8b0000' }}>CTA</span></div>
                              <div className={styles.scriptText}>{scriptResult.cta}</div>
                            </div>
                            <div className={styles.scriptSection}>
                              <div className={styles.sectionHeader}><span className={styles.sectionBadge} style={{ background: '#006400' }}>BODY</span></div>
                              <div className={styles.scriptText}>{scriptResult.body}</div>
                            </div>
                          </>
                        )}
                        {ctaPosition !== 'start' && [
                          { key: 'hook', label: 'HOOK', text: scriptResult.hook, color: '#000080' },
                          { key: 'body', label: 'BODY', text: scriptResult.body, color: '#006400' },
                          { key: 'cta', label: 'CTA', text: scriptResult.cta, color: '#8b0000' },
                        ].map(({ key, label, text, color }) => (
                          <div key={key} className={styles.scriptSection}>
                            <div className={styles.sectionHeader}><span className={styles.sectionBadge} style={{ background: color }}>{label}</span></div>
                            <div className={styles.scriptText}>{text}</div>
                          </div>
                        ))}
                      </>
                    )}
                    <div className={styles.divider} />
                    <div className={styles.copyActions}>
                      <button className={styles.winBtn} onClick={() => copyText(scriptResult.hook, 'hook', 'Hook')}>
                        {copyState === 'hook' ? '✓ Copied!' : '📋 Copy Hook'}
                      </button>
                      <button className={styles.winBtn} onClick={() => copyText(scriptResult.body, 'body', 'Body')}>
                        {copyState === 'body' ? '✓ Copied!' : '📋 Copy Body'}
                      </button>
                      <button className={styles.winBtn} onClick={() => copyText(scriptResult.cta, 'cta', 'CTA')}>
                        {copyState === 'cta' ? '✓ Copied!' : '📋 Copy CTA'}
                      </button>
                      <button className={`${styles.winBtn} ${styles.winBtnPrimary}`} onClick={copyAll}>
                        {copyState === 'all' ? '✓ Đã Copy!' : '📋 Copy Toàn Bộ'}
                      </button>
                      <button className={styles.winBtn} onClick={() => { handleUseCurrentScript(); setActiveTab('footage') }}>
                        🎬 Tạo Footage →
                      </button>
                    </div>
                    <div className={styles.statusBar}>
                      <span className={styles.statusItem}>Từ: {wordCount}</span>
                      <span className={styles.statusItem}>Đọc: ~{readTime}</span>
                      <span className={styles.statusItem}>{getLabel(PLATFORM_OPTIONS, platform)} · {getLabel(DURATION_OPTIONS, duration)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FOOTAGE */}
          {activeTab === 'footage' && (
            <div>
              <div className={styles.panel}>
                <div className={styles.panelTitle}>TẠO FOOTAGE PROMPTS</div>

                {/* Script input */}
                <div className={styles.formRow} style={{ alignItems: 'flex-start' }}>
                  <label className={styles.formLabel}>Kịch bản:</label>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <textarea className={styles.winTextarea} value={footageScript} rows={5}
                      onChange={(e) => setFootageScript(e.target.value)}
                      placeholder="Paste kịch bản vào đây hoặc dùng kịch bản vừa tạo..." />
                    {scriptResult && (
                      <button className={styles.winBtn} style={{ alignSelf: 'flex-start' }} onClick={handleUseCurrentScript}>
                        ← Dùng kịch bản vừa tạo
                      </button>
                    )}
                  </div>
                </div>

                {/* Tool selector */}
                <div className={styles.formRow} style={{ alignItems: 'flex-start' }}>
                  <label className={styles.formLabel}>AI Video Tool:</label>
                  <div className={styles.formatGrid}>
                    {FOOTAGE_TOOLS.map((t) => (
                      <div key={t.value}
                        className={`${styles.formatCard} ${footageTool === t.value ? styles.formatCardActive : ''}`}
                        onClick={() => setFootageTool(t.value)}>
                        <div className={styles.formatLabel}>{t.label}</div>
                        <div className={styles.formatDesc}>{t.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Style selector */}
                <div className={styles.formRow} style={{ alignItems: 'flex-start' }}>
                  <label className={styles.formLabel}>Visual Style:</label>
                  <div className={styles.formatGrid}>
                    {FOOTAGE_FORMATS.map((f) => (
                      <div key={f.value}
                        className={`${styles.formatCard} ${footageFormat === f.value ? styles.formatCardActive : ''}`}
                        onClick={() => setFootageFormat(f.value)}>
                        <div className={styles.formatLabel}>{f.label}</div>
                        <div className={styles.formatDesc}>{f.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={styles.panel} style={{ marginTop: 0 }}>
                  <div className={styles.panelTitle}>⚡ NHỊP VIDEO</div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {([
                      { value: 'fast', label: '⚡ Nhanh', desc: 'Cắt cảnh liên tục, tối đa số scene' },
                      { value: 'normal', label: '▶️ Bình thường', desc: 'Cân bằng số lượng và nội dung' },
                      { value: 'slow', label: '🎞️ Chậm', desc: 'Ít scene, mỗi scene có chiều sâu' },
                    ] as { value: 'fast' | 'normal' | 'slow'; label: string; desc: string }[]).map(({ value, label, desc }) => (
                      <div key={value}
                        className={`${styles.formatCard} ${footagePace === value ? styles.formatCardActive : ''}`}
                        style={{ flex: 1 }}
                        onClick={() => setFootagePace(value)}>
                        <div className={styles.formatLabel}>{label}</div>
                        <div className={styles.formatDesc}>{desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className={styles.actions}>
                  <button className={`${styles.winBtn} ${styles.winBtnPrimary}`}
                    onClick={handleGenerateFootage} disabled={footageGenerating}>
                    {footageGenerating ? '⏳ Đang tạo...' : '🎬 TẠO SCENE PROMPTS'}
                  </button>
                </div>
                {footageGenerating && (
                  <div className={styles.progressOuter}>
                    <div className={styles.progressInner} style={{ width: '100%' }}>AI đang tạo scene prompts...</div>
                  </div>
                )}
                {footageError && (
                  <div className={styles.errorBox}>
                    <span className={styles.errorIcon}>⚠️</span><span>{footageError}</span>
                    <button className={styles.winBtn} onClick={() => setFootageError(null)}>OK</button>
                  </div>
                )}
              </div>

              {scenes.length > 0 && sceneMeta && (
                <div className={styles.outputWindow}>
                  <div className={styles.outputTitleBar}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <span>{sceneMeta.count} Scenes — {FOOTAGE_TOOLS.find(t => t.value === footageTool)?.label} / {FOOTAGE_FORMATS.find(f => f.value === footageFormat)?.label}</span>
                      <span style={{ fontSize: 10, color: '#c0c0ff' }}>
                        {sceneVideos.filter(s => s.status === 'done').length}/{sceneMeta.count} done
                      </span>
                    </div>
                  </div>
                  <div className={styles.outputBody}>

                    {/* Aspect Ratio + Run All + Download */}
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                      <span style={{ fontSize: 11, fontWeight: 'bold' }}>Aspect Ratio:</span>
                      {(['16:9', '9:16'] as const).map(r => (
                        <button key={r}
                          className={`${styles.winBtn} ${aspectRatio === r ? styles.winBtnPrimary : ''}`}
                          style={{ padding: '2px 10px', fontSize: 11 }}
                          onClick={() => setAspectRatio(r)}>
                          {r === '9:16' ? '📱 9:16' : '🖥 16:9'}
                        </button>
                      ))}
                      <span style={{ fontSize: 11, fontWeight: 'bold', marginLeft: 8 }}>Thời lượng:</span>
                      {([4, 6, 8] as const).map(d => (
                        <button key={d}
                          className={`${styles.winBtn} ${footageDuration === d ? styles.winBtnPrimary : ''}`}
                          style={{ padding: '2px 10px', fontSize: 11 }}
                          onClick={() => setFootageDuration(d)}>
                          {d}s{d === 4 || d === 6 ? ' ⚡' : ''}
                        </button>
                      ))}
                      <div style={{ flex: 1 }} />
                      <button
                        className={`${styles.winBtn} ${styles.winBtnPrimary}`}
                        onClick={runAll}
                        disabled={isRunningAll}>
                        {isRunningAll ? '⏳ Đang generate...' : '▶ RUN ALL'}
                      </button>
                      {isRunningAll && (
                        <button className={styles.winBtn} onClick={togglePause}>
                          {isPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
                        </button>
                      )}
                      {downloadReady && (
                        <button className={styles.winBtn} onClick={downloadAllZip} disabled={downloading}>
                          {downloading ? '⏳ Đang zip...' : '⬇ Download ZIP'}
                        </button>
                      )}
                    </div>

                    <div className={styles.divider} />

                    {scenes.map((scene, idx) => {
                      const sv = sceneVideos[idx] ?? { status: 'idle', progress: 0 }
                      return (
                        <div key={idx} className={styles.sceneRow}>
                          <div className={styles.sceneHeader}>
                            <span className={styles.sectionBadge} style={{ background: '#4a0080' }}>Scene {idx + 1}</span>
                            {/* Status badge */}
                            {sv.status === 'idle' && <span style={{ fontSize: 10, color: '#808080' }}>—</span>}
                            {sv.status === 'pending' && <span style={{ fontSize: 10, color: '#808080' }}>⏳ Chờ...</span>}
                            {sv.status === 'generating' && (
                              <span style={{ fontSize: 10, color: '#000080' }}>🔄 {sv.progress}%</span>
                            )}
                            {sv.status === 'retrying' && (
                              <span style={{ fontSize: 10, color: '#8b6914' }}>⏱ {sv.error}</span>
                            )}
                            {sv.status === 'done' && <span style={{ fontSize: 10, color: '#006400' }}>✅ Done</span>}
                            {sv.status === 'failed' && <span style={{ fontSize: 10, color: '#8b0000' }}>❌ Lỗi</span>}
                            <div style={{ flex: 1 }} />
                            <button className={styles.winBtn} style={{ padding: '1px 8px', fontSize: 10 }}
                              onClick={() => copyScene(idx, scene.prompt)}>
                              {copiedScene === idx ? '✓' : '📋'}
                            </button>
                            <button className={styles.winBtn} style={{ padding: '1px 8px', fontSize: 10 }}
                              onClick={() => generateScene(idx, scene.prompt, aspectRatio)}
                              disabled={sv.status === 'generating' || sv.status === 'pending' || sv.status === 'retrying'}
                              title="Re-generate scene này">
                              🔄
                            </button>
                          </div>
                          <div className={styles.scenePrompt}>{scene.prompt}</div>
                          {/* Progress bar */}
                          {(sv.status === 'generating' || sv.status === 'pending') && (
                            <div className={styles.progressOuter} style={{ marginTop: 4 }}>
                              <div className={styles.progressInner} style={{ width: `${sv.progress || 10}%` }}>
                                {sv.status === 'pending' ? 'Chờ...' : `${sv.progress}%`}
                              </div>
                            </div>
                          )}
                          {/* Error message */}
                          {(sv.status === 'failed') && sv.error && (
                            <div style={{ fontSize: 10, color: '#8b0000', marginTop: 3 }}>⚠ {sv.error}</div>
                          )}
                          {/* Video player - lazy load */}
                          {sv.status === 'done' && sv.videoUrl && (
                            <LazyVideo url={sv.videoUrl} />
                          )}
                        </div>
                      )
                    })}

                    <div className={styles.divider} />
                    <div className={styles.copyActions}>
                      <button className={`${styles.winBtn} ${styles.winBtnPrimary}`} onClick={copyAllScenes}>
                        📋 Copy Tất Cả Prompts
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
