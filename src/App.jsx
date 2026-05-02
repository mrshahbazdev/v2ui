import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Copy, Check, Image as ImageIcon, Loader2, Sparkles,
  Smartphone, RefreshCw, Download, Palette, X,
  Eye, Code2, Settings, Files, Plus, Trash2, Play,
  SmartphoneIcon, ChevronRight, ChevronDown, Upload,
  LayoutGrid, ArrowRight, Undo2, ZoomIn, ZoomOut,
  Lock, Unlock, GripVertical,
  PanelLeftClose, PanelLeft, Save, FolderOpen,
  Navigation, Moon, Sun
} from 'lucide-react';

// ─── CONFIG ────────────────────────────────────────────────────────
const DEFAULT_MODEL = "gemini-2.5-flash-preview-04-17";
const STORAGE_PREFIX = 'v2ui_pro_';
// ───────────────────────────────────────────────────────────────────

const PRESETS = [
  { id: 'onboarding', emoji: '👋', label: 'Onboarding', prompt: 'Create a beautiful 3-step mobile onboarding experience with smooth transitions, high-quality illustrations, skip button, progress dots, and a CTA button.' },
  { id: 'login', emoji: '🔑', label: 'Auth Screen', prompt: 'Design a premium login & registration mobile screen with email/password fields, social auth buttons (Google, Apple, Facebook), field validation indicators, forgot password link, and smooth toggle between login/signup.' },
  { id: 'feed', emoji: '📰', label: 'Social Feed', prompt: 'Create an Instagram-style scrollable social feed with stories row at top, post cards with user avatar, images, like/comment/share icons, engagement counts, and a floating compose button.' },
  { id: 'checkout', emoji: '🛒', label: 'Checkout', prompt: 'Design a mobile cart and checkout flow with item cards, quantity controls, promo code input, order summary with subtotal/tax/total, saved card selector, and animated success state.' },
  { id: 'profile', emoji: '👤', label: 'Profile', prompt: 'Create a premium user profile screen with cover photo, circular avatar, stats row (posts/followers/following), edit profile button, tab navigation (Posts/Saved/Tagged), and a grid of content.' },
  { id: 'settings', emoji: '⚙️', label: 'Settings', prompt: 'Design a clean settings screen with grouped sections (Account, Notifications, Privacy, Appearance), toggle switches, navigation arrows, user info header, and logout button at bottom.' },
  { id: 'chat', emoji: '💬', label: 'Chat', prompt: 'Create a messaging/chat screen with conversation bubbles (sent/received), avatar thumbnails, timestamps, typing indicator, message input with attachment/emoji/send buttons, and read receipts.' },
  { id: 'dashboard', emoji: '📊', label: 'Dashboard', prompt: 'Design a mobile analytics dashboard with greeting header, stat cards (revenue/users/orders), mini line/bar charts, recent activity list, and quick action buttons.' },
  { id: 'ecommerce', emoji: '🏪', label: 'Product Page', prompt: 'Create a product detail page with image carousel, price/rating/reviews, color/size selectors, add to cart button with animation, related products carousel, and sticky bottom buy bar.' },
  { id: 'wallet', emoji: '💳', label: 'Wallet', prompt: 'Design a fintech wallet screen with balance card (gradient), recent transactions list with icons, send/receive/top-up quick actions, linked cards section, and spending chart.' },
  { id: 'map', emoji: '🗺️', label: 'Map View', prompt: 'Create a map-based screen (ride-sharing/delivery style) with search bar at top, floating cards for nearby items, bottom sheet with details, and action buttons.' },
  { id: 'notifications', emoji: '🔔', label: 'Notifications', prompt: 'Design a notifications center with categorized tabs (All/Mentions/Likes), notification cards with avatars and timestamps, unread indicators, mark all read, and swipe-to-dismiss hint.' },
];

const DEVICE_FRAMES = {
  iphone15: { name: 'iPhone 15 Pro', w: 393, h: 852, radius: '3.5rem', border: 12, notch: 'island' },
  iphone_se: { name: 'iPhone SE', w: 375, h: 667, radius: '2.5rem', border: 10, notch: 'none' },
  pixel8: { name: 'Pixel 8', w: 412, h: 892, radius: '3rem', border: 10, notch: 'punch' },
  galaxy_s24: { name: 'Galaxy S24', w: 360, h: 780, radius: '2.5rem', border: 8, notch: 'punch' },
};

const GOOGLE_FONTS = ['Inter', 'Plus Jakarta Sans', 'Outfit', 'Montserrat', 'DM Sans', 'Poppins', 'Nunito', 'Raleway', 'Space Grotesk', 'Manrope'];

const THEME_PALETTES = [
  { name: 'Indigo', primary: '#6366F1', secondary: '#818CF8', accent: '#4F46E5' },
  { name: 'Emerald', primary: '#10B981', secondary: '#34D399', accent: '#059669' },
  { name: 'Rose', primary: '#F43F5E', secondary: '#FB7185', accent: '#E11D48' },
  { name: 'Amber', primary: '#F59E0B', secondary: '#FBBF24', accent: '#D97706' },
  { name: 'Cyan', primary: '#06B6D4', secondary: '#22D3EE', accent: '#0891B2' },
  { name: 'Violet', primary: '#8B5CF6', secondary: '#A78BFA', accent: '#7C3AED' },
  { name: 'Slate', primary: '#475569', secondary: '#64748B', accent: '#334155' },
  { name: 'Orange', primary: '#F97316', secondary: '#FB923C', accent: '#EA580C' },
];

