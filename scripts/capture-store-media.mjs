import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const artifactDir = 'C:/Users/bkavi/.gemini/antigravity/brain/9634fdfb-e5f4-4175-bffe-70fef17529b1'
const mediaDir = path.resolve('media')

if (!fs.existsSync(mediaDir)) {
  fs.mkdirSync(mediaDir, { recursive: true })
}

const scenes = [
  {
    id: 'hero',
    filename: 'screenshot-1-hero-inpage-notes.png',
    title: 'Think in the Margins',
    subtitle: 'In-page notes & checklists anchored right where you read',
    accentColor: '#10b981',
    url: 'https://react.dev/reference/react/useEffect',
    articleTitle: 'Synchronizing with Effects',
    articleSnippet: 'Effects let you run some code after rendering so that you can synchronize your component with some system outside of React.',
    hasSidebar: false,
    card: {
      type: 'To-do List',
      badgeColor: '#10b981',
      tasks: [
        { done: true, text: 'Verify cleanup function' },
        { done: true, text: 'Extract custom hook' },
        { done: false, text: 'Audit dependency array' },
      ],
    },
  },
  {
    id: 'accordion',
    filename: 'screenshot-2-accordion-sidebar.png',
    title: 'In-Place Expansion',
    subtitle: 'Click any note to expand inline without losing your list context',
    accentColor: '#6366f1',
    url: 'https://github.com/developer/project',
    articleTitle: 'Pull Request #412: Fast Vector Search',
    articleSnippet: 'This implementation caches embeddings in local session memory and offloads indexing to Web Workers.',
    hasSidebar: true,
    sidebarNotes: [
      {
        expanded: false,
        cat: 'general',
        catColor: '#64748b',
        title: 'Cache Invalidation Strategy',
        preview: 'Need to ensure TTL flushes on deploy...',
      },
      {
        expanded: true,
        cat: 'todo',
        catColor: '#10b981',
        title: 'Release Checklist',
        tasks: [
          { done: true, text: 'Benchmark vector query latency' },
          { done: false, text: 'Verify Edge & Chrome compatibility' },
          { done: false, text: 'Submit extension review' },
        ],
      },
      {
        expanded: false,
        cat: 'idea',
        catColor: '#f59e0b',
        title: 'WebWorker Threading Idea',
        preview: 'Offload cosine similarity math to background workers...',
      },
    ],
  },
  {
    id: 'dashboard',
    filename: 'screenshot-3-cross-site-dashboard.png',
    title: 'Cross-Site Knowledge Base',
    subtitle: 'Organize notes across every site with tags, collections, and fast search',
    accentColor: '#3b82f6',
    url: 'iris://all-notes',
    articleTitle: 'All Notes & Collections',
    isLibraryView: true,
  },
  {
    id: 'templates',
    filename: 'screenshot-4-note-templates.png',
    title: 'One-Click Note Templates',
    subtitle: 'Kickstart structured bug reports, meeting notes, code reviews, and reading summaries',
    accentColor: '#f59e0b',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API',
    isTemplatesView: true,
  },
  {
    id: 'privacy',
    filename: 'screenshot-5-privacy-local-storage.png',
    title: '100% Local & Private',
    subtitle: 'All highlights, notes, and tasks stay on your device in browser storage',
    accentColor: '#10b981',
    url: 'https://news.ycombinator.com',
    isPrivacyView: true,
  },
]

