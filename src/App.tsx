import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  X, 
  UploadCloud, 
  CheckCircle2, 
  Smartphone, 
  Monitor,
  LogOut,
  FileSpreadsheet,
  HardDrive
} from 'lucide-react';
import { initAuth, googleSignIn, logout } from './lib/firebase';
import { exportToGoogleSheets, searchDriveFiles } from './lib/workspace';

export type AssetStatus = 'DRAFT' | 'REVIEW' | 'REVISION' | 'CLIENT' | 'APPROVED';

export interface AttachedFile {
  name: string;
  size: string;
  type: string;
  date: string;
}

export interface AuditLog {
  time: string;
  user: string;
  action: string;
}

export interface DigitalAsset {
  id: string;
  title: string;
  status: AssetStatus;
  designer: string;
  designerRole: string;
  format: string;
  project: string;
  version: string;
  progress: number;
  updatedAt: string;
  files: AttachedFile[];
  logs: AuditLog[];
}

const STATUS_CONFIG: Record<AssetStatus, {
  label: string;
  pillClass: string;
  dotClass: string;
  phase: string;
  groupTitle: string;
}> = {
  DRAFT: {
    label: 'First Draft',
    pillClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    dotClass: 'bg-amber-400',
    phase: 'Phase 1 of 5',
    groupTitle: 'In Concept & First Draft',
  },
  REVIEW: {
    label: 'Internal Review',
    pillClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    dotClass: 'bg-sky-400',
    phase: 'Phase 2 of 5',
    groupTitle: 'Active Internal Review',
  },
  REVISION: {
    label: 'Changes Requested',
    pillClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    dotClass: 'bg-rose-400',
    phase: 'Phase 3 of 5',
    groupTitle: 'Revisions & Adjustments',
  },
  CLIENT: {
    label: 'Stakeholder Review',
    pillClass: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
    dotClass: 'bg-purple-400',
    phase: 'Phase 4 of 5',
    groupTitle: 'Stakeholder & Client Sign-Off',
  },
  APPROVED: {
    label: 'Final Approved',
    pillClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    dotClass: 'bg-emerald-400',
    phase: 'Phase 5 of 5',
    groupTitle: 'Production Approved & Released',
  },
};

const DESIGNER_ROLES: Record<string, string> = {
  'Elena Vance': 'Lead 3D Artist',
  'Marcus Thorne': 'Principal UI/UX',
  'Maya Chen': 'Lead Motion Designer',
  'Devon Cruz': 'Brand Identity Lead',
  'Sarah Jenkins': 'Design Ops & Gov',
};

