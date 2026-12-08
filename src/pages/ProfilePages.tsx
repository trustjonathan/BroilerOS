import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Outlet, useNavigate, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { changeLanguage } from '../i18n';
import { Icon, type IconName } from '../components/Icon';
import { useWorkspaceData } from '../data/WorkspaceDataProvider';
import { formatRecordQuantity, formatWorkspaceDate, type WorkspacePreferences } from '../data/workspace';

export type ThemePreference = 'light' | 'dark' | 'system';

type ProfileContext = {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  notify: (message: string) => void;
};

export function ProfileArea({
  theme,
  onThemeChange,
  notify,
}: {
  theme: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
  notify: (message: string) => void;
}) {
  return (
    <Outlet context={{ theme, setTheme: onThemeChange, notify } satisfies ProfileContext} />
  );
}

function useProfileContext() {
  return useOutletContext<ProfileContext>();
}

function ProfileHeader({
  eyebrow,
  title,
  description,
  back = false,
}: {
  eyebrow: string;
  title: string;
  description: string;
  back?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <header className="profile-page-heading">
      <div className="profile-page-title">
        <p>{eyebrow}</p>
        <h1>{title}</h1>
        <span>{description}</span>
      </div>
      <div className="profile-page-actions">
        <span className="sample-tag"><span />{t('sampleData')}</span>
        {back && <Link className="profile-back-button" to="/profile"><Icon name="arrow" size={15} />{t('profile.backToProfile')}</Link>}
      </div>
    </header>
  );
}

function ProfileMetric({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <article className="profile-metric-card">
      <span className="profile-metric-icon"><Icon name={icon} size={19} /></span>
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  );
}

function ProfileLinkCard({ to, icon, title, description }: {
  to: string;
  icon: IconName;
  title: string;
  description: string;
}) {
  return (
    <Link className="profile-link-card" to={to}>
      <span className="profile-link-icon"><Icon name={icon} size={19} /></span>
      <span className="profile-link-copy"><strong>{title}</strong><span>{description}</span></span>
      <Icon name="chevron" size={16} className="profile-link-chevron" />
    </Link>
  );
}

export function ProfileOverviewPage() {
  const { t } = useTranslation();
  const { notify } = useProfileContext();
  const { snapshot } = useWorkspaceData();
  const { farmer, farm, batches, listings, savedGuideIds } = snapshot;
  const initials = farmer.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const activeListings = listings.filter((listing) => listing.ownerFarmId === farm.id && listing.status === 'active').length;

  return (
    <div className="page-stack profile-page">
      <ProfileHeader eyebrow={t('profile.account')} title={t('profile.title')} description={t('profile.overviewDescription')} />
      <section className="profile-summary-card">
        <span className="profile-avatar" aria-hidden="true">{initials || 'S'}</span>
        <div className="profile-summary-copy">
          <strong>{farmer.name}</strong>
          <span>{farm.name} · {farm.district} {t('profile.districtSuffix')}</span>
          <small>{farmer.phone ? t('profile.phoneHidden') : t('profile.phoneNotAdded')}</small>
        </div>
        <Link className="profile-edit-button" to="/profile/edit"><Icon name="settings" size={16} />{t('profile.editProfile')}</Link>
      </section>
      <section className="profile-metric-grid" aria-label={t('profile.accountSummary')}>
        <ProfileMetric icon="farm" value={String(batches.length)} label={t('profile.batches')} />
        <ProfileMetric icon="market" value={String(activeListings)} label={t('profile.activeListings')} />
        <ProfileMetric icon="book" value={String(savedGuideIds.length)} label={t('profile.savedGuides')} />
      </section>
      <section className="profile-link-grid" aria-label={t('profile.profileSections')}>
        <ProfileLinkCard to="/profile/settings" icon="settings" title={t('profile.settings')} description={t('profile.settingsSummary')} />
        <ProfileLinkCard to="/profile/data" icon="records" title={t('profile.dataStorage')} description={t('profile.dataSummary')} />
        <ProfileLinkCard to="/profile/privacy" icon="shield" title={t('profile.privacySafety')} description={t('profile.privacySummary')} />
        <ProfileLinkCard to="/profile/saved" icon="book" title={t('profile.savedGuides')} description={t('profile.savedSummary')} />
        <ProfileLinkCard to="/marketplace?scope=mine" icon="market" title={t('profile.myListings')} description={t('profile.myListingsSummary')} />
      </section>
      <section className="profile-account-card">
        <div>
          <h2>{t('profile.yourAccount')}</h2>
          <span>{t('profile.signedInAs')}</span>
          <strong>{farmer.email}</strong>
        </div>
        <button className="profile-secondary-button" type="button" onClick={() => notify(t('profile.signOutUnavailable'))}>
          <Icon name="logout" size={16} />{t('profile.signOut')}
        </button>
        <p>{t('profile.signOutNote')}</p>
      </section>
    </div>
  );
}

