import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Combobox } from '../components/Combobox';
import { Icon, type IconName } from '../components/Icon';
import { useWorkspaceData } from '../data/WorkspaceDataProvider';
import { formatRecordQuantity, formatUgx, formatWorkspaceDate, getBatchAge, type FarmRecord } from '../data/workspace';
import type { PreviewFormMode } from '../components/PreviewDialog';

function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

function MetricCard({ icon, label, value, note, tone = 'blue' }: {
  icon: IconName;
  label: string;
  value: string;
  note: string;
  tone?: 'blue' | 'green' | 'amber' | 'neutral';
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className={`metric-icon tone-${tone}`}><Icon name={icon} size={18} /></span>
        <span className="metric-label">{label}</span>
      </div>
      <strong className="metric-value">{value}</strong>
      <span className="metric-note">{note}</span>
    </article>
  );
}

function CardHeader({ title, action }: { title: string; action?: ReactNode }) {
  return <div className="card-header"><h2>{title}</h2>{action}</div>;
}

function SmallStat({ label, value }: { label: string; value: string }) {
  return <div className="small-stat"><span>{label}</span><strong>{value}</strong></div>;
}

export function DashboardPage({ onOpenForm }: { onOpenForm: (mode: PreviewFormMode) => void }) {
  const { t, i18n } = useTranslation();
  const { snapshot } = useWorkspaceData();
  const { farm, batches, records, preferences } = snapshot;
  const batch = batches.find((item) => item.status === 'active');
  const age = batch ? getBatchAge(batch.placedOn) : 0;
  const latestWeightRecord = batch
    ? snapshot.records.find((record) => record.type === 'weight' && record.batchId === batch.id)
    : undefined;
  const daysToSale = batch
    ? Math.max(0, Math.ceil((new Date(`${batch.targetSale}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000))
    : 0;
  const recentRecords = [...records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const displayWeight = (kilograms: number) => preferences.weightUnit === 'g'
    ? `${new Intl.NumberFormat().format(Math.round(kilograms * 1000))} g`
    : `${kilograms.toFixed(2)} kg`;

  return (
    <div className="page-stack">
      <PageHeading
        title={t('dash.title')}
        description={t('dash.description')}
        action={
          <button className="button button-primary" type="button" onClick={() => onOpenForm('record')}>
            <Icon name="plus" size={17} />{t('recordToday')}
          </button>
        }
      />
      {batch ? <section className="active-batch-card" aria-label={t('dash.activeBatch')}>
        <div className="batch-card-top">
          <div className="batch-icon"><Icon name="leaf" size={20} /></div>
          <div className="batch-heading">
            <span className="batch-overline">{farm.name} <span aria-hidden="true">·</span> {farm.houses.find((house) => house.id === batch.houseId)?.name}</span>
            <h2>{batch.name}</h2>
          </div>
          <span className="status-pill status-green">{t('status.active')}</span>
          <Link className="text-link batch-open-link" to="/farm">{t('openBatch')} <Icon name="arrow" size={15} /></Link>
        </div>
        <div className="batch-progress-row">
          <div>
            <strong>{t('dash.dayCount', { age: Math.min(age, batch.cycleDays), days: batch.cycleDays })}</strong>
            <span>{t('dash.daysToSale', { count: daysToSale })}</span>
          </div>
          <div className="batch-progress" role="progressbar" aria-label={t('dash.batchProgress')} aria-valuemin={0} aria-valuemax={batch.cycleDays} aria-valuenow={Math.min(age, batch.cycleDays)}>
            <span style={{ width: `${Math.min((age / batch.cycleDays) * 100, 100)}%` }} />
          </div>
          <span className="batch-progress-caption">{Math.min(age, batch.cycleDays)} / {batch.cycleDays} {t('days')}</span>
        </div>
      </section> : (
        <section className="surface-card workspace-empty-state">
          <strong>{t('dash.noActiveBatch')}</strong>
          <p>{t('dash.noActiveBatchDescription')}</p>
          <button className="button button-primary" type="button" onClick={() => onOpenForm('batch')}>{t('farm.newBatch')}</button>
        </section>
      )}

      <section className="metric-grid" aria-label={t('dash.flockSummary')}>
        <MetricCard icon="farm" label={t('metrics.birdsAlive')} value={batch ? new Intl.NumberFormat().format(batch.birdsAlive) : '—'} note={batch ? t('metrics.birdsPlaced', { count: batch.placementCount }) : t('dash.noActiveBatch')} tone="green" />
        <MetricCard icon="activity" label={t('metrics.losses')} value={batch ? `${((batch.losses / batch.placementCount) * 100).toFixed(1)}%` : '—'} note={batch ? t('metrics.lossCount', { count: batch.losses }) : t('dash.noActiveBatch')} tone="amber" />
        <MetricCard icon="leaf" label={t('metrics.feedUsed')} value={batch ? `${batch.feedUsedKg} kg` : '—'} note={batch ? t('metrics.feedToDate') : t('dash.noActiveBatch')} tone="blue" />
        <MetricCard icon="records" label={t('metrics.averageWeight')} value={batch && batch.averageWeightKg > 0 ? displayWeight(batch.averageWeightKg) : '—'} note={latestWeightRecord?.sampleCount ? t('metrics.sampleCount', { count: latestWeightRecord.sampleCount }) : t('metrics.noWeight')} tone="neutral" />
      </section>

      {batch && <div className="dashboard-grid">
        <section className="surface-card progress-card">
          <CardHeader title={t('dash.batchProgress')} action={<span className="muted-caption">{t('dash.samplePeriod')}</span>} />
          <div className="timeline-summary">
            <div className="timeline-number">{Math.min(age, batch.cycleDays)}<span> / {batch.cycleDays}</span></div>
            <p>{t('dash.dayDescription')}</p>
          </div>
          <div className="timeline-track" aria-hidden="true">
            <span className="timeline-fill" style={{ width: `${Math.min((age / batch.cycleDays) * 100, 100)}%` }} />
            <span className="timeline-marker" style={{ left: `${Math.min((age / batch.cycleDays) * 100, 100)}%` }} />
          </div>
          <div className="timeline-labels"><span>{t('dayOne')}</span><span>{t('targetSale')}</span></div>
          <div className="timeline-details">
            <SmallStat label={t('placed')} value={formatWorkspaceDate(batch.placedOn, i18n.resolvedLanguage)} />
            <SmallStat label={t('targetSaleDate')} value={formatWorkspaceDate(batch.targetSale, i18n.resolvedLanguage)} />
            <SmallStat label={t('house')} value={farm.houses.find((house) => house.id === batch.houseId)?.name ?? t('unknown')} />
          </div>
        </section>

        <section className="surface-card tasks-card">
          <CardHeader title={t('dash.nextUp')} action={<span className="task-count">{t('tasks.count', { count: snapshot.tasks.length })}</span>} />
          {snapshot.tasks.map((task) => {
            const daysAway = Math.round((new Date(`${task.dueOn}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
            const relativeDate = new Intl.RelativeTimeFormat(i18n.resolvedLanguage === 'lg' ? 'lg-UG' : 'en-UG', { numeric: 'auto' }).format(daysAway, 'day');
            return (
              <div className="task-row" key={task.id}>
                <span className={`task-icon ${task.kind === 'weigh' ? 'task-blue' : task.kind === 'feed' ? 'task-amber' : 'task-neutral'}`}><Icon name={task.kind === 'feed' ? 'leaf' : task.kind === 'review' ? 'calendar' : 'activity'} size={17} /></span>
                <span className="task-copy"><strong>{t(`tasks.${task.kind}`)}</strong><small>{relativeDate}</small></span>
                <Icon name="chevron" size={16} className="task-chevron" />
              </div>
            );
          })}
          {snapshot.tasks.length === 0 && <p className="muted-caption">{t('tasks.none')}</p>}
        </section>
      </div>}

      <section className="surface-card recent-card">
        <CardHeader title={t('dash.recentActivity')} action={<Link className="text-link" to="/records">{t('viewRecords')} <Icon name="arrow" size={14} /></Link>} />
        <div className="activity-list">
          {recentRecords.map((record) => (
            <div className="activity-row" key={record.id}>
              <span className={`activity-dot ${record.type === 'losses' || record.type === 'removal' ? 'dot-amber' : record.type === 'weight' ? 'dot-green' : 'dot-blue'}`} />
              <span><strong>{t(`record.${record.type}`)}</strong><small>{record.detail}</small></span>
              <b>{formatRecordQuantity(record, preferences.weightUnit)}</b>
              <time>{formatWorkspaceDate(record.date, i18n.resolvedLanguage)}</time>
            </div>
          ))}
          {recentRecords.length === 0 && <p className="muted-caption">{t('records.noResults')}</p>}
        </div>
      </section>

      <div className="dashboard-shortcuts">
        <Link className="shortcut-card" to="/farm"><span className="shortcut-icon"><Icon name="farm" /></span><span><strong>{t('nav.farm')}</strong><small>{t('shortcut.farm')}</small></span><Icon name="arrow" size={16} /></Link>
        <Link className="shortcut-card" to="/money"><span className="shortcut-icon shortcut-money"><Icon name="wallet" /></span><span><strong>{t('nav.money')}</strong><small>{t('shortcut.money')}</small></span><Icon name="arrow" size={16} /></Link>
      </div>
    </div>
  );
}

