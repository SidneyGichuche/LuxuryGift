import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  Download,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import {
  BUSINESS,
  formatKes,
  THEMES,
} from '../data/catalog';
import {
  auth,
  googleProvider,
} from '../lib/firebase';
import {
  addAdminEmail,
  deleteAnalyticsEvent,
  fetchAdminTeam,
  fetchAnalyticsEvents,
  removeAdminEmail,
  verifyAdminAccess,
  type AdminMember,
  type AnalyticsRecord,
} from '../lib/analytics';

interface AdminDashboardProps {
  onClose: () => void;
}

type DateRange = '1d' | '7d' | '30d' | 'all';

const CHART_COLORS = ['#E8C99B', '#C94E72', '#6EA1D6', '#8FC9A3', '#D98C6A', '#B596D6'];

const EVENT_LABELS: Record<AnalyticsRecord['eventType'], string> = {
  page_view: 'Page View',
  bouquet_view: 'Bouquet View',
  room_view: 'Room View',
  add_to_box: 'Added to Box',
  remove_from_box: 'Removed',
  whatsapp_click: 'WhatsApp Booking',
  social_click: 'Social Click',
  box_open: 'Opened Box',
  theme_change: 'Theme Switch',
  lightbox_open: 'Photo Zoom',
};

function formatDayShort(date: Date): string {
  return date.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminDashboard({ onClose }: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<'analytics' | 'team'>('analytics');
  const [events, setEvents] = useState<AnalyticsRecord[]>([]);
  const [team, setTeam] = useState<AdminMember[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamFeedback, setTeamFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [range, setRange] = useState<DateRange>('30d');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (current) => {
      setUser(current);
      setAuthReady(true);
      if (!current) {
        setIsAuthorizedAdmin(false);
        setCheckingRole(false);
        return;
      }
      setCheckingRole(true);
      const allowed = await verifyAdminAccess(current.email);
      setIsAuthorizedAdmin(allowed);
      setCheckingRole(false);
    });
    return unsub;
  }, []);

  const loadData = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [rows, members] = await Promise.all([
        fetchAnalyticsEvents(400),
        fetchAdminTeam(),
      ]);
      setEvents(rows);
      setTeam(members);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load analytics.';
      setDataError(msg.includes('permission') ? 'Access denied for this account.' : 'Could not fetch analytics right now. Please try again.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && !checkingRole && isAuthorizedAdmin) {
      void loadData();
    }
  }, [authReady, checkingRole, isAuthorizedAdmin, loadData]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup closed. Try again whenever you are ready.');
      } else {
        setAuthError('Could not complete Google sign-in. Please allow popups and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setEvents([]);
    setTeam([]);
    setIsAuthorizedAdmin(false);
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamFeedback(null);
    const cleaned = newAdminEmail.trim().toLowerCase();
    if (!cleaned) return;
    setTeamBusy(true);
    try {
      const added = await addAdminEmail(cleaned);
      setTeam((prev) => [added, ...prev.filter((m) => m.email !== added.email)]);
      setNewAdminEmail('');
      setTeamFeedback({ kind: 'ok', text: `${added.email} can now sign in with Google.` });
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Could not add that email.';
      setTeamFeedback({
        kind: 'err',
        text: raw.includes('valid email') ? raw : 'Could not add this account. Check the email and try again.',
      });
    } finally {
      setTeamBusy(false);
    }
  };

  const handleRemoveAdmin = async (email: string) => {
    setTeamBusy(true);
    setTeamFeedback(null);
    try {
      await removeAdminEmail(email);
      setTeam((prev) => prev.filter((m) => m.email !== email));
      setTeamFeedback({ kind: 'ok', text: `Removed access for ${email}.` });
    } catch {
      setTeamFeedback({
        kind: 'err',
        text: 'Primary owner access cannot be removed here.',
      });
    } finally {
      setTeamBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteAnalyticsEvent(id);
      setEvents((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setDataError('Could not remove that event.');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredEvents = useMemo(() => {
    if (range === 'all') return events;
    const now = Date.now();
    const ms =
      range === '1d'
        ? 24 * 60 * 60 * 1000
        : range === '7d'
          ? 7 * 24 * 60 * 60 * 1000
          : 30 * 24 * 60 * 60 * 1000;
    const cutoff = now - ms;
    return events.filter((e) => e.createdAt.getTime() >= cutoff);
  }, [events, range]);

  const analytics = useMemo(() => {
    const sessions = new Set<string>();
    let pageViews = 0;
    let browseViews = 0;
    let adds = 0;
    let boxOpens = 0;
    let whatsappClicks = 0;
    let socialClicks = 0;
    let totalAddValue = 0;
    let totalWaValue = 0;

    const itemCounts = new Map<string, { label: string; category: string; count: number; valueKes: number }>();
    const sourceCounts = new Map<string, number>();
    const deviceCounts = new Map<string, number>();
    const themeCounts = new Map<string, number>();
    const socialCounts = new Map<string, number>();
    const dailyMap = new Map<string, { key: string; day: string; views: number; adds: number; whatsapp: number; ts: number }>();

    for (const ev of filteredEvents) {
      sessions.add(ev.sessionId);

      const dayKey = ev.createdAt.toISOString().slice(0, 10);
      let dayBucket = dailyMap.get(dayKey);
      if (!dayBucket) {
        dayBucket = {
          key: dayKey,
          day: formatDayShort(ev.createdAt),
          views: 0,
          adds: 0,
          whatsapp: 0,
          ts: ev.createdAt.getTime(),
        };
        dailyMap.set(dayKey, dayBucket);
      }

      if (ev.eventType === 'page_view') {
        pageViews += 1;
        dayBucket.views += 1;
        sourceCounts.set(ev.referrerSource, (sourceCounts.get(ev.referrerSource) ?? 0) + 1);
        deviceCounts.set(ev.deviceType, (deviceCounts.get(ev.deviceType) ?? 0) + 1);
      } else if (ev.eventType === 'bouquet_view' || ev.eventType === 'room_view') {
        browseViews += 1;
      } else if (ev.eventType === 'add_to_box') {
        adds += 1;
        totalAddValue += ev.valueKes;
        dayBucket.adds += 1;
        const prev = itemCounts.get(ev.itemLabel) ?? {
          label: ev.itemLabel,
          category: ev.itemCategory,
          count: 0,
          valueKes: 0,
        };
        prev.count += 1;
        prev.valueKes += ev.valueKes;
        itemCounts.set(ev.itemLabel, prev);
      } else if (ev.eventType === 'box_open') {
        boxOpens += 1;
      } else if (ev.eventType === 'whatsapp_click') {
        whatsappClicks += 1;
        totalWaValue += ev.valueKes;
        dayBucket.whatsapp += 1;
      } else if (ev.eventType === 'social_click') {
        socialClicks += 1;
        socialCounts.set(ev.itemLabel, (socialCounts.get(ev.itemLabel) ?? 0) + 1);
      }

      if (ev.eventType === 'theme_change' || ev.eventType === 'add_to_box') {
        const themeName = THEMES.find((t) => t.id === ev.themeId)?.name ?? ev.themeId;
        themeCounts.set(themeName, (themeCounts.get(themeName) ?? 0) + 1);
      }
    }

    const sessionCount = sessions.size;
    const conversionRate =
      sessionCount > 0 ? Math.min(100, (whatsappClicks / sessionCount) * 100) : 0;
    const avgBoxValue = adds > 0 ? Math.round(totalAddValue / adds) : 0;

    const trend = Array.from(dailyMap.values()).sort((a, b) => a.ts - b.ts);
    const topItems = Array.from(itemCounts.values())
      .sort((a, b) => b.count - a.count || b.valueKes - a.valueKes)
      .slice(0, 7);
    const sources = Array.from(sourceCounts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const devices = ['mobile', 'tablet', 'desktop']
      .map((name) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: deviceCounts.get(name) ?? 0,
      }))
      .filter((d) => d.value > 0);
    const themes = Array.from(themeCounts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const socials = Array.from(socialCounts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const funnel = [
      { stage: 'Visits', count: pageViews || sessionCount },
      { stage: 'Explored', count: browseViews },
      { stage: 'Added', count: adds },
      { stage: 'Box Open', count: boxOpens },
      { stage: 'WhatsApp', count: whatsappClicks },
    ];

    return {
      sessionCount,
      pageViews,
      adds,
      boxOpens,
      whatsappClicks,
      socialClicks,
      totalAddValue,
      totalWaValue,
      conversionRate,
      avgBoxValue,
      trend,
      topItems,
      sources,
      devices,
      themes,
      socials,
      funnel,
    };
  }, [filteredEvents]);

  const searchedEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return filteredEvents.slice(0, 40);
    return filteredEvents
      .filter(
        (e) =>
          e.itemLabel.toLowerCase().includes(q) ||
          e.eventType.toLowerCase().includes(q) ||
          e.referrerSource.toLowerCase().includes(q) ||
          e.itemCategory.toLowerCase().includes(q),
      )
      .slice(0, 60);
  }, [filteredEvents, search]);

  const handleExportCsv = () => {
    const headers = ['Date', 'Event', 'Item', 'Category', 'Value_KES', 'Theme', 'Device', 'Source', 'Session'];
    const lines = [
      headers.join(','),
      ...filteredEvents.map((e) =>
        [
          e.createdAt.toISOString(),
          e.eventType,
          e.itemLabel,
          e.itemCategory,
          e.valueKes,
          e.themeId,
          e.deviceType,
          e.referrerSource,
          e.sessionId,
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `luxury-gifting-analytics-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen w-full bg-[#120A0E] text-[#FCF7F2]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#FCF7F2]/12 bg-[#120A0E]/96">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-[#FCF7F2]/20 px-3.5 text-xs font-semibold text-[#FCF7F2] transition-colors hover:border-[#E8C99B] hover:text-[#E8C99B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Store
            </button>
            <div className="hidden sm:block">
              <p className="font-display text-lg font-semibold leading-none text-[#FCF7F2]">
                {BUSINESS.shortName} · Analytics
              </p>
              <p className="mt-0.5 text-[11px] text-[#E8C99B]/80">
                Real-time storefront &amp; booking insights
              </p>
            </div>
          </div>

          {user && isAuthorizedAdmin && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadData()}
                disabled={loadingData}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#FCF7F2]/18 px-3.5 text-xs font-semibold text-[#FCF7F2] transition-colors hover:border-[#E8C99B]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredEvents.length === 0}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8C99B] px-3.5 text-xs font-bold text-[#221218] transition-colors hover:bg-[#F3DCB8] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#FCF7F2]/18 px-3.5 text-xs font-semibold text-[#FCF7F2]/80 transition-colors hover:border-[#C94E72] hover:text-[#FCF7F2]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
        {!authReady || checkingRole ? (
          <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#FCF7F2]/65">
            Verifying admin access…
          </div>
        ) : !user ? (
          /* Discreet Verified Google Sign-In Gate — never exposes owner emails */
          <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl border border-[#E8C99B]/24 bg-[#1C0F16] p-8 text-center shadow-2xl sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#85213C] text-[#E8C99B]">
              <Lock className="h-6 w-6" />
            </div>
            <p className="mt-5 text-[11px] font-semibold tracking-[0.18em] text-[#E8C99B] uppercase">
              Team Analytics Portal
            </p>
            <h1 className="font-display mt-2 text-3xl font-semibold text-[#FCF7F2]">
              Sign in to Dashboard
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#FCF7F2]/72">
              Protected by verified Google Sign-In so store analytics stay private. Sign in with an authorized team Google account to continue.
            </p>

            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={signingIn}
              className="mt-7 inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#FCF7F2] px-6 text-sm font-bold text-[#221218] transition-colors hover:bg-[#E8C99B] disabled:opacity-60"
            >
              {signingIn ? 'Signing in…' : 'Continue with Google'}
            </button>

            {authError && (
              <p className="mt-4 text-xs text-[#F29CB4]">{authError}</p>
            )}

            <p className="mt-5 text-[11px] text-[#FCF7F2]/48">
              Authorized team accounts only.
            </p>
          </div>
        ) : !isAuthorizedAdmin ? (
          /* Wrong Account Notice */
          <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl border border-[#C94E72]/40 bg-[#1C0F16] p-8 text-center sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#5B1328] text-[#F29CB4]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="font-display mt-5 text-3xl font-semibold text-[#FCF7F2]">
              Access Restricted
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#FCF7F2]/75">
              <strong className="text-[#FCF7F2]">{user.email}</strong> does not currently have admin access. Ask an existing admin to invite this email under <strong className="text-[#E8C99B]">Team Access</strong>.
            </p>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-[#E8C99B] px-6 text-sm font-bold text-[#221218] hover:bg-[#F3DCB8]"
            >
              <LogOut className="h-4 w-4" />
              Switch Account
            </button>
          </div>
        ) : (
          /* Live Analytics Dashboard & Team Access Manager */
          <div className="space-y-8">
            {/* Title + Tabs + Date Range Selector */}
            <div className="flex flex-col justify-between gap-4 border-b border-[#FCF7F2]/12 pb-6 lg:flex-row lg:items-end">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-[#E8C99B] uppercase">
                  Live Storefront Telemetry
                </p>
                <h1 className="font-display mt-1.5 text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-tight text-[#FCF7F2]">
                  {activeTab === 'analytics' ? 'Insights & Booking Funnel' : 'Team Admin Access'}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* View Tabs */}
                <div className="flex items-center gap-1 rounded-full border border-[#FCF7F2]/14 bg-[#1B0F15] p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('analytics')}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                      activeTab === 'analytics'
                        ? 'bg-[#85213C] text-[#FCF7F2]'
                        : 'text-[#FCF7F2]/70 hover:text-[#FCF7F2]'
                    }`}
                  >
                    Analytics
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('team')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                      activeTab === 'team'
                        ? 'bg-[#85213C] text-[#FCF7F2]'
                        : 'text-[#FCF7F2]/70 hover:text-[#FCF7F2]'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Team Access ({team.length})
                  </button>
                </div>

                {activeTab === 'analytics' && (
                  <div className="flex items-center gap-1.5 rounded-full border border-[#FCF7F2]/14 bg-[#1B0F15] p-1">
                    {(
                      [
                        { id: '1d', label: '24h' },
                        { id: '7d', label: '7d' },
                        { id: '30d', label: '30d' },
                        { id: 'all', label: 'All' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRange(opt.id)}
                        className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                          range === opt.id
                            ? 'bg-[#E8C99B] text-[#221218]'
                            : 'text-[#FCF7F2]/70 hover:text-[#FCF7F2]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {activeTab === 'team' ? (
              <div className="mx-auto max-w-2xl space-y-6">
                <form
                  onSubmit={(e) => void handleAddAdmin(e)}
                  className="rounded-3xl border border-[#E8C99B]/22 bg-[#1A0E14] p-6 sm:p-7"
                >
                  <h2 className="font-display text-2xl font-semibold text-[#FCF7F2]">
                    Add another admin
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#FCF7F2]/70">
                    Enter their Google account email below. Once added, they can open this dashboard and sign in with Google right away—no extra setup needed.
                  </p>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <input
                      type="email"
                      required
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="teammate@gmail.com"
                      className="h-11 flex-1 rounded-full border border-[#FCF7F2]/20 bg-[#120A0E] px-5 text-sm text-[#FCF7F2] placeholder-[#FCF7F2]/40 focus:border-[#E8C99B] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={teamBusy}
                      className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#E8C99B] px-6 text-sm font-bold text-[#221218] transition-colors hover:bg-[#F3DCB8] disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" />
                      Add Admin
                    </button>
                  </div>
                  {teamFeedback && (
                    <p
                      className={`mt-3 text-xs font-medium ${
                        teamFeedback.kind === 'ok' ? 'text-[#9AD9B0]' : 'text-[#F29CB4]'
                      }`}
                    >
                      {teamFeedback.text}
                    </p>
                  )}
                </form>

                <div className="overflow-hidden rounded-3xl border border-[#FCF7F2]/12 bg-[#1A0E14]">
                  <div className="border-b border-[#FCF7F2]/10 px-6 py-4">
                    <h3 className="font-display text-xl font-semibold text-[#FCF7F2]">
                      Invited Team Admins
                    </h3>
                    <p className="mt-0.5 text-xs text-[#FCF7F2]/55">
                      Signed in as <span className="text-[#FCF7F2]/85">{user.email}</span>
                    </p>
                  </div>
                  {team.length === 0 ? (
                    <p className="px-6 py-10 text-center text-sm text-[#FCF7F2]/55">
                      No additional team emails added yet. Add a teammate&apos;s Google email above to share analytics access.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#FCF7F2]/8">
                      {team.map((member) => (
                        <li
                          key={member.email}
                          className="flex items-center justify-between gap-4 px-6 py-4"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#FCF7F2]">
                              {member.email}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#FCF7F2]/55">
                              Added by {member.addedBy} · {formatDayShort(member.createdAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={teamBusy}
                            onClick={() => void handleRemoveAdmin(member.email)}
                            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#FCF7F2]/16 px-3 text-[11px] font-semibold text-[#FCF7F2]/75 transition-colors hover:border-[#C94E72] hover:bg-[#85213C] hover:text-[#FCF7F2]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
            <>

            {dataError && (
              <div className="rounded-2xl border border-[#C94E72]/40 bg-[#4A1224]/60 px-5 py-3.5 text-sm text-[#FCE4EA]">
                {dataError}
              </div>
            )}

            {/* KPI Grid */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
              {[
                { label: 'Sessions', value: analytics.sessionCount.toLocaleString(), note: `${analytics.pageViews} page views` },
                { label: 'Added to Box', value: analytics.adds.toLocaleString(), note: `${analytics.boxOpens} box opens` },
                { label: 'WhatsApp Clicks', value: analytics.whatsappClicks.toLocaleString(), note: `${analytics.socialClicks} social taps` },
                { label: 'Conversion', value: `${analytics.conversionRate.toFixed(1)}%`, note: 'WhatsApp ÷ sessions' },
                { label: 'Box Demand', value: formatKes(analytics.totalAddValue), note: 'Total added value' },
                { label: 'Avg. Item', value: formatKes(analytics.avgBoxValue), note: 'Mean KES per add' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-[#FCF7F2]/12 bg-[#1A0E14] p-5"
                >
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-[#E8C99B]/85 uppercase">
                    {kpi.label}
                  </p>
                  <p className="font-display mt-2 text-2xl font-bold tabular-nums text-[#FCF7F2] sm:text-3xl">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-[11px] text-[#FCF7F2]/55">{kpi.note}</p>
                </div>
              ))}
            </div>

            {filteredEvents.length === 0 ? (
              <div className="rounded-3xl border border-[#FCF7F2]/12 bg-[#1A0E14] px-6 py-16 text-center">
                <p className="font-display text-2xl font-semibold text-[#FCF7F2]">
                  No activity recorded in this window yet
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#FCF7F2]/68">
                  Every real page view, bouquet click, room mood swap, Add-to-Box item, and WhatsApp booking click from your live site will stream here automatically.
                </p>
              </div>
            ) : (
              <>
                {/* Main Charts Row */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Trend Area Chart */}
                  <div className="rounded-3xl border border-[#FCF7F2]/12 bg-[#1A0E14] p-6 lg:col-span-7">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#FCF7F2]">
                          Daily Storefront Activity
                        </h2>
                        <p className="text-xs text-[#FCF7F2]/55">
                          Visits vs. Added Items vs. WhatsApp Booking Clicks
                        </p>
                      </div>
                    </div>
                    <div className="h-[270px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics.trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gradViews" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#E8C99B" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#E8C99B" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="gradWa" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#C94E72" stopOpacity={0.45} />
                              <stop offset="95%" stopColor="#C94E72" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid stroke="rgba(252,247,242,0.08)" vertical={false} />
                          <XAxis dataKey="day" tick={{ fill: '#C8B8BE', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis allowDecimals={false} tick={{ fill: '#C8B8BE', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#140B10',
                              border: '1px solid rgba(232,201,155,0.35)',
                              borderRadius: '12px',
                              color: '#FCF7F2',
                              fontSize: '12px',
                            }}
                          />
                          <Area type="monotone" dataKey="views" name="Visits" stroke="#E8C99B" strokeWidth={2} fill="url(#gradViews)" />
                          <Area type="monotone" dataKey="adds" name="Added" stroke="#6EA1D6" strokeWidth={2} fillOpacity={0} />
                          <Area type="monotone" dataKey="whatsapp" name="WhatsApp" stroke="#C94E72" strokeWidth={2.5} fill="url(#gradWa)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Funnel Bar Chart */}
                  <div className="rounded-3xl border border-[#FCF7F2]/12 bg-[#1A0E14] p-6 lg:col-span-5">
                    <h2 className="font-display text-2xl font-semibold text-[#FCF7F2]">
                      Conversion Funnel
                    </h2>
                    <p className="mb-4 text-xs text-[#FCF7F2]/55">
                      How shoppers move from browsing to WhatsApp
                    </p>
                    <div className="h-[270px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.funnel} layout="vertical" margin={{ top: 4, right: 18, left: 10, bottom: 0 }}>
                          <CartesianGrid stroke="rgba(252,247,242,0.06)" horizontal={false} />
                          <XAxis type="number" allowDecimals={false} tick={{ fill: '#C8B8BE', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis type="category" dataKey="stage" width={72} tick={{ fill: '#FCF7F2', fontSize: 12 }} axisLine={false} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#140B10',
                              border: '1px solid rgba(232,201,155,0.35)',
                              borderRadius: '12px',
                              color: '#FCF7F2',
                              fontSize: '12px',
                            }}
                          />
                          <Bar dataKey="count" name="Events" radius={[0, 8, 8, 0]}>
                            {analytics.funnel.map((_, idx) => (
                              <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Breakdown Row: Top Items, Traffic Sources, Devices & Themes */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Top Added Items */}
                  <div className="rounded-3xl border border-[#FCF7F2]/12 bg-[#1A0E14] p-6 lg:col-span-5">
                    <h2 className="font-display text-2xl font-semibold text-[#FCF7F2]">
                      Most Wanted Items
                    </h2>
                    <p className="mb-4 text-xs text-[#FCF7F2]/55">
                      Top packages, bouquets &amp; bundles added to Your Box
                    </p>
                    {analytics.topItems.length === 0 ? (
                      <p className="py-10 text-center text-xs text-[#FCF7F2]/50">
                        No Add-to-Box actions recorded yet.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#FCF7F2]/10">
                        {analytics.topItems.map((item) => (
                          <li key={item.label} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#FCF7F2]">
                                {item.label}
                              </p>
                              <p className="text-[11px] uppercase tracking-wider text-[#E8C99B]/80">
                                {item.category}
                              </p>
                            </div>
                            <div className="shrink-0 text-right tabular-nums">
                              <p className="text-sm font-bold text-[#FCF7F2]">{item.count}× added</p>
                              <p className="text-[11px] text-[#FCF7F2]/55">{formatKes(item.valueKes)}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Traffic Sources Donut */}
                  <div className="rounded-3xl border border-[#FCF7F2]/12 bg-[#1A0E14] p-6 lg:col-span-4">
                    <h2 className="font-display text-2xl font-semibold text-[#FCF7F2]">
                      Traffic Sources
                    </h2>
                    <p className="mb-2 text-xs text-[#FCF7F2]/55">
                      Where visitors arrive from (UTM &amp; referrer)
                    </p>
                    {analytics.sources.length === 0 ? (
                      <p className="py-12 text-center text-xs text-[#FCF7F2]/50">
                        Waiting for visit attribution data.
                      </p>
                    ) : (
                      <div className="flex flex-col items-center">
                        <div className="h-[180px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={analytics.sources}
                                dataKey="value"
                                nameKey="name"
                                innerRadius={50}
                                outerRadius={78}
                                paddingAngle={3}
                              >
                                {analytics.sources.map((_, idx) => (
                                  <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#140B10',
                                  border: '1px solid rgba(232,201,155,0.35)',
                                  borderRadius: '12px',
                                  color: '#FCF7F2',
                                  fontSize: '12px',
                                }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs">
                          {analytics.sources.map((src, idx) => (
                            <span key={src.name} className="inline-flex items-center gap-1.5 text-[#FCF7F2]/82">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                              />
                              {src.name} ({src.value})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Devices, Themes & Social Taps */}
                  <div className="flex flex-col gap-5 rounded-3xl border border-[#FCF7F2]/12 bg-[#1A0E14] p-6 lg:col-span-3">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#FCF7F2]">
                        Top Palettes
                      </h3>
                      <div className="mt-2.5 space-y-2 text-xs">
                        {analytics.themes.length === 0 ? (
                          <p className="text-[#FCF7F2]/45">No theme events yet.</p>
                        ) : (
                          analytics.themes.slice(0, 4).map((t) => (
                            <div key={t.name} className="flex justify-between gap-2 tabular-nums">
                              <span className="truncate text-[#FCF7F2]/82">{t.name}</span>
                              <span className="font-bold text-[#E8C99B]">{t.value}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                    <div className="border-t border-[#FCF7F2]/10 pt-4">
                      <h3 className="font-display text-xl font-semibold text-[#FCF7F2]">
                        Devices
                      </h3>
                      <div className="mt-2.5 space-y-2 text-xs">
                        {analytics.devices.map((d) => (
                          <div key={d.name} className="flex justify-between gap-2 tabular-nums">
                            <span className="text-[#FCF7F2]/82">{d.name}</span>
                            <span className="font-bold text-[#E8C99B]">{d.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="border-t border-[#FCF7F2]/10 pt-4">
                      <h3 className="font-display text-xl font-semibold text-[#FCF7F2]">
                        Reach-Out Taps
                      </h3>
                      <div className="mt-2.5 space-y-2 text-xs">
                        {analytics.socials.length === 0 ? (
                          <p className="text-[#FCF7F2]/45">No social taps yet.</p>
                        ) : (
                          analytics.socials.map((s) => (
                            <div key={s.name} className="flex justify-between gap-2 tabular-nums">
                              <span className="text-[#FCF7F2]/82">{s.name}</span>
                              <span className="font-bold text-[#E8C99B]">{s.value}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Searchable Live Event Feed */}
                <div className="overflow-hidden rounded-3xl border border-[#FCF7F2]/12 bg-[#1A0E14]">
                  <div className="flex flex-col justify-between gap-3 border-b border-[#FCF7F2]/10 p-5 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#FCF7F2]">
                        Recent Activity Log
                      </h2>
                      <p className="text-xs text-[#FCF7F2]/55">
                        Showing latest {searchedEvents.length} of {filteredEvents.length} events
                      </p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FCF7F2]/40" />
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Filter item, source, type…"
                        className="h-9 w-full rounded-full border border-[#FCF7F2]/16 bg-[#120A0E] pl-9 pr-4 text-xs text-[#FCF7F2] placeholder-[#FCF7F2]/40 focus:border-[#E8C99B] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="border-b border-[#FCF7F2]/10 bg-[#140B10] text-[11px] font-semibold tracking-wider text-[#E8C99B]/80 uppercase">
                        <tr>
                          <th className="px-5 py-3">Time</th>
                          <th className="px-4 py-3">Action</th>
                          <th className="px-4 py-3">Item / Detail</th>
                          <th className="px-4 py-3 text-right">Value</th>
                          <th className="px-4 py-3">Source</th>
                          <th className="px-4 py-3">Device</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#FCF7F2]/8">
                        {searchedEvents.map((ev) => (
                          <tr key={ev.id} className="hover:bg-[#FCF7F2]/4">
                            <td className="whitespace-nowrap px-5 py-3 tabular-nums text-[#FCF7F2]/65">
                              {ev.createdAt.toLocaleString('en-KE', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#E8C99B]">
                              {EVENT_LABELS[ev.eventType] ?? ev.eventType}
                            </td>
                            <td className="max-w-[240px] truncate px-4 py-3 text-[#FCF7F2]">
                              {ev.itemLabel}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[#FCF7F2]/85">
                              {ev.valueKes > 0 ? formatKes(ev.valueKes) : '—'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-[#FCF7F2]/75">
                              {ev.referrerSource}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 capitalize text-[#FCF7F2]/65">
                              {ev.deviceType}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              <button
                                type="button"
                                disabled={deletingId === ev.id}
                                onClick={() => void handleDelete(ev.id)}
                                aria-label="Delete event"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#FCF7F2]/45 transition-colors hover:bg-[#85213C] hover:text-[#FCF7F2]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
            </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