function ProfileSettingRow({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="profile-setting-row">
      <div className="profile-setting-copy"><strong>{title}</strong><span>{description}</span></div>
      <div className="profile-setting-control">{children}</div>
    </div>
  );
}

function ChoiceGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="profile-choice-group" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          aria-pressed={value === option.value}
          className={value === option.value ? 'is-selected' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ProfileSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <button
      type="button"
      className={`profile-switch ${checked ? 'is-on' : ''}`}
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

export function ProfileSettingsPage() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme, notify } = useProfileContext();
  const { snapshot, source, reload } = useWorkspaceData();
  const preferences = snapshot.preferences;
  const currentLanguage = i18n.resolvedLanguage === 'lg' ? 'lg' : 'en';

  async function savePreferences(patch: Partial<WorkspacePreferences>): Promise<boolean> {
    try {
      await source.updatePreferences(patch);
      if (!await reload()) throw new Error(t('workspace.actionSavedRefreshFailed'));
      return true;
    } catch (error) {
      notify(`${t('profile.preferenceSaveFailed')}: ${error instanceof Error ? error.message : t('profile.preferenceSaveFailed')}`);
      return false;
    }
  }

  return (
    <div className="page-stack profile-page">
      <ProfileHeader eyebrow={t('profile.settingsBreadcrumb')} title={t('profile.settings')} description={t('profile.settingsDescription')} back />
      <section className="profile-section">
        <h2>{t('profile.appearance')}</h2>
        <div className="profile-settings-card">
          <ProfileSettingRow title={t('profile.theme')} description={t('profile.themeDescription')}>
            <ChoiceGroup label={t('profile.theme')} value={theme} options={[
              { value: 'light', label: t('profile.light') },
              { value: 'dark', label: t('profile.dark') },
              { value: 'system', label: t('profile.system') },
            ]} onChange={(value) => {
              if (value === 'light' || value === 'dark' || value === 'system') {
                void savePreferences({ theme: value }).then((saved) => {
                  if (saved) setTheme(value);
                });
              }
            }} />
          </ProfileSettingRow>
        </div>
      </section>
      <section className="profile-section">
        <h2>{t('profile.language')}</h2>
        <div className="profile-settings-card">
          <ProfileSettingRow title={t('profile.appLanguage')} description={t('profile.languageDescription')}>
            <ChoiceGroup label={t('profile.appLanguage')} value={currentLanguage} options={[
              { value: 'en', label: t('english') },
              { value: 'lg', label: t('luganda') },
            ]} onChange={(value) => {
              if (value === 'en' || value === 'lg') changeLanguage(value);
            }} />
          </ProfileSettingRow>
        </div>
      </section>
      <section className="profile-section">
        <h2>{t('profile.units')}</h2>
        <div className="profile-settings-card">
          <ProfileSettingRow title={t('profile.weight')} description={t('profile.weightDescription')}>
            <ChoiceGroup label={t('profile.weight')} value={preferences.weightUnit} options={[
              { value: 'kg', label: 'kg' },
              { value: 'g', label: 'g' },
            ]} onChange={(value) => {
              if (value === 'kg' || value === 'g') void savePreferences({ weightUnit: value });
            }} />
          </ProfileSettingRow>
          <ProfileSettingRow title={t('profile.money')} description={t('profile.moneyDescription')}>
            <span className="profile-static-value">UGX</span>
          </ProfileSettingRow>
        </div>
      </section>
      <section className="profile-section">
        <h2>{t('profile.reminders')}</h2>
        <div className="profile-settings-card">
          <ProfileSettingRow title={t('profile.dailyReminder')} description={t('profile.dailyReminderDescription')}>
            <ProfileSwitch label={t('profile.dailyReminder')} checked={preferences.dailyReminder} onChange={(enabled) => { void savePreferences({ dailyReminder: enabled }); }} />
          </ProfileSettingRow>
          <ProfileSettingRow title={t('profile.reminderTime')} description={t('profile.reminderTimeDescription')}>
            <input className="profile-time-input" type="time" value={preferences.reminderTime} onChange={(event) => { void savePreferences({ reminderTime: event.target.value }); }} />
          </ProfileSettingRow>
          <ProfileSettingRow title={t('profile.enquiryReplies')} description={t('profile.enquiryRepliesDescription')}>
            <ProfileSwitch label={t('profile.enquiryReplies')} checked={preferences.enquiryReplies} onChange={(enabled) => { void savePreferences({ enquiryReplies: enabled }); }} />
          </ProfileSettingRow>
        </div>
        <p className="profile-preview-note">{t('profile.preferencesPreviewNote')}</p>
      </section>
    </div>
  );
}

