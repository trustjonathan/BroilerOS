import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { changeLanguage, type SupportedLanguage } from './i18n';
import { Icon, type IconName } from './components/Icon';
import { PreviewDialog, type PreviewFormMode, type PreviewFormValues } from './components/PreviewDialog';
import { AdminDataProvider } from './data/AdminDataProvider';
import { WorkspaceDataProvider, useWorkspaceData, useWorkspaceState } from './data/WorkspaceDataProvider';
import { formatUgx, type FarmExpense, type ListingPriceBasis, type WorkspaceRecordType } from './data/workspace';
import {
  DashboardPage,
  FarmPage,
  KnowledgePage,
  MarketplaceInboxPage,
  MarketplacePage,
  MoneyPage,
  RecordsPage,
} from './pages/WorkspacePages';
import {
  ProfileArea,
  ProfileDataPage,
  ProfileEditPage,
  ProfileOverviewPage,
  ProfilePrivacyPage,
  ProfileSettingsPage,
  SavedGuidesPage,
  type ThemePreference,
} from './pages/ProfilePages';
import {
  AdminAuditPage,
  AdminFarmsPage,
  AdminHealthPage,
  AdminModerationPage,
  AdminOverviewPage,
  AdminReviewPage,
  AdminShell,
} from './pages/AdminPages';

const primaryNavigation: Array<{ to: string; key: string; icon: IconName }> = [
  { to: '/dashboard', key: 'nav.dashboard', icon: 'grid' },
  { to: '/farm', key: 'nav.farm', icon: 'farm' },
  { to: '/records', key: 'nav.records', icon: 'records' },
  { to: '/money', key: 'nav.money', icon: 'wallet' },
  { to: '/knowledge', key: 'nav.knowledge', icon: 'book' },
  { to: '/marketplace', key: 'nav.marketplace', icon: 'market' },
  { to: '/profile', key: 'nav.profile', icon: 'user' },
];

const mobileNavigation = primaryNavigation.filter((item) => item.to !== '/money');

function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const currentLanguage = i18n.resolvedLanguage === 'lg' ? 'lg' : 'en';

  return (
    <label className="language-control">
      <span className="sr-only">{t('language')}</span>
      <select aria-label={t('language')} value={currentLanguage}
        onChange={(event) => changeLanguage(event.target.value as SupportedLanguage)}>
        <option value="en">{t('english')}</option>
        <option value="lg">{t('luganda')}</option>
      </select>
    </label>
  );
}

function NavigationLink({ to, label, icon, compact = false }: { to: string; label: string; icon: IconName; compact?: boolean }) {
  return (
    <NavLink to={to} className={({ isActive }) => `navigation-link ${isActive ? 'is-active' : ''}`} end={to === '/dashboard'}>
      <Icon name={icon} size={19} />
      <span>{label}</span>
      {compact && <span className="sr-only">{label}</span>}
    </NavLink>
  );
}