const INITIAL_ASSETS: DigitalAsset[] = [
  {
    id: 'AST-101',
    title: 'Dynamic 3D Particle Logo',
    status: 'DRAFT',
    designer: 'Elena Vance',
    designerRole: 'Lead 3D Artist',
    format: 'Blender / GLTF',
    project: '#Rebrand2026',
    version: 'v1.0',
    progress: 25,
    updatedAt: '10 mins ago',
    files: [
      { name: 'particle_cube_v1.0.blend', size: '48.2 MB', type: '3D', date: 'Aug 31, 01:45 AM' },
      { name: 'lookdev_palette.png', size: '3.4 MB', type: 'PNG', date: 'Aug 31, 01:50 AM' },
    ],
    logs: [
      { time: 'Aug 31, 01:45 AM', user: 'Elena Vance', action: 'Initialized Draft v1.0 and attached Blender source' },
    ],
  },
  {
    id: 'AST-102',
    title: 'Mobile App Navigation UI Kit',
    status: 'REVIEW',
    designer: 'Marcus Thorne',
    designerRole: 'Principal UI/UX',
    format: 'Figma Component',
    project: '#MobileCore',
    version: 'v2.1',
    progress: 55,
    updatedAt: '1 hour ago',
    files: [
      { name: 'nav_card_design_system_v2.fig', size: '14.8 MB', type: 'FIGMA', date: 'Aug 31, 00:30 AM' },
      { name: 'spec_sheet.pdf', size: '1.2 MB', type: 'PDF', date: 'Aug 31, 00:35 AM' },
    ],
    logs: [
      { time: 'Aug 31, 00:30 AM', user: 'Marcus Thorne', action: 'Submitted v2.1 for peer review' },
    ],
  },
  {
    id: 'AST-103',
    title: 'HustleHack 138-Card Box Treatment',
    status: 'REVISION',
    designer: 'Devon Cruz',
    designerRole: 'Brand Identity Lead',
    format: 'Illustrator AI / Vector',
    project: '#JuicedUPDrop',
    version: 'v1.4',
    progress: 40,
    updatedAt: '3 hours ago',
    files: [
      { name: 'card_box_dieline_v1.4.ai', size: '62.1 MB', type: 'AI', date: 'Aug 30, 10:15 PM' },
    ],
    logs: [
      { time: 'Aug 30, 10:15 PM', user: 'Devon Cruz', action: 'Adjusted metallic foil mask per feedback' },
    ],
  },
  {
    id: 'AST-104',
    title: 'Executive Launch Teaser (15s Reel)',
    status: 'CLIENT',
    designer: 'Maya Chen',
    designerRole: 'Lead Motion Designer',
    format: 'After Effects / 4K MP4',
    project: '#Rebrand2026',
    version: 'v3.0',
    progress: 85,
    updatedAt: '4 hours ago',
    files: [
      { name: 'launch_teaser_4k_v3.mp4', size: '184.6 MB', type: 'MP4', date: 'Aug 30, 09:10 PM' },
    ],
    logs: [
      { time: 'Aug 30, 09:10 PM', user: 'Maya Chen', action: 'Transferred to Stakeholder Review channel' },
    ],
  },
  {
    id: 'AST-105',
    title: 'Enterprise Governance AI Manifest',
    status: 'APPROVED',
    designer: 'Sarah Jenkins',
    designerRole: 'Design Ops & Gov',
    format: 'Interactive PDF',
    project: '#ISO42001',
    version: 'v4.0_FINAL',
    progress: 100,
    updatedAt: 'Yesterday',
    files: [
      { name: 'iso_ai_system_manifest_signed.pdf', size: '4.7 MB', type: 'PDF', date: 'Aug 30, 03:00 PM' },
    ],
    logs: [
      { time: 'Aug 30, 03:00 PM', user: 'Executive Board', action: 'Final approval and sign-off completed' },
    ],
  },
];