function renderHTML(scene) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1280px;
      height: 800px;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #090d16;
      color: #f8fafc;
      display: flex;
      flex-direction: column;
    }
    .banner {
      height: 72px;
      background: linear-gradient(90deg, #0f172a 0%, #1e1b4b 100%);
      border-bottom: 1px solid #334155;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 36px;
    }
    .banner-left { display: flex; align-items: center; gap: 14px; }
    .brand-mark {
      width: 32px; height: 32px; border-radius: 8px; background: #090d16; border: 1.5px solid #4338ca;
      display: grid; place-items: center; font-family: Georgia, serif; font-size: 20px; font-weight: 700; color: #fff;
    }
    .brand-mark span { color: #6366f1; }
    .banner-title { font-size: 20px; font-weight: 700; color: #fff; letter-spacing: -0.3px; }
    .banner-sub { font-size: 13.5px; color: #94a3b8; margin-top: 1px; }
    .banner-badge {
      font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.8px;
      padding: 5px 12px; border-radius: 20px; background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.35); color: #a5b4fc;
    }
    .browser-frame {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: #0f172a;
    }
    .browser-top {
      height: 38px;
      background: #1e293b;
      border-bottom: 1px solid #334155;
      display: flex;
      align-items: center;
      padding: 0 18px;
      gap: 16px;
    }
    .dots { display: flex; gap: 6px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: #475569; }
    .dot.red { background: #ef4444; }
    .dot.yellow { background: #f59e0b; }
    .dot.green { background: #10b981; }
    .address-bar {
      flex: 1;
      max-width: 580px;
      height: 24px;
      background: #090d16;
      border: 1px solid #334155;
      border-radius: 6px;
      font-size: 12px;
      display: flex;
      align-items: center;
      padding: 0 12px;
      color: #94a3b8;
    }
    .browser-body {
      flex: 1;
      display: flex;
      position: relative;
      overflow: hidden;
    }
    .article-pane {
      flex: 1;
      padding: 44px 56px;
      max-width: 780px;
      font-family: Georgia, serif;
      line-height: 1.7;
    }
    .article-pane h1 {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 32px;
      font-weight: 800;
      color: #f8fafc;
      margin-bottom: 20px;
    }
    .article-pane p { font-size: 17px; color: #cbd5e1; margin-bottom: 22px; }
    .highlight-underline {
      text-decoration: underline #f59e0b solid 2.5px;
      text-underline-offset: 4px;
      background: rgba(245, 158, 11, 0.12);
      padding: 2px 4px;
      border-radius: 3px;
    }
    .inpage-card {
      position: absolute;
      right: ${scene.hasSidebar ? '440px' : '90px'};
      top: 110px;
      width: 320px;
      background: #1e293b;
      border: 1px solid #334155;
      border-left: 3.5px solid ${scene.accentColor};
      border-radius: 8px;
      padding: 16px;
      box-shadow: 0 18px 36px rgba(0,0,0,0.45);
      font-family: -apple-system, sans-serif;
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    .pill-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 600;
      color: ${scene.accentColor};
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.3);
      padding: 3px 8px;
      border-radius: 12px;
    }
    .dot-badge { width: 6px; height: 6px; border-radius: 50%; background: ${scene.accentColor}; }
    .task-item {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 13.5px;
      margin-bottom: 9px;
      color: #f1f5f9;
    }
    .task-item.done { text-decoration: line-through; opacity: 0.6; color: #94a3b8; }
    .check-box {
      width: 17px; height: 17px; border-radius: 4px; border: 1.5px solid #334155;
      display: grid; place-items: center; font-size: 11px; flex-shrink: 0;
    }
    .check-box.checked { background: #10b981; border-color: #10b981; color: #fff; font-weight: bold; }
    
    .sidebar-pane {
      width: 400px;
      background: #0f172a;
      border-left: 1px solid #334155;
      display: flex;
      flex-direction: column;
      padding: 18px;
      gap: 14px;
      font-family: -apple-system, sans-serif;
      box-shadow: -12px 0 32px rgba(0,0,0,0.5);
    }
    .side-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 14px;
      border-bottom: 1px solid #1e293b;
    }
    .side-brand { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 700; color: #fff; }
    .note-minimized {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 6px;
      padding: 12px;
    }
    .note-expanded {
      background: #1e293b;
      border: 1px solid #475569;
      border-left: 4px solid #10b981;
      border-radius: 8px;
      padding: 14px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.35);
    }
    .icon-btns { display: flex; gap: 6px; }
    .icon-btn {
      width: 26px; height: 26px; border-radius: 6px; background: #0f172a; border: 1px solid #334155;
      display: grid; place-items: center; font-size: 12px; color: #94a3b8;
    }
    .icon-btn.active { color: #6366f1; border-color: #6366f1; }
  </style>
</head>
<body>
  <div class="banner">
    <div class="banner-left">
      <div class="brand-mark">i<span>.</span></div>
      <div>
        <div class="banner-title">${scene.title}</div>
        <div class="banner-sub">${scene.subtitle}</div>
      </div>
    </div>
    <div class="banner-badge">Microsoft Edge & Chrome</div>
  </div>

  <div class="browser-frame">
    <div class="browser-top">
      <div class="dots"><div class="dot red"></div><div class="dot yellow"></div><div class="dot green"></div></div>
      <div class="address-bar">${scene.url}</div>
    </div>
    <div class="browser-body">
      ${scene.isLibraryView ? `
        <div style="flex:1; padding: 36px 48px; font-family: -apple-system, sans-serif;">
          <h2 style="font-size:24px; font-weight:700; margin-bottom:20px; color:#fff;">All Notes & Knowledge Base (14 pages · 42 notes)</h2>
          <div style="display:flex; gap:12px; margin-bottom:24px;">
            <span style="background:#1e293b; border:1px solid #334155; padding:6px 14px; border-radius:6px; font-size:13px; color:#6366f1; font-weight:600;">All Collections</span>
            <span style="background:#1e293b; border:1px solid #334155; padding:6px 14px; border-radius:6px; font-size:13px; color:#94a3b8;">Frontend Architecture</span>
            <span style="background:#1e293b; border:1px solid #334155; padding:6px 14px; border-radius:6px; font-size:13px; color:#94a3b8;">Research Papers</span>
            <span style="background:#1e293b; border:1px solid #334155; padding:6px 14px; border-radius:6px; font-size:13px; color:#94a3b8;">Meeting Actions</span>
          </div>
          <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:16px;">
            <div style="background:#1e293b; border:1px solid #334155; border-left:4px solid #10b981; border-radius:8px; padding:16px;">
              <span style="font-size:10px; font-weight:600; color:#10b981; text-transform:uppercase;">To-do</span>
              <h3 style="font-size:15px; font-weight:600; margin:6px 0; color:#fff;">Release Checklist</h3>
              <p style="font-size:12px; color:#94a3b8;">github.com/developer/project</p>
              <div style="margin-top:10px; font-size:13px; color:#cbd5e1;">✓ Benchmark vector query latency<br>• Verify Edge & Chrome compatibility</div>
            </div>
            <div style="background:#1e293b; border:1px solid #334155; border-left:4px solid #3b82f6; border-radius:8px; padding:16px;">
              <span style="font-size:10px; font-weight:600; color:#3b82f6; text-transform:uppercase;">Remember</span>
              <h3 style="font-size:15px; font-weight:600; margin:6px 0; color:#fff;">CSS Specificity Rules</h3>
              <p style="font-size:12px; color:#94a3b8;">developer.mozilla.org</p>
              <div style="margin-top:10px; font-size:13px; color:#cbd5e1;">Always avoid !important in reusable components. Use CSS cascade layers.</div>
            </div>
            <div style="background:#1e293b; border:1px solid #334155; border-left:4px solid #f59e0b; border-radius:8px; padding:16px;">
              <span style="font-size:10px; font-weight:600; color:#f59e0b; text-transform:uppercase;">Idea</span>
              <h3 style="font-size:15px; font-weight:600; margin:6px 0; color:#fff;">Local Vector Indexing</h3>
              <p style="font-size:12px; color:#94a3b8;">arxiv.org/abs/2304.03442</p>
              <div style="margin-top:10px; font-size:13px; color:#cbd5e1;">Explore HNSW index directly inside IndexedDB for offline semantic search.</div>
            </div>
          </div>
        </div>
      ` : scene.isTemplatesView ? `
        <div style="flex:1; padding: 40px 60px; font-family: -apple-system, sans-serif;">
          <h2 style="font-size:24px; font-weight:700; margin-bottom:12px; color:#fff;">One-Click Productivity Templates</h2>
          <p style="font-size:14px; color:#94a3b8; margin-bottom:28px;">Insert pre-built structures instantly to speed up technical reading and debugging.</p>
          <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap:20px;">
            <div style="background:#1e293b; border:1px solid #334155; border-radius:8px; padding:20px;">
              <h3 style="font-size:16px; font-weight:600; color:#10b981; margin-bottom:8px;">Checklist Template</h3>
              <div style="font-size:13px; color:#cbd5e1; line-height:1.6;">- [ ] Step 1: Reproduce issue<br>- [ ] Step 2: Write failing unit test<br>- [ ] Step 3: Implement minimal fix<br>- [ ] Step 4: Verify in browser</div>
            </div>
            <div style="background:#1e293b; border:1px solid #334155; border-radius:8px; padding:20px;">
              <h3 style="font-size:16px; font-weight:600; color:#3b82f6; margin-bottom:8px;">Bug Investigation Template</h3>
              <div style="font-size:13px; color:#cbd5e1; line-height:1.6;"><strong>Observed:</strong> Input drops focus on render<br><strong>Expected:</strong> Continuous typing<br><strong>Hypothesis:</strong> Re-mounting on state change</div>
            </div>
          </div>
        </div>
      ` : scene.isPrivacyView ? `
        <div style="flex:1; padding: 44px 60px; font-family: -apple-system, sans-serif; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center;">
          <div style="width:64px; height:64px; border-radius:16px; background:rgba(16,185,129,0.15); border:1.5px solid #10b981; display:grid; place-items:center; font-size:28px; margin-bottom:20px; color:#10b981;">🛡</div>
          <h2 style="font-size:26px; font-weight:800; color:#fff; margin-bottom:12px;">Zero Cloud Tracking. 100% Local Storage.</h2>
          <p style="font-size:15px; color:#94a3b8; max-width:620px; line-height:1.6; margin-bottom:28px;">Your notes, page highlights, and to-do lists are saved directly in your browser's local extension storage. Nothing is sent to external servers or third-party trackers.</p>
          <div style="display:flex; gap:16px;">
            <div style="background:#1e293b; border:1px solid #334155; border-radius:8px; padding:14px 24px; font-size:13px; color:#cbd5e1;">✓ Offline First</div>
            <div style="background:#1e293b; border:1px solid #334155; border-radius:8px; padding:14px 24px; font-size:13px; color:#cbd5e1;">✓ JSON Import / Export</div>
            <div style="background:#1e293b; border:1px solid #334155; border-radius:8px; padding:14px 24px; font-size:13px; color:#cbd5e1;">✓ Markdown Backup</div>
          </div>
        </div>
      ` : `
        <div class="article-pane">
          <h1>${scene.articleTitle}</h1>
          <p>Some components need to synchronize with external systems. For example, you might want to control a non-React component based on state, set up a server connection, or send an analytics log when a component appears on the screen.</p>
          <p><span class="highlight-underline">${scene.articleSnippet}</span></p>
          <p>Before jumping into Effects, you should know that you might not need an Effect. If you are calculating something based only on state, you don't need an Effect.</p>
        </div>

        ${scene.card ? `
          <div class="inpage-card">
            <div class="card-head">
              <span class="pill-badge"><span class="dot-badge"></span> ${scene.card.type}</span>
              <span style="font-size:12px; color:#64748b;">↗</span>
            </div>
            ${scene.card.tasks.map(t => `
              <div class="task-item ${t.done ? 'done' : ''}">
                <div class="check-box ${t.done ? 'checked' : ''}">${t.done ? '✓' : ''}</div>
                <span>${t.text}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${scene.hasSidebar ? `
          <div class="sidebar-pane">
            <div class="side-head">
              <div class="side-brand">
                <div class="brand-mark" style="width:24px;height:24px;font-size:14px;">i<span>.</span></div>
                iris
              </div>
              <span style="font-size:12px; color:#94a3b8;">Page notes · 3</span>
            </div>

            ${scene.sidebarNotes.map(n => n.expanded ? `
              <div class="note-expanded">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                  <span style="font-size:10px; font-weight:600; padding:2px 8px; border-radius:12px; background:rgba(16,185,129,0.15); border:1px solid #10b981; color:#10b981;">To-do</span>
                  <div class="icon-btns">
                    <div class="icon-btn active">📌</div>
                    <div class="icon-btn">🗑</div>
                    <div class="icon-btn">✕</div>
                  </div>
                </div>
                <h4 style="font-size:14px; font-weight:700; color:#fff; margin-bottom:10px;">${n.title}</h4>
                ${n.tasks.map(t => `
                  <div class="task-item ${t.done ? 'done' : ''}">
                    <div class="check-box ${t.done ? 'checked' : ''}">${t.done ? '✓' : ''}</div>
                    <span>${t.text}</span>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div class="note-minimized" style="border-left: 3.5px solid ${n.catColor};">
                <strong style="font-size:13px; color:#fff; display:block;">${n.title}</strong>
                <small style="font-size:11px; color:#94a3b8; display:block; margin-top:3px;">${n.preview}</small>
              </div>
            `).join('')}
          </div>
        ` : ''}
      `}
    </div>
  </div>
</body>
</html>`
}

async function run() {
  console.log('Launching browser...')
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  
  // 1. Capture 5 Store Screenshots at 1280x800
  for (const scene of scenes) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const html = renderHTML(scene)
    await page.setContent(html, { waitUntil: 'load' })
    await page.waitForTimeout(200)
    
    const outPathWorkspace = path.join(mediaDir, scene.filename)
    const outPathArtifact = path.join(artifactDir, scene.filename)
    
    await page.screenshot({ path: outPathWorkspace, type: 'png' })
    fs.copyFileSync(outPathWorkspace, outPathArtifact)
    console.log(`Saved screenshot: ${scene.filename}`)
    await page.close()
  }

  // 2. Record Launch Demo Video (1280x800)
  console.log('Recording launch demo video...')
  const videoDir = path.join(mediaDir, 'video-temp')
  if (!fs.existsSync(videoDir)) fs.mkdirSync(videoDir, { recursive: true })
  
  const videoContext = await browser.newContext({
    recordVideo: { dir: videoDir, size: { width: 1280, height: 800 } },
    viewport: { width: 1280, height: 800 },
  })
  
  const videoPage = await videoContext.newPage()
  
  // Demo scene 1: Margin note & task interaction
  await videoPage.setContent(renderHTML(scenes[0]), { waitUntil: 'load' })
  await videoPage.waitForTimeout(1500)
  
  // Toggle task
  await videoPage.mouse.move(960, 210, { steps: 15 })
  await videoPage.waitForTimeout(500)
  await videoPage.mouse.click(960, 210)
  await videoPage.waitForTimeout(1000)

  // Demo scene 2: Sidebar accordion expansion
  await videoPage.setContent(renderHTML(scenes[1]), { waitUntil: 'load' })
  await videoPage.waitForTimeout(1500)
  
  // Hover over accordion elements
  await videoPage.mouse.move(1100, 250, { steps: 20 })
  await videoPage.waitForTimeout(800)
  await videoPage.mouse.click(1100, 250)
  await videoPage.waitForTimeout(1500)

  // Demo scene 3: Library view
  await videoPage.setContent(renderHTML(scenes[2]), { waitUntil: 'load' })
  await videoPage.waitForTimeout(2000)

  await videoPage.close()
  await videoContext.close()
  await browser.close()

  // Find the generated video and move it
  const files = fs.readdirSync(videoDir)
  const videoFile = files.find(f => f.endsWith('.webm'))
  if (videoFile) {
    const finalVideoName = 'iris-launch-demo.webm'
    const finalWorkspaceVideo = path.join(mediaDir, finalVideoName)
    const finalArtifactVideo = path.join(artifactDir, finalVideoName)
    
    fs.copyFileSync(path.join(videoDir, videoFile), finalWorkspaceVideo)
    fs.copyFileSync(path.join(videoDir, videoFile), finalArtifactVideo)
    fs.rmSync(videoDir, { recursive: true, force: true })
    console.log(`Saved video: ${finalVideoName}`)
  }

  console.log('Done! All screenshots and video successfully generated.')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