export function ProfileEditPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { notify } = useProfileContext();
  const { snapshot, source, reload } = useWorkspaceData();
  const profile = snapshot.farmer;
  const [draft, setDraft] = useState(profile);
  const [saveError, setSaveError] = useState('');
  const districts = ['Wakiso', 'Mbarara', 'Kabale', 'Kampala', 'Entebbe'];

  useEffect(() => setDraft(profile), [profile]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError('');
    try {
      await source.updateProfile(draft);
      if (!await reload()) throw new Error(t('workspace.actionSavedRefreshFailed'));
      notify(t('profile.profileSaved'));
      navigate('/profile');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('profile.profileSaveFailed'));
    }
  }

  return (
    <div className="page-stack profile-page">
      <ProfileHeader eyebrow={t('profile.editBreadcrumb')} title={t('profile.editProfile')} description={t('profile.editDescription')} back />
      <div className="profile-edit-layout">
        <form className="profile-edit-form profile-panel" onSubmit={submit}>
          <label className="profile-form-field">
            <span>{t('profile.fullName')} <strong>{t('profile.required')}</strong></span>
            <input required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          </label>
          <label className="profile-form-field">
            <span>{t('profile.farmName')} <strong>{t('profile.required')}</strong></span>
            <input required value={draft.farmName} onChange={(event) => setDraft({ ...draft, farmName: event.target.value })} />
          </label>
          <label className="profile-form-field">
            <span>{t('profile.district')} <strong>{t('profile.required')}</strong></span>
            <select required value={draft.district} onChange={(event) => setDraft({ ...draft, district: event.target.value })}>
              {districts.map((district) => <option value={district} key={district}>{district}</option>)}
            </select>
          </label>
          <label className="profile-form-field">
            <span>{t('profile.phoneNumber')} <small>{t('optional')}</small></span>
            <input type="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
            <small>{t('profile.phoneEditNote')}</small>
          </label>
          <label className="profile-form-field">
            <span>{t('profile.aboutFarm')} <small>{t('optional')}</small></span>
            <textarea rows={4} value={draft.about} onChange={(event) => setDraft({ ...draft, about: event.target.value })} />
            <small>{t('profile.aboutEditNote')}</small>
          </label>
          <div className="profile-form-actions">
            <button className="button button-primary" type="submit">{t('profile.saveChanges')}</button>
            <Link className="button button-secondary" to="/profile">{t('cancel')}</Link>
          </div>
        </form>
        <aside className="profile-buyer-preview profile-panel">
          <h2>{t('profile.buyerPreview')}</h2>
          <span className="profile-avatar">{(draft.farmName.trim()[0] || 'H').toUpperCase()}</span>
          <strong>{draft.farmName || t('profile.farmName')}</strong>
          <span>{draft.district} {t('profile.districtSuffix')}</span>
          <p>{draft.about || t('profile.aboutPlaceholder')}</p>
        </aside>
        {saveError && <p className="dialog-error" role="alert">{t('profile.profileSaveFailed')}: {saveError}</p>}
      </div>
    </div>
  );
}

