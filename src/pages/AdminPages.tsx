import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { changeLanguage } from '../i18n';
import { Icon, type IconName } from '../components/Icon';
import { useAdminDataSource } from '../data/AdminDataProvider';
import type {
  AdminAuditAccessData,
  AdminChartData,
  AdminDataRequest,
  AdminFarm,
  AdminFarmsData,
  AdminGuideCategory,
  AdminHealthData,
  AdminKnowledgeData,
  AdminModerationData,
  AdminOverviewData,
  AdminPeriod,
  AdminRole,
  AuditAction,
  FarmStatus,
  GuideStatus,
  MarketplaceReport,
  ReportDecision,
} from '../data/admin';
import type { ThemePreference } from './ProfilePages';

type AdminNotice = (message: string) => void;

const adminNavigation: Array<{ to: string; key: string; icon: IconName }> = [
  { to: '/admin', key: 'admin.nav.overview', icon: 'grid' },
  { to: '/admin/health', key: 'admin.nav.health', icon: 'activity' },
  { to: '/admin/farms', key: 'admin.nav.farms', icon: 'farm' },
  { to: '/admin/moderation', key: 'admin.nav.moderation', icon: 'shield' },
  { to: '/admin/review', key: 'admin.nav.review', icon: 'book' },
  { to: '/admin/audit', key: 'admin.nav.auditAccess', icon: 'records' },
];

export function AdminShell({
  theme,
  onThemeChange,
}: {
  theme: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
}) {
  const { t, i18n } = useTranslation();
  const source = useAdminDataSource();
  const [menuOpen, setMenuOpen] = useState(false);

  function chooseLanguage(value: string) {
    if (value === 'en' || value === 'lg') changeLanguage(value);
  }

  function chooseTheme(value: string) {
    if (value === 'light' || value === 'dark' || value === 'system') onThemeChange(value);
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/dashboard" className="admin-brand">
          <span className="brand-mark">B</span>
          <span><strong>BroilerOS</strong><small>{t('admin.adminLabel')}</small></span>
        </Link>
        <nav className="admin-navigation" aria-label={t('admin.navigationLabel')}>
          {adminNavigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin'}
              className={({ isActive }) => `admin-navigation-link ${isActive ? 'is-active' : ''}`}
            >
              <Icon name={item.icon} size={18} /><span>{t(item.key)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-spacer" />
        <Link to="/dashboard" className="admin-back-link"><Icon name="arrow" size={15} />{t('admin.backToFarmApp')}</Link>
        <div className="admin-sidebar-settings">
          <label><span>{t('language')}</span><select aria-label={t('language')} value={i18n.resolvedLanguage === 'lg' ? 'lg' : 'en'} onChange={(event) => chooseLanguage(event.target.value)}>
            <option value="en">{t('english')}</option><option value="lg">{t('luganda')}</option>
          </select></label>
          <label><span>{t('profile.theme')}</span><select aria-label={t('profile.theme')} value={theme} onChange={(event) => chooseTheme(event.target.value)}>
            <option value="light">{t('profile.light')}</option><option value="dark">{t('profile.dark')}</option><option value="system">{t('profile.system')}</option>
          </select></label>
        </div>
        <div className="admin-sidebar-footnote"><span className="preview-mark"><Icon name="activity" size={15} /></span><span>{t(source.mode === 'demo' ? 'admin.previewOnly' : 'admin.liveData')}</span></div>
      </aside>
      <div className="admin-main">
        <header className="admin-mobile-bar">
          <Link to="/admin" className="admin-brand"><span className="brand-mark">B</span><span><strong>BroilerOS</strong><small>{t('admin.adminLabel')}</small></span></Link>
          <div className="admin-mobile-actions">
            <label className="sr-only" htmlFor="admin-mobile-language">{t('language')}</label>
            <select id="admin-mobile-language" value={i18n.resolvedLanguage === 'lg' ? 'lg' : 'en'} onChange={(event) => chooseLanguage(event.target.value)}>
              <option value="en">{t('english')}</option><option value="lg">{t('luganda')}</option>
            </select>
            <button type="button" className="icon-button" aria-label={menuOpen ? t('close') : t('admin.openMenu')} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              <Icon name={menuOpen ? 'close' : 'menu'} size={19} />
            </button>
          </div>
        </header>
        {menuOpen && (
          <nav className="admin-mobile-navigation" aria-label={t('admin.navigationLabel')}>
            {adminNavigation.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/admin'} onClick={() => setMenuOpen(false)} className={({ isActive }) => `admin-navigation-link ${isActive ? 'is-active' : ''}`}>
                <Icon name={item.icon} size={17} /><span>{t(item.key)}</span>
              </NavLink>
            ))}
            <label><span>{t('profile.theme')}</span><select value={theme} onChange={(event) => chooseTheme(event.target.value)}>
              <option value="light">{t('profile.light')}</option><option value="dark">{t('profile.dark')}</option><option value="system">{t('profile.system')}</option>
            </select></label>
          </nav>
        )}
        <main className="admin-content"><Outlet /></main>
      </div>
    </div>
  );
}