export default function AssetLifecycleDashboard() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [assets, setAssets] = useState<DigitalAsset[]>(INITIAL_ASSETS);
  const [currentFilter, setCurrentFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [isMobileFrame, setIsMobileFrame] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  const [isExporting, setIsExporting] = useState(false);
  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [isDrivePickerOpen, setIsDrivePickerOpen] = useState(false);
  const [driveSearchQuery, setDriveSearchQuery] = useState('');

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setUser(user);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
      }
    } catch (err) {
      console.error('Login failed:', err);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const selectedAsset = assets.find((a) => a.id === selectedAssetId) || null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleExportToSheets = async () => {
    setIsExporting(true);
    try {
      const sheetUrl = await exportToGoogleSheets(assets);
      showToast(`Exported to Sheets! Opening...`);
      setTimeout(() => {
        window.open(sheetUrl, '_blank');
      }, 1500);
    } catch (error) {
      console.error(error);
      showToast('Export failed. Make sure you accepted scopes.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenDrivePicker = async () => {
    setIsDrivePickerOpen(true);
    try {
      const files = await searchDriveFiles('');
      setDriveFiles(files);
    } catch (error) {
      console.error(error);
      showToast('Failed to load Drive files');
    }
  };

  const handleDriveSearch = async () => {
    try {
      const files = await searchDriveFiles(driveSearchQuery);
      setDriveFiles(files);
    } catch (error) {
      console.error(error);
    }
  };

  const attachDriveFile = (file: any) => {
    if (!selectedAssetId) return;
    setAssets((prev) =>
      prev.map((item) => {
        if (item.id === selectedAssetId) {
          const newAttachedFile: AttachedFile = {
            name: file.name,
            size: file.size ? `${(parseInt(file.size) / (1024 * 1024)).toFixed(1)} MB` : 'Unknown',
            type: file.mimeType.split('/').pop()?.toUpperCase() || 'DRIVE',
            date: 'Just now',
          };

          return {
            ...item,
            files: [newAttachedFile, ...item.files],
            logs: [
              {
                time: 'Just now',
                user: user?.displayName || 'You',
                action: `Attached Google Drive file: ${file.name}`,
              },
              ...item.logs,
            ],
          };
        }
        return item;
      })
    );
    setIsDrivePickerOpen(false);
    showToast(`Attached ${file.name} from Google Drive`);
  };

  const handleStatusChange = (newStatus: AssetStatus) => {
    if (!selectedAssetId) return;
    setAssets((prev) =>
      prev.map((item) => {
        if (item.id === selectedAssetId) {
          const oldLabel = STATUS_CONFIG[item.status].label;
          const newLabel = STATUS_CONFIG[newStatus].label;
          let progress = item.progress;
          if (newStatus === 'DRAFT') progress = Math.min(progress, 30);
          else if (newStatus === 'REVIEW') progress = 50;
          else if (newStatus === 'REVISION') progress = 40;
          else if (newStatus === 'CLIENT') progress = 85;
          else if (newStatus === 'APPROVED') progress = 100;

          return {
            ...item,
            status: newStatus,
            progress,
            updatedAt: 'Just now',
            logs: [
              {
                time: 'Just now',
                user: user?.displayName || 'You',
                action: `Updated status from ${oldLabel} to ${newLabel}`,
              },
              ...item.logs,
            ],
          };
        }
        return item;
      })
    );
    showToast(`Status updated to ${STATUS_CONFIG[newStatus].label}`);
  };

  const handleDesignerChange = (designerName: string) => {
    if (!selectedAssetId) return;
    setAssets((prev) =>
      prev.map((item) => {
        if (item.id === selectedAssetId) {
          return {
            ...item,
            designer: designerName,
            designerRole: DESIGNER_ROLES[designerName] || 'Designer',
            logs: [
              {
                time: 'Just now',
                user: user?.displayName || 'You',
                action: `Reassigned asset to ${designerName}`,
              },
              ...item.logs,
            ],
          };
        }
        return item;
      })
    );
    showToast(`Reassigned to ${designerName}`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedAssetId || !e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);

    setAssets((prev) =>
      prev.map((item) => {
        if (item.id === selectedAssetId) {
          const newAttachedFiles: AttachedFile[] = files.map((f) => ({
            name: f.name,
            size: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
            type: f.name.split('.').pop()?.toUpperCase() || 'FILE',
            date: 'Just now',
          }));

          const newLogs: AuditLog[] = files.map((f) => ({
            time: 'Just now',
            user: user?.displayName || 'You',
            action: `Uploaded asset attachment: ${f.name}`,
          }));

          return {
            ...item,
            files: [...newAttachedFiles, ...item.files],
            logs: [...newLogs, ...item.logs],
          };
        }
        return item;
      })
    );
    showToast(`Attached ${files.length} file(s)`);
  };

  if (needsAuth) {
    return (
      <div className="min-h-screen bg-[#080C14] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm bg-[#0E1626] border border-[#223252] rounded-3xl p-8 flex flex-col items-center shadow-2xl">
          <div className="w-12 h-12 bg-sky-500/20 rounded-2xl flex items-center justify-center mb-6">
            <Monitor className="w-6 h-6 text-sky-400" />
          </div>
          <h1 className="text-xl font-bold text-white mb-2">DAM Lifecycle Studio</h1>
          <p className="text-sm text-slate-400 text-center mb-8">Sign in with Google to access your dashboard, integrate Google Drive, and sync with Sheets.</p>
          
          <button 
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full bg-white hover:bg-slate-100 text-slate-800 font-semibold py-3 px-4 rounded-xl flex items-center justify-center space-x-3 transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              <path fill="none" d="M0 0h48v48H0z"></path>
            </svg>
            <span>{isLoggingIn ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>
        </div>
      </div>
    );
  }

  const filteredAssets = assets.filter((item) => {
    const matchesFilter = currentFilter === 'ALL' || item.status === currentFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.designer.toLowerCase().includes(q) ||
      item.project.toLowerCase().includes(q) ||
      item.format.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const counts: Record<string, number> = {
    ALL: assets.length,
    DRAFT: assets.filter((a) => a.status === 'DRAFT').length,
    REVIEW: assets.filter((a) => a.status === 'REVIEW').length,
    REVISION: assets.filter((a) => a.status === 'REVISION').length,
    CLIENT: assets.filter((a) => a.status === 'CLIENT').length,
    APPROVED: assets.filter((a) => a.status === 'APPROVED').length,
  };

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 flex flex-col items-center justify-start antialiased selection:bg-sky-500 selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 z-50 flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-[#142034] border border-sky-500/50 text-white text-xs font-semibold shadow-2xl animate-fade-in">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Simulation Frame Bar */}
      <header className="w-full bg-[#0B111E] border-b border-[#1E2D4A] px-4 py-2 flex items-center justify-between z-40 text-xs">
        <div className="flex items-center space-x-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-bold tracking-wider uppercase text-slate-300">DAM Lifecycle Studio</span>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setIsMobileFrame(!isMobileFrame)}
            className="hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-[#151F32] border border-[#1E2D4A] text-slate-300 hover:text-white transition-all font-medium"
          >
            {isMobileFrame ? <Smartphone className="w-3.5 h-3.5 text-sky-400" /> : <Monitor className="w-3.5 h-3.5 text-sky-400" />}
            <span>{isMobileFrame ? 'Switch to Fluid View' : 'Switch to Mobile Frame'}</span>
          </button>
          
          <div className="flex items-center space-x-2 border-l border-[#1E2D4A] pl-4">
            <span className="text-slate-400 hidden sm:block truncate max-w-[150px]">{user?.email}</span>
            <button onClick={handleLogout} className="text-slate-400 hover:text-rose-400 transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* App Container */}
      <div
        className={`w-full ${
          isMobileFrame ? 'max-w-md' : 'max-w-4xl'
        } bg-[#090D16] min-h-[calc(100vh-41px)] flex flex-col relative transition-all duration-300 shadow-2xl md:border-x md:border-[#1E2D4A]`}
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-30 bg-[#0F172A]/90 backdrop-blur-md border-b border-[#1E2D4A] px-4 pt-3.5 pb-3">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-center space-x-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                <span>Production Stream</span>
                <span>•</span>
                <span className="text-slate-400">{assets.length} Assets</span>
              </div>
              <h1 className="text-lg font-extrabold text-white tracking-tight">Asset Lifecycle</h1>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleExportToSheets}
                disabled={isExporting}
                className="flex items-center space-x-1.5 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 border border-emerald-500/30 font-bold text-xs px-3 py-2 rounded-xl transition-all disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'Export to Sheets'}</span>
              </button>
              <button
                onClick={() => showToast('Creating new asset...')}
                className="flex items-center space-x-1.5 bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg shadow-sky-500/25 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Asset</span>
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search asset, designer, project..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#131C2E] border border-[#1E2D4A] focus:border-sky-500 text-xs text-white placeholder-slate-500 rounded-xl pl-9 pr-8 py-2.5 outline-none transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Status Filter Tabs */}
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
              {(['ALL', 'DRAFT', 'REVIEW', 'REVISION', 'CLIENT', 'APPROVED'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setCurrentFilter(filter)}
                  className={`px-3 py-1 rounded-full font-bold transition-all whitespace-nowrap border ${
                    currentFilter === filter
                      ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                      : 'bg-[#151F32] text-slate-400 border-[#1E2D4A] hover:border-slate-600'
                  }`}
                >
                  {filter === 'ALL' ? 'All' : STATUS_CONFIG[filter].label} ({counts[filter] || 0})
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Single-Column List of Cards */}
        <div className="flex-1 p-4 space-y-5 pb-24">
          {(['DRAFT', 'REVIEW', 'REVISION', 'CLIENT', 'APPROVED'] as AssetStatus[]).map((statusKey) => {
            const groupAssets = filteredAssets.filter((a) => a.status === statusKey);
            if (groupAssets.length === 0) return null;
            const config = STATUS_CONFIG[statusKey];

            return (
              <div key={statusKey} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center space-x-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${config.dotClass}`} />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      {config.groupTitle}
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#17233B] text-slate-400 border border-[#223252]">
                    {groupAssets.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {groupAssets.map((asset) => {
                    const initials = asset.designer
                      .split(' ')
                      .map((n) => n[0])
                      .join('');

                    return (
                      <div
                        key={asset.id}
                        onClick={() => setSelectedAssetId(asset.id)}
                        className="cursor-pointer group bg-[#151F32] hover:bg-[#1A263E] active:bg-[#1E2D4A] border border-[#1E2D4A] hover:border-sky-500/40 rounded-2xl p-4 transition-all duration-150 shadow-md"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider border ${config.pillClass}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass} mr-1.5`} />
                            {config.label}
                          </span>
                          <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-400">
                            <span className="bg-[#0E1524] px-1.5 py-0.5 rounded border border-[#1F2C47]">
                              {asset.version}
                            </span>
                            <span>{asset.id}</span>
                          </div>
                        </div>

                        <div className="mb-3">
                          <h4 className="text-sm sm:text-base font-bold text-white group-hover:text-sky-300 transition-colors tracking-tight">
                            {asset.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px] text-slate-400">
                            <span className="px-2 py-0.5 rounded-md bg-[#0F172A] border border-[#22304E] text-slate-300 font-medium">
                              {asset.format}
                            </span>
                            <span>{asset.project}</span>
                            <span>•</span>
                            <span>{asset.files.length} attached files</span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#1C2842] flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 rounded-full bg-sky-500/20 border border-sky-500/30 text-sky-300 font-bold flex items-center justify-center text-[10px]">
                              {initials}
                            </div>
                            <span className="text-xs font-semibold text-slate-200">{asset.designer}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <div className="w-16 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                              <div className="bg-sky-500 h-1.5 rounded-full" style={{ width: `${asset.progress}%` }} />
                            </div>
                            <span className="font-mono text-[10px] text-slate-400">{asset.progress}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Detail Modal */}
        {selectedAsset && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full max-w-lg bg-[#0E1626] border-t sm:border border-[#223252] rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl relative">
              
              {/* Drive Picker Overlay */}
              {isDrivePickerOpen && (
                <div className="absolute inset-0 z-10 bg-[#0E1626] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden">
                  <div className="p-4 border-b border-[#1E2D4A] flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <HardDrive className="w-4 h-4 text-sky-400" /> Select from Google Drive
                    </h3>
                    <button onClick={() => setIsDrivePickerOpen(false)} className="text-slate-400 hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-4 border-b border-[#1E2D4A]">
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={driveSearchQuery}
                        onChange={(e) => setDriveSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleDriveSearch()}
                        placeholder="Search Drive files..." 
                        className="flex-1 bg-[#131C2E] border border-[#1E2D4A] focus:border-sky-500 text-xs text-white rounded-xl px-3 py-2 outline-none"
                      />
                      <button onClick={handleDriveSearch} className="px-3 py-2 bg-[#1A263E] hover:bg-[#223252] rounded-xl text-xs font-medium">Search</button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2">
                    {driveFiles.map(file => (
                      <div key={file.id} onClick={() => attachDriveFile(file)} className="flex items-center justify-between p-3 hover:bg-[#1A263E] rounded-xl cursor-pointer group">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <HardDrive className="w-4 h-4 text-slate-500 group-hover:text-sky-400 shrink-0" />
                          <div className="truncate text-xs font-medium text-slate-300 group-hover:text-white">{file.name}</div>
                        </div>
                        <div className="text-[10px] text-slate-500 whitespace-nowrap ml-2">
                          {file.size ? `${(parseInt(file.size)/1024/1024).toFixed(1)} MB` : ''}
                        </div>
                      </div>
                    ))}
                    {driveFiles.length === 0 && (
                      <div className="p-8 text-center text-slate-500 text-xs">No files found. Search to find files.</div>
                    )}
                  </div>
                </div>
              )}

              <div className="p-4 border-b border-[#1E2D4A] flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-[10px] text-slate-400">{selectedAsset.id}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border ${
                        STATUS_CONFIG[selectedAsset.status].pillClass
                      }`}
                    >
                      {STATUS_CONFIG[selectedAsset.status].label}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-white tracking-tight">{selectedAsset.title}</h2>
                </div>
                <button
                  onClick={() => setSelectedAssetId(null)}
                  className="w-8 h-8 rounded-full bg-[#17233B] border border-[#223252] flex items-center justify-center text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Status Transitions */}
                <div className="bg-[#131C2E] border border-[#1E2D4A] rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
                    <span>Lifecycle Phase</span>
                    <span className="text-sky-400">{STATUS_CONFIG[selectedAsset.status].phase}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {(['DRAFT', 'REVIEW', 'REVISION', 'CLIENT'] as AssetStatus[]).map((statusKey) => (
                      <button
                        key={statusKey}
                        onClick={() => handleStatusChange(statusKey)}
                        className={`flex items-center space-x-2 p-2.5 rounded-xl border text-left transition-all ${
                          selectedAsset.status === statusKey
                            ? 'border-sky-500 bg-[#1D2B47] text-white ring-1 ring-sky-500'
                            : 'border-[#223252] bg-[#162238] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${STATUS_CONFIG[statusKey].dotClass}`} />
                        <span className="font-bold">{STATUS_CONFIG[statusKey].label}</span>
                      </button>
                    ))}
                    <button
                      onClick={() => handleStatusChange('APPROVED')}
                      className={`col-span-2 flex items-center justify-center space-x-2 p-2.5 rounded-xl border text-xs font-bold transition-all ${
                        selectedAsset.status === 'APPROVED'
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500'
                          : 'border-[#223252] bg-[#162238] text-slate-300 hover:border-emerald-500/50'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Mark Final Approval & Sign-Off</span>
                    </button>
                  </div>
                </div>

                {/* Designer Assignment */}
                <div className="bg-[#131C2E] border border-[#1E2D4A] rounded-2xl p-3.5 space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Assigned Designer</label>
                  <select
                    value={selectedAsset.designer}
                    onChange={(e) => handleDesignerChange(e.target.value)}
                    className="w-full bg-[#18243C] border border-[#223252] text-xs text-white rounded-xl px-3 py-2.5 outline-none focus:border-sky-500"
                  >
                    {Object.keys(DESIGNER_ROLES).map((designerName) => (
                      <option key={designerName} value={designerName}>
                        {designerName} ({DESIGNER_ROLES[designerName]})
                      </option>
                    ))}
                  </select>
                </div>

                {/* File Attachment & Drive */}
                <div className="bg-[#131C2E] border border-[#1E2D4A] rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
                    <span>Attached Assets</span>
                    <span className="font-mono">{selectedAsset.files.length} files</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="cursor-pointer group min-h-[90px] rounded-2xl border-2 border-dashed border-[#223252] hover:border-sky-500/50 bg-[#162238] hover:bg-[#1A2842] flex flex-col items-center justify-center p-2 text-center transition-all">
                      <input type="file" multiple onChange={handleFileUpload} className="hidden" />
                      <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-sky-400 mb-1" />
                      <span className="text-[10px] font-bold text-slate-300 group-hover:text-white">
                        Local Upload
                      </span>
                    </label>

                    <button onClick={handleOpenDrivePicker} className="group min-h-[90px] rounded-2xl border-2 border-dashed border-[#223252] hover:border-sky-500/50 bg-[#162238] hover:bg-[#1A2842] flex flex-col items-center justify-center p-2 text-center transition-all">
                      <HardDrive className="w-5 h-5 text-slate-400 group-hover:text-sky-400 mb-1" />
                      <span className="text-[10px] font-bold text-slate-300 group-hover:text-white">
                        Browse Drive
                      </span>
                    </button>
                  </div>
                  
                  {selectedAsset.files.length > 0 && (
                    <div className="mt-3 space-y-2 max-h-32 overflow-y-auto">
                      {selectedAsset.files.map((f, i) => (
                        <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-[#18243C] border border-[#1E2D4A]">
                          <div className="flex items-center space-x-2 overflow-hidden">
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#131C2E] text-slate-400">{f.type}</span>
                            <span className="text-[11px] text-slate-200 truncate">{f.name}</span>
                          </div>
                          <span className="text-[10px] text-slate-500 whitespace-nowrap ml-2">{f.size}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 border-t border-[#1E2D4A] bg-[#0B1220] rounded-b-3xl flex justify-end">
                <button
                  onClick={() => setSelectedAssetId(null)}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold"
                >
                  Done & Sync
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