function DataMetric({ label, detail, value, icon }: { label: string; detail: string; value: string; icon: IconName }) {
  return (
    <article className="profile-data-metric">
      <span className="profile-link-icon"><Icon name={icon} size={18} /></span>
      <div><strong>{label}</strong><span>{detail}</span></div>
      <b>{value}</b>
    </article>
  );
}

function ActionRow({ icon, title, description, action }: { icon: IconName; title: string; description: string; action: ReactNode }) {
  return (
    <div className="profile-action-row">
      <span className="profile-link-icon"><Icon name={icon} size={18} /></span>
      <div className="profile-action-copy"><strong>{title}</strong><span>{description}</span></div>
      {action}
    </div>
  );
}

export function ProfileDataPage() {
  const { t, i18n } = useTranslation();
  const { notify } = useProfileContext();
  const { snapshot, source, reload } = useWorkspaceData();
  const [deleteNoticeOpen, setDeleteNoticeOpen] = useState(false);
  const [retryingRecordId, setRetryingRecordId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const savedGuides = snapshot.guides.filter((guide) => snapshot.savedGuideIds.includes(guide.id));
  const unsyncedRecords = snapshot.records.filter((record) => record.status === 'local');

  function downloadCsv() {
    const rows = [
      [t('date'), t('type'), t('details'), t('entry'), t('profile.syncStatus')],
      ...snapshot.records.map((record) => [
        formatWorkspaceDate(record.date, i18n.resolvedLanguage),
        t(`record.${record.type}`),
        record.detail,
        formatRecordQuantity(record, snapshot.preferences.weightUnit),
        t(record.status === 'local' ? 'records.localDraft' : record.status === 'sample' ? 'sampleData' : 'status.recorded'),
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'broileros-records.csv';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    notify(t('profile.downloadStarted'));
  }

  async function removeSavedGuides() {
    setActionError('');
    try {
      await source.removeAllSavedGuides();
      if (!await reload()) throw new Error(t('workspace.actionSavedRefreshFailed'));
      notify(t('profile.guidesRemoved'));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('profile.actionFailed'));
    }
  }

  async function retryRecord(recordId: string) {
    setActionError('');
    setRetryingRecordId(recordId);
    try {
      await source.retryRecord(recordId);
      if (!await reload()) throw new Error(t('workspace.actionSavedRefreshFailed'));
      notify(t('profile.recordSynced'));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('profile.retryFailed'));
    } finally {
      setRetryingRecordId(null);
    }
  }

  return (
    <div className="page-stack profile-page">
      <ProfileHeader eyebrow={t('profile.dataBreadcrumb')} title={t('profile.dataStorage')} description={t('profile.dataDescription')} back />
      <section className="profile-section">
        <h2>{t('profile.currentDataPreview')}</h2>
        <div className="profile-data-grid">
          <DataMetric icon="records" label={t('profile.batchRecords')} detail={t('profile.batchRecordsDescription')} value={String(snapshot.records.length)} />
          <DataMetric icon="market" label={t('profile.photos')} detail={t('profile.photosDescription')} value={String(snapshot.photoCount)} />
          <DataMetric icon="book" label={t('profile.savedGuides')} detail={t('profile.readOffline')} value={String(savedGuides.length)} />
          <DataMetric icon="database" label={t('profile.storageUsed')} detail={t('profile.storageNotMeasured')} value={t('profile.notMeasured')} />
        </div>
      </section>
      <section className="profile-section">
        <h2>{t('profile.needsAttention')}</h2>
        {unsyncedRecords.length ? <div className="profile-attention-card">
          <span className="profile-attention-badge"><Icon name="activity" size={15} />{t('profile.needsAttention')}</span>
          {unsyncedRecords.map((record) => (
            <div className="profile-unsynced-record" key={record.id}>
              <strong>{t('profile.unsyncedRecord')}</strong>
              <p>{t('profile.unsyncedRecordDetail', { type: t(`record.${record.type}`), date: formatWorkspaceDate(record.date, i18n.resolvedLanguage) })}</p>
              <div className="profile-action-buttons">
                <button className="profile-secondary-button" type="button" disabled={source.mode === 'demo' || retryingRecordId === record.id} onClick={() => { void retryRecord(record.id); }}>{retryingRecordId === record.id ? t('saving') : t('profile.tryAgain')}</button>
                <Link className="profile-secondary-button" to={`/records?batch=${encodeURIComponent(record.batchId ?? '')}`}>{t('profile.reviewRecord')}</Link>
              </div>
              {source.mode === 'demo' && <p className="profile-preview-note">{t('profile.retryUnavailable')}</p>}
            </div>
          ))}
        </div> : <div className="profile-empty-notice"><Icon name="check" size={18} /><p>{t('profile.allSynced')}</p></div>}
      </section>
      <section className="profile-section">
        <h2>{t('profile.yourData')}</h2>
        <div className="profile-settings-card">
          <ActionRow icon="download" title={t('profile.downloadRecords')} description={t('profile.downloadDescription')} action={
            <button className="profile-secondary-button" type="button" onClick={downloadCsv}>{t('profile.download')}</button>
          } />
          <ActionRow icon="book" title={t('profile.removeSavedGuides')} description={t('profile.removeGuidesDescription')} action={
            <button className="profile-secondary-button" type="button" disabled={savedGuides.length === 0} onClick={removeSavedGuides}>{t('profile.remove')}</button>
          } />
        </div>
        {actionError && <p className="dialog-error" role="alert">{t('profile.actionFailed')}: {actionError}</p>}
      </section>
      <section className="profile-delete-card">
        <div><h2>{t('profile.deleteAccount')}</h2><p>{t('profile.deleteAccountDescription')}</p></div>
        <button className="profile-danger-button" type="button" onClick={() => setDeleteNoticeOpen(true)}>{t('profile.deleteAccount')}</button>
      </section>
      {deleteNoticeOpen && (
        <div className="profile-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteNoticeOpen(false); }}>
          <section className="profile-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-delete-title">
            <span className="profile-confirm-icon"><Icon name="shield" size={22} /></span>
            <h2 id="profile-delete-title">{t('profile.deleteAccount')}</h2>
            <p>{t('profile.deleteUnavailable')}</p>
            <button className="button button-primary" type="button" onClick={() => setDeleteNoticeOpen(false)}>{t('close')}</button>
          </section>
        </div>
      )}
    </div>
  );
}

export function ProfilePrivacyPage() {
  const { t, i18n } = useTranslation();
  const { notify } = useProfileContext();
  const { snapshot, source, reload } = useWorkspaceData();
  const [actionError, setActionError] = useState('');

  async function updatePhoneSharing(phoneSharing: WorkspacePreferences['phoneSharing']) {
    setActionError('');
    try {
      await source.updatePreferences({ phoneSharing });
      if (!await reload()) throw new Error(t('workspace.actionSavedRefreshFailed'));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('profile.preferenceSaveFailed'));
    }
  }

  async function unblock(personId: string, name: string) {
    setActionError('');
    try {
      await source.unblockPerson(personId);
      if (!await reload()) throw new Error(t('workspace.actionSavedRefreshFailed'));
      notify(t('profile.personUnblocked', { name }));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('profile.actionFailed'));
    }
  }

  return (
    <div className="page-stack profile-page">
      <ProfileHeader eyebrow={t('profile.privacyBreadcrumb')} title={t('profile.privacySafety')} description={t('profile.privacyDescription')} back />
      <section className="profile-section">
        <h2>{t('profile.phoneNumber')}</h2>
        <div className="profile-settings-card">
          {(['ask', 'never'] as const).map((policy) => (
            <button
              type="button"
              key={policy}
              className={`profile-policy-option ${snapshot.preferences.phoneSharing === policy ? 'is-selected' : ''}`}
              aria-pressed={snapshot.preferences.phoneSharing === policy}
              onClick={() => { void updatePhoneSharing(policy); }}
            >
              <span className="profile-radio-dot" aria-hidden="true" />
              <span><strong>{t(`profile.phonePolicy.${policy}.title`)}</strong><small>{t(`profile.phonePolicy.${policy}.description`)}</small></span>
            </button>
          ))}
        </div>
      </section>
      <section className="profile-section">
        <h2>{t('profile.blockedPeople')}</h2>
        <div className="profile-settings-card">
          {snapshot.blockedPeople.length ? snapshot.blockedPeople.map((person) => (
            <div className="profile-blocked-person" key={person.id}>
              <span className="profile-person-avatar">{person.displayName[0]}</span>
              <span><strong>{person.displayName}</strong><small>{formatWorkspaceDate(person.blockedAt, i18n.resolvedLanguage)}</small></span>
              <button className="profile-secondary-button" type="button" onClick={() => { void unblock(person.id, person.displayName); }}>
                {t('profile.unblock')}
              </button>
            </div>
          )) : <p className="profile-inline-empty">{t('profile.noBlockedPeople')}</p>}
        </div>
      </section>
      {actionError && <p className="dialog-error" role="alert">{t('profile.actionFailed')}: {actionError}</p>}
      <section className="profile-section">
        <h2>{t('profile.reports')}</h2>
        <div className="profile-empty-notice"><Icon name="shield" size={18} /><p>{t('profile.noReports')}</p></div>
      </section>
      <section className="profile-section">
        <h2>{t('profile.termsPrivacy')}</h2>
        <div className="profile-link-grid profile-policy-grid">
          <button className="profile-link-card profile-policy-link" type="button" onClick={() => notify(t('profile.policyUnavailable'))}>
            <span className="profile-link-copy"><strong>{t('profile.termsOfUse')}</strong><span>{t('profile.termsDescription')}</span></span><Icon name="arrow" size={15} />
          </button>
          <button className="profile-link-card profile-policy-link" type="button" onClick={() => notify(t('profile.policyUnavailable'))}>
            <span className="profile-link-copy"><strong>{t('profile.privacyPolicy')}</strong><span>{t('profile.privacyPolicyDescription')}</span></span><Icon name="arrow" size={15} />
          </button>
        </div>
      </section>
    </div>
  );
}