function AppShell({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const workspace = useWorkspaceData();
  const { snapshot } = workspace;
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const location = useLocation();
  const todayLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage === 'lg' ? 'lg-UG' : 'en-UG', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date());
  const currentLabel = primaryNavigation.find((item) => location.pathname.startsWith(item.to))?.key;

  return (
    <div className="app-shell">
      <aside className="desktop-sidebar">
        <NavLink to="/dashboard" className="brand-lockup" aria-label={t('brand')}>
          <span className="brand-mark">B</span>
          <span className="brand-wordmark">BroilerOS<small>{t('tagline')}</small></span>
        </NavLink>
        <div className="sidebar-farm-label">{t('workspace.farmWorkspace')}</div>
        <nav className="sidebar-navigation" aria-label={t('mainNavigation')}>
          {primaryNavigation.map((item) => (
            <NavigationLink key={item.to} to={item.to} label={t(item.key)} icon={item.icon} />
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-preview">
          <span className="preview-mark"><Icon name="activity" size={16} /></span>
          <div><strong>{t('workspace.previewTitle')}</strong><span>{t('workspace.previewDescription')}</span></div>
        </div>
        <div className="sidebar-footer"><span className="avatar">{snapshot.farmer.name.trim()[0]?.toUpperCase() ?? 'S'}</span><span className="sidebar-user"><strong>{snapshot.farm.name}</strong><small>{t('workspace.sampleAccount')}</small></span></div>
      </aside>

      <div className="workspace-column">
        <header className="topbar">
          <div className="topbar-mobile-brand"><NavLink to="/dashboard" aria-label={t('brand')}><span className="brand-mark">B</span></NavLink><strong>BroilerOS</strong></div>
          <div className="topbar-date"><span>{t('workspace.dateLabel')}</span><strong>{todayLabel}</strong></div>
          <div className="topbar-tools">
            <div className="topbar-farm-picker" aria-label={t('workspace.currentFarm')}>
              <span className="topbar-picker-caption">{t('workspace.currentFarm')}</span>
              <strong className="current-farm-name">{snapshot.farm.name}</strong>
            </div>
            <div className="notification-wrap">
              <button
                className="icon-button notification-button"
                type="button"
                aria-label={t('notifications')}
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((open) => !open)}
              >
                <Icon name="bell" size={19} />
              </button>
              {notificationsOpen && (
                <div className="notification-popover" role="status">
                  <strong>{t('notification.title')}</strong><p>{t('notification.empty')}</p>
                </div>
              )}
            </div>
            <LanguageSwitcher />
          </div>
        </header>

        <main className="workspace-content">
          <div className="mobile-current-page">{currentLabel ? t(currentLabel) : t('nav.dashboard')}</div>
          <div className="preview-banner">
            <span className="preview-banner-icon"><Icon name="activity" size={15} /></span>
            <p><strong>{t('sampleData')}</strong> {t('workspace.previewBanner')}</p>
          </div>
          {workspace.error && <div className="workspace-refresh-error" role="alert">
            <span>{t('workspace.refreshError')}: {workspace.error}</span>
            <button type="button" onClick={() => { void workspace.reload(); }}>{t('retry')}</button>
          </div>}
          {children}
          <footer className="workspace-footer"><span>© {new Date().getFullYear()} BroilerOS</span><span>{t('workspace.footer')}</span></footer>
        </main>
      </div>

      <nav className="mobile-navigation" aria-label={t('mainNavigation')}>
        {mobileNavigation.map((item) => (
          <NavigationLink key={item.to} to={item.to} label={t(item.key)} icon={item.icon} compact />
        ))}
      </nav>
    </div>
  );
}

function todayDateValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function isExpenseCategory(value: string | undefined): value is FarmExpense['category'] {
  return value === 'feed' || value === 'transport' || value === 'labour' || value === 'other';
}

function isPaymentStatus(value: string | undefined): value is 'pending' | 'paid' {
  return value === 'pending' || value === 'paid';
}

function isListingPriceBasis(value: string | undefined): value is ListingPriceBasis {
  return value === 'bird' || value === 'kg-live' || value === 'kg-dressed';
}

type DialogContext = { listingId: string; listingTitle: string } | null;

function AppContent() {
  const { t } = useTranslation();
  const workspace = useWorkspaceState();
  const location = useLocation();
  const isAdminRoute = location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  const [theme, setTheme] = useState<ThemePreference>('light');
  const [dialogMode, setDialogMode] = useState<PreviewFormMode | null>(null);
  const [dialogContext, setDialogContext] = useState<DialogContext>(null);
  const [dialogPending, setDialogPending] = useState(false);
  const [dialogError, setDialogError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (workspace.snapshot) setTheme(workspace.snapshot.preferences.theme);
  }, [workspace.snapshot]);

  useEffect(() => {
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      document.documentElement.dataset.theme = theme === 'system' ? (colorScheme.matches ? 'dark' : 'light') : theme;
    };
    applyTheme();
    if (theme !== 'system') return;
    colorScheme.addEventListener('change', applyTheme);
    return () => colorScheme.removeEventListener('change', applyTheme);
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function submitPreview(mode: PreviewFormMode, values: PreviewFormValues) {
    if (!workspace.snapshot) return;
    setDialogPending(true);
    setDialogError('');
    try {
      const source = workspace.source;
      if (mode === 'record') {
        const typeLabels: Record<string, WorkspaceRecordType> = {
          mortality: 'losses',
          removal: 'removal',
          feed_purchase: 'feedPurchase',
          feed: 'feed',
          weight: 'weight',
          health: 'health',
          water: 'water',
          note: 'note',
        };
        const type = typeLabels[values.type ?? 'note'];
        if (!type) throw new Error(t('form.invalidRecordType'));
        const healthActivities = ['vaccination', 'treatment', 'observation', 'veterinary'];
        if (type === 'health' && (!values.healthActivity || !healthActivities.includes(values.healthActivity))) {
          throw new Error(t('form.invalidHealthActivity'));
        }
        const quantity = values.quantity ? Number(values.quantity) : null;
        const detailParts = [
          type === 'feedPurchase' ? values.feedType?.trim() : null,
          type === 'feedPurchase' ? values.supplier?.trim() : null,
          type === 'feedPurchase' && values.unitPrice ? `${formatUgx(Number(values.unitPrice))} ${t('form.unitPriceSuffix')}` : null,
          type === 'health' && values.healthActivity ? t(`form.${values.healthActivity}`) : null,
          values.notes?.trim(),
        ].filter((part): part is string => Boolean(part));
        await source.createRecord({
          date: values.date || todayDateValue(),
          type,
          detail: detailParts.join(' · ') || t(`record.${type}`),
          quantity,
          unit: values.unit?.trim() || '',
          ...(values.sampleCount ? { sampleCount: Number(values.sampleCount) } : {}),
          ...(type === 'feedPurchase' ? { purchaseAmount: Number(values.totalAmount) } : {}),
        });
      } else if (mode === 'batch') {
        await source.createBatch({
          name: values.name ?? '',
          placedOn: values.date || todayDateValue(),
          placementCount: Number(values.chicks),
          houseId: values.house ?? '',
          targetSale: values.targetSaleDate,
        });
      } else if (mode === 'expense') {
        if (!isExpenseCategory(values.category)) throw new Error(t('form.invalidCategory'));
        await source.createExpense({
          date: values.date || todayDateValue(),
          category: values.category,
          amount: Number(values.amount),
          description: values.description ?? '',
        });
      } else if (mode === 'sale') {
        if (!isPaymentStatus(values.payment)) throw new Error(t('form.invalidPaymentStatus'));
        await source.createSale({
          date: values.date || todayDateValue(),
          quantity: Number(values.quantity),
          unitPrice: Number(values.price),
          totalWeightKg: values.totalWeight ? Number(values.totalWeight) : null,
          weightBasis: values.weightBasis === 'live' || values.weightBasis === 'dressed' ? values.weightBasis : null,
          revenue: Number(values.revenue),
          buyer: values.buyer ?? '',
          payment: values.payment,
        });
      } else if (mode === 'listing') {
        if (!isListingPriceBasis(values.priceBasis)) throw new Error(t('form.invalidPriceBasis'));
        await source.createListing({
          title: values.title ?? '',
          quantity: Number(values.quantity),
          price: Number(values.price),
          priceBasis: values.priceBasis,
          place: values.location ?? '',
          availableOn: values.availability || todayDateValue(),
          averageWeightKg: values.weight ? Number(values.weight) : null,
        });
      } else if (mode === 'enquiry') {
        if (!dialogContext) throw new Error(t('form.listingRequired'));
        await source.createEnquiry({
          listingId: dialogContext.listingId,
          buyerName: values.name ?? '',
          contact: values.contact ?? '',
          message: values.message ?? '',
        });
      }

      const refreshed = await workspace.reload();
      setToast(t(refreshed ? `form.${mode}.previewToast` : 'workspace.actionSavedRefreshFailed'));
      setDialogMode(null);
      setDialogContext(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : t('form.actionFailed');
      setDialogError(message);
    } finally {
      setDialogPending(false);
    }
  }

  function openForm(mode: PreviewFormMode, context: DialogContext = null) {
    setDialogError('');
    setDialogContext(context);
    setDialogMode(mode);
  }

  return (
    <>
      {isAdminRoute ? (
        <AdminDataProvider>
          <Routes>
            <Route path="/admin" element={<AdminShell theme={theme} onThemeChange={setTheme} />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="health" element={<AdminHealthPage notify={setToast} />} />
              <Route path="farms" element={<AdminFarmsPage notify={setToast} />} />
              <Route path="moderation" element={<AdminModerationPage notify={setToast} />} />
              <Route path="review" element={<AdminReviewPage notify={setToast} />} />
              <Route path="audit" element={<AdminAuditPage notify={setToast} />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Routes>
        </AdminDataProvider>
      ) : (
        workspace.snapshot ? (
          <AppShell>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage onOpenForm={openForm} />} />
              <Route path="/farm" element={<FarmPage onOpenForm={openForm} />} />
              <Route path="/records" element={<RecordsPage records={workspace.snapshot.records} onOpenForm={openForm} />} />
              <Route path="/money" element={<MoneyPage onOpenForm={openForm} />} />
              <Route path="/knowledge" element={<KnowledgePage />} />
              <Route path="/marketplace" element={<MarketplacePage onOpenForm={openForm} />} />
              <Route path="/marketplace/inbox" element={<MarketplaceInboxPage />} />
              <Route path="/profile" element={<ProfileArea theme={theme} onThemeChange={setTheme} notify={setToast} />}>
                <Route index element={<ProfileOverviewPage />} />
                <Route path="edit" element={<ProfileEditPage />} />
                <Route path="settings" element={<ProfileSettingsPage />} />
                <Route path="data" element={<ProfileDataPage />} />
                <Route path="privacy" element={<ProfilePrivacyPage />} />
                <Route path="saved" element={<SavedGuidesPage />} />
                <Route path="*" element={<Navigate to="/profile" replace />} />
              </Route>
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </AppShell>
        ) : (
          <main className="workspace-load-state" role="status">
            <Icon name={workspace.error ? 'activity' : 'farm'} size={24} />
            <strong>{workspace.error ? t('workspace.loadError') : t('workspace.loading')}</strong>
            {workspace.error && <p>{workspace.error}</p>}
            {workspace.error && <button className="button button-secondary" type="button" onClick={() => { void workspace.reload(); }}>{t('retry')}</button>}
          </main>
        )
      )}
      {dialogMode && <PreviewDialog
        mode={dialogMode}
        context={dialogContext}
        houses={workspace.snapshot?.farm.houses ?? []}
        isSubmitting={dialogPending}
        error={dialogError}
        onClose={() => { setDialogMode(null); setDialogContext(null); setDialogError(''); }}
        onSubmit={submitPreview}
      />}
      {toast && <div className="toast-message" role="status"><Icon name="check" size={17} /><span>{toast}</span><button type="button" className="toast-close" onClick={() => setToast('')} aria-label={t('close')}><Icon name="close" size={15} /></button></div>}
    </>
  );
}

export default function App() {
  return <WorkspaceDataProvider><AppContent /></WorkspaceDataProvider>;
}