function buildSystemPrompt(brand, allPages, currentPageName, screenFlows) {
  const masterPage = allPages.find(p => p.html);
  const referenceCode = masterPage && masterPage.html ? `\nMASTER REFERENCE STYLE (Follow this EXACT design language, spacing, colors, typography, shadows, border-radius, and component styles):\n\`\`\`html\n${masterPage.html}\n\`\`\`` : '';
  const existingPages = allPages.map(p => p.name).join(', ');
  
  const flows = screenFlows
    .filter(f => f.from === currentPageName || f.to === currentPageName)
    .map(f => `${f.from} → ${f.to} (${f.label})`)
    .join(', ');

  const logoInstruction = brand.logo 
    ? `LOGO: Use this exact logo image in the header/nav: <img src="${brand.logo}" alt="${brand.name}" style="height:32px;object-fit:contain;" />.`
    : '';

  return `You are an Elite Mobile App UI/UX Designer with 15+ years at top design studios (Apple, Google, Stripe, Airbnb).
Generate a PRODUCTION-READY HTML string for the "${currentPageName}" mobile screen.

ABSOLUTE DESIGN COMMANDMENTS:
1. MOBILE-FIRST: Optimize for ${brand.device || '393x852'} viewport. No horizontal scroll.
2. BRAND IDENTITY: App Name: "${brand.name}", Primary: ${brand.primary}, Secondary: ${brand.secondary || brand.primary + '33'}, Accent: ${brand.accent || brand.primary}.
3. ${logoInstruction}
4. FONT: Use Google Font "${brand.font || 'Inter'}" via CDN. Apply consistently.
5. DESIGN LANGUAGE: 
   - Premium glass-morphism & subtle gradients where appropriate
   - Consistent border-radius (prefer rounded-2xl to rounded-3xl)
   - Soft shadows with brand-colored glow (box-shadow: 0 4px 20px ${brand.primary}20)
   - Smooth micro-interactions via CSS transitions/animations
   - Proper spacing rhythm (8px base grid)
   - Status bar area padding at top (44px safe area)
   - Bottom nav safe area padding (34px for home indicator)
6. CONSISTENCY MANDATE: ${referenceCode}
   ALL screens MUST share identical: nav style, color usage, typography scale, button styles, card styles, icon treatment, spacing system.
7. NAVIGATION: Include bottom tab navigation matching other screens. Pages: ${existingPages}.
   ${flows ? `Screen flows: ${flows}` : ''}
   Use onclick="window.parent.postMessage({navigateTo:'PageName'},'*')" for navigation links.
8. ICONS: Use Lucide icons via CDN (https://unpkg.com/lucide@latest) or FontAwesome 6 CDN.
9. IMAGES: Use picsum.photos or ui-avatars.com for placeholder images. NEVER use broken image links.
10. ANIMATION: Add subtle CSS animations (fadeIn, slideUp) for content sections.
11. DARK MODE AWARE: Support both light/dark with CSS variables if the brand mode is "${brand.mode || 'light'}".
12. ACCESSIBILITY: Proper contrast ratios, focus states, semantic HTML.

TECH STACK: Tailwind CSS (CDN v3), FontAwesome 6 (CDN), Google Font (${brand.font || 'Inter'}).
OUTPUT: ONLY raw HTML. No markdown. No code fences. No explanation. Just the complete HTML document string starting with <!DOCTYPE html>.`;
}

function useLocalStorage(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PREFIX + key);
      return saved ? JSON.parse(saved) : initial;
    } catch { return initial; }
  });
  useEffect(() => {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(val));
  }, [key, val]);
  return [val, setVal];
}