export function FarmPage({ onOpenForm }: { onOpenForm: (mode: PreviewFormMode) => void }) {
  const { t, i18n } = useTranslation();
  const { snapshot } = useWorkspaceData();
  const { farm, batches } = snapshot;

  return (
    <div className="page-stack">
      <PageHeading
        title={t('farm.title')}
        description={t('farm.description', { location: `${farm.district}, ${farm.region}` })}
        action={<button className="button button-primary" type="button" onClick={() => onOpenForm('batch')}><Icon name="plus" size={17} />{t('farm.newBatch')}</button>}
      />
      <div className="farm-summary-card surface-card">
        <div className="farm-summary-main">
          <div className="farm-emblem"><Icon name="farm" size={23} /></div>
          <div><h2>{farm.name}</h2><p>{farm.district}, {farm.region}</p></div>
        </div>
        <div className="farm-summary-stats">
          <SmallStat label={t('farm.houses')} value={String(farm.houses.length)} />
          <SmallStat label={t('farm.activeBatches')} value={String(batches.filter((batch) => batch.status === 'active').length)} />
          <SmallStat label={t('farm.birdsInBatch')} value={new Intl.NumberFormat().format(batches.filter((batch) => batch.status === 'active').reduce((total, batch) => total + batch.birdsAlive, 0))} />
        </div>
      </div>

      <div className="section-title-row">
        <div><h2>{t('farm.housesTitle')}</h2><p>{t('farm.housesDescription')}</p></div>
        <Link className="text-link" to="/money">{t('nav.money')} <Icon name="arrow" size={14} /></Link>
      </div>
      <div className="house-grid">
        {farm.houses.map((house) => {
          const batch = batches.find((item) => item.id === house.batchId);
          const age = batch ? getBatchAge(batch.placedOn) : 0;
          return (
            <article className={`house-card surface-card ${batch ? '' : 'house-empty'}`} key={house.id}>
              <div className="house-card-header"><span className={`house-icon ${batch ? '' : 'house-icon-muted'}`}><Icon name="farm" size={19} /></span><span className={`status-pill ${batch ? 'status-green' : 'status-neutral'}`}>{batch ? t('status.inUse') : t('status.ready')}</span></div>
              <h3>{house.name}</h3>
              <p>{t('farm.capacity', { count: house.capacity })}</p>
              {batch ? (
                <div className="house-flock">
                  <div><strong>{batch.name}</strong><span>{t('farm.activeBatchLabel', { age })}</span></div>
                  <b>{new Intl.NumberFormat().format(batch.birdsAlive)} <small>{t('birds')}</small></b>
                </div>
              ) : <div className="house-empty-state"><span>{t('farm.emptyHouse')}</span><strong>{t('farm.noBatch')}</strong></div>}
              {batch ? <Link className="house-link" to={`/records?batch=${encodeURIComponent(batch.id)}`}>{t('farm.viewRecords')} <Icon name="arrow" size={14} /></Link> : <button className="house-link button-link" type="button" onClick={() => onOpenForm('batch')}>{t('farm.startBatch')} <Icon name="arrow" size={14} /></button>}
            </article>
          );
        })}
      </div>

      <div className="section-title-row">
        <div><h2>{t('farm.batchesTitle')}</h2><p>{t('farm.batchesDescription')}</p></div>
        <Link className="text-link" to="/records">{t('viewRecords')} <Icon name="arrow" size={14} /></Link>
      </div>
      <section className="batch-list-card surface-card">
        {batches.map((batch) => {
          const age = getBatchAge(batch.placedOn);
          const house = farm.houses.find((item) => item.id === batch.houseId);
          return <div className="batch-list-row" key={batch.id}>
            <span className="batch-list-symbol"><Icon name="leaf" size={18} /></span>
            <span className="batch-list-copy"><strong>{batch.name}</strong><small>{house?.name ?? t('unknown')} · {formatWorkspaceDate(batch.placedOn, i18n.resolvedLanguage)}</small></span>
            <span className={`status-pill ${batch.status === 'active' ? 'status-green' : 'status-neutral'}`}>{t(`status.${batch.status}`)}</span>
            <span className="batch-list-age">{t('dash.dayCount', { age: Math.min(age, batch.cycleDays), days: batch.cycleDays })}</span>
            <Link className="text-link" to={`/records?batch=${encodeURIComponent(batch.id)}`} aria-label={t('farm.openBatch', { batch: batch.name })}><Icon name="arrow" size={16} /></Link>
          </div>;
        })}
        {batches.length === 0 && <p className="muted-caption">{t('farm.noBatches')}</p>}
      </section>
    </div>
  );
}

