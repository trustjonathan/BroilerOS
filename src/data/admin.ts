export type AdminPeriod = '7d' | '30d';
export type FarmStatus = 'active' | 'quiet';
export type ReportStatus = 'new' | 'in_progress' | 'resolved';
export type ReportReason = 'price_misleading' | 'not_poultry' | 'spam';
export type ReportDecision = 'remove' | 'warn' | 'dismiss';
export type GuideStatus = 'in_review' | 'draft' | 'published' | 'overdue';
export type AdminGuideCategory = 'records' | 'housing' | 'feeding' | 'health';
export type AdminRole = 'owner' | 'moderator' | 'content_reviewer';
export type DataRequestStatus = 'pending' | 'ready' | 'in_review';

export interface AdminChartSeries {
  id: string;
  values: number[];
  dashed?: boolean;
  area?: boolean;
}

export interface AdminChartData {
  bucketDates: string[];
  series: AdminChartSeries[];
  minValue?: number;
}

export interface AdminOverviewData {
  lastCheckedAt: string;
  platform: {
    state: 'normal' | 'warning' | 'error';
    syncSuccessPercent: number;
    apiErrorPercent: number;
    storageUsedPercent: number;
    openReports: number;
  };
  attention: {
    marketplaceReports: number;
    oldestReportAt: string;
    guidesWaiting: number;
    veterinaryGuidesWaiting: number;
    stuckRecords: number;
    stuckFarmCount: number;
    leadingSyncCause: SyncIssue['cause'];
    dataRequests: number;
    nextDataRequestDueAt: string;
  };
  metrics: {
    activeFarmers: number;
    weeklyChangePercent: number;
    newFarms: number;
    districtCount: number;
    activeBatches: number;
    totalFarms: number;
    syncedRecordsPercent: number;
    openListings: number;
    enquiriesToday: number;
  };
  activeFarmersChart: AdminChartData;
  recordsChart: AdminChartData;
}

export interface HealthService {
  id: 'api' | 'database' | 'file_storage' | 'backups' | 'push_email';
  state: 'normal' | 'warning' | 'error';
  lastRunAt?: string;
}

export interface SyncIssue {
  id: string;
  cause: 'network_timeout' | 'conflict' | 'validation';
  recordCount: number;
  farmCount: number;
  oldestAt: string;
  action: 'retry' | 'review' | 'inspect';
}

export interface AppVersionUsage {
  version: string;
  farmCount: number;
  sharePercent: number;
  status: 'current' | 'supported' | 'update_needed';
}

export interface AdminHealthData {
  syncSuccessPercent: number;
  waitingToSync: number;
  stuckRecords: number;
  oldestWaitingAt: string;
  oldestWaitingDeviceCount: number;
  apiErrorPercent: number;
  p95LatencyMs: number;
  latencyTargetMs: number;
  syncChart: AdminChartData;
  services: HealthService[];
  syncIssues: SyncIssue[];
  appVersions: AppVersionUsage[];
}

export interface DistrictSummary {
  name: string;
  farmCount: number;
  activePercent: number;
}

export interface AdminFarm {
  id: string;
  district: string;
  batchCount: number;
  lastRecordAt: string;
  status: FarmStatus;
}

export interface FarmQuery {
  search: string;
  district: string;
}

export interface AdminFarmsData {
  summary: {
    totalFarms: number;
    activeFarmers7Days: number;
    activeFarmersPercent: number;
    newFarms30Days: number;
    farmsWithoutRecentRecords: number;
    farmsWithoutRecentRecordsPercent: number;
  };
  weeklyActiveFarmers: AdminChartData;
  languagePercent: { en: number; lg: number };
  districts: DistrictSummary[];
  farms: AdminFarm[];
}

export interface MarketplaceReport {
  id: string;
  listingId: string;
  listingTitle: string;
  status: ReportStatus;
  reason: ReportReason;
  reportCount: number;
  createdAt: string;
  priceLabel: string;
  quantityLabel: string;
  district: string;
  sellerName: string;
  seller: {
    memberSinceAt: string;
    listingCount: number;
    previousReportCount: number;
    isBlocked: boolean;
  };
  reporterStatements: Array<{ id: string; displayName: string; createdAt: string; message: string }>;
  decision?: ReportDecision;
}