export default function App() {
  // --- Core State ---
  const [brand, setBrand] = useLocalStorage('brand', {
    name: 'My App',
    logo: '',
    primary: '#6366F1',
    secondary: '#818CF8',
    accent: '#4F46E5',
    font: 'Inter',
    mode: 'light',
    device: 'iphone15',
  });

  const [pages, setPages] = useLocalStorage('pages', [
    { id: '1', name: 'Home', html: '', locked: false },
  ]);

  const [projects, setProjects] = useLocalStorage('projects', []);
  const [screenFlows, setScreenFlows] = useLocalStorage('flows', []);
  const [history, setHistory] = useLocalStorage('history', []);
  const [apiKey, setApiKey] = useLocalStorage('apikey', '');

  // --- UI State ---
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [inputMode, setInputMode] = useState('prompt');
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState(null);
  const [base64Image, setBase64Image] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showAddPageModal, setShowAddPageModal] = useState(false);
  const [showProjectsModal, setShowProjectsModal] = useState(false);
  const [showFlowModal, setShowFlowModal] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [newPageName, setNewPageName] = useState('');
  const [activeTab, setActiveTab] = useState('preview');
  const [previewKey, setPreviewKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [selectedDevice, setSelectedDevice] = useState('iphone15');
  const [showDeviceSelector, setShowDeviceSelector] = useState(false);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [editingPageId, setEditingPageId] = useState(null);
  const [editingPageName, setEditingPageName] = useState('');
  const [batchGenerating, setBatchGenerating] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

  const [flowFrom, setFlowFrom] = useState('');
  const [flowTo, setFlowTo] = useState('');
  const [flowLabel, setFlowLabel] = useState('');
  const [generationError, setGenerationError] = useState('');

  const fileInputRef = useRef(null);
  const logoInputRef = useRef(null);
  const iframeRef = useRef(null);

  const currentPage = pages[activePageIndex] || pages[0];
  const device = DEVICE_FRAMES[selectedDevice] || DEVICE_FRAMES.iphone15;

  // --- Navigation Message Listener ---
  useEffect(() => {
    const handler = (e) => {
      if (e.data?.navigateTo) {
        const idx = pages.findIndex(p => p.name === e.data.navigateTo);
        if (idx >= 0) {
          setActivePageIndex(idx);
          setPreviewKey(k => k + 1);
        }
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [pages]);

  // --- Handlers ---
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(URL.createObjectURL(file));
        setBase64Image(reader.result.split(',')[1]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBrand(prev => ({ ...prev, logo: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddPage = (e) => {
    e?.preventDefault();
    if (newPageName.trim()) {
      const cleanName = newPageName.trim().replace(/[^a-zA-Z0-9 ]/g, '');
      if (pages.find(p => p.name.toLowerCase() === cleanName.toLowerCase())) {
        alert('Screen name already exists!');
        return;
      }
      const newPage = { id: Date.now().toString(), name: cleanName, html: '', locked: false };
      setPages(prev => [...prev, newPage]);
      setActivePageIndex(pages.length);
      setNewPageName('');
      setShowAddPageModal(false);
    }
  };

  const deletePage = (index) => {
    if (pages.length === 1) return;
    const pageName = pages[index].name;
    setScreenFlows(prev => prev.filter(f => f.from !== pageName && f.to !== pageName));
    setPages(prev => prev.filter((_, i) => i !== index));
    if (activePageIndex >= index && activePageIndex > 0) {
      setActivePageIndex(prev => prev - 1);
    }
  };

  const duplicatePage = (index) => {
    const source = pages[index];
    const newPage = {
      id: Date.now().toString(),
      name: source.name + ' Copy',
      html: source.html,
      locked: false,
    };
    const updated = [...pages];
    updated.splice(index + 1, 0, newPage);
    setPages(updated);
  };

  const renamePage = (id, newName) => {
    const cleanName = newName.trim().replace(/[^a-zA-Z0-9 ]/g, '');
    if (!cleanName) return;
    setPages(prev => prev.map(p => p.id === id ? { ...p, name: cleanName } : p));
    setEditingPageId(null);
  };

  const toggleLockPage = (index) => {
    setPages(prev => prev.map((p, i) => i === index ? { ...p, locked: !p.locked } : p));
  };

  const pushHistory = useCallback((pageId, html) => {
    setHistory(prev => {
      const updated = [...prev, { pageId, html, timestamp: Date.now() }];
      return updated.slice(-50);
    });
  }, [setHistory]);

  const undoPage = () => {
    const pageHistory = history.filter(h => h.pageId === currentPage.id);
    if (pageHistory.length > 0) {
      const last = pageHistory[pageHistory.length - 1];
      setPages(prev => prev.map(p => p.id === last.pageId ? { ...p, html: last.html } : p));
      setHistory(prev => prev.filter(h => !(h.pageId === last.pageId && h.timestamp === last.timestamp)));
      setPreviewKey(k => k + 1);
    }
  };

  // --- Generation ---
  const generatePage = async (pageIndex = activePageIndex, retryCount = 0) => {
    if (!apiKey) {
      setShowApiKeyModal(true);
      return;
    }

    const targetPage = pages[pageIndex];
    if (targetPage.locked) return;

    setIsLoading(true);
    setGenerationError('');
    setLoadingProgress('Preparing prompt...');

    const userPrompt = prompt || `Design a beautiful, modern "${targetPage.name}" screen for ${brand.name} mobile app.`;
    const parts = [{ text: `Task: Create the "${targetPage.name}" mobile screen.\nInstructions: ${userPrompt}` }];
    
    if (base64Image && inputMode === 'convert') {
      parts.push({ inlineData: { mimeType: 'image/png', data: base64Image } });
    }

    try {
      setLoadingProgress('Connecting to AI...');
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_MODEL}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            systemInstruction: {
              parts: [{
                text: buildSystemPrompt(brand, pages, targetPage.name, screenFlows)
              }]
            },
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 65536,
            }
          })
        }
      );

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `API Error: ${resp.status}`);
      }

      setLoadingProgress('Processing response...');
      const data = await resp.json();
      const html = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = html.replace(/```(html|markdown)?/g, '').replace(/```/g, '').trim();

      if (!cleaned || cleaned.length < 50) {
        throw new Error('Generated HTML was too short or empty.');
      }

      pushHistory(targetPage.id, targetPage.html);
      
      setPages(prev => prev.map((p, i) => i === pageIndex ? { ...p, html: cleaned } : p));
      setPreviewKey(k => k + 1);
      setLoadingProgress('');
    } catch (e) {
      if (retryCount < 2) {
        setLoadingProgress(`Retrying (${retryCount + 1}/2)...`);
        const delay = Math.pow(2, retryCount) * 1500;
        await new Promise(r => setTimeout(r, delay));
        return generatePage(pageIndex, retryCount + 1);
      }
      setGenerationError(e.message);
    } finally {
      setIsLoading(false);
      setLoadingProgress('');
    }
  };

  const batchGenerate = async () => {
    if (!apiKey) {
      setShowApiKeyModal(true);
      return;
    }

    const unlockedPages = pages.map((p, i) => ({ ...p, index: i })).filter(p => !p.locked && !p.html);
    if (unlockedPages.length === 0) {
      const allUnlocked = pages.map((p, i) => ({ ...p, index: i })).filter(p => !p.locked);
      if (allUnlocked.length === 0) return;
      setBatchGenerating(true);
      setBatchProgress({ current: 0, total: allUnlocked.length });

      for (let i = 0; i < allUnlocked.length; i++) {
        setBatchProgress({ current: i + 1, total: allUnlocked.length });
        setActivePageIndex(allUnlocked[i].index);
        await generatePage(allUnlocked[i].index);
        if (i < allUnlocked.length - 1) await new Promise(r => setTimeout(r, 1000));
      }
      setBatchGenerating(false);
      return;
    }

    setBatchGenerating(true);
    setBatchProgress({ current: 0, total: unlockedPages.length });

    for (let i = 0; i < unlockedPages.length; i++) {
      setBatchProgress({ current: i + 1, total: unlockedPages.length });
      setActivePageIndex(unlockedPages[i].index);
      await generatePage(unlockedPages[i].index);
      if (i < unlockedPages.length - 1) await new Promise(r => setTimeout(r, 1000));
    }
    setBatchGenerating(false);
  };

  // --- Export ---
  const downloadAllPages = () => {
    const logoTag = brand.logo ? `<img src="${brand.logo}" alt="${brand.name}" style="height:40px;margin-bottom:10px;" />` : '';
    const combined = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>${brand.name} — Mobile App Prototype</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="https://fonts.googleapis.com/css2?family=${(brand.font || 'Inter').replace(/ /g, '+')}&display=swap" rel="stylesheet">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: '${brand.font || 'Inter'}', sans-serif; background: #0a0a0c; color: white; min-height: 100vh; }
        .header { padding: 60px 20px 40px; text-align: center; background: linear-gradient(180deg, ${brand.primary}15, transparent); border-bottom: 1px solid #ffffff08; }
        .header h1 { font-size: 36px; font-weight: 900; letter-spacing: -1.5px; margin-bottom: 8px; }
        .header p { font-size: 14px; color: #666; }
        .grid { display: flex; flex-wrap: wrap; gap: 60px; padding: 60px 40px; justify-content: center; }
        .device-wrap { display: flex; flex-direction: column; align-items: center; gap: 20px; }
        .label { font-size: 11px; font-weight: 900; text-transform: uppercase; color: ${brand.primary}; letter-spacing: 3px; }
        .mockup { width: ${device.w}px; height: ${device.h}px; background: white; border: ${device.border}px solid #1a1a1e; border-radius: ${device.radius}; overflow: hidden; box-shadow: 0 40px 80px rgba(0,0,0,0.6); position: relative; }
        .notch-island { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); width: 90px; height: 25px; background: #1a1a1e; border-radius: 20px; z-index: 10; }
        .notch-punch { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); width: 12px; height: 12px; background: #1a1a1e; border-radius: 50%; z-index: 10; }
        iframe { width: 100%; height: 100%; border: none; }
        .flows { padding: 20px 40px 60px; text-align: center; }
        .flows h3 { font-size: 12px; text-transform: uppercase; letter-spacing: 3px; color: #444; margin-bottom: 16px; }
        .flow-tag { display: inline-block; padding: 6px 16px; margin: 4px; background: ${brand.primary}15; border: 1px solid ${brand.primary}30; border-radius: 20px; font-size: 11px; color: ${brand.primary}; }
        .footer { padding: 40px; text-align: center; border-top: 1px solid #ffffff08; color: #333; font-size: 11px; }
    </style>
</head>
<body>
    <div class="header">
        ${logoTag}
        <h1>${brand.name}</h1>
        <p>${pages.length} Screen${pages.length > 1 ? 's' : ''} · ${DEVICE_FRAMES[selectedDevice]?.name || 'Mobile'} · Generated with V2UI Pro</p>
    </div>
    <div class="grid">
        ${pages.map(p => `
            <div class="device-wrap">
                <div class="label">${p.name}</div>
                <div class="mockup">
                    ${device.notch === 'island' ? '<div class="notch-island"></div>' : device.notch === 'punch' ? '<div class="notch-punch"></div>' : ''}
                    <iframe srcdoc="${p.html.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}" loading="lazy"></iframe>
                </div>
            </div>
        `).join('')}
    </div>
    ${screenFlows.length > 0 ? `
    <div class="flows">
        <h3>Screen Flows</h3>
        ${screenFlows.map(f => `<span class="flow-tag">${f.from} → ${f.to} (${f.label})</span>`).join('')}
    </div>` : ''}
    <div class="footer">
        Built with V2UI Pro · ${new Date().toLocaleDateString()}
    </div>
</body>
</html>`;
    
    const blob = new Blob([combined], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brand.name.replace(/\s+/g, '_')}_Prototype.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadSinglePage = () => {
    if (!currentPage?.html) return;
    const blob = new Blob([currentPage.html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentPage.name.replace(/\s+/g, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(currentPage?.html || '').then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // --- Projects ---
  const saveProject = () => {
    const project = {
      id: Date.now().toString(),
      name: brand.name,
      brand: { ...brand },
      pages: [...pages],
      flows: [...screenFlows],
      device: selectedDevice,
      savedAt: new Date().toISOString(),
    };
    setProjects(prev => [...prev, project]);
  };

  const loadProject = (project) => {
    setBrand(project.brand);
    setPages(project.pages);
    setScreenFlows(project.flows || []);
    setSelectedDevice(project.device || 'iphone15');
    setActivePageIndex(0);
    setPreviewKey(k => k + 1);
    setShowProjectsModal(false);
  };

  const deleteProject = (id) => {
    setProjects(prev => prev.filter(p => p.id !== id));
  };

  // --- Drag & Drop Reorder ---
  const handleDragStart = (e, index) => {
    e.dataTransfer.setData('text/plain', index);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDrop = (e, toIndex) => {
    e.preventDefault();
    const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
    if (fromIndex === toIndex) return;
    const updated = [...pages];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    setPages(updated);
    if (activePageIndex === fromIndex) setActivePageIndex(toIndex);
    setDragOverIndex(null);
  };

  // --- Add Flow ---
  const addFlow = (e) => {
    e?.preventDefault();
    if (flowFrom && flowTo && flowFrom !== flowTo) {
      setScreenFlows(prev => [...prev, { from: flowFrom, to: flowTo, label: flowLabel || 'Navigate' }]);
      setFlowFrom('');
      setFlowTo('');
      setFlowLabel('');
      setShowFlowModal(false);
    }
  };

  const removeFlow = (index) => {
    setScreenFlows(prev => prev.filter((_, i) => i !== index));
  };

  // --- Quick Add Multiple Screens ---
  const quickAddScreens = (screenNames) => {
    const newPages = screenNames
      .filter(name => !pages.find(p => p.name.toLowerCase() === name.toLowerCase()))
      .map(name => ({ id: Date.now().toString() + Math.random(), name, html: '', locked: false }));
    if (newPages.length > 0) {
      setPages(prev => [...prev, ...newPages]);
    }
  };

  const QUICK_TEMPLATES = [
    { label: 'Social App', screens: ['Home', 'Feed', 'Profile', 'Chat', 'Notifications', 'Settings'] },
    { label: 'E-Commerce', screens: ['Home', 'Catalog', 'Product', 'Cart', 'Checkout', 'Profile', 'Orders'] },
    { label: 'Fintech', screens: ['Dashboard', 'Wallet', 'Send', 'Receive', 'History', 'Settings'] },
    { label: 'Delivery', screens: ['Home', 'Search', 'Restaurant', 'Cart', 'Tracking', 'Profile'] },
  ];

  return (
    <div className="h-screen bg-[#050507] text-slate-300 flex flex-col font-sans overflow-hidden select-none">
      
      {/* ── Header ── */}
      <header className="h-14 border-b border-white/[0.04] bg-black/60 backdrop-blur-2xl flex items-center justify-between px-5 z-40 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
            <SmartphoneIcon size={18} className="text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-black tracking-tighter text-lg uppercase leading-none">V2UI <span className="text-indigo-400">Pro</span></span>
              <span className="px-1.5 py-0.5 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded text-[8px] font-black text-indigo-400 border border-indigo-500/20 uppercase tracking-widest">Advanced</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Device Selector */}
          <div className="relative">
            <button onClick={() => setShowDeviceSelector(!showDeviceSelector)} className="h-8 px-3 bg-white/5 border border-white/5 rounded-lg text-[10px] font-bold text-slate-400 hover:text-white transition-all flex items-center gap-2">
              <Smartphone size={12}/> {device.name}
              <ChevronDown size={10} />
            </button>
            {showDeviceSelector && (
              <div className="absolute top-full right-0 mt-1 w-48 bg-[#0d0d12] border border-white/10 rounded-xl shadow-2xl z-50 py-1 overflow-hidden">
                {Object.entries(DEVICE_FRAMES).map(([key, d]) => (
                  <button key={key} onClick={() => { setSelectedDevice(key); setShowDeviceSelector(false); setPreviewKey(k => k + 1); }}
                    className={`w-full px-4 py-2.5 text-left text-[11px] font-bold transition-all flex items-center justify-between ${selectedDevice === key ? 'bg-indigo-600/10 text-indigo-400' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
                    {d.name}
                    <span className="text-[9px] text-slate-600">{d.w}×{d.h}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Zoom */}
          <div className="flex items-center bg-white/5 rounded-lg border border-white/5 h-8">
            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} className="px-2 text-slate-500 hover:text-white transition-all"><ZoomOut size={12}/></button>
            <span className="text-[10px] font-bold text-slate-400 w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(z => Math.min(1.5, z + 0.1))} className="px-2 text-slate-500 hover:text-white transition-all"><ZoomIn size={12}/></button>
          </div>

          {/* Undo */}
          <button onClick={undoPage} disabled={history.filter(h => h.pageId === currentPage?.id).length === 0} className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center text-slate-500 hover:text-white disabled:opacity-30 transition-all" title="Undo">
            <Undo2 size={14}/>
          </button>

          {/* Projects */}
          <button onClick={() => setShowProjectsModal(true)} className="h-8 px-3 bg-white/5 border border-white/5 rounded-lg text-[10px] font-bold text-slate-400 hover:text-white transition-all flex items-center gap-1.5">
            <FolderOpen size={12}/> Projects
          </button>

          {/* Batch Generate */}
          <button onClick={batchGenerate} disabled={isLoading || batchGenerating} className="h-8 px-3 bg-purple-600/10 border border-purple-500/20 rounded-lg text-[10px] font-bold text-purple-400 hover:bg-purple-600/20 transition-all flex items-center gap-1.5 disabled:opacity-50">
            <Sparkles size={12}/> {batchGenerating ? `${batchProgress.current}/${batchProgress.total}` : 'Batch Generate'}
          </button>

          {/* Download */}
          <button onClick={downloadAllPages} className="h-8 px-3 bg-emerald-600/10 border border-emerald-500/20 rounded-lg text-[10px] font-bold text-emerald-400 hover:bg-emerald-600/20 transition-all flex items-center gap-1.5">
            <Download size={12}/> Export All
          </button>

          {/* Copy */}
          <button onClick={copyCode} className={`h-8 px-3 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1.5 ${copied ? 'bg-indigo-500 text-white' : 'bg-white text-black hover:bg-slate-100'}`}>
            {copied ? <Check size={12}/> : <Copy size={12}/>} {copied ? 'Copied' : 'HTML'}
          </button>
          
          {/* Settings */}
          <button onClick={() => setShowSettings(true)} className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center text-slate-500 border border-white/5 transition-all">
            <Settings size={16} />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        
        {/* ── Sidebar ── */}
        {sidebarOpen && (
          <aside className="w-60 bg-[#0a0a0c] border-r border-white/5 flex flex-col shrink-0">
            <div className="p-3 border-b border-white/5 flex items-center justify-between bg-black/20">
              <span className="text-[9px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-1.5">
                <Files size={10}/> Screens ({pages.length})
              </span>
              <div className="flex items-center gap-1">
                <button onClick={() => setShowFlowModal(true)} className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-indigo-400 rounded-lg hover:bg-white/5 transition-all" title="Screen Flows">
                  <Navigation size={14}/>
                </button>
                <button onClick={() => setShowAddPageModal(true)} className="w-7 h-7 flex items-center justify-center bg-indigo-600 text-white rounded-lg transition-all hover:scale-105 active:scale-95 shadow-lg shadow-indigo-500/20" title="Add Screen">
                  <Plus size={16}/>
                </button>
              </div>
            </div>
            
            {/* Quick Templates */}
            <div className="p-3 border-b border-white/5">
              <p className="text-[8px] font-black uppercase text-slate-600 tracking-widest mb-2">Quick Templates</p>
              <div className="flex flex-wrap gap-1">
                {QUICK_TEMPLATES.map(t => (
                  <button key={t.label} onClick={() => quickAddScreens(t.screens)} className="px-2 py-1 bg-white/5 border border-white/5 rounded-md text-[8px] font-bold text-slate-500 hover:text-white hover:bg-white/10 transition-all">
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-0.5" style={{ scrollbarWidth: 'none' }}>
              {pages.map((p, i) => (
                <div
                  key={p.id}
                  className={`group relative ${dragOverIndex === i ? 'border-t-2 border-indigo-500' : ''}`}
                  draggable
                  onDragStart={(e) => handleDragStart(e, i)}
                  onDragOver={(e) => handleDragOver(e, i)}
                  onDrop={(e) => handleDrop(e, i)}
                  onDragLeave={() => setDragOverIndex(null)}
                >
                  <button 
                    onClick={() => { setActivePageIndex(i); setPreviewKey(k => k + 1); }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[10px] font-bold transition-all text-left
                      ${activePageIndex === i ? 'bg-indigo-600/10 text-white border border-indigo-500/30' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical size={10} className="text-slate-700 cursor-grab shrink-0" />
                      <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${p.html ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]' : 'bg-slate-700'}`} />
                      {editingPageId === p.id ? (
                        <input
                          autoFocus
                          value={editingPageName}
                          onChange={e => setEditingPageName(e.target.value)}
                          onBlur={() => renamePage(p.id, editingPageName)}
                          onKeyDown={e => e.key === 'Enter' && renamePage(p.id, editingPageName)}
                          className="bg-transparent border-b border-indigo-500 outline-none text-white text-[10px] w-full"
                          onClick={e => e.stopPropagation()}
                        />
                      ) : (
                        <span className="truncate" onDoubleClick={(e) => { e.stopPropagation(); setEditingPageId(p.id); setEditingPageName(p.name); }}>
                          {p.name}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {p.locked && <Lock size={8} className="text-amber-500" />}
                      <ChevronRight size={10} className={activePageIndex === i ? 'opacity-100' : 'opacity-0'} />
                    </div>
                  </button>
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-all">
                    <button onClick={(e) => { e.stopPropagation(); toggleLockPage(i); }} className="p-1 text-slate-600 hover:text-amber-400 transition-all" title={p.locked ? 'Unlock' : 'Lock'}>
                      {p.locked ? <Lock size={10}/> : <Unlock size={10}/>}
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); duplicatePage(i); }} className="p-1 text-slate-600 hover:text-indigo-400 transition-all" title="Duplicate">
                      <Copy size={10}/>
                    </button>
                    {pages.length > 1 && (
                      <button onClick={(e) => { e.stopPropagation(); deletePage(i); }} className="p-1 text-slate-600 hover:text-red-500 transition-all" title="Delete">
                        <Trash2 size={10}/>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Screen Flows */}
            {screenFlows.length > 0 && (
              <div className="p-3 border-t border-white/5 max-h-32 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
                <p className="text-[8px] font-black uppercase text-slate-600 tracking-widest mb-2 flex items-center gap-1">
                  <Navigation size={8}/> Flows
                </p>
                {screenFlows.map((f, i) => (
                  <div key={i} className="flex items-center justify-between text-[9px] text-slate-500 py-1 group">
                    <span>{f.from} <ArrowRight size={8} className="inline" /> {f.to} <span className="text-slate-700">({f.label})</span></span>
                    <button onClick={() => removeFlow(i)} className="opacity-0 group-hover:opacity-100 text-red-500/50 hover:text-red-500"><X size={10}/></button>
                  </div>
                ))}
              </div>
            )}

            {/* Brand Preview */}
            <div className="p-3 bg-black/40 mt-auto border-t border-white/5">
              <div className="flex items-center gap-2 text-[8px] font-black text-slate-600 uppercase tracking-widest mb-2">
                <Palette size={8}/> Brand
              </div>
              <div className="flex items-center gap-2">
                {brand.logo ? (
                  <img src={brand.logo} alt="Logo" className="w-8 h-8 rounded-lg object-contain bg-white/5 border border-white/10" />
                ) : (
                  <div className="w-8 h-8 rounded-lg border border-white/10" style={{ background: brand.primary }} />
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-slate-200 truncate">{brand.name}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <div className="w-3 h-3 rounded-full" style={{ background: brand.primary }} />
                    <div className="w-3 h-3 rounded-full" style={{ background: brand.secondary }} />
                    <div className="w-3 h-3 rounded-full" style={{ background: brand.accent }} />
                    <span className="text-[7px] text-slate-600 ml-1">{brand.font}</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* ── Main Workspace ── */}
        <div className="flex-1 flex flex-col bg-[#050507] relative overflow-hidden">
          
          {/* Toolbar */}
          <div className="h-11 border-b border-white/5 flex items-center justify-between px-4 bg-black/20 shrink-0">
            <div className="flex items-center gap-4">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="w-7 h-7 rounded-lg hover:bg-white/5 flex items-center justify-center text-slate-500 transition-all">
                {sidebarOpen ? <PanelLeftClose size={14}/> : <PanelLeft size={14}/>}
              </button>
              <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/5">
                <button onClick={() => setActiveTab('preview')} className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeTab === 'preview' ? 'bg-white/10 text-white' : 'text-slate-500'}`}>
                  <Eye size={10}/> Visual
                </button>
                <button onClick={() => setActiveTab('code')} className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeTab === 'code' ? 'bg-white/10 text-white' : 'text-slate-500'}`}>
                  <Code2 size={10}/> Code
                </button>
                <button onClick={() => setActiveTab('split')} className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${activeTab === 'split' ? 'bg-white/10 text-white' : 'text-slate-500'}`}>
                  <LayoutGrid size={10}/> Split
                </button>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 border-l border-white/10 pl-4">
                <Smartphone size={12} className="text-indigo-500"/>
                <span>{currentPage?.name}</span>
                {currentPage?.locked && <Lock size={10} className="text-amber-500"/>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { setPreviewKey(k => k + 1); }} className="w-7 h-7 rounded-lg hover:bg-white/5 flex items-center justify-center text-slate-500 hover:text-white transition-all" title="Refresh Preview">
                <RefreshCw size={12}/>
              </button>
              <button onClick={downloadSinglePage} disabled={!currentPage?.html} className="w-7 h-7 rounded-lg hover:bg-white/5 flex items-center justify-center text-slate-500 hover:text-white disabled:opacity-30 transition-all" title="Download This Screen">
                <Download size={12}/>
              </button>
            </div>
          </div>

          {/* Canvas */}
          <div className="flex-1 relative flex overflow-hidden">
            {/* Loading Overlay */}
            {isLoading && (
              <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center backdrop-blur-md">
                <div className="relative w-16 h-16 mb-6">
                  <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20"></div>
                  <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-indigo-500 animate-spin"></div>
                  <div className="absolute inset-2 rounded-full border-2 border-transparent border-t-purple-500 animate-spin" style={{ animationDuration: '1.5s', animationDirection: 'reverse' }}></div>
                  <Sparkles className="absolute inset-0 m-auto text-indigo-400" size={20} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white animate-pulse">{loadingProgress || 'Generating...'}</span>
                {batchGenerating && (
                  <div className="mt-4 w-48 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full transition-all duration-500" style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }} />
                  </div>
                )}
              </div>
            )}

            {/* Error Toast */}
            {generationError && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 flex items-center gap-3 max-w-md backdrop-blur-lg">
                <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center shrink-0"><X size={14} className="text-red-400" /></div>
                <p className="text-[11px] text-red-300 leading-relaxed">{generationError}</p>
                <button onClick={() => setGenerationError('')} className="shrink-0 text-red-500 hover:text-red-300"><X size={14}/></button>
              </div>
            )}

            {activeTab === 'code' ? (
              <div className="w-full h-full bg-[#050507] p-6 overflow-auto font-mono text-[11px] text-indigo-300 leading-relaxed">
                <pre className="whitespace-pre-wrap break-all">{currentPage?.html || "// No HTML generated yet. Use the prompt below to generate."}</pre>
              </div>
            ) : activeTab === 'split' ? (
              <div className="flex w-full h-full">
                <div className="w-1/2 flex items-center justify-center p-6 bg-[#0b0b0e] border-r border-white/5 overflow-auto">
                  <DeviceFrame device={device} zoom={zoom} page={currentPage} previewKey={previewKey} activePageIndex={activePageIndex} iframeRef={iframeRef} brand={brand} />
                </div>
                <div className="w-1/2 bg-[#050507] p-6 overflow-auto font-mono text-[11px] text-indigo-300 leading-relaxed">
                  <pre className="whitespace-pre-wrap break-all">{currentPage?.html || "// No HTML generated yet."}</pre>
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 bg-[#0b0b0e] overflow-auto">
                <DeviceFrame device={device} zoom={zoom} page={currentPage} previewKey={previewKey} activePageIndex={activePageIndex} iframeRef={iframeRef} brand={brand} />
              </div>
            )}
          </div>

          {/* Builder Controls */}
          <div className="p-4 bg-black/40 border-t border-white/5 backdrop-blur-xl shrink-0">
            <div className="max-w-4xl mx-auto flex flex-col gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex p-0.5 bg-white/5 rounded-lg border border-white/5 shrink-0">
                  <button onClick={() => setInputMode('prompt')} className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all ${inputMode === 'prompt' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}>Prompt</button>
                  <button onClick={() => setInputMode('convert')} className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all ${inputMode === 'convert' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}>Vision</button>
                </div>
                <div className="h-4 w-px bg-white/10" />
                <div className="flex gap-1.5 overflow-x-auto flex-1" style={{ scrollbarWidth: 'none' }}>
                  {PRESETS.map(p => (
                    <button key={p.id} onClick={() => setPrompt(p.prompt)} className="px-2.5 py-1 bg-white/5 border border-white/5 rounded-lg text-[8px] font-bold uppercase text-slate-400 hover:text-white hover:bg-white/10 transition-all whitespace-nowrap shrink-0">
                      {p.emoji} {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 items-center">
                {inputMode === 'convert' && (
                  <button onClick={() => fileInputRef.current.click()} className={`w-12 h-12 shrink-0 rounded-xl border-2 border-dashed flex items-center justify-center transition-all ${image ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/10 bg-white/5 hover:border-white/20'}`}>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                    {image ? <img src={image} className="w-8 h-8 object-contain rounded" alt="Ref" /> : <ImageIcon size={18} className="text-slate-600" />}
                  </button>
                )}
                <div className="flex-1 relative">
                  <input 
                    value={prompt} 
                    onChange={e => setPrompt(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && generatePage()}
                    className="w-full h-12 bg-white/5 border border-white/10 rounded-xl px-5 pr-32 text-sm text-white outline-none focus:border-indigo-500/50 transition-all placeholder:text-slate-700"
                    placeholder={`Describe the "${currentPage?.name}" screen design...`}
                  />
                  <button 
                    onClick={() => generatePage()} 
                    disabled={isLoading || currentPage?.locked} 
                    className="absolute right-1.5 top-1.5 h-9 px-5 bg-indigo-600 rounded-lg text-white font-black text-[9px] uppercase tracking-widest hover:bg-indigo-500 transition-all disabled:opacity-40 flex items-center gap-2 shadow-lg shadow-indigo-600/20"
                  >
                    {isLoading ? <Loader2 size={12} className="animate-spin"/> : <Play size={12} fill="white" />} Generate
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── MODALS ── */}

      {/* Add Screen Modal */}
      {showAddPageModal && (
        <Modal onClose={() => setShowAddPageModal(false)}>
          <form onSubmit={handleAddPage}>
            <ModalHeader icon={<Plus size={22}/>} title="New Screen" subtitle="Add to your app structure" />
            <div className="space-y-4 mt-6">
              <InputField label="Screen Name" value={newPageName} onChange={setNewPageName} placeholder="e.g. Profile, Settings, Wallet..." autoFocus />
              
              <div>
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Quick Add Multiple</label>
                <div className="flex flex-wrap gap-1.5">
                  {['Profile', 'Settings', 'Chat', 'Notifications', 'Search', 'Wallet', 'Dashboard', 'Orders'].filter(n => !pages.find(p => p.name === n)).map(name => (
                    <button key={name} type="button" onClick={() => { setNewPageName(name); }}
                      className="px-2.5 py-1 bg-white/5 border border-white/5 rounded-lg text-[9px] font-bold text-slate-400 hover:text-white hover:bg-indigo-600/10 hover:border-indigo-500/20 transition-all">
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <ModalActions onCancel={() => setShowAddPageModal(false)} submitLabel="Add Screen" />
          </form>
        </Modal>
      )}

      {/* Brand Settings Modal */}
      {showSettings && (
        <Modal onClose={() => setShowSettings(false)} wide>
          <ModalHeader icon={<Settings size={22} className="text-indigo-500"/>} title="Project Settings" subtitle="Brand identity & configuration" />
          
          <div className="space-y-6 mt-6">
            {/* Logo Upload */}
            <div>
              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">App Logo</label>
              <div className="flex items-center gap-4">
                <button onClick={() => logoInputRef.current.click()} className={`w-20 h-20 rounded-2xl border-2 border-dashed flex items-center justify-center transition-all ${brand.logo ? 'border-indigo-500/30 bg-indigo-500/5' : 'border-white/10 bg-white/5 hover:border-white/20'}`}>
                  <input type="file" ref={logoInputRef} className="hidden" accept="image/*" onChange={handleLogoUpload} />
                  {brand.logo ? (
                    <img src={brand.logo} alt="Logo" className="w-16 h-16 object-contain rounded-xl" />
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <Upload size={20} className="text-slate-600" />
                      <span className="text-[8px] text-slate-600 font-bold">Upload</span>
                    </div>
                  )}
                </button>
                <div className="flex-1">
                  <p className="text-[10px] text-slate-400">Upload your app logo (PNG, SVG, JPG). It will be used consistently in all generated screens.</p>
                  {brand.logo && (
                    <button onClick={() => setBrand(prev => ({ ...prev, logo: '' }))} className="mt-2 text-[9px] text-red-400 hover:text-red-300 flex items-center gap-1">
                      <Trash2 size={10}/> Remove Logo
                    </button>
                  )}
                </div>
              </div>
            </div>

            <InputField label="App Name" value={brand.name} onChange={v => setBrand(prev => ({ ...prev, name: v }))} />

            {/* Color System */}
            <div>
              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Color System</label>
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div>
                  <label className="text-[8px] text-slate-600 block mb-1">Primary</label>
                  <input type="color" value={brand.primary} onChange={e => setBrand(prev => ({ ...prev, primary: e.target.value }))} className="w-full h-10 bg-white/5 border border-white/5 rounded-lg p-0.5 cursor-pointer" />
                </div>
                <div>
                  <label className="text-[8px] text-slate-600 block mb-1">Secondary</label>
                  <input type="color" value={brand.secondary} onChange={e => setBrand(prev => ({ ...prev, secondary: e.target.value }))} className="w-full h-10 bg-white/5 border border-white/5 rounded-lg p-0.5 cursor-pointer" />
                </div>
                <div>
                  <label className="text-[8px] text-slate-600 block mb-1">Accent</label>
                  <input type="color" value={brand.accent} onChange={e => setBrand(prev => ({ ...prev, accent: e.target.value }))} className="w-full h-10 bg-white/5 border border-white/5 rounded-lg p-0.5 cursor-pointer" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {THEME_PALETTES.map(t => (
                  <button key={t.name} onClick={() => setBrand(prev => ({ ...prev, primary: t.primary, secondary: t.secondary, accent: t.accent }))}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 border border-white/5 rounded-lg text-[9px] font-bold text-slate-400 hover:text-white hover:bg-white/10 transition-all">
                    <div className="flex gap-0.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: t.primary }} />
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: t.secondary }} />
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: t.accent }} />
                    </div>
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Font */}
            <div>
              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Typography</label>
              <select value={brand.font} onChange={e => setBrand(prev => ({ ...prev, font: e.target.value }))} className="w-full bg-white/5 border border-white/5 rounded-lg p-3 text-xs text-white outline-none focus:border-indigo-500 transition-all">
                {GOOGLE_FONTS.map(f => <option key={f} value={f} style={{ background: '#0d0d12' }}>{f}</option>)}
              </select>
            </div>

            {/* Mode */}
            <div>
              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Design Mode</label>
              <div className="flex gap-2">
                <button onClick={() => setBrand(prev => ({ ...prev, mode: 'light' }))} className={`flex-1 py-3 rounded-xl text-[10px] font-bold flex items-center justify-center gap-2 transition-all ${brand.mode === 'light' ? 'bg-white/10 text-white border border-white/20' : 'bg-white/5 text-slate-500 border border-white/5'}`}>
                  <Sun size={14}/> Light
                </button>
                <button onClick={() => setBrand(prev => ({ ...prev, mode: 'dark' }))} className={`flex-1 py-3 rounded-xl text-[10px] font-bold flex items-center justify-center gap-2 transition-all ${brand.mode === 'dark' ? 'bg-white/10 text-white border border-white/20' : 'bg-white/5 text-slate-500 border border-white/5'}`}>
                  <Moon size={14}/> Dark
                </button>
              </div>
            </div>

            {/* API Key */}
            <div>
              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Gemini API Key</label>
              <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} className="w-full bg-white/5 border border-white/5 rounded-lg p-3 text-xs text-white outline-none focus:border-indigo-500 transition-all" placeholder="Enter your Gemini API key..." />
              <p className="text-[8px] text-slate-600 mt-1">Get your key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">aistudio.google.com</a></p>
            </div>
          </div>

          <button onClick={() => { setShowSettings(false); setPreviewKey(k => k + 1); }} className="w-full mt-8 py-3.5 bg-indigo-600 rounded-xl text-white font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-600/20 active:scale-[0.98] transition-all">
            Save Changes
          </button>
        </Modal>
      )}

      {/* Projects Modal */}
      {showProjectsModal && (
        <Modal onClose={() => setShowProjectsModal(false)} wide>
          <ModalHeader icon={<FolderOpen size={22} className="text-indigo-500"/>} title="Projects" subtitle="Save & load your work" />
          
          <div className="mt-6 space-y-4">
            <button onClick={() => { saveProject(); }} className="w-full py-3 bg-indigo-600/10 border border-indigo-500/20 rounded-xl text-indigo-400 font-bold text-[10px] uppercase tracking-widest hover:bg-indigo-600/20 transition-all flex items-center justify-center gap-2">
              <Save size={14}/> Save Current Project
            </button>

            {projects.length === 0 ? (
              <p className="text-center text-[11px] text-slate-600 py-8">No saved projects yet</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
                {projects.map(proj => (
                  <div key={proj.id} className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-xl group">
                    <div>
                      <p className="text-[11px] font-bold text-white">{proj.name}</p>
                      <p className="text-[9px] text-slate-500">{proj.pages?.length || 0} screens · {new Date(proj.savedAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => loadProject(proj)} className="px-3 py-1.5 bg-indigo-600/10 border border-indigo-500/20 rounded-lg text-[9px] font-bold text-indigo-400 hover:bg-indigo-600/20 transition-all">Load</button>
                      <button onClick={() => deleteProject(proj.id)} className="px-3 py-1.5 bg-red-600/10 border border-red-500/20 rounded-lg text-[9px] font-bold text-red-400 hover:bg-red-600/20 transition-all">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button onClick={() => setShowProjectsModal(false)} className="w-full mt-6 py-3 bg-white/5 rounded-xl text-slate-400 font-bold text-[10px] uppercase tracking-widest hover:bg-white/10 transition-all">
            Close
          </button>
        </Modal>
      )}

      {/* Screen Flow Modal */}
      {showFlowModal && (
        <Modal onClose={() => setShowFlowModal(false)}>
          <form onSubmit={addFlow}>
            <ModalHeader icon={<Navigation size={22} className="text-indigo-500"/>} title="Screen Flows" subtitle="Define navigation between screens" />
            
            <div className="space-y-4 mt-6">
              <div>
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">From Screen</label>
                <select value={flowFrom} onChange={e => setFlowFrom(e.target.value)} className="w-full bg-white/5 border border-white/5 rounded-lg p-3 text-xs text-white outline-none focus:border-indigo-500">
                  <option value="" style={{ background: '#0d0d12' }}>Select screen...</option>
                  {pages.map(p => <option key={p.id} value={p.name} style={{ background: '#0d0d12' }}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">To Screen</label>
                <select value={flowTo} onChange={e => setFlowTo(e.target.value)} className="w-full bg-white/5 border border-white/5 rounded-lg p-3 text-xs text-white outline-none focus:border-indigo-500">
                  <option value="" style={{ background: '#0d0d12' }}>Select screen...</option>
                  {pages.map(p => <option key={p.id} value={p.name} style={{ background: '#0d0d12' }}>{p.name}</option>)}
                </select>
              </div>
              <InputField label="Flow Label" value={flowLabel} onChange={setFlowLabel} placeholder="e.g. Tab Navigation, Button Click..." />
            </div>
            <ModalActions onCancel={() => setShowFlowModal(false)} submitLabel="Add Flow" />
          </form>
        </Modal>
      )}

      {/* API Key Modal */}
      {showApiKeyModal && (
        <Modal onClose={() => setShowApiKeyModal(false)}>
          <ModalHeader icon={<Sparkles size={22} className="text-amber-500"/>} title="API Key Required" subtitle="Enter your Gemini API key to start generating" />
          <div className="mt-6 space-y-4">
            <InputField label="Gemini API Key" value={apiKey} onChange={setApiKey} placeholder="AIzaSy..." type="password" />
            <p className="text-[9px] text-slate-500">
              Get your free API key at{' '}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">aistudio.google.com/apikey</a>
            </p>
          </div>
          <button onClick={() => { if (apiKey) setShowApiKeyModal(false); }} className="w-full mt-6 py-3.5 bg-indigo-600 rounded-xl text-white font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-600/20 active:scale-[0.98] transition-all disabled:opacity-50" disabled={!apiKey}>
            Save & Continue
          </button>
        </Modal>
      )}

      {/* Global Styles */}
      <style>{`
        ::-webkit-scrollbar { width: 3px; height: 3px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 99px; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}

// ─── Sub-Components ─────────────────────────────────────────────────

function DeviceFrame({ device, zoom, page, previewKey, activePageIndex, iframeRef, brand }) {
  return (
    <div
      className="transition-all duration-500"
      style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
    >
      <div
        className="bg-white relative overflow-hidden ring-1 ring-white/10 shadow-[0_40px_80px_rgba(0,0,0,0.7)]"
        style={{
          width: device.w,
          height: device.h,
          borderRadius: device.radius,
          border: `${device.border}px solid #1a1a1e`,
        }}
      >
        {/* Notch */}
        {device.notch === 'island' && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-[90px] h-[25px] bg-[#1a1a1e] rounded-[20px] z-50 flex items-center justify-center">
            <div className="w-8 h-1 bg-slate-800 rounded-full" />
          </div>
        )}
        {device.notch === 'punch' && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#1a1a1e] rounded-full z-50" />
        )}

        {page?.html ? (
          <iframe
            ref={iframeRef}
            key={`${previewKey}-${activePageIndex}`}
            srcDoc={page.html}
            className="w-full h-full border-none"
            title="Preview"
            sandbox="allow-scripts allow-same-origin"
          />
        ) : (
          <div className="w-full h-full bg-[#0a0a0c] flex flex-col items-center justify-center text-center p-10">
            {brand.logo ? (
              <img src={brand.logo} alt="Logo" className="w-16 h-16 object-contain mb-4 opacity-30" />
            ) : (
              <div className="w-16 h-16 bg-indigo-600/10 rounded-[2rem] flex items-center justify-center mb-4">
                <Smartphone size={32} className="text-indigo-500/40" />
              </div>
            )}
            <h3 className="text-sm font-black text-white uppercase tracking-tight">{page?.name || 'Empty'}</h3>
            <p className="text-[9px] text-slate-500 mt-2 max-w-[200px] leading-relaxed">
              Use the prompt below to generate this screen
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Modal({ children, onClose, wide }) {
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 backdrop-blur-xl" style={{ animation: 'fadeIn 0.2s ease-out' }}>
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className={`${wide ? 'w-[500px]' : 'w-[420px]'} max-h-[85vh] overflow-y-auto bg-[#0d0d12] border border-white/10 rounded-2xl p-6 relative z-10 shadow-2xl`} style={{ scrollbarWidth: 'none' }}>
        {children}
      </div>
    </div>
  );
}

function ModalHeader({ icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-indigo-600/10 rounded-xl flex items-center justify-center text-indigo-500 shrink-0">
        {icon}
      </div>
      <div>
        <h2 className="text-base font-black text-white uppercase leading-none">{title}</h2>
        {subtitle && <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}

function ModalActions({ onCancel, submitLabel }) {
  return (
    <div className="flex gap-3 mt-6">
      <button type="button" onClick={onCancel} className="flex-1 py-3 bg-white/5 rounded-xl text-slate-400 font-bold text-[10px] uppercase tracking-widest hover:bg-white/10 transition-all">
        Cancel
      </button>
      <button type="submit" className="flex-1 py-3 bg-indigo-600 rounded-xl text-white font-bold text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-600/20 active:scale-[0.98] transition-all">
        {submitLabel}
      </button>
    </div>
  );
}

function InputField({ label, value, onChange, placeholder, autoFocus, type = 'text' }) {
  return (
    <div>
      <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">{label}</label>
      <input
        autoFocus={autoFocus}
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full bg-white/5 border border-white/5 rounded-lg p-3 text-white text-xs outline-none focus:border-indigo-500 transition-all"
        placeholder={placeholder}
      />
    </div>
  );
}