export function RecordsPage({ records, onOpenForm }: { records: FarmRecord[]; onOpenForm: (mode: PreviewFormMode) => void }) {
  const { t, i18n } = useTranslation();
  const { snapshot } = useWorkspaceData();
  const [searchParams, setSearchParams] = useSearchParams();
  const routeFilter = searchParams.get('type') || 'all';
  const routeBatch = searchParams.get('batch');
  const [filter, setFilter] = useState(routeFilter);
  const [search, setSearch] = useState('');
  useEffect(() => setFilter(routeFilter), [routeFilter]);
  const filters = ['all', 'losses', 'removal', 'feed', 'feedPurchase', 'weight', 'health', 'water', 'note'];
  const visibleRecords = useMemo(() => records.filter((record) => {
    const matchesType = filter === 'all' || record.type === filter || (filter === 'feed' && record.type === 'feedPurchase');
    const matchesBatch = !routeBatch || record.batchId === routeBatch;
    const matchesText = `${t(`record.${record.type}`)} ${record.detail} ${formatRecordQuantity(record, snapshot.preferences.weightUnit)}`
      .toLocaleLowerCase().includes(search.toLocaleLowerCase());
    return matchesType && matchesBatch && matchesText;
  }), [filter, records, routeBatch, search, snapshot.preferences.weightUnit, t]);
  const activeBatch = snapshot.batches.find((batch) => batch.id === routeBatch) ??
    snapshot.batches.find((batch) => batch.status === 'active');

  return (
    <div className="page-stack">
      <PageHeading
        title={t('records.title')}
        description={activeBatch
          ? t('records.description', { batch: activeBatch.name, day: getBatchAge(activeBatch.placedOn) })
          : t('records.noActiveBatchDescription')}
        action={<button className="button button-primary" type="button" onClick={() => onOpenForm('record')}><Icon name="plus" size={17} />{t('recordToday')}</button>}
      />
      <nav className="subnav-tabs" aria-label={t('records.categories')}>
        <Link to="/farm" className="subnav-tab">{t('farm.overview')}</Link>
        {(['all', 'feed', 'weight', 'health'] as const).map((value) => (
          <Link
            key={value}
            to={value === 'all' ? (routeBatch ? `/records?batch=${encodeURIComponent(routeBatch)}` : '/records') : `/records?${routeBatch ? `batch=${encodeURIComponent(routeBatch)}&` : ''}type=${value}`}
            aria-current={filter === value ? 'page' : undefined}
            className={`subnav-tab ${filter === value ? 'is-selected' : ''}`}
          >
            {value === 'all' ? t('records.title') : t(`record.${value}`)}
          </Link>
        ))}
        <Link to="/money" className="subnav-tab">{t('nav.money')}</Link>
      </nav>
      <section className="surface-card records-card">
        <div className="records-toolbar">
          <div className="filter-pills" role="group" aria-label={t('records.filterByType')}>
            {filters.map((value) => (
              <button key={value} type="button" className={`filter-pill ${filter === value ? 'is-selected' : ''}`} onClick={() => {
                setFilter(value);
                const nextParams = new URLSearchParams();
                if (routeBatch) nextParams.set('batch', routeBatch);
                if (value !== 'all') nextParams.set('type', value);
                setSearchParams(nextParams, { replace: true });
              }}>{value === 'all' ? t('records.all') : t(`record.${value}`)}</button>
            ))}
          </div>
          <label className="table-search">
            <Icon name="search" size={16} />
            <span className="sr-only">{t('records.search')}</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('records.search')} />
          </label>
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>{t('date')}</th><th>{t('type')}</th><th>{t('details')}</th><th>{t('entry')}</th><th>{t('status.label')}</th></tr></thead>
            <tbody>
              {visibleRecords.map((record) => (
                <tr key={record.id}>
                  <td>{formatWorkspaceDate(record.date, i18n.resolvedLanguage)}</td>
                  <td><span className="record-type-cell"><span className={`record-type-icon record-${record.type}`}><Icon name={record.type === 'feed' || record.type === 'feedPurchase' ? 'leaf' : record.type === 'losses' ? 'activity' : 'records'} size={15} /></span>{t(`record.${record.type}`)}</span></td>
                  <td>{record.detail}</td><td className="table-value">{formatRecordQuantity(record, snapshot.preferences.weightUnit)}</td>
                  <td><span className={`status-pill ${record.status === 'local' ? 'status-amber' : 'status-neutral'}`}>{t(record.status === 'local' ? 'records.localDraft' : record.status === 'sample' ? 'sampleData' : 'status.recorded')}</span></td>
                </tr>
              ))}
              {visibleRecords.length === 0 && <tr><td colSpan={5}><div className="table-empty"><Icon name="search" size={22} /><strong>{t('records.noResults')}</strong><span>{t('records.tryDifferent')}</span></div></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="table-footer"><span>{t('records.showing', { count: visibleRecords.length })}</span><span>{t('sampleDataNote')}</span></div>
      </section>
      <aside className="info-note"><Icon name="activity" size={17} /><p>{t('records.explainNote')}</p></aside>
    </div>
  );
}

