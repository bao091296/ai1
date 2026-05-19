# ScriptWriter 95 📝

Công cụ tạo kịch bản video & voice-over chuẩn Việt Nam với giao diện Windows 95 hoài cổ.

Powered by Claude AI (Anthropic).

## Tính năng

- Nhập **Chủ đề + Obvious Insight + Angle** để định hướng kịch bản
- 6 nhóm preset: Style kịch bản, Giọng voice-over (vùng miền), Nền tảng, Độ dài, Hook style, CTA style
- AI tạo kịch bản **liền mạch** Hook → Body → CTA, cùng giọng văn xuyên suốt
- Đếm từ + ước tính thời lượng đọc
- Copy từng phần hoặc toàn bộ kịch bản

## Yêu cầu

- Node.js 18+
- Anthropic API key ([lấy tại đây](https://console.anthropic.com))

## Cài đặt & chạy local

```bash
# 1. Clone repo
git clone <your-repo-url>
cd scriptwriter95

# 2. Cài dependencies
npm install

# 3. Tạo file .env.local
cp .env.example .env.local
# Mở .env.local và điền ANTHROPIC_API_KEY=sk-ant-...

# 4. Chạy dev server
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000) trên trình duyệt.

## Deploy lên Vercel

1. Push code lên GitHub
2. Vào [vercel.com](https://vercel.com) → Import repository
3. Thêm Environment Variable: `ANTHROPIC_API_KEY` = `sk-ant-...`
4. Click **Deploy** — xong!

> ⚠️ **Lưu ý bảo mật**: API key được gọi từ server-side (`/api/generate`), không bao giờ lộ ra browser.

## Cấu trúc project

```
src/
  app/
    api/generate/route.ts   # API route gọi Anthropic (server-side)
    globals.css             # Global styles
    layout.tsx
    page.tsx
  components/
    ScriptWriter.tsx        # Main UI component
    ScriptWriter.module.css # Windows 95 CSS
```

## Tech stack

- **Next.js 14** (App Router)
- **TypeScript**
- **CSS Modules** (no external UI lib)
- **Anthropic Claude API**

## License

MIT