function useAdminResource<T>(request: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const sequence = useRef(0);

  const reload = useCallback(async () => {
    const requestSequence = ++sequence.current;
    setLoading(true);
    setFailed(false);
    try {
      const result = await request();
      if (requestSequence === sequence.current) setData(result);
    } catch (error) {
      console.error('Admin data request failed:', error);
      if (requestSequence === sequence.current) setFailed(true);
    } finally {
      if (requestSequence === sequence.current) setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void reload();
    return () => { sequence.current += 1; };
  }, [reload]);

  return { data, loading, failed, reload };
}

function useAdminAction() {
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);

  async function run(action: () => Promise<void>): Promise<boolean> {
    if (inFlight.current) return false;
    inFlight.current = true;
    setFailed(false);
    setPending(true);
    try {
      await action();
      return true;
    } catch (error) {
      console.error('Admin action failed:', error);
      setFailed(true);
      return false;
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return { failed, pending, run, clearFailure: () => setFailed(false) };
}

function AdminResourceStatus({
  loading,
  failed,
  hasData,
  onRetry,
}: {
  loading: boolean;
  failed: boolean;
  hasData: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  if (!loading && !failed) return null;
  return (
    <div className={`admin-resource-status ${failed ? 'is-error' : ''}`} role={failed ? 'alert' : 'status'}>
      <span>{t(failed ? (hasData ? 'admin.refreshFailed' : 'admin.loadFailed') : 'admin.loading')}</span>
      {failed && <button className="admin-text-button" type="button" onClick={onRetry}>{t('admin.retry')}</button>}
    </div>
  );
}

function AdminActionError() {
  const { t } = useTranslation();
  return <p className="admin-action-error" role="alert">{t('admin.actionFailed')}</p>;
}

function AdminPageHeader({ eyebrow, title, description, action }: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const { t } = useTranslation();
  const source = useAdminDataSource();
  return (
    <header className="admin-page-heading">
      <div><p>{eyebrow}</p><h1>{title}</h1><span>{description}</span></div>
      <div className="admin-page-actions"><span className="sample-tag"><span />{t(source.mode === 'demo' ? 'sampleData' : 'admin.liveData')}</span>{action}</div>
    </header>
  );
}

function AdminMetric({ icon, label, value, note, tone = 'blue' }: {
  icon: IconName;
  label: string;
  value: string;
  note?: string;
  tone?: 'blue' | 'green' | 'amber' | 'red';
}) {
  return (
    <article className={`admin-metric-card tone-${tone}`}>
      <span className="admin-metric-icon"><Icon name={icon} size={18} /></span>
      <span className="admin-metric-label">{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </article>
  );
}

function AdminSection({ title, description, action, children }: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="admin-section">
      <div className="admin-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>
      {children}
    </section>
  );
}

function StatusBadge({ children, tone = 'green' }: { children: ReactNode; tone?: 'green' | 'amber' | 'red' | 'blue' | 'neutral' }) {
  return <span className={`admin-status-badge is-${tone}`}><span />{children}</span>;
}

function formatNumber(value: number, language: string): string {
  return new Intl.NumberFormat(language === 'lg' ? 'lg-UG' : 'en-UG').format(value);
}

function formatTimeAgo(value: string, language: string, t: (key: string, options?: Record<string, unknown>) => string): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return t('admin.dateUnavailable');
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (elapsedMinutes < 60) return t('admin.minutesAgo', { count: Math.max(1, elapsedMinutes) });
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return t('admin.hoursAgo', { count: elapsedHours });
  const elapsedDays = Math.floor(elapsedHours / 24);
  if (elapsedDays < 7) return t('admin.daysAgo', { count: elapsedDays });
  return new Intl.DateTimeFormat(language === 'lg' ? 'lg-UG' : 'en-UG', { day: 'numeric', month: 'short' }).format(timestamp);
}

function formatAuditTime(value: string, language: string, t: (key: string, options?: Record<string, unknown>) => string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return t('admin.dateUnavailable');
  const time = new Intl.DateTimeFormat(language === 'lg' ? 'lg-UG' : 'en-UG', { hour: '2-digit', minute: '2-digit' }).format(date);
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const yesterdayStart = new Date(dayStart);
  yesterdayStart.setDate(dayStart.getDate() - 1);
  if (date >= dayStart) return time;
  if (date >= yesterdayStart) return t('admin.yesterdayAt', { time });
  return new Intl.DateTimeFormat(language === 'lg' ? 'lg-UG' : 'en-UG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
}

function formatClockTime(value: string, language: string, t: (key: string) => string): string {
  const timestamp = new Date(value);
  if (!Number.isFinite(timestamp.getTime())) return t('admin.dateUnavailable');
  return new Intl.DateTimeFormat(language === 'lg' ? 'lg-UG' : 'en-UG', { hour: '2-digit', minute: '2-digit' }).format(timestamp);
}

function formatDuration(value: string, t: (key: string, options?: Record<string, unknown>) => string): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return t('admin.dateUnavailable');
  const elapsedHours = Math.max(0, Math.floor((Date.now() - timestamp) / 3_600_000));
  return t('admin.daysHours', { days: Math.floor(elapsedHours / 24), hours: elapsedHours % 24 });
}

function formatSellerHistory(seller: MarketplaceReport['seller'], language: string, t: (key: string, options?: Record<string, unknown>) => string): string {
  const memberSince = new Date(seller.memberSinceAt);
  const year = Number.isFinite(memberSince.getTime())
    ? new Intl.DateTimeFormat(language === 'lg' ? 'lg-UG' : 'en-UG', { year: 'numeric' }).format(memberSince)
    : t('admin.dateUnavailable');
  return [
    t('admin.sellerMemberSince', { year }),
    t('admin.sellerListingCount', { count: seller.listingCount }),
    t('admin.sellerPreviousReports', { count: seller.previousReportCount }),
    t(seller.isBlocked ? 'admin.sellerBlocked' : 'admin.sellerNotBlocked'),
  ].join(' · ');
}

function reportStatusLabel(status: MarketplaceReport['status'], t: (key: string) => string): string {
  const keys: Record<MarketplaceReport['status'], string> = {
    new: 'new',
    in_progress: 'inProgress',
    resolved: 'resolved',
  };
  return t(`admin.reportStatus.${keys[status]}`);
}

function reportReasonLabel(reason: MarketplaceReport['reason'], t: (key: string) => string): string {
  const reasonKeys: Record<MarketplaceReport['reason'], string> = {
    price_misleading: 'price',
    not_poultry: 'poultry',
    spam: 'spam',
  };
  return t(`admin.reportReason.${reasonKeys[reason]}`);
}

function guideStatusLabel(status: GuideStatus, t: (key: string) => string): string {
  const statusKeys: Record<GuideStatus, string> = {
    in_review: 'inReview',
    draft: 'draft',
    published: 'published',
    overdue: 'overdue',
  };
  return t(`admin.guideStatus.${statusKeys[status]}`);
}

function guideCategoryLabel(category: AdminGuideCategory, t: (key: string) => string): string {
  const keys: Record<AdminGuideCategory, string> = {
    records: 'topic.records',
    housing: 'topic.housing',
    feeding: 'topic.feeding',
    health: 'topic.health',
  };
  return t(keys[category]);
}

function isAdminGuideCategory(value: string): value is AdminGuideCategory {
  return value === 'records' || value === 'housing' || value === 'feeding' || value === 'health';
}

function dataRequestStatusLabel(status: AdminDataRequest['status'], t: (key: string) => string): string {
  const keys: Record<AdminDataRequest['status'], string> = {
    pending: 'pending',
    ready: 'ready',
    in_review: 'inReview',
  };
  return t(`admin.dataRequestStatus.${keys[status]}`);
}

function versionStatusLabel(status: AdminHealthData['appVersions'][number]['status'], t: (key: string) => string): string {
  const keys: Record<AdminHealthData['appVersions'][number]['status'], string> = {
    current: 'current',
    supported: 'supported',
    update_needed: 'updateNeeded',
  };
  return t(`admin.versionStatus.${keys[status]}`);
}

function syncCauseLabel(cause: AdminHealthData['syncIssues'][number]['cause'], t: (key: string) => string): string {
  const keys: Record<AdminHealthData['syncIssues'][number]['cause'], string> = {
    network_timeout: 'networkTimeout',
    conflict: 'conflict',
    validation: 'validation',
  };
  return t(`admin.syncCause.${keys[cause]}`);
}

function farmStatusLabel(status: FarmStatus, t: (key: string) => string): string {
  return t(status === 'active' ? 'admin.active' : 'admin.quiet');
}

function roleLabel(role: AdminRole, t: (key: string) => string): string {
  const keys: Record<AdminRole, string> = {
    owner: 'owner',
    moderator: 'moderator',
    content_reviewer: 'contentReviewer',
  };
  return t(`admin.${keys[role]}`);
}

function roleDescription(role: AdminRole, t: (key: string) => string): string {
  const keys: Record<AdminRole, string> = {
    owner: 'ownerPermissions',
    moderator: 'moderatorPermissions',
    content_reviewer: 'reviewerPermissions',
  };
  return t(`admin.${keys[role]}`);
}

function isAdminRole(value: string): value is AdminRole {
  return value === 'owner' || value === 'moderator' || value === 'content_reviewer';
}

function isAdminPeriod(value: string): value is AdminPeriod {
  return value === '7d' || value === '30d';
}

function formatDueDate(value: string, t: (key: string, options?: Record<string, unknown>) => string): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return t('admin.dateUnavailable');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDate = new Date(timestamp);
  dueDate.setHours(0, 0, 0, 0);
  const days = Math.round((dueDate.getTime() - today.getTime()) / 86_400_000);
  if (days < 0) return t('admin.daysOverdue', { count: Math.abs(days) });
  if (days === 0) return t('admin.dueToday');
  return t('admin.dueInDays', { count: days });
}

function formatChartDate(value: string, language: string): string {
  const timestamp = new Date(value);
  if (!Number.isFinite(timestamp.getTime())) return '—';
  return new Intl.DateTimeFormat(language === 'lg' ? 'lg-UG' : 'en-UG', { day: 'numeric', month: 'short' }).format(timestamp);
}

function AdminLineChart({ label, data, seriesLabels }: {
  label: string;
  data: AdminChartData;
  seriesLabels: Record<string, string>;
}) {
  const { i18n } = useTranslation();
  const pointCount = data.bucketDates.length;
  const values = data.series.flatMap((series) => series.values);
  const minValue = data.minValue ?? 0;
  const maxValue = Math.max(minValue + 1, ...values);
  const xStart = 44;
  const xEnd = 588;
  const yStart = 12;
  const yEnd = 176;
  const chartWidth = xEnd - xStart;
  const chartHeight = yEnd - yStart;
  const yTicks = Array.from({ length: 5 }, (_, index) => Math.round(minValue + (maxValue - minValue) * (4 - index) / 4));
  const xTickIndices = pointCount <= 5
    ? data.bucketDates.map((_, index) => index)
    : Array.from({ length: 5 }, (_, index) => Math.round(index * (pointCount - 1) / 4));

  function pointsFor(seriesValues: number[]): string {
    return seriesValues.map((value, index) => {
      const x = xStart + (pointCount <= 1 ? chartWidth / 2 : chartWidth * index / (pointCount - 1));
      const y = yEnd - Math.max(0, Math.min(1, (value - minValue) / (maxValue - minValue))) * chartHeight;
      return `${x},${y}`;
    }).join(' ');
  }

  return (
    <div className="admin-chart" role="img" aria-label={label}>
      <div className="admin-chart-y-labels">{yTicks.map((value, index) => <span key={index}>{formatNumber(value, i18n.resolvedLanguage ?? 'en')}</span>)}</div>
      <svg viewBox="0 0 600 210" preserveAspectRatio="none" aria-hidden="true">
        {yTicks.map((_, index) => {
          const y = yStart + chartHeight * index / 4;
          return <line key={index} x1={xStart} y1={y} x2={xEnd} y2={y} className="admin-chart-gridline" />;
        })}
        {data.series.map((series, index) => {
          const points = pointsFor(series.values);
          const firstX = xStart;
          const lastX = pointCount <= 1 ? xStart + chartWidth / 2 : xEnd;
          return (
            <g key={series.id}>
              {series.area && <polygon points={`${firstX},${yEnd} ${points} ${lastX},${yEnd}`} className={`admin-chart-area series-${index % 3}`} />}
              <polyline points={points} className={`admin-chart-line series-${index % 3} ${series.dashed ? 'is-dashed' : ''}`} />
            </g>
          );
        })}
        {xTickIndices.map((index) => {
          const x = xStart + (pointCount <= 1 ? chartWidth / 2 : chartWidth * index / (pointCount - 1));
          return <text key={`${index}-${data.bucketDates[index]}`} x={x} y="200" textAnchor="middle" className="admin-chart-svg-label">{formatChartDate(data.bucketDates[index], i18n.resolvedLanguage ?? 'en')}</text>;
        })}
      </svg>
      <div className="admin-chart-legend">
        {data.series.map((series, index) => <span key={series.id} className="admin-chart-legend-item"><i className={`series-${index % 3} ${series.dashed ? 'is-dashed' : ''}`} />{seriesLabels[series.id] ?? series.id}</span>)}
      </div>
    </div>
  );
}

function downloadCsv(filename: string, rows: string[][]) {
  const content = rows.map((row) => row.map((cell) => {
    const safeCell = /^[\s]*[=+\-@]/.test(cell) ? `'${cell}` : cell;
    return `"${safeCell.replace(/"/g, '""')}"`;
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdminOverviewPage() {
  const { t, i18n } = useTranslation();
  const source = useAdminDataSource();
  const [period, setPeriod] = useState<AdminPeriod>('30d');
  const request = useCallback(() => source.getOverview(period), [source, period]);
  const resource = useAdminResource<AdminOverviewData>(request);
  const data = resource.data;
  const language = i18n.resolvedLanguage ?? 'en';
  const attentionItems = data ? [
    { count: data.attention.marketplaceReports, title: t('admin.marketplaceReports'), note: t('admin.oldestWaiting', { time: formatTimeAgo(data.attention.oldestReportAt, language, t) }), icon: 'shield' as const, to: '/admin/moderation', tone: 'red' as const },
    { count: data.attention.guidesWaiting, title: t('admin.guidesWaiting'), note: t('admin.vetReviewerNeeded', { count: data.attention.veterinaryGuidesWaiting }), icon: 'book' as const, to: '/admin/review', tone: 'amber' as const },
    { count: data.attention.stuckRecords, title: t('admin.stuckRecords'), note: t('admin.stuckRecordsNote', { count: data.attention.stuckFarmCount, cause: syncCauseLabel(data.attention.leadingSyncCause, t) }), icon: 'records' as const, to: '/admin/health', tone: 'amber' as const },
    { count: data.attention.dataRequests, title: t('admin.deletionRequest'), note: formatDueDate(data.attention.nextDataRequestDueAt, t), icon: 'database' as const, to: '/admin/audit', tone: 'blue' as const },
  ] : [];

  if (!data) return <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData={false} onRetry={() => void resource.reload()} />;

  return (
    <div className="page-stack admin-page">
      <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData onRetry={() => void resource.reload()} />
      <AdminPageHeader eyebrow={t('admin.adminLabel')} title={t('admin.overview')} description={t('admin.overviewDescription')} action={
        <label className="admin-period-select"><span className="sr-only">{t('admin.period')}</span><select value={period} onChange={(event) => { if (isAdminPeriod(event.target.value)) setPeriod(event.target.value); }}><option value="30d">{t('admin.last30Days')}</option><option value="7d">{t('admin.last7Days')}</option></select></label>
      } />
      <section className="admin-platform-strip">
        <div className="admin-platform-summary"><StatusBadge tone={data.platform.state === 'normal' ? 'green' : data.platform.state === 'warning' ? 'amber' : 'red'}>{t(`admin.platformState.${data.platform.state}`)}</StatusBadge><span>{t('admin.lastCheckedAt', { time: formatClockTime(data.lastCheckedAt, language, t) })}</span></div>
        <div className="admin-platform-services">
          <div><span>{t('admin.sync')}</span><strong>{t(`admin.platformState.${data.platform.state}`)} · {data.platform.syncSuccessPercent}% {t('admin.succeeded')}</strong></div>
          <div><span>{t('admin.api')}</span><strong>{t(`admin.platformState.${data.platform.state}`)} · {data.platform.apiErrorPercent}% {t('admin.errors')}</strong></div>
          <div><span>{t('admin.storage')}</span><strong>{data.platform.storageUsedPercent}% {t('admin.used')}</strong></div>
          <div><span>{t('market.marketplace')}</span><strong>{data.platform.openReports} {t('admin.reportsOpen')}</strong></div>
        </div>
      </section>
      <AdminSection title={t('admin.needsAttention')}>
        <div className="admin-attention-grid">
          {attentionItems.map((item) => (
            <Link to={item.to} className="admin-attention-card" key={item.title}>
              <span className={`admin-attention-icon is-${item.tone}`}><Icon name={item.icon} size={18} /></span>
              <strong>{formatNumber(item.count, language)}</strong>
              <span>{item.title}</span>
              <small>{item.note}</small>
            </Link>
          ))}
        </div>
      </AdminSection>
      <section className="admin-metric-grid">
        <AdminMetric icon="user" label={t('admin.activeFarmers7Days')} value={formatNumber(data.metrics.activeFarmers, language)} note={t('admin.upPercent', { percent: data.metrics.weeklyChangePercent })} tone="green" />
        <AdminMetric icon="farm" label={t('admin.newFarms30Days')} value={formatNumber(data.metrics.newFarms, language)} note={t('admin.acrossDistricts', { count: data.metrics.districtCount })} />
        <AdminMetric icon="leaf" label={t('admin.activeBatches')} value={formatNumber(data.metrics.activeBatches, language)} note={t('admin.totalFarmsNote', { count: data.metrics.totalFarms })} />
        <AdminMetric icon="activity" label={t('admin.recordsSynced')} value={`${data.metrics.syncedRecordsPercent}%`} note={t('admin.ofRecordsCreated')} tone="amber" />
        <AdminMetric icon="market" label={t('admin.openListings')} value={formatNumber(data.metrics.openListings, language)} note={t('admin.enquiriesTodayCount', { count: data.metrics.enquiriesToday })} />
      </section>
      <section className="admin-chart-grid">
        <AdminSection title={t('admin.activeFarmersChart')} description={t('admin.activeFarmersChartDescription')}>
          <AdminLineChart label={t('admin.activeFarmersChart')} data={data.activeFarmersChart} seriesLabels={{ activeFarmers: t('admin.activeFarmers') }} />
        </AdminSection>
        <AdminSection title={t('admin.recordsSyncedChart')} description={t('admin.recordsSyncedDescription')}>
          <AdminLineChart label={t('admin.recordsSyncedChart')} data={data.recordsChart} seriesLabels={{ created: t('admin.createdOnDevices'), synced: t('admin.syncedToServer') }} />
        </AdminSection>
      </section>
    </div>
  );
}

export function AdminHealthPage({ notify }: { notify: AdminNotice }) {
  const { t, i18n } = useTranslation();
  const source = useAdminDataSource();
  const request = useCallback(() => source.getHealth(), [source]);
  const resource = useAdminResource<AdminHealthData>(request);
  const action = useAdminAction();
  const data = resource.data;
  const language = i18n.resolvedLanguage ?? 'en';

  if (!data) return <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData={false} onRetry={() => void resource.reload()} />;

  const serviceLabels: Record<AdminHealthData['services'][number]['id'], string> = {
    api: t('admin.api'),
    database: t('admin.database'),
    file_storage: t('admin.fileStorage'),
    backups: t('admin.backups'),
    push_email: t('admin.pushEmail'),
  };
  const issueLabels: Record<AdminHealthData['syncIssues'][number]['cause'], string> = {
    network_timeout: syncCauseLabel('network_timeout', t),
    conflict: syncCauseLabel('conflict', t),
    validation: syncCauseLabel('validation', t),
  };
  const issueActions: Record<AdminHealthData['syncIssues'][number]['action'], string> = {
    retry: t('admin.retryBatch'),
    review: t('admin.reviewRules'),
    inspect: t('admin.seeError'),
  };

  return (
    <div className="page-stack admin-page">
      <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData onRetry={() => void resource.reload()} />
      <AdminPageHeader eyebrow={t('admin.adminLabel')} title={t('admin.platformHealth')} description={t('admin.platformHealthDescription')} action={
        <button className="admin-primary-button" type="button" onClick={() => downloadCsv('broileros-platform-health-preview.csv', [
          [t('admin.metric'), t('admin.value')],
          [t('admin.syncSuccess'), `${data.syncSuccessPercent}%`],
          [t('admin.waitingToSync'), String(data.waitingToSync)],
          [t('admin.stuckOver24Hours'), String(data.stuckRecords)],
          [t('admin.apiErrors'), `${data.apiErrorPercent}%`],
          [t('admin.slowest5Percent'), `${data.p95LatencyMs} ms`],
        ])}><Icon name="download" size={16} />{t('admin.downloadReport')}</button>
      } />
      <section className="admin-metric-grid admin-health-metrics">
        <AdminMetric icon="activity" label={t('admin.syncSuccess')} value={`${data.syncSuccessPercent}%`} note={t('admin.last24Hours')} tone="green" />
        <AdminMetric icon="records" label={t('admin.waitingToSync')} value={formatNumber(data.waitingToSync, language)} note={t('admin.recordsOnDevices')} tone="amber" />
        <AdminMetric icon="activity" label={t('admin.needsAttention')} value={formatNumber(data.stuckRecords, language)} note={t('admin.stuckOver24Hours')} tone="red" />
        <AdminMetric icon="clock" label={t('admin.oldestWaitingLabel')} value={formatDuration(data.oldestWaitingAt, t)} note={t('admin.deviceCount', { count: data.oldestWaitingDeviceCount })} />
        <AdminMetric icon="activity" label={t('admin.apiErrors')} value={`${data.apiErrorPercent}%`} note={t('admin.ofRequests')} tone="green" />
        <AdminMetric icon="clock" label={t('admin.slowest5Percent')} value={`${data.p95LatencyMs} ms`} note={t('admin.targetUnder', { milliseconds: data.latencyTargetMs })} />
      </section>
      <AdminSection title={t('admin.syncSuccessRate')} description={t('admin.syncSuccessDescription')}>
        <AdminLineChart label={t('admin.syncSuccessRate')} data={data.syncChart} seriesLabels={{ syncSuccess: t('admin.syncPercent') }} />
      </AdminSection>
      <section className="admin-two-column">
        <AdminSection title={t('admin.services')}>
          <div className="admin-service-list">
            {data.services.map((service) => <div className="admin-service-row" key={service.id}><span>{serviceLabels[service.id]}</span><StatusBadge tone={service.state === 'normal' ? 'green' : service.state === 'warning' ? 'amber' : 'red'}>{t(`admin.platformState.${service.state}`)}{service.lastRunAt ? ` · ${t('admin.lastRunAt', { time: formatClockTime(service.lastRunAt, language, t) })}` : ''}</StatusBadge></div>)}
          </div>
        </AdminSection>
        <AdminSection title={t('admin.stuckByCause')} description={t('admin.countsOnlyNote')}>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr>{[t('admin.cause'), t('admin.records'), t('admin.farms'), t('admin.oldest'), t('admin.action')].map((head) => <th key={head}>{head}</th>)}</tr></thead>
              <tbody>{data.syncIssues.map((issue) => <tr key={issue.id}><td>{issueLabels[issue.cause]}</td><td>{formatNumber(issue.recordCount, language)}</td><td>{formatNumber(issue.farmCount, language)}</td><td>{formatTimeAgo(issue.oldestAt, language, t)}</td><td><button className="admin-text-button" type="button" disabled={action.pending} onClick={async () => {
                if (await action.run(() => source.handleSyncIssue(issue.id))) notify(t(source.mode === 'demo' ? 'admin.syncActionRecorded' : 'admin.syncActionSubmitted'));
              }}>{issueActions[issue.action]}</button></td></tr>)}</tbody>
            </table>
          </div>
          {action.failed && <AdminActionError />}
        </AdminSection>
      </section>
      <AdminSection title={t('admin.appVersions')} description={t('admin.versionsDescription')}>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr>{[t('admin.version'), t('admin.farms'), t('admin.share'), t('admin.status')].map((head) => <th key={head}>{head}</th>)}</tr></thead>
            <tbody>{data.appVersions.map((version) => <tr key={version.version}><td><strong>{version.version}</strong></td><td>{formatNumber(version.farmCount, language)}</td><td>{version.sharePercent}%</td><td><StatusBadge tone={version.status === 'current' ? 'green' : version.status === 'supported' ? 'blue' : 'amber'}>{versionStatusLabel(version.status, t)}</StatusBadge></td></tr>)}</tbody>
          </table>
        </div>
      </AdminSection>
    </div>
  );
}

function FarmSupportDialog({ farm, onClose, onSubmit, pending, failed }: {
  farm: AdminFarm;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<void>;
  pending: boolean;
  failed: boolean;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason.trim() || pending) return;
    await onSubmit(reason.trim());
  }

  return (
    <div className="admin-dialog-backdrop" onMouseDown={(event) => { if (!pending && event.target === event.currentTarget) onClose(); }}>
      <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="support-view-title">
        <div className="admin-dialog-heading"><span className="admin-dialog-icon"><Icon name="shield" size={20} /></span><button className="icon-button" type="button" aria-label={t('close')} disabled={pending} onClick={onClose}><Icon name="close" size={17} /></button></div>
        <h2 id="support-view-title">{t('admin.openSupportView')}</h2>
        <p>{t('admin.supportReasonRequired', { id: farm.id })}</p>
        <form onSubmit={submit}>
          <label className="admin-form-field"><span>{t('admin.reason')} <strong>{t('admin.required')}</strong></span><textarea required value={reason} disabled={pending} onChange={(event) => setReason(event.target.value)} placeholder={t('admin.supportPlaceholder')} /></label>
          {failed && <AdminActionError />}
          <div className="admin-dialog-actions"><button className="admin-secondary-button" type="button" disabled={pending} onClick={onClose}>{t('cancel')}</button><button className="admin-primary-button" type="submit" disabled={pending}>{t('admin.openSupportView')}</button></div>
        </form>
        <small>{t('admin.supportAuditNote')}</small>
      </section>
    </div>
  );
}

export function AdminFarmsPage({ notify }: { notify: AdminNotice }) {
  const { t, i18n } = useTranslation();
  const source = useAdminDataSource();
  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState('all');
  const [supportFarm, setSupportFarm] = useState<AdminFarm | null>(null);
  const request = useCallback(() => source.getFarms({ search, district }), [source, search, district]);
  const resource = useAdminResource<AdminFarmsData>(request);
  const action = useAdminAction();
  const data = resource.data;
  const language = i18n.resolvedLanguage ?? 'en';

  if (!data) return <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData={false} onRetry={() => void resource.reload()} />;

  return (
    <div className="page-stack admin-page">
      <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData onRetry={() => void resource.reload()} />
      <AdminPageHeader eyebrow={t('admin.adminLabel')} title={t('admin.usersAndFarms')} description={t('admin.usersAndFarmsDescription')} action={
        <button className="admin-primary-button" type="button" onClick={() => downloadCsv('broileros-farms-preview.csv', [[t('admin.farmId'), t('admin.district'), t('admin.batches'), t('admin.lastRecord'), t('admin.status')], ...data.farms.map((farm) => [farm.id, farm.district, String(farm.batchCount), formatTimeAgo(farm.lastRecordAt, language, t), farmStatusLabel(farm.status, t)])])}><Icon name="download" size={16} />{t('admin.exportList')}</button>
      } />
      <section className="admin-metric-grid admin-four-metrics">
        <AdminMetric icon="farm" label={t('admin.totalFarms')} value={formatNumber(data.summary.totalFarms, language)} />
        <AdminMetric icon="user" label={t('admin.active7Days')} value={formatNumber(data.summary.activeFarmers7Days, language)} note={t('admin.percentOfFarms', { percent: data.summary.activeFarmersPercent })} tone="green" />
        <AdminMetric icon="plus" label={t('admin.new30Days')} value={formatNumber(data.summary.newFarms30Days, language)} />
        <AdminMetric icon="activity" label={t('admin.noRecord7Days')} value={formatNumber(data.summary.farmsWithoutRecentRecords, language)} note={t('admin.percentOfFarms', { percent: data.summary.farmsWithoutRecentRecordsPercent })} tone="amber" />
      </section>
      <section className="admin-two-column">
        <AdminSection title={t('admin.weeklyActiveFarmers')} description={t('admin.weeklyActiveDescription')}>
          <AdminLineChart label={t('admin.weeklyActiveFarmers')} data={data.weeklyActiveFarmers} seriesLabels={{ activeFarmers: t('admin.activeFarmers') }} />
        </AdminSection>
        <AdminSection title={t('admin.language')} description={t('admin.languageDescription')}>
          <div className="admin-language-breakdown">
            <div><span>{t('english')}</span><strong>{data.languagePercent.en}%</strong><div><i style={{ width: `${data.languagePercent.en}%` }} /></div></div>
            <div><span>{t('luganda')}</span><strong>{data.languagePercent.lg}%</strong><div><i style={{ width: `${data.languagePercent.lg}%` }} /></div></div>
          </div>
        </AdminSection>
      </section>
      <AdminSection title={t('admin.districts')}>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr>{[t('admin.district'), t('admin.farms'), t('admin.activeIn7Days')].map((head) => <th key={head}>{head}</th>)}</tr></thead>
            <tbody>{data.districts.map((row) => <tr key={row.name}><td>{row.name}</td><td>{formatNumber(row.farmCount, language)}</td><td>{row.activePercent}%</td></tr>)}</tbody>
          </table>
        </div>
      </AdminSection>
      <AdminSection title={t('admin.farms')} description={t('admin.farmsPrivacyNote')}>
        <div className="admin-farm-filters">
          <label className="admin-search"><Icon name="search" size={16} /><span className="sr-only">{t('admin.searchFarms')}</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('admin.searchByIdOrDistrict')} /></label>
          <label className="admin-filter-select"><span className="sr-only">{t('admin.district')}</span><select value={district} onChange={(event) => setDistrict(event.target.value)}>
            <option value="all">{t('admin.allDistricts')}</option>{data.districts.map(({ name }) => <option key={name} value={name}>{name}</option>)}
          </select></label>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr>{[t('admin.farmId'), t('admin.district'), t('admin.batches'), t('admin.lastRecord'), t('admin.status'), t('admin.action')].map((head) => <th key={head}>{head}</th>)}</tr></thead>
            <tbody>{data.farms.map((farm) => <tr key={farm.id}><td><strong>{farm.id}</strong></td><td>{farm.district}</td><td>{farm.batchCount}</td><td>{formatTimeAgo(farm.lastRecordAt, language, t)}</td><td><StatusBadge tone={farm.status === 'active' ? 'green' : 'amber'}>{farmStatusLabel(farm.status, t)}</StatusBadge></td><td><button className="admin-text-button" type="button" disabled={action.pending} onClick={() => { action.clearFailure(); setSupportFarm(farm); }}>{t('admin.openSupportView')}</button></td></tr>)}</tbody>
          </table>
          {data.farms.length === 0 && <p className="admin-no-results">{t('admin.noFarmsMatch')}</p>}
        </div>
      </AdminSection>
      {supportFarm && <FarmSupportDialog farm={supportFarm} onClose={() => setSupportFarm(null)} onSubmit={async (reason) => {
        if (await action.run(() => source.requestFarmSupport(supportFarm.id, reason))) {
          await resource.reload();
          setSupportFarm(null);
          notify(t(source.mode === 'demo' ? 'admin.supportPreviewRecorded' : 'admin.supportOpened', { id: supportFarm.id }));
        }
      }} pending={action.pending} failed={action.failed} />}
    </div>
  );
}

type ModerationTab = 'reports' | 'flagged' | 'blocked' | 'live';

function ReportDetail({ report, onDecision, pending, failed }: {
  report: MarketplaceReport;
  onDecision: (decision: ReportDecision, reason: string) => Promise<boolean>;
  pending: boolean;
  failed: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState(false);
  const resolved = report.status === 'resolved';

  async function decide(decision: ReportDecision) {
    if (!reason.trim()) {
      setReasonError(true);
      return;
    }
    if (await onDecision(decision, reason.trim())) {
      setReason('');
      setReasonError(false);
    }
  }

  return (
    <section className="admin-report-detail">
      <div className="admin-report-detail-heading"><div><p>{t('admin.reportLabel')}: {reportReasonLabel(report.reason, t)}</p><h2>{report.listingTitle}</h2><span>{t('admin.reportCount', { count: report.reportCount })}</span></div><Link className="admin-secondary-button" to="/marketplace">{t('admin.openListing')} <Icon name="arrow" size={14} /></Link></div>
      <div className="admin-listing-summary"><strong>{report.listingTitle}</strong><span>{report.priceLabel}</span><small>{report.quantityLabel} · {report.district} · {report.sellerName}</small></div>
      <AdminSection title={t('admin.reporterStatements')}>
        <div className="admin-reporter-comments">{report.reporterStatements.map((statement) => <article key={statement.id}><div><strong>{statement.displayName}</strong><time>{formatTimeAgo(statement.createdAt, i18n.resolvedLanguage ?? 'en', t)}</time></div><p>{statement.message}</p></article>)}</div>
      </AdminSection>
      <p className="admin-seller-history"><strong>{t('admin.sellerHistory')}</strong> {formatSellerHistory(report.seller, i18n.resolvedLanguage ?? 'en', t)}</p>
      <form className="admin-decision-form" onSubmit={(event) => event.preventDefault()}>
        <label className="admin-form-field"><span>{t('admin.decisionReason')} <strong>{t('admin.required')}</strong></span><textarea value={reason} aria-invalid={reasonError} disabled={resolved || pending} onChange={(event) => { setReason(event.target.value); setReasonError(false); }} placeholder={t('admin.decisionPlaceholder')} /></label>
        {reasonError && <p className="admin-form-error">{t('admin.reasonRequired')}</p>}
        {failed && <AdminActionError />}
        <div className="admin-decision-buttons">
          <button type="button" className="admin-danger-button" disabled={resolved || pending} onClick={() => void decide('remove')}>{t('admin.removeListing')}</button>
          <button type="button" className="admin-secondary-button" disabled={resolved || pending} onClick={() => void decide('warn')}>{t('admin.warnSeller')}</button>
          <button type="button" className="admin-secondary-button" disabled={resolved || pending} onClick={() => void decide('dismiss')}>{t('admin.dismissReport')}</button>
        </div>
        <p className="admin-audit-note">{t(resolved ? 'admin.reportResolvedAuditNote' : 'admin.reportPrivacyNote')}</p>
      </form>
    </section>
  );
}

export function AdminModerationPage({ notify }: { notify: AdminNotice }) {
  const { t, i18n } = useTranslation();
  const source = useAdminDataSource();
  const request = useCallback(() => source.getModeration(), [source]);
  const resource = useAdminResource<AdminModerationData>(request);
  const action = useAdminAction();
  const [selectedId, setSelectedId] = useState('');
  const [tab, setTab] = useState<ModerationTab>('reports');
  const data = resource.data;
  const selectedReport = data?.reports.find((report) => report.id === selectedId) ?? data?.reports[0];
  const language = i18n.resolvedLanguage ?? 'en';

  if (!data) return <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData={false} onRetry={() => void resource.reload()} />;

  const tabs: Array<{ id: ModerationTab; label: string; count: number }> = [
    { id: 'reports', label: t('admin.reports'), count: data.counts.reports },
    { id: 'flagged', label: t('admin.flaggedListings'), count: data.counts.flaggedListings },
    { id: 'blocked', label: t('admin.blockedUsers'), count: data.counts.blockedUsers },
    { id: 'live', label: t('admin.liveListings'), count: data.counts.liveListings },
  ];

  async function decide(report: MarketplaceReport, decision: ReportDecision, reason: string): Promise<boolean> {
    if (await action.run(() => source.decideReport(report.id, decision, reason))) {
      await resource.reload();
      notify(t(source.mode === 'demo' ? 'admin.decisionPreviewRecorded' : 'admin.decisionRecorded', { decision: t(`admin.decision.${decision}`) }));
      return true;
    }
    return false;
  }

  function listingStatus(status: AdminModerationData['liveListings'][number]['status']) {
    return t(`admin.listingStatus.${status}`);
  }

  return (
    <div className="page-stack admin-page">
      <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData onRetry={() => void resource.reload()} />
      <AdminPageHeader eyebrow={t('admin.adminLabel')} title={t('admin.marketplaceModeration')} description={t('admin.moderationDescription')} />
      <nav className="admin-tabs" aria-label={t('admin.moderationSections')}>
        {tabs.map((item) => <button key={item.id} type="button" aria-pressed={tab === item.id} className={tab === item.id ? 'is-active' : ''} onClick={() => { setTab(item.id); action.clearFailure(); }}>{item.label}<span>{item.count}</span></button>)}
      </nav>
      {tab === 'reports' && (
        <div className="admin-moderation-layout">
          <section className="admin-report-list" aria-label={t('admin.reports')}>
            {data.reports.map((report) => (
              <button type="button" key={report.id} className={`admin-report-row ${selectedReport?.id === report.id ? 'is-selected' : ''}`} onClick={() => { setSelectedId(report.id); action.clearFailure(); }}>
                <span className="admin-report-row-top"><strong>{report.listingTitle}</strong><StatusBadge tone={report.status === 'new' ? 'red' : report.status === 'resolved' ? 'green' : 'amber'}>{reportStatusLabel(report.status, t)}</StatusBadge></span>
                <span>{reportReasonLabel(report.reason, t)}</span><small>{t('admin.reportCount', { count: report.reportCount })} · {formatTimeAgo(report.createdAt, language, t)}</small>
              </button>
            ))}
            {data.reports.length === 0 && <p className="admin-no-results">{t('admin.noReports')}</p>}
          </section>
          {selectedReport && <ReportDetail report={selectedReport} onDecision={(decision, reason) => decide(selectedReport, decision, reason)} pending={action.pending} failed={action.failed} />}
        </div>
      )}
      {tab === 'flagged' && (
        <AdminSection title={t('admin.flaggedListings')}>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr>{[t('admin.listing'), t('admin.seller'), t('admin.district'), t('admin.reason'), t('admin.status'), t('admin.action')].map((head) => <th key={head}>{head}</th>)}</tr></thead>
            <tbody>{data.flaggedListings.map((listing) => {
              const linkedReport = data.reports.find((report) => report.listingId === listing.listingId);
              return <tr key={listing.id}><td>{listing.title}</td><td>{listing.sellerName}</td><td>{listing.district}</td><td>{listing.reason ?? '—'}</td><td><StatusBadge tone={listing.status === 'active' ? 'amber' : listing.status === 'removed' ? 'red' : 'neutral'}>{listingStatus(listing.status)}</StatusBadge></td><td>{linkedReport && <button className="admin-text-button" type="button" onClick={() => { setTab('reports'); setSelectedId(linkedReport.id); action.clearFailure(); }}>{t('admin.reviewReport')}</button>}</td></tr>;
            })}</tbody>
          </table></div>
        </AdminSection>
      )}
      {tab === 'blocked' && (
        <AdminSection title={t('admin.blockedUsers')}>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr>{[t('admin.person'), t('admin.district'), t('admin.reason'), t('admin.when')].map((head) => <th key={head}>{head}</th>)}</tr></thead>
            <tbody>{data.blockedUsers.map((user) => <tr key={user.id}><td>{user.displayName}</td><td>{user.district}</td><td>{user.reason}</td><td>{formatTimeAgo(user.blockedAt, language, t)}</td></tr>)}</tbody>
          </table></div>
          {data.blockedUsers.length === 0 && <p className="admin-no-results">{t('admin.noBlockedUsers')}</p>}
        </AdminSection>
      )}
      {tab === 'live' && (
        <AdminSection title={t('admin.liveListings')}>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr>{[t('admin.listing'), t('admin.seller'), t('admin.district'), t('admin.price'), t('admin.status')].map((head) => <th key={head}>{head}</th>)}</tr></thead>
            <tbody>{data.liveListings.map((listing) => <tr key={listing.id}><td>{listing.title}</td><td>{listing.sellerName}</td><td>{listing.district}</td><td>{listing.priceLabel}</td><td><StatusBadge>{listingStatus(listing.status)}</StatusBadge></td></tr>)}</tbody>
          </table></div>
          {data.liveListings.length === 0 && <p className="admin-no-results">{t('admin.noLiveListings')}</p>}
        </AdminSection>
      )}
    </div>
  );
}

type ReviewTab = GuideStatus;

function CreateGuideDialog({ onClose, onCreate, pending, failed }: {
  onClose: () => void;
  onCreate: (input: { title: string; category: AdminGuideCategory; requiresVeterinaryReview: boolean }) => Promise<void>;
  pending: boolean;
  failed: boolean;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AdminGuideCategory>('records');
  const [requiresVeterinaryReview, setRequiresVeterinaryReview] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || pending) return;
    await onCreate({ title: title.trim(), category, requiresVeterinaryReview });
  }

  return (
    <div className="admin-dialog-backdrop" onMouseDown={(event) => { if (!pending && event.target === event.currentTarget) onClose(); }}>
      <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="create-guide-title">
        <div className="admin-dialog-heading"><span className="admin-dialog-icon"><Icon name="book" size={20} /></span><button className="icon-button" type="button" aria-label={t('close')} disabled={pending} onClick={onClose}><Icon name="close" size={17} /></button></div>
        <h2 id="create-guide-title">{t('admin.newGuide')}</h2>
        <form onSubmit={submit}>
          <label className="admin-form-field"><span>{t('admin.guideTitle')} <strong>{t('admin.required')}</strong></span><input required value={title} disabled={pending} onChange={(event) => setTitle(event.target.value)} /></label>
          <label className="admin-form-field"><span>{t('admin.category')}</span><select value={category} disabled={pending} onChange={(event) => { if (isAdminGuideCategory(event.target.value)) setCategory(event.target.value); }}><option value="records">{t('topic.records')}</option><option value="housing">{t('topic.housing')}</option><option value="feeding">{t('topic.feeding')}</option><option value="health">{t('topic.health')}</option></select></label>
          <label className="admin-checkbox-field"><input type="checkbox" disabled={pending} checked={requiresVeterinaryReview} onChange={(event) => setRequiresVeterinaryReview(event.target.checked)} /><span>{t('admin.veterinaryReviewRequired')}</span></label>
          {failed && <AdminActionError />}
          <div className="admin-dialog-actions"><button className="admin-secondary-button" type="button" disabled={pending} onClick={onClose}>{t('cancel')}</button><button className="admin-primary-button" type="submit" disabled={pending}>{t('admin.createGuide')}</button></div>
        </form>
      </section>
    </div>
  );
}

export function AdminReviewPage({ notify }: { notify: AdminNotice }) {
  const { t } = useTranslation();
  const source = useAdminDataSource();
  const request = useCallback(() => source.getKnowledgeReview(), [source]);
  const resource = useAdminResource<AdminKnowledgeData>(request);
  const action = useAdminAction();
  const [tab, setTab] = useState<ReviewTab>('in_review');
  const [selectedId, setSelectedId] = useState('');
  const [reviewerId, setReviewerId] = useState('');
  const [createGuideOpen, setCreateGuideOpen] = useState(false);
  const data = resource.data;
  const filteredGuides = useMemo(() => data?.guides.filter((guide) => guide.status === tab) ?? [], [data, tab]);
  const selectedGuide = filteredGuides.find((guide) => guide.id === selectedId) ?? filteredGuides[0];

  useEffect(() => {
    setSelectedId(filteredGuides[0]?.id ?? '');
  }, [tab, data?.guides]);

  useEffect(() => {
    setReviewerId(selectedGuide?.reviewerId ?? '');
  }, [selectedGuide?.id, selectedGuide?.reviewerId]);

  if (!data) return <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData={false} onRetry={() => void resource.reload()} />;

  const tabs: Array<{ id: ReviewTab; label: string }> = [
    { id: 'in_review', label: t('admin.inReview') },
    { id: 'draft', label: t('admin.drafts') },
    { id: 'published', label: t('admin.published') },
    { id: 'overdue', label: t('admin.overdue') },
  ];
  const eligibleReviewers = data.reviewers.filter((reviewer) => !selectedGuide?.requiresVeterinaryReview || reviewer.isVeterinaryQualified);
  const canPublish = Boolean(selectedGuide &&
    selectedGuide.status === 'in_review' &&
    selectedGuide.sourceConfirmed &&
    selectedGuide.reviewDateSet &&
    selectedGuide.reviewerId &&
    (!selectedGuide.requiresVeterinaryReview || selectedGuide.veterinarySignoff));
  const checklist = selectedGuide ? [
    { label: t('admin.sourceNamed'), done: selectedGuide.sourceConfirmed },
    { label: t('admin.reviewDateSet'), done: selectedGuide.reviewDateSet },
    { label: t('admin.reviewerAssignedLabel'), done: Boolean(selectedGuide.reviewerId) },
    ...(selectedGuide.requiresVeterinaryReview ? [{ label: t('admin.vetSignoff'), done: selectedGuide.veterinarySignoff }] : []),
  ] : [];

  async function createGuide(input: { title: string; category: AdminGuideCategory; requiresVeterinaryReview: boolean }) {
    if (await action.run(() => source.createGuide(input))) {
      await resource.reload();
      setTab('draft');
      setCreateGuideOpen(false);
      notify(t('admin.guideCreated'));
    }
  }

  async function assignReviewer() {
    if (!selectedGuide || !reviewerId) return;
    if (await action.run(() => source.assignReviewer(selectedGuide.id, reviewerId))) {
      await resource.reload();
      notify(t('admin.reviewerAssigned'));
    }
  }

  async function publishGuide() {
    if (!selectedGuide || !canPublish) return;
    if (await action.run(() => source.publishGuide(selectedGuide.id))) {
      await resource.reload();
      setTab('published');
      notify(t('admin.guidePublished'));
    }
  }

  return (
    <div className="page-stack admin-page">
      <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData onRetry={() => void resource.reload()} />
      <AdminPageHeader eyebrow={t('admin.adminLabel')} title={t('admin.knowledgeReview')} description={t('admin.reviewDescription')} action={
        <button className="admin-primary-button" type="button" onClick={() => { action.clearFailure(); setCreateGuideOpen(true); }}><Icon name="plus" size={16} />{t('admin.newGuide')}</button>
      } />
      <section className="admin-metric-grid admin-four-metrics">
        <AdminMetric icon="book" label={t('admin.drafts')} value={String(data.counts.draft)} />
        <AdminMetric icon="activity" label={t('admin.inReview')} value={String(data.counts.in_review)} tone="blue" />
        <AdminMetric icon="check" label={t('admin.published')} value={String(data.counts.published)} tone="green" />
        <AdminMetric icon="calendar" label={t('admin.reviewOverdue')} value={String(data.counts.overdue)} note={t('admin.pastReviewDate')} tone="amber" />
      </section>
      <nav className="admin-tabs" aria-label={t('admin.reviewSections')}>
        {tabs.map((item) => <button type="button" key={item.id} aria-pressed={tab === item.id} className={tab === item.id ? 'is-active' : ''} onClick={() => { setTab(item.id); action.clearFailure(); }}>{item.label}<span>{data.counts[item.id]}</span></button>)}
      </nav>
      <div className="admin-review-layout">
        <AdminSection title={t('admin.waitingReview')}>
          <div className="admin-review-list">
            {filteredGuides.map((guide) => <button className={`admin-review-row ${selectedGuide?.id === guide.id ? 'is-selected' : ''}`} type="button" key={guide.id} onClick={() => { setSelectedId(guide.id); action.clearFailure(); }}>
              <strong>{guide.title}</strong><span>{guideCategoryLabel(guide.category, t)} · {guideStatusLabel(guide.status, t)}</span><small>{guide.reviewerName ?? t('admin.unassigned')} · {guide.dueAt ? formatDueDate(guide.dueAt, t) : '—'}</small><Icon name="chevron" size={15} />
            </button>)}
            {filteredGuides.length === 0 && <p className="admin-no-results">{t('admin.noGuidesInTab')}</p>}
          </div>
        </AdminSection>
        {selectedGuide && (
          <section className="admin-review-detail">
            <p className="admin-detail-eyebrow">{t('admin.beforePublish', { title: selectedGuide.title })}</p>
            {selectedGuide.requiresVeterinaryReview && <p className="admin-review-warning"><Icon name="shield" size={17} />{t('admin.vetReviewRequired')}</p>}
            <p className="admin-review-description">{t('admin.publishChecklistDescription')}</p>
            <ul className="admin-review-checklist">{checklist.map((item) => <li key={item.label}><span className={item.done ? 'is-done' : 'is-pending'}><Icon name={item.done ? 'check' : 'activity'} size={15} /></span><span>{item.label}</span><StatusBadge tone={item.done ? 'green' : 'amber'}>{item.done ? t('admin.done') : t('admin.notDone')}</StatusBadge></li>)}</ul>
            {selectedGuide.status === 'in_review' && (
              <div className="admin-reviewer-assignment">
                <label className="admin-form-field"><span>{t('admin.reviewer')}</span><select value={reviewerId} disabled={action.pending} onChange={(event) => setReviewerId(event.target.value)}><option value="">{t('admin.selectReviewer')}</option>{eligibleReviewers.map((reviewer) => <option key={reviewer.id} value={reviewer.id}>{reviewer.displayName}</option>)}</select></label>
                <button className="admin-secondary-button" type="button" disabled={!reviewerId || action.pending} onClick={() => void assignReviewer()}>{t('admin.assignReviewer')}</button>
              </div>
            )}
            {action.failed && <AdminActionError />}
            <div className="admin-review-actions">
              <button className="admin-primary-button" type="button" disabled={!canPublish || action.pending} onClick={() => void publishGuide()}>{t('admin.publish')}</button>
            </div>
          </section>
        )}
      </div>
      {createGuideOpen && <CreateGuideDialog onClose={() => setCreateGuideOpen(false)} onCreate={createGuide} pending={action.pending} failed={action.failed} />}
    </div>
  );
}

function DataRequestDialog({ request, onClose, onReview, pending, failed }: {
  request: AdminDataRequest;
  onClose: () => void;
  onReview: () => Promise<void>;
  pending: boolean;
  failed: boolean;
}) {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const isDelete = request.kind === 'delete';

  async function submit() {
    if (submitting) return;
    setSubmitting(true);
    await onReview();
    setSubmitting(false);
  }

  return (
    <div className="admin-dialog-backdrop" onMouseDown={(event) => { if (!pending && !submitting && event.target === event.currentTarget) onClose(); }}>
      <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="data-request-title">
        <div className="admin-dialog-heading"><span className="admin-dialog-icon"><Icon name={isDelete ? 'shield' : 'download'} size={20} /></span><button className="icon-button" type="button" aria-label={t('close')} disabled={pending || submitting} onClick={onClose}><Icon name="close" size={17} /></button></div>
        <h2 id="data-request-title">{t('admin.dataRequest')}</h2>
        <p>{t(isDelete ? 'admin.deleteRequestUnavailable' : 'admin.exportRequestUnavailable')}</p>
        {failed && <AdminActionError />}
        <div className="admin-dialog-actions"><button className="admin-secondary-button" type="button" disabled={pending || submitting} onClick={onClose}>{t('cancel')}</button><button className="admin-primary-button" type="button" disabled={pending || submitting} onClick={() => void submit()}>{t(request.status === 'in_review' ? 'admin.requestInReview' : 'admin.markRequestInReview')}</button></div>
      </section>
    </div>
  );
}

export function AdminAuditPage({ notify }: { notify: AdminNotice }) {
  const { t, i18n } = useTranslation();
  const source = useAdminDataSource();
  const request = useCallback(() => source.getAuditAccess(), [source]);
  const resource = useAdminResource<AdminAuditAccessData>(request);
  const action = useAdminAction();
  const [addAdminOpen, setAddAdminOpen] = useState(false);
  const [dataRequestId, setDataRequestId] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminRole, setAdminRole] = useState<AdminRole>('moderator');
  const data = resource.data;
  const language = i18n.resolvedLanguage ?? 'en';

  if (!data) return <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData={false} onRetry={() => void resource.reload()} />;

  const selectedRequest = data.dataRequests.find((item) => item.id === dataRequestId);
  const actionLabels: Record<AuditAction, string> = {
    listing_removed: t('admin.auditAction.listingRemoved'),
    seller_warned: t('admin.auditAction.sellerWarned'),
    report_dismissed: t('admin.auditAction.reportDismissed'),
    support_access_requested: t('admin.auditAction.supportAccessRequested'),
    guide_reviewer_assigned: t('admin.auditAction.guideReviewerAssigned'),
    guide_published: t('admin.auditAction.guidePublished'),
    admin_invited: t('admin.auditAction.adminInvited'),
    data_request_reviewed: t('admin.auditAction.dataRequestReviewed'),
    guide_created: t('admin.auditAction.guideCreated'),
    sync_issue_action: t('admin.auditAction.syncIssueAction'),
  };

  async function inviteAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adminEmail.trim()) return;
    if (await action.run(() => source.inviteAdmin(adminEmail, adminRole))) {
      await resource.reload();
      setAdminEmail('');
      setAddAdminOpen(false);
      notify(t(source.mode === 'demo' ? 'admin.addAdminPreview' : 'admin.adminInvitationSent'));
    }
  }

  async function reviewRequest(requestId: string) {
    if (await action.run(() => source.reviewDataRequest(requestId))) {
      await resource.reload();
      setDataRequestId('');
      notify(t(source.mode === 'demo' ? 'admin.requestPreview' : 'admin.requestReviewed'));
    }
  }

  return (
    <div className="page-stack admin-page">
      <AdminResourceStatus loading={resource.loading} failed={resource.failed} hasData onRetry={() => void resource.reload()} />
      <AdminPageHeader eyebrow={t('admin.adminLabel')} title={t('admin.auditAccess')} description={t('admin.auditDescription')} action={
        <button className="admin-primary-button" type="button" onClick={() => downloadCsv('broileros-admin-audit-preview.csv', [[t('admin.when'), t('admin.who'), t('admin.action'), t('admin.target'), t('admin.reason')], ...data.entries.map((entry) => [formatAuditTime(entry.createdAt, language, t), entry.actor, actionLabels[entry.action], entry.target, entry.reason])])}><Icon name="download" size={16} />{t('admin.downloadLog')}</button>
      } />
      <p className="admin-audit-banner"><Icon name="shield" size={17} />{t(source.mode === 'demo' ? 'admin.auditPreviewNote' : 'admin.auditImmutable')}</p>
      <AdminSection title={t('admin.auditLog')}>
        <div className="admin-table-wrap">
          <table className="admin-table admin-audit-table">
            <thead><tr>{[t('admin.when'), t('admin.who'), t('admin.action'), t('admin.target'), t('admin.reason')].map((head) => <th key={head}>{head}</th>)}</tr></thead>
            <tbody>{data.entries.map((entry) => <tr key={entry.id}><td>{formatAuditTime(entry.createdAt, language, t)}</td><td>{entry.actor}</td><td>{actionLabels[entry.action]}</td><td>{entry.target}</td><td>{entry.reason}</td></tr>)}</tbody>
          </table>
          {data.entries.length === 0 && <p className="admin-no-results">{t('admin.noAuditEntries')}</p>}
        </div>
      </AdminSection>
      <AdminSection title={t('admin.adminRoles')} action={<button className="admin-primary-button" type="button" onClick={() => { action.clearFailure(); setAddAdminOpen(true); }}><Icon name="plus" size={15} />{t('admin.addAdmin')}</button>}>
        <div className="admin-role-grid">
          {data.roles.map(({ role, peopleCount }) => <article key={role}><span className="admin-role-icon"><Icon name={role === 'owner' ? 'user' : role === 'moderator' ? 'shield' : 'book'} size={17} /></span><div><strong>{roleLabel(role, t)}</strong><b>{peopleCount} {t(peopleCount === 1 ? 'admin.person' : 'admin.people')}</b><p>{roleDescription(role, t)}</p></div></article>)}
        </div>
      </AdminSection>
      <AdminSection title={t('admin.dataRequests')}>
        <div className="admin-data-request-list">
          {data.dataRequests.map((item) => <div key={item.id}><span className={`admin-data-request-icon ${item.kind === 'delete' ? 'is-danger' : ''}`}><Icon name={item.kind === 'delete' ? 'trash' : 'download'} size={17} /></span><span><strong>{t(item.kind === 'delete' ? 'admin.deleteRequest' : 'admin.exportRequest', { farmId: item.farmId })}</strong><small>{t('admin.requestedAt', { time: formatTimeAgo(item.requestedAt, language, t) })}{item.dueAt ? ` · ${formatDueDate(item.dueAt, t)}` : ` · ${dataRequestStatusLabel(item.status, t)}`}</small></span><span className="admin-data-request-status">{dataRequestStatusLabel(item.status, t)}</span><button className="admin-secondary-button" type="button" disabled={item.status === 'in_review' || action.pending} onClick={() => { action.clearFailure(); setDataRequestId(item.id); }}>{t('admin.reviewRequest')}</button></div>)}
        </div>
        {data.dataRequests.length === 0 && <p className="admin-no-results">{t('admin.noDataRequests')}</p>}
      </AdminSection>
      {addAdminOpen && (
        <div className="admin-dialog-backdrop" onMouseDown={(event) => { if (!action.pending && event.target === event.currentTarget) setAddAdminOpen(false); }}>
          <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-dialog-title">
            <div className="admin-dialog-heading"><span className="admin-dialog-icon"><Icon name="user" size={20} /></span><button className="icon-button" type="button" aria-label={t('close')} disabled={action.pending} onClick={() => setAddAdminOpen(false)}><Icon name="close" size={17} /></button></div>
            <h2 id="admin-dialog-title">{t('admin.addAdmin')}</h2><p>{t(source.mode === 'demo' ? 'admin.addAdminUnavailable' : 'admin.addAdminLiveDescription')}</p>
            <form onSubmit={(event) => void inviteAdmin(event)}>
              <label className="admin-form-field"><span>{t('admin.emailAddress')} <strong>{t('admin.required')}</strong></span><input type="email" required value={adminEmail} disabled={action.pending} onChange={(event) => setAdminEmail(event.target.value)} /></label>
              <label className="admin-form-field"><span>{t('admin.roleLabel')}</span><select value={adminRole} disabled={action.pending} onChange={(event) => { if (isAdminRole(event.target.value)) setAdminRole(event.target.value); }}>{data.roles.filter((role) => role.role !== 'owner').map(({ role }) => <option key={role} value={role}>{roleLabel(role, t)}</option>)}</select></label>
              {action.failed && <AdminActionError />}
              <div className="admin-dialog-actions"><button className="admin-secondary-button" type="button" disabled={action.pending} onClick={() => setAddAdminOpen(false)}>{t('cancel')}</button><button className="admin-primary-button" type="submit" disabled={action.pending}>{t(source.mode === 'demo' ? 'admin.previewInvite' : 'admin.sendInvite')}</button></div>
            </form>
          </section>
        </div>
      )}
      {selectedRequest && <DataRequestDialog request={selectedRequest} onClose={() => setDataRequestId('')} onReview={() => reviewRequest(selectedRequest.id)} pending={action.pending} failed={action.failed} />}
    </div>
  );
}