export function MoneyPage({ onOpenForm }: { onOpenForm: (mode: PreviewFormMode) => void }) {
  const { t, i18n } = useTranslation();
  const { snapshot } = useWorkspaceData();
  const batch = snapshot.batches.find((item) => item.status === 'active');
  const totalSpend = snapshot.expenses.reduce((total, expense) => total + expense.amount, 0);
  const totalSales = snapshot.sales.reduce((total, sale) => total + sale.revenue, 0);
  const balance = totalSales - totalSpend;
  const balanceLabel = `${balance < 0 ? '−' : ''}${formatUgx(Math.abs(balance))}`;
  return (
    <div className="page-stack">
      <PageHeading
        title={t('money.title')}
        description={t('money.description', { batch: batch?.name ?? t('money.allBatches') })}
        action={<div className="heading-button-group"><button className="button button-secondary" type="button" onClick={() => onOpenForm('expense')}><Icon name="plus" size={16} />{t('money.addExpense')}</button><button className="button button-primary" type="button" onClick={() => onOpenForm('sale')}><Icon name="plus" size={16} />{t('money.addSale')}</button></div>}
      />
      <section className="money-summary-grid">
        <MetricCard icon="wallet" label={t('money.spent')} value={formatUgx(totalSpend)} note={t('money.expenseCount', { count: snapshot.expenses.length })} tone="amber" />
        <MetricCard icon="arrow" label={t('money.sales')} value={formatUgx(totalSales)} note={snapshot.sales.length ? t('money.saleCount', { count: snapshot.sales.length }) : t('money.noSales')} tone="green" />
        <article className="balance-card">
          <span>{t('money.balance')}</span><strong>{balanceLabel}</strong><small>{t(balance < 0 ? 'money.balanceNegative' : balance > 0 ? 'money.balancePositive' : 'money.balanceEven')}</small>
        </article>
      </section>
      <div className="dashboard-grid money-content-grid">
        <section className="surface-card cost-card">
          <CardHeader title={t('money.costOverview')} action={<span className="muted-caption">{t('money.allUgx')}</span>} />
          <div className="cost-total"><span>{t('money.totalSpend')}</span><strong>{formatUgx(totalSpend)}</strong></div>
          {snapshot.expenses.length ? <div className="money-line-list">
            {snapshot.expenses.map((expense) => (
              <div className="money-line" key={expense.id}>
                <span><strong>{expense.description}</strong><small>{formatWorkspaceDate(expense.date, i18n.resolvedLanguage)} · {t(expense.category === 'feed' ? 'record.feed' : `form.${expense.category}`)}</small></span>
                <b>{formatUgx(expense.amount)}</b>
              </div>
            ))}
          </div> : <div className="cost-empty"><span className="cost-empty-icon"><Icon name="wallet" size={18} /></span><p>{t('money.noExpenses')}</p></div>}
          <button className="button button-secondary cost-add" type="button" onClick={() => onOpenForm('expense')}><Icon name="plus" size={16} />{t('money.addExpense')}</button>
        </section>
        <section className="surface-card sales-card">
          <CardHeader title={t('money.salesHistory')} action={<button className="text-button" type="button" onClick={() => onOpenForm('sale')}>{t('money.addSale')}</button>} />
          {snapshot.sales.length ? <div className="money-line-list">
            {snapshot.sales.map((sale) => {
              const details = [
                sale.buyer || t('money.buyerNotProvided'),
                sale.totalWeightKg !== null && sale.weightBasis
                  ? `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(sale.totalWeightKg)} kg · ${t(sale.weightBasis === 'live' ? 'form.liveWeight' : 'form.dressedWeight')}`
                  : null,
                t(`form.${sale.payment}`),
              ].filter(Boolean).join(' · ');
              return (
                <div className="money-line" key={sale.id}>
                  <span><strong>{formatWorkspaceDate(sale.date, i18n.resolvedLanguage)} · {new Intl.NumberFormat().format(sale.quantity)} {t('birds')}</strong><small>{details}</small></span>
                  <b>{formatUgx(sale.revenue)}</b>
                </div>
              );
            })}
          </div> : <div className="sales-empty"><span className="empty-illustration"><Icon name="wallet" size={24} /></span><strong>{t('money.noSalesTitle')}</strong><p>{t('money.noSalesDescription')}</p><button className="button button-primary button-small" type="button" onClick={() => onOpenForm('sale')}><Icon name="plus" size={15} />{t('money.recordSale')}</button></div>}
        </section>
      </div>
      <div className="info-note"><Icon name="activity" size={17} /><p>{t('money.explainNote')}</p></div>
    </div>
  );
}