export function SavedGuidesPage() {
  const { t, i18n } = useTranslation();
  const { notify } = useProfileContext();
  const { snapshot, source, reload } = useWorkspaceData();
  const [actionError, setActionError] = useState('');
  const savedGuides = snapshot.guides.filter((guide) => snapshot.savedGuideIds.includes(guide.id));

  async function removeGuide(guideId: string, title: string) {
    setActionError('');
    try {
      await source.removeSavedGuide(guideId);
      if (!await reload()) throw new Error(t('workspace.actionSavedRefreshFailed'));
      notify(t('profile.guideRemoved', { title }));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('profile.actionFailed'));
    }
  }

  return (
    <div className="page-stack profile-page">
      <ProfileHeader eyebrow={t('profile.savedBreadcrumb')} title={t('profile.savedGuides')} description={t('profile.savedGuidesDescription')} back />
      {savedGuides.length ? (
        <div className="profile-saved-guide-list">
          {savedGuides.map((guide) => (
            <article className="profile-saved-guide-card" key={guide.id}>
              <Link to={`/knowledge?guide=${encodeURIComponent(guide.id)}`} className="profile-saved-guide-copy">
                <strong>{guide.title}</strong>
                <span>{guide.description}</span>
                <small><Icon name="check" size={14} />{t('profile.savedPreviewBadge')}</small>
                <small>{t('knowledge.reviewDetails', { source: guide.source, date: formatWorkspaceDate(guide.reviewedAt, i18n.resolvedLanguage) })}</small>
              </Link>
              <button
                type="button"
                className="profile-remove-guide"
                aria-label={t('profile.removeGuide', { title: guide.title })}
                onClick={() => { void removeGuide(guide.id, guide.title); }}
              >
                <Icon name="close" size={17} />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <section className="profile-empty-notice"><Icon name="book" size={18} /><p>{t('profile.noSavedGuides')}</p></section>
      )}
      {actionError && <p className="dialog-error" role="alert">{t('profile.actionFailed')}: {actionError}</p>}
      <p className="profile-find-guides">{t('profile.findMoreIn')} <Link to="/knowledge">{t('nav.knowledge')}</Link>.</p>
    </div>
  );
}