export interface ModerationListing {
  id: string;
  listingId: string;
  title: string;
  sellerName: string;
  district: string;
  priceLabel: string;
  status: 'active' | 'paused' | 'removed';
  reason?: string;
}

export interface BlockedMarketplaceUser {
  id: string;
  displayName: string;
  district: string;
  reason: string;
  blockedAt: string;
}

export interface AdminModerationData {
  counts: {
    reports: number;
    flaggedListings: number;
    blockedUsers: number;
    liveListings: number;
  };
  reports: MarketplaceReport[];
  flaggedListings: ModerationListing[];
  blockedUsers: BlockedMarketplaceUser[];
  liveListings: ModerationListing[];
}

export interface KnowledgeGuide {
  id: string;
  title: string;
  category: AdminGuideCategory;
  status: GuideStatus;
  reviewerId: string | null;
  reviewerName: string | null;
  dueAt: string | null;
  requiresVeterinaryReview: boolean;
  sourceConfirmed: boolean;
  reviewDateSet: boolean;
  veterinarySignoff: boolean;
}

export interface AdminReviewer {
  id: string;
  displayName: string;
  isVeterinaryQualified: boolean;
}

export interface AdminKnowledgeData {
  counts: Record<GuideStatus, number>;
  guides: KnowledgeGuide[];
  reviewers: AdminReviewer[];
}

export type AuditAction =
  | 'sync_issue_action'
  | 'guide_created'
  | 'listing_removed'
  | 'seller_warned'
  | 'report_dismissed'
  | 'support_access_requested'
  | 'guide_reviewer_assigned'
  | 'guide_published'
  | 'admin_invited'
  | 'data_request_reviewed';

export interface AdminAuditEntry {
  id: string;
  createdAt: string;
  actor: string;
  action: AuditAction;
  target: string;
  reason: string;
}

export interface AdminRoleSummary {
  role: AdminRole;
  peopleCount: number;
}

export interface AdminDataRequest {
  id: string;
  kind: 'delete' | 'export';
  farmId: string;
  requestedAt: string;
  dueAt: string | null;
  status: DataRequestStatus;
}

export interface AdminAuditAccessData {
  entries: AdminAuditEntry[];
  roles: AdminRoleSummary[];
  dataRequests: AdminDataRequest[];
}

export interface AdminDataSource {
  readonly mode: 'demo' | 'live';
  getOverview(period: AdminPeriod): Promise<AdminOverviewData>;
  getHealth(): Promise<AdminHealthData>;
  handleSyncIssue(issueId: string): Promise<void>;
  getFarms(query: FarmQuery): Promise<AdminFarmsData>;
  requestFarmSupport(farmId: string, reason: string): Promise<void>;
  getModeration(): Promise<AdminModerationData>;
  decideReport(reportId: string, decision: ReportDecision, reason: string): Promise<void>;
  getKnowledgeReview(): Promise<AdminKnowledgeData>;
  createGuide(input: { title: string; category: AdminGuideCategory; requiresVeterinaryReview: boolean }): Promise<void>;
  assignReviewer(guideId: string, reviewerId: string): Promise<void>;
  publishGuide(guideId: string): Promise<void>;
  getAuditAccess(): Promise<AdminAuditAccessData>;
  inviteAdmin(email: string, role: AdminRole): Promise<void>;
  reviewDataRequest(requestId: string): Promise<void>;
}

function ago(milliseconds: number): string {
  return new Date(Date.now() - milliseconds).toISOString();
}

function hoursAgo(hours: number): string {
  return ago(hours * 60 * 60 * 1000);
}

function daysAgo(days: number, hours = 0): string {
  return ago((days * 24 + hours) * 60 * 60 * 1000);
}