export function KnowledgePage() {
  const { t, i18n } = useTranslation();
  const { snapshot, source, reload } = useWorkspaceData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [topic, setTopic] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(searchParams.get('guide'));
  const [actionError, setActionError] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const guideDialogRef = useRef<HTMLElement>(null);
  const searchTerm = search.trim().toLocaleLowerCase();
  const topics = Array.from(new Set(snapshot.guides.map((guide) => guide.topic)));
  const visibleTopics = topics.filter((value) =>
    value === topic || t(`topic.${value}`).toLocaleLowerCase().includes(searchTerm),
  );
  const visibleGuides = snapshot.guides.filter((guide) => {
    const matchesTopic = topic === 'all' || guide.topic === topic;
    const matchesSearch = `${guide.title} ${guide.description} ${guide.source} ${t(`topic.${guide.topic}`)}`
      .toLocaleLowerCase().includes(searchTerm);
    return matchesTopic && matchesSearch;
  });
  const featuredGuide = visibleGuides[0];
  const selectedGuide = snapshot.guides.find((guide) => guide.id === selectedGuideId) ?? null;

  useEffect(() => {
    const guideId = searchParams.get('guide');
    if (guideId && snapshot.guides.some((guide) => guide.id === guideId)) setSelectedGuideId(guideId);
  }, [searchParams, snapshot.guides]);

  function closeGuide() {
    setSelectedGuideId(null);
    if (searchParams.has('guide')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('guide');
      setSearchParams(nextParams, { replace: true });
    }
  }

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (document.querySelector('[role="dialog"]')) return;
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  useEffect(() => {
    if (!selectedGuide) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = guideDialogRef.current;
    const first = dialog?.querySelector<HTMLElement>('button:not([disabled])');
    first?.focus();
    function onDialogKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeGuide();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled])'));
      if (event.shiftKey && document.activeElement === focusable[0]) {
        event.preventDefault();
        focusable[focusable.length - 1]?.focus();
      } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
        event.preventDefault();
        focusable[0]?.focus();
      }
    }
    document.addEventListener('keydown', onDialogKeyDown);
    return () => {
      document.removeEventListener('keydown', onDialogKeyDown);
      previousFocus?.focus();
    };
  }, [selectedGuide]);

  async function saveGuide(guideId: string) {
    setActionError('');
    try {
      await source.saveGuide(guideId);
      if (!await reload()) throw new Error(t('workspace.reloadFailed'));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('knowledge.saveFailed'));
    }
  }

  return (
    <div className="page-stack">
      <PageHeading title={t('knowledge.title')} description={t('knowledge.description')} action={snapshot.guides.length > 0 ? <span className="content-status"><Icon name="check" size={14} />{t('knowledge.reviewedContent')}</span> : undefined} />
      <section className="knowledge-search-card">
        <div><span className="knowledge-overline">{t('knowledge.overline')}</span><h2>{t('knowledge.heroTitle')}</h2><p>{t('knowledge.heroDescription')}</p></div>
        <label className="knowledge-search">
          <Icon name="search" size={18} />
          <span className="sr-only">{t('knowledge.searchLabel')}</span>
          <input ref={searchRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('knowledge.searchPlaceholder')} />
          <kbd>Ctrl K</kbd>
        </label>
      </section>
      {snapshot.guides.length > 0 && <div className="topic-section">
        <div className="section-title-row"><div><h2>{t('knowledge.browseTopics')}</h2><p>{t('knowledge.topicDescription')}</p></div></div>
        <div className="topic-chips">
          <button type="button" className={`topic-chip ${topic === 'all' ? 'is-selected' : ''}`} onClick={() => setTopic('all')}>{t('topic.all')}</button>
          {visibleTopics.map((item) => <button key={item} type="button" className={`topic-chip ${topic === item ? 'is-selected' : ''}`} onClick={() => setTopic(item)}>{t(`topic.${item}`)}</button>)}
          {visibleTopics.length === 0 && <span className="muted-caption">{t('knowledge.noTopics')}</span>}
        </div>
      </div>}
      {actionError && <p className="dialog-error" role="alert">{t('knowledge.saveFailed')}: {actionError}</p>}
      {featuredGuide ? (
        <section className="featured-guide surface-card">
          <div className="guide-art" aria-hidden="true"><div className="guide-art-circle"><Icon name="leaf" size={30} /></div><span className="guide-art-line line-one" /><span className="guide-art-line line-two" /></div>
          <div className="guide-copy">
            <span className="guide-kicker">{t('knowledge.featured')}</span>
            <h2>{featuredGuide.title}</h2>
            <p>{featuredGuide.description}</p>
            <div className="guide-meta"><span><Icon name="book" size={14} />{featuredGuide.source}</span><span>{t('knowledge.readMinutes', { count: featuredGuide.readMinutes })}</span></div>
          </div>
          <div className="guide-actions">
            <button className="button button-secondary" type="button" onClick={() => { void saveGuide(featuredGuide.id); }} disabled={snapshot.savedGuideIds.includes(featuredGuide.id)}>{snapshot.savedGuideIds.includes(featuredGuide.id) ? t('knowledge.saved') : t('knowledge.saveGuide')}</button>
            <button className="button button-secondary guide-button" type="button" onClick={() => { setSelectedGuideId(featuredGuide.id); setSearchParams({ guide: featuredGuide.id }); }}>{t('knowledge.readGuide')} <Icon name="arrow" size={15} /></button>
          </div>
        </section>
      ) : (
        <section className="knowledge-placeholder surface-card">
          <span className="empty-illustration"><Icon name="book" size={25} /></span>
          <strong>{snapshot.guides.length ? t('knowledge.noMatches') : t('knowledge.noPublished')}</strong>
          <p>{snapshot.guides.length ? t('knowledge.noMatchesDescription') : t('knowledge.noPublishedDescription')}</p>
          {!snapshot.guides.length && <span className="source-checklist"><Icon name="check" size={14} />{t('knowledge.sourceChecklist')}</span>}
        </section>
      )}
      {selectedGuide && (
        <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeGuide(); }}>
          <section ref={guideDialogRef} className="preview-dialog guide-dialog" role="dialog" aria-modal="true" aria-labelledby="guide-dialog-title">
            <div className="dialog-heading"><div><p className="eyebrow">{t(`topic.${selectedGuide.topic}`)}</p><h2 id="guide-dialog-title">{selectedGuide.title}</h2></div><button className="icon-button" type="button" onClick={closeGuide} aria-label={t('close')}><Icon name="close" /></button></div>
            <p className="dialog-description">{selectedGuide.description}</p>
            <div className="guide-body"><p>{selectedGuide.body}</p></div>
            <div className="dialog-notice"><Icon name="check" size={16} /><span>{t('knowledge.reviewDetails', { source: selectedGuide.source, date: formatWorkspaceDate(selectedGuide.reviewedAt, i18n.resolvedLanguage) })}</span></div>
            <div className="dialog-actions"><button className="button button-primary" type="button" onClick={closeGuide}>{t('close')}</button></div>
          </section>
        </div>
      )}
    </div>
  );
}

export function MarketplacePage({ onOpenForm }: { onOpenForm: (mode: PreviewFormMode, context?: { listingId: string; listingTitle: string }) => void }) {
  const { t, i18n } = useTranslation();
  const { snapshot } = useWorkspaceData();
  const [searchParams] = useSearchParams();
  const showOwnListings = searchParams.get('scope') === 'mine';
  const [location, setLocation] = useState('all');
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const [minimumQuantity, setMinimumQuantity] = useState('');
  const [maximumQuantity, setMaximumQuantity] = useState('');
  const [quantityOpen, setQuantityOpen] = useState(false);
  const [availableFrom, setAvailableFrom] = useState('');
  const [priceBasis, setPriceBasis] = useState('all');
  const quantityFilterRef = useRef<HTMLDivElement>(null);
  const districts = Array.from(new Set(snapshot.listings.map((listing) => listing.place))).sort();
  const locationOptions = [
    { value: 'all', label: t('market.allDistricts'), group: t('market.districts') },
    ...districts.map((district) => ({ value: district, label: district })),
  ];
  const blockedPeople = new Set(snapshot.blockedPeople.map((person) => person.id));
  const minimum = minimumQuantity ? Number(minimumQuantity) : null;
  const maximum = maximumQuantity ? Number(maximumQuantity) : null;
  const invalidQuantityRange = minimum !== null && maximum !== null && minimum > maximum;

  useEffect(() => {
    if (!quantityOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!quantityFilterRef.current?.contains(event.target as Node)) setQuantityOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [quantityOpen]);

  const visibleListings = useMemo(() => snapshot.listings.filter((listing) => {
    if (listing.status !== 'active' || blockedPeople.has(listing.ownerFarmId)) return false;
    if (showOwnListings && listing.ownerFarmId !== snapshot.farm.id) return false;
    const matchesLocation = location === 'all' || listing.place === location;
    const matchesSearch = `${listing.title} ${listing.place} ${listing.sellerName}`.toLocaleLowerCase().includes(search.toLocaleLowerCase());
    const matchesQuantity = !invalidQuantityRange &&
      (minimum === null || listing.quantity >= minimum) &&
      (maximum === null || listing.quantity <= maximum);
    const matchesAvailability = !availableFrom || listing.availableOn >= availableFrom;
    const matchesPriceBasis = priceBasis === 'all' || listing.priceBasis === priceBasis;
    return matchesLocation && matchesSearch && matchesQuantity && matchesAvailability && matchesPriceBasis;
  }), [availableFrom, blockedPeople, invalidQuantityRange, location, maximum, minimum, priceBasis, search, showOwnListings, snapshot.farm.id, snapshot.listings]);

  const quantityLabel = minimumQuantity || maximumQuantity
    ? `${minimumQuantity || '1'}–${maximumQuantity || '∞'} ${t('market.quantityUnit')}`
    : t('market.quantity');
  const hasActiveFilters = location !== 'all' || Boolean(search) || Boolean(minimumQuantity) ||
    Boolean(maximumQuantity) || Boolean(availableFrom) || priceBasis !== 'all';
  const clearFilters = () => {
    setLocation('all');
    setSearch('');
    setSearchDraft('');
    setMinimumQuantity('');
    setMaximumQuantity('');
    setAvailableFrom('');
    setPriceBasis('all');
    setQuantityOpen(false);
  };

  return (
    <div className="page-stack market-page">
      <header className="market-page-heading">
        <div className="market-page-title">
          <p>{t('market.buyAndSell')}</p>
          <h1>{showOwnListings ? t('market.myListings') : t('market.title')}</h1>
          <span>{t('market.description')}</span>
        </div>
        <div className="market-page-actions">
          <span className="sample-tag"><span />{t('sampleData')}</span>
          {showOwnListings && <Link className="market-inbox-button" to="/marketplace">{t('market.browseAll')}</Link>}
          {!showOwnListings && <Link className="market-inbox-button" to="/marketplace?scope=mine">{t('market.myListings')}</Link>}
          <Link className="market-inbox-button" to="/marketplace/inbox"><Icon name="records" size={17} />{t('market.inbox')}</Link>
          <button className="market-sell-button" type="button" onClick={() => onOpenForm('listing')}><Icon name="plus" size={17} />{t('market.sellBirds')}</button>
        </div>
      </header>
      {!showOwnListings && <div className="market-search-section">
        <label className="market-search-label" htmlFor="market-search-input">{t('market.searchLabel')}</label>
        <form className="market-search-form" role="search" onSubmit={(event) => { event.preventDefault(); setSearch(searchDraft.trim()); }}>
          <Icon name="search" size={19} />
          <input id="market-search-input" value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder={t('market.searchPlaceholder')} />
          <button type="submit"><Icon name="search" size={16} />{t('market.searchButton')}</button>
        </form>
      </div>}
      <section className="market-filter-row" aria-label={t('market.filters')}>
        <Combobox label={t('market.district')} value={location} options={locationOptions} onValueChange={setLocation} className="market-district-filter" />
        <div className="market-quantity-filter" ref={quantityFilterRef} onKeyDown={(event) => { if (event.key === 'Escape') setQuantityOpen(false); }}>
          <button
            type="button"
            className={`market-filter-pill ${minimumQuantity || maximumQuantity ? 'has-filter' : ''}`}
            aria-expanded={quantityOpen}
            aria-controls="market-quantity-popover"
            onClick={() => setQuantityOpen((open) => !open)}
          >
            <Icon name="records" size={15} />{quantityLabel}<Icon name="chevron" size={14} />
          </button>
          {quantityOpen && (
            <div className="market-filter-popover" id="market-quantity-popover" role="group" aria-label={t('market.quantityRange')}>
              <strong>{t('market.quantityRange')}</strong>
              <div className="quantity-inputs">
                <label><span>{t('market.minimumQuantity')}</span><input type="number" min="1" max={maximumQuantity || undefined} value={minimumQuantity} onChange={(event) => setMinimumQuantity(event.target.value)} /></label>
                <label><span>{t('market.maximumQuantity')}</span><input type="number" min={minimumQuantity || 1} value={maximumQuantity} onChange={(event) => setMaximumQuantity(event.target.value)} /></label>
              </div>
              {invalidQuantityRange && <small className="market-filter-error" role="alert">{t('market.invalidQuantityRange')}</small>}
              <button type="button" className="quantity-clear-button" onClick={() => { setMinimumQuantity(''); setMaximumQuantity(''); setQuantityOpen(false); }}>{t('market.clearQuantity')}</button>
            </div>
          )}
        </div>
        <label className={`market-filter-pill market-date-filter ${availableFrom ? 'has-filter' : ''}`}>
          <Icon name="calendar" size={15} /><span>{availableFrom ? formatWorkspaceDate(availableFrom, i18n.resolvedLanguage) : t('market.availableFrom')}</span>
          <input type="date" aria-label={t('market.availableFrom')} value={availableFrom} onChange={(event) => setAvailableFrom(event.target.value)} />
        </label>
        <label className={`market-filter-pill market-basis-filter ${priceBasis !== 'all' ? 'has-filter' : ''}`}>
          <Icon name="wallet" size={15} />
          <span className="sr-only">{t('market.priceBasis')}</span>
          <select aria-label={t('market.priceBasis')} value={priceBasis} onChange={(event) => setPriceBasis(event.target.value)}>
            <option value="all">{t('market.priceBasis')}</option>
            <option value="bird">{t('market.basisPerBird')}</option>
            <option value="kg-live">{t('market.basisPerKgLive')}</option>
            <option value="kg-dressed">{t('market.basisPerKgDressed')}</option>
          </select>
          <Icon name="chevron" size={14} />
        </label>
        {hasActiveFilters && <button className="market-clear-filters" type="button" onClick={clearFilters}>{t('market.clearFilters')}</button>}
      </section>
      {showOwnListings && <p className="market-scope-note">{t('market.ownListingsNote')}</p>}
      <div className="market-listing-count" aria-live="polite">{t('market.listingsCount', { count: visibleListings.length })}</div>
      {visibleListings.length > 0 ? (
        <div className="market-listing-grid">
          {visibleListings.map((listing) => (
            <button
              className="market-listing-card"
              type="button"
              key={listing.id}
              disabled={listing.ownerFarmId === snapshot.farm.id}
              aria-label={listing.ownerFarmId === snapshot.farm.id ? t('market.yourListing') : t('market.enquireAbout', { title: listing.title })}
              onClick={() => onOpenForm('enquiry', { listingId: listing.id, listingTitle: listing.title })}
            >
              <span className="market-photo-placeholder" role="img" aria-label={t('market.photoPlaceholder')}>
                <Icon name="farm" size={25} /><span>{t('market.photo')}</span>
              </span>
              {listing.ownerFarmId === snapshot.farm.id && <span className="market-listing-date">{t('market.yourListing')}</span>}
              <span className="market-listing-date"><Icon name="calendar" size={13} />{t('market.availableDate', { date: formatWorkspaceDate(listing.availableOn, i18n.resolvedLanguage) })}</span>
              <strong className="market-listing-title">{listing.title}</strong>
              <span className="market-listing-price">{formatUgx(listing.price)} <small>{listing.priceBasis === 'bird' ? t('market.basisPerBird') : listing.priceBasis === 'kg-live' ? t('market.basisPerKgLive') : t('market.basisPerKgDressed')}</small></span>
              <span className="market-listing-meta">{new Intl.NumberFormat().format(listing.quantity)} {t('birds')} <span>·</span> {listing.place}{listing.averageWeightKg !== null && <> <span>·</span> {t('market.averageWeight', { weight: new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(snapshot.preferences.weightUnit === 'g' ? listing.averageWeightKg * 1000 : listing.averageWeightKg), unit: snapshot.preferences.weightUnit })}</>}</span>
              <span className="market-listing-seller">{listing.sellerName}</span>
            </button>
          ))}
        </div>
      ) : (
        <section className="market-empty-results"><Icon name="search" size={24} /><strong>{t(showOwnListings ? 'market.noOwnListings' : 'market.noMatches')}</strong><p>{t(showOwnListings ? 'market.noOwnListingsDescription' : 'market.adjustFilters')}</p>{!showOwnListings && <button type="button" onClick={clearFilters}>{t('market.clearFilters')}</button>}</section>
      )}
      <p className="market-disclaimer">{t('market.disclaimer')}</p>
    </div>
  );
}

export function MarketplaceInboxPage() {
  const { t } = useTranslation();
  const { snapshot } = useWorkspaceData();
  const [direction, setDirection] = useState<'incoming' | 'outgoing'>('incoming');
  const enquiries = snapshot.enquiries.filter((enquiry) => enquiry.direction === direction);
  return (
    <div className="page-stack">
      <PageHeading title={t('market.inboxTitle')} description={t('market.inboxDescription')} action={<Link className="button button-secondary" to="/marketplace"><Icon name="market" size={16} />{t('market.browseListings')}</Link>} />
      <div className="inbox-tabs" role="group" aria-label={t('market.inboxTitle')}>
        <button type="button" className={direction === 'incoming' ? 'is-selected' : ''} aria-pressed={direction === 'incoming'} onClick={() => setDirection('incoming')}>{t('market.receivedEnquiries')}</button>
        <button type="button" className={direction === 'outgoing' ? 'is-selected' : ''} aria-pressed={direction === 'outgoing'} onClick={() => setDirection('outgoing')}>{t('market.sentEnquiries')}</button>
      </div>
      {enquiries.length ? <section className="surface-card inbox-list">
        {enquiries.map((enquiry) => (
          <article className="inbox-enquiry" key={enquiry.id}>
            <div><strong>{direction === 'incoming' ? enquiry.buyerName : enquiry.sellerName}</strong><span>{enquiry.listingTitle}</span></div>
            <p>{enquiry.message}</p>
            {direction === 'incoming'
              ? <a href={`tel:${enquiry.contact.replace(/[^\d+]/g, '')}`}>{enquiry.contact}</a>
              : <span>{t('market.yourContact')}: {enquiry.contact}</span>}
          </article>
        ))}
      </section> : <section className="surface-card inbox-empty">
        <span className="empty-illustration"><Icon name="records" size={25} /></span>
        <strong>{t(direction === 'incoming' ? 'market.noReceivedEnquiries' : 'market.noSentEnquiries')}</strong>
        <p>{t(direction === 'incoming' ? 'market.noReceivedEnquiriesDescription' : 'market.noSentEnquiriesDescription')}</p>
        <span className="sample-tag"><span />{t('sampleData')}</span>
      </section>}
    </div>
  );
}