function daysAhead(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function todayAt(hour: number, minute: number): string {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function daysAgoDates(interval: number, count: number): string[] {
  return Array.from({ length: count }, (_, index) => daysAgo(interval * (count - index - 1)));
}

function chart(bucketDates: string[], series: AdminChartSeries[], minValue?: number): AdminChartData {
  return { bucketDates, series, ...(minValue === undefined ? {} : { minValue }) };
}

const overview30Day: AdminOverviewData = {
  lastCheckedAt: minutesAgo(12),
  platform: { state: 'normal', syncSuccessPercent: 98.6, apiErrorPercent: 0.4, storageUsedPercent: 41, openReports: 3 },
  attention: {
    marketplaceReports: 3,
    oldestReportAt: hoursAgo(5),
    guidesWaiting: 3,
    veterinaryGuidesWaiting: 1,
    stuckRecords: 14,
    stuckFarmCount: 9,
    leadingSyncCause: 'network_timeout',
    dataRequests: 1,
    nextDataRequestDueAt: daysAhead(6),
  },
  metrics: {
    activeFarmers: 412,
    weeklyChangePercent: 6,
    newFarms: 38,
    districtCount: 11,
    activeBatches: 276,
    totalFarms: 1284,
    syncedRecordsPercent: 91,
    openListings: 97,
    enquiriesToday: 24,
  },
  activeFarmersChart: chart(
    daysAgoDates(7, 5),
    [{ id: 'activeFarmers', values: [148, 212, 230, 317, 412] }],
  ),
  recordsChart: chart(
    daysAgoDates(7, 5),
    [
      { id: 'created', values: [820, 1010, 1150, 1420, 1770], area: true },
      { id: 'synced', values: [745, 910, 1045, 1290, 1610], dashed: true },
    ],
  ),
};

const overview7Day: AdminOverviewData = {
  ...overview30Day,
  activeFarmersChart: chart(
    daysAgoDates(1, 7),
    [{ id: 'activeFarmers', values: [365, 388, 371, 404, 392, 421, 412] }],
  ),
  recordsChart: chart(
    daysAgoDates(1, 7),
    [
      { id: 'created', values: [1480, 1550, 1500, 1690, 1620, 1810, 1770], area: true },
      { id: 'synced', values: [1340, 1400, 1360, 1530, 1460, 1640, 1610], dashed: true },
    ],
  ),
};

function minutesAgo(minutes: number): string {
  return ago(minutes * 60 * 1000);
}

const districts: DistrictSummary[] = [
  { name: 'Mbarara', farmCount: 214, activePercent: 41 },
  { name: 'Kabale', farmCount: 188, activePercent: 36 },
  { name: 'Kampala', farmCount: 156, activePercent: 29 },
  { name: 'Wakiso', farmCount: 131, activePercent: 33 },
  { name: 'Masaka', farmCount: 97, activePercent: 27 },
];

const farmSeed: AdminFarm[] = [
  { id: 'F-1042', district: 'Mbarara', batchCount: 3, lastRecordAt: hoursAgo(4), status: 'active' },
  { id: 'F-0987', district: 'Kabale', batchCount: 2, lastRecordAt: hoursAgo(30), status: 'active' },
  { id: 'F-0613', district: 'Wakiso', batchCount: 1, lastRecordAt: daysAgo(9), status: 'quiet' },
  { id: 'F-0455', district: 'Masaka', batchCount: 4, lastRecordAt: hoursAgo(8), status: 'active' },
];

const initialReports: MarketplaceReport[] = [
  {
    id: 'report-price',
    listingId: 'listing-ready',
    listingTitle: 'Broilers, ready to sell',
    status: 'new',
    reason: 'price_misleading',
    reportCount: 2,
    createdAt: hoursAgo(5),
    priceLabel: 'UGX 18,000 per bird',
    quantityLabel: '120 birds',
    district: 'Mbarara',
    sellerName: 'Hillview Farm',
    seller: { memberSinceAt: daysAgo(365), listingCount: 4, previousReportCount: 0, isBlocked: false },
    reporterStatements: [
      { id: 'statement-kabale', displayName: 'Buyer, Kabale', createdAt: hoursAgo(5), message: 'The price in the listing is per bird, but the seller told me per kilogram.' },
      { id: 'statement-kampala', displayName: 'Buyer, Kampala', createdAt: hoursAgo(7), message: 'Price does not match what was said in the chat.' },
    ],
  },
  {
    id: 'report-poultry',
    listingId: 'listing-dressed',
    listingTitle: 'Dressed broilers',
    status: 'new',
    reason: 'not_poultry',
    reportCount: 1,
    createdAt: daysAgo(1),
    priceLabel: 'UGX 14,000 per kg dressed',
    quantityLabel: '80 birds',
    district: 'Entebbe',
    sellerName: 'Sample Farm E',
    seller: { memberSinceAt: daysAgo(200), listingCount: 2, previousReportCount: 0, isBlocked: false },
    reporterStatements: [
      { id: 'statement-wakiso', displayName: 'Buyer, Wakiso', createdAt: daysAgo(1), message: 'This listing does not appear to be a poultry offer.' },
    ],
  },
  {
    id: 'report-spam',
    listingId: 'listing-festive',
    listingTitle: 'Broilers for the festive season',
    status: 'in_progress',
    reason: 'spam',
    reportCount: 1,
    createdAt: daysAgo(2),
    priceLabel: 'UGX 20,000 per bird',
    quantityLabel: '60 birds',
    district: 'Kampala',
    sellerName: 'Sample Farm C',
    seller: { memberSinceAt: daysAgo(460), listingCount: 4, previousReportCount: 0, isBlocked: false },
    reporterStatements: [
      { id: 'statement-mbarara', displayName: 'Buyer, Mbarara', createdAt: daysAgo(2), message: 'The same offer appeared several times.' },
    ],
  },
];

const flaggedSeed: ModerationListing[] = [
  { id: 'flagged-price', listingId: 'listing-ready', title: 'Broilers, ready to sell', sellerName: 'Hillview Farm', district: 'Mbarara', priceLabel: 'UGX 18,000 per bird', status: 'active', reason: 'Multiple reports received' },
  { id: 'flagged-dressed', listingId: 'listing-dressed', title: 'Dressed broilers', sellerName: 'Sample Farm E', district: 'Entebbe', priceLabel: 'UGX 14,000 per kg dressed', status: 'active', reason: 'Listing category needs review' },
  { id: 'flagged-festive', listingId: 'listing-festive', title: 'Broilers for the festive season', sellerName: 'Sample Farm C', district: 'Kampala', priceLabel: 'UGX 20,000 per bird', status: 'paused', reason: 'Possible repeated listing' },
];

const blockedSeed: BlockedMarketplaceUser[] = [
  { id: 'blocked-kampala', displayName: 'Buyer, Kampala', district: 'Kampala', reason: 'Repeated spam enquiries', blockedAt: daysAgo(4) },
];

const liveSeed: ModerationListing[] = [
  { id: 'live-mixed', listingId: 'listing-mixed', title: 'Broilers, mixed sizes', sellerName: 'Sample Farm B', district: 'Kabale', priceLabel: 'UGX 9,500 per kg live', status: 'active' },
  { id: 'live-large', listingId: 'listing-large', title: 'Broilers, large batch', sellerName: 'Sample Farm D', district: 'Mbarara', priceLabel: 'UGX 17,500 per bird', status: 'active' },
  { id: 'live-small', listingId: 'listing-small', title: 'Broilers, small order welcome', sellerName: 'Sample Farm F', district: 'Kabale', priceLabel: 'UGX 18,500 per bird', status: 'active' },
];

const guideSeed: KnowledgeGuide[] = [
  { id: 'guide-water-hot', title: 'Giving water in hot weather', category: 'housing', status: 'in_review', reviewerId: null, reviewerName: null, dueAt: daysAhead(6), requiresVeterinaryReview: true, sourceConfirmed: true, reviewDateSet: true, veterinarySignoff: false },
  { id: 'guide-weigh-birds', title: 'Weighing a sample of birds', category: 'records', status: 'in_review', reviewerId: 'reviewer-1', reviewerName: 'Reviewer 1', dueAt: daysAhead(1), requiresVeterinaryReview: false, sourceConfirmed: true, reviewDateSet: true, veterinarySignoff: true },
  { id: 'guide-feed-bags', title: 'Feed bags and kilograms', category: 'feeding', status: 'in_review', reviewerId: 'reviewer-2', reviewerName: 'Reviewer 2', dueAt: daysAhead(2), requiresVeterinaryReview: false, sourceConfirmed: true, reviewDateSet: true, veterinarySignoff: true },
  { id: 'guide-daily-feed', title: 'Keeping a daily feed record', category: 'records', status: 'draft', reviewerId: null, reviewerName: null, dueAt: null, requiresVeterinaryReview: false, sourceConfirmed: false, reviewDateSet: false, veterinarySignoff: false },
  { id: 'guide-water-ventilation', title: 'Water and ventilation basics', category: 'housing', status: 'overdue', reviewerId: 'reviewer-1', reviewerName: 'Reviewer 1', dueAt: daysAgo(14), requiresVeterinaryReview: true, sourceConfirmed: true, reviewDateSet: true, veterinarySignoff: true },
];

const reviewers: AdminReviewer[] = [
  { id: 'reviewer-1', displayName: 'Reviewer 1', isVeterinaryQualified: false },
  { id: 'reviewer-2', displayName: 'Reviewer 2', isVeterinaryQualified: false },
  { id: 'vet-reviewer', displayName: 'Qualified veterinary reviewer', isVeterinaryQualified: true },
];

const healthSyncChart = chart(
  daysAgoDates(7, 5),
  [{ id: 'syncSuccess', values: [96, 98, 97, 99, 98.6] }],
  95,
);

const initialAuditEntries: AdminAuditEntry[] = [
  { id: 'audit-1', createdAt: hoursAgo(2), actor: 'Moderator A', action: 'listing_removed', target: 'Broilers, mixed sizes', reason: 'Not a poultry listing, 2 reports' },
  { id: 'audit-2', createdAt: hoursAgo(14), actor: 'Reviewer 1', action: 'guide_published', target: 'Feed bags and kilograms', reason: 'Source and date confirmed' },
  { id: 'audit-3', createdAt: hoursAgo(18), actor: 'Owner', action: 'support_access_requested', target: 'Farm F-1042', reason: 'Sync issue, ticket 12' },
  { id: 'audit-4', createdAt: daysAgo(3), actor: 'Owner', action: 'admin_invited', target: 'Moderator B', reason: 'Added as Moderator' },
  { id: 'audit-5', createdAt: daysAgo(4), actor: 'Moderator A', action: 'seller_warned', target: 'Buyer, Kampala', reason: 'Repeated spam enquiries' },
];

const roles: AdminRoleSummary[] = [
  { role: 'owner', peopleCount: 1 },
  { role: 'moderator', peopleCount: 2 },
  { role: 'content_reviewer', peopleCount: 2 },
];

const dataRequests: AdminDataRequest[] = [
  { id: 'request-delete-0613', kind: 'delete', farmId: 'F-0613', requestedAt: daysAgo(6), dueAt: daysAhead(6), status: 'pending' },
  { id: 'request-export-0987', kind: 'export', farmId: 'F-0987', requestedAt: daysAgo(2), dueAt: null, status: 'ready' },
];

function createDemoAdminDataSource(): AdminDataSource {
  let reports = [...initialReports];
  let flaggedListings = [...flaggedSeed];
  let liveListings = [...liveSeed];
  let guides = [...guideSeed];
  let auditEntries = [...initialAuditEntries];
  let roleSummaries = [...roles];
  let requests = [...dataRequests];
  let liveListingCount = 97;
  let nextId = 1;

  function recordAudit(action: AuditAction, target: string, reason: string, actor = 'Admin preview'): void {
    auditEntries = [{
      id: `audit-preview-${nextId++}`,
      createdAt: new Date().toISOString(),
      actor,
      action,
      target,
      reason,
    }, ...auditEntries];
  }

  return {
    mode: 'demo',
    async getOverview(period) {
      return period === '7d' ? overview7Day : overview30Day;
    },
    async getHealth() {
      return {
        syncSuccessPercent: 98.6,
        waitingToSync: 214,
        stuckRecords: 14,
        oldestWaitingAt: daysAgo(2, 4),
        oldestWaitingDeviceCount: 1,
        apiErrorPercent: 0.4,
        p95LatencyMs: 420,
        latencyTargetMs: 800,
        syncChart: healthSyncChart,
        services: [
          { id: 'api', state: 'normal' },
          { id: 'database', state: 'normal' },
          { id: 'file_storage', state: 'normal' },
          { id: 'backups', state: 'normal', lastRunAt: todayAt(3, 0) },
          { id: 'push_email', state: 'normal' },
        ],
        syncIssues: [
          { id: 'issue-network', cause: 'network_timeout', recordCount: 9, farmCount: 6, oldestAt: hoursAgo(26), action: 'retry' },
          { id: 'issue-conflict', cause: 'conflict', recordCount: 3, farmCount: 3, oldestAt: daysAgo(3), action: 'review' },
          { id: 'issue-validation', cause: 'validation', recordCount: 2, farmCount: 2, oldestAt: hoursAgo(30), action: 'inspect' },
        ],
        appVersions: [
          { version: '1.3.0', farmCount: 783, sharePercent: 61, status: 'current' },
          { version: '1.2.4', farmCount: 412, sharePercent: 32, status: 'supported' },
          { version: '1.1.x', farmCount: 89, sharePercent: 7, status: 'update_needed' },
        ],
      };
    },
    async handleSyncIssue(issueId) {
      const issue = (await this.getHealth()).syncIssues.find((item) => item.id === issueId);
      if (!issue) throw new Error('The sync issue was not found.');
      recordAudit('sync_issue_action', issue.id, `Action requested: ${issue.action}`);
    },
    async getFarms(query) {
      const normalizedSearch = query.search.trim().toLocaleLowerCase();
      const filteredFarms = farmSeed.filter((farm) =>
        (query.district === 'all' || farm.district === query.district) &&
        `${farm.id} ${farm.district}`.toLocaleLowerCase().includes(normalizedSearch),
      );
      return {
        summary: {
          totalFarms: 1284,
          activeFarmers7Days: 412,
          activeFarmersPercent: 32,
          newFarms30Days: 38,
          farmsWithoutRecentRecords: 203,
          farmsWithoutRecentRecordsPercent: 16,
        },
        weeklyActiveFarmers: chart(
          daysAgoDates(14, 5),
          [{ id: 'activeFarmers', values: [260, 302, 345, 381, 412] }],
        ),
        languagePercent: { en: 74, lg: 26 },
        districts: [...districts],
        farms: filteredFarms,
      };
    },
    async requestFarmSupport(farmId, reason) {
      if (!reason.trim()) throw new Error('A support reason is required.');
      if (!farmSeed.some((farm) => farm.id === farmId)) throw new Error('The requested farm was not found.');
      recordAudit('support_access_requested', `Farm ${farmId}`, reason);
    },
    async getModeration() {
      return {
        counts: {
          reports: reports.filter((report) => report.status !== 'resolved').length,
          flaggedListings: flaggedListings.filter((listing) => listing.status !== 'removed').length,
          blockedUsers: blockedSeed.length,
          liveListings: liveListingCount,
        },
        reports: [...reports],
        flaggedListings: [...flaggedListings],
        blockedUsers: [...blockedSeed],
        liveListings: [...liveListings],
      };
    },
    async decideReport(reportId, decision, reason) {
      const report = reports.find((item) => item.id === reportId);
      if (!report) throw new Error('The marketplace report was not found.');
      if (!reason.trim()) throw new Error('A decision reason is required.');
      if (report.status === 'resolved') throw new Error('This marketplace report is already resolved.');
      reports = reports.map((item) => item.id === reportId ? { ...item, status: 'resolved', decision } : item);
      if (decision === 'remove') {
        flaggedListings = flaggedListings.map((item) => item.listingId === report.listingId ? { ...item, status: 'removed' } : item);
        const remainingListings = liveListings.filter((item) => item.listingId !== report.listingId);
        liveListingCount = Math.max(0, liveListingCount - 1);
        liveListings = remainingListings;
      }
      const actions: Record<ReportDecision, AuditAction> = {
        remove: 'listing_removed',
        warn: 'seller_warned',
        dismiss: 'report_dismissed',
      };
      recordAudit(actions[decision], report.listingTitle, reason);
    },
    async getKnowledgeReview() {
      const counts: Record<GuideStatus, number> = { in_review: 0, draft: 0, published: 0, overdue: 0 };
      for (const guide of guides) counts[guide.status] += 1;
      return {
        counts,
        guides: [...guides],
        reviewers: [...reviewers],
      };
    },
    async createGuide(input) {
      const title = input.title.trim();
      if (!title) throw new Error('A guide title is required.');
      const id = `guide-preview-${nextId++}`;
      guides = [{
        id,
        title,
        category: input.category,
        status: 'draft',
        reviewerId: null,
        reviewerName: null,
        dueAt: null,
        requiresVeterinaryReview: input.requiresVeterinaryReview,
        sourceConfirmed: false,
        reviewDateSet: false,
        veterinarySignoff: false,
      }, ...guides];
      recordAudit('guide_created', title, `Category: ${input.category}`);
    },
    async assignReviewer(guideId, reviewerId) {
      const guide = guides.find((item) => item.id === guideId);
      const reviewer = reviewers.find((item) => item.id === reviewerId);
      if (!guide) throw new Error('The knowledge guide was not found.');
      if (guide.status !== 'in_review') throw new Error('Only guides in review can be assigned a reviewer.');
      if (!reviewer) throw new Error('The selected reviewer was not found.');
      if (guide.requiresVeterinaryReview && !reviewer.isVeterinaryQualified) {
        throw new Error('This guide requires a qualified veterinary reviewer.');
      }
      guides = guides.map((item) => item.id === guideId
        ? { ...item, reviewerId: reviewer.id, reviewerName: reviewer.displayName }
        : item);
      recordAudit('guide_reviewer_assigned', guide.title, `Assigned to ${reviewer.displayName}`);
    },
    async publishGuide(guideId) {
      const guide = guides.find((item) => item.id === guideId);
      if (!guide) throw new Error('The knowledge guide was not found.');
      if (guide.status !== 'in_review' || !guide.sourceConfirmed || !guide.reviewDateSet || !guide.reviewerId) {
        throw new Error('Complete the review checklist before publishing this guide.');
      }
      if (guide.requiresVeterinaryReview && !guide.veterinarySignoff) {
        throw new Error('A qualified veterinary sign-off is required before publishing.');
      }
      guides = guides.map((item) => item.id === guideId ? { ...item, status: 'published' } : item);
      recordAudit('guide_published', guide.title, 'Review checklist completed');
    },
    async getAuditAccess() {
      return {
        entries: [...auditEntries],
        roles: [...roleSummaries],
        dataRequests: [...requests],
      };
    },
    async inviteAdmin(email, role) {
      const normalizedEmail = email.trim().toLocaleLowerCase();
      if (!normalizedEmail) throw new Error('An email address is required.');
      roleSummaries = roleSummaries.map((summary) => summary.role === role
        ? { ...summary, peopleCount: summary.peopleCount + 1 }
        : summary);
      recordAudit('admin_invited', normalizedEmail, `Role: ${role}`);
    },
    async reviewDataRequest(requestId) {
      const request = requests.find((item) => item.id === requestId);
      if (!request) throw new Error('The data request was not found.');
      if (request.status === 'in_review') throw new Error('This data request is already being reviewed.');
      requests = requests.map((item) => item.id === requestId ? { ...item, status: 'in_review' } : item);
      recordAudit('data_request_reviewed', `Farm ${request.farmId}`, `Request type: ${request.kind}`);
    },
  };
}

export const demoAdminDataSource = createDemoAdminDataSource();
