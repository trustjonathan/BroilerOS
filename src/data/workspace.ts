export type WorkspaceRecordType =
  | 'losses'
  | 'removal'
  | 'feed'
  | 'feedPurchase'
  | 'weight'
  | 'health'
  | 'water'
  | 'note';

export type WeightUnit = 'kg' | 'g';
export type PhoneSharing = 'ask' | 'never';

export interface FarmerProfile {
  id: string;
  email: string;
  name: string;
  farmName: string;
  district: string;
  phone: string;
  about: string;
}

export interface FarmHouse {
  id: string;
  name: string;
  capacity: number;
  batchId: string | null;
}

export interface WorkspaceFarm {
  id: string;
  name: string;
  district: string;
  region: string;
  houses: FarmHouse[];
}

export interface WorkspaceBatch {
  id: string;
  name: string;
  houseId: string;
  status: 'active' | 'completed';
  placedOn: string;
  targetSale: string;
  placementCount: number;
  birdsAlive: number;
  losses: number;
  feedUsedKg: number;
  averageWeightKg: number;
  cycleDays: number;
}

export interface FarmRecord {
  id: string;
  batchId: string | null;
  date: string;
  type: WorkspaceRecordType;
  detail: string;
  quantity: number | null;
  unit: string;
  status: 'synced' | 'local' | 'sample';
  sampleCount?: number;
}

export interface FarmExpense {
  id: string;
  date: string;
  category: 'feed' | 'transport' | 'labour' | 'other';
  amount: number;
  description: string;
}

export interface FarmSale {
  id: string;
  date: string;
  quantity: number;
  unitPrice: number;
  totalWeightKg: number | null;
  weightBasis: 'live' | 'dressed' | null;
  revenue: number;
  buyer: string;
  payment: 'pending' | 'paid';
}

export type ListingPriceBasis = 'bird' | 'kg-live' | 'kg-dressed';

export interface MarketplaceListing {
  id: string;
  ownerFarmId: string;
  sellerName: string;
  title: string;
  price: number;
  priceBasis: ListingPriceBasis;
  quantity: number;
  averageWeightKg: number | null;
  place: string;
  availableOn: string;
  status: 'active' | 'paused' | 'sold';
}

export interface MarketplaceEnquiry {
  id: string;
  direction: 'incoming' | 'outgoing';
  listingId: string;
  listingTitle: string;
  sellerName: string;
  buyerName: string;
  contact: string;
  message: string;
  createdAt: string;
}

export interface KnowledgeGuide {
  id: string;
  title: string;
  description: string;
  topic: 'feeding' | 'health' | 'housing' | 'records' | 'selling' | 'business';
  body: string;
  source: string;
  reviewedAt: string;
  readMinutes: number;
}

export interface BlockedPerson {
  id: string;
  displayName: string;
  blockedAt: string;
}

export interface WorkspacePreferences {
  theme: 'light' | 'dark' | 'system';
  weightUnit: WeightUnit;
  dailyReminder: boolean;
  reminderTime: string;
  enquiryReplies: boolean;
  phoneSharing: PhoneSharing;
}

export interface WorkspaceTask {
  id: string;
  kind: 'weigh' | 'feed' | 'review';
  dueOn: string;
}

export interface UserWorkspaceSnapshot {
  farmer: FarmerProfile;
  farm: WorkspaceFarm;
  batches: WorkspaceBatch[];
  records: FarmRecord[];
  expenses: FarmExpense[];
  sales: FarmSale[];
  listings: MarketplaceListing[];
  enquiries: MarketplaceEnquiry[];
  guides: KnowledgeGuide[];
  savedGuideIds: string[];
  blockedPeople: BlockedPerson[];
  preferences: WorkspacePreferences;
  tasks: WorkspaceTask[];
  photoCount: number;
}

export interface NewRecord {
  date: string;
  type: WorkspaceRecordType;
  detail: string;
  quantity: number | null;
  unit: string;
  sampleCount?: number;
  purchaseAmount?: number;
}

export interface NewBatch {
  name: string;
  placedOn: string;
  placementCount: number;
  houseId: string;
  targetSale?: string;
}

export interface NewListing {
  title: string;
  quantity: number;
  price: number;
  priceBasis: ListingPriceBasis;
  place: string;
  availableOn: string;
  averageWeightKg: number | null;
}

export interface NewEnquiry {
  listingId: string;
  buyerName: string;
  contact: string;
  message: string;
}

export interface NewExpense {
  date: string;
  category: FarmExpense['category'];
  amount: number;
  description: string;
}

export interface NewSale {
  date: string;
  quantity: number;
  unitPrice: number;
  totalWeightKg: number | null;
  weightBasis: FarmSale['weightBasis'];
  revenue: number;
  buyer: string;
  payment: FarmSale['payment'];
}

export interface UserWorkspaceDataSource {
  readonly mode: 'demo' | 'live';
  getSnapshot(): Promise<UserWorkspaceSnapshot>;
  updateProfile(profile: FarmerProfile): Promise<void>;
  updatePreferences(preferences: Partial<WorkspacePreferences>): Promise<void>;
  createRecord(record: NewRecord): Promise<void>;
  retryRecord(recordId: string): Promise<void>;
  createBatch(batch: NewBatch): Promise<void>;
  createExpense(expense: NewExpense): Promise<void>;
  createSale(sale: NewSale): Promise<void>;
  createListing(listing: NewListing): Promise<void>;
  createEnquiry(enquiry: NewEnquiry): Promise<void>;
  saveGuide(guideId: string): Promise<void>;
  removeSavedGuide(guideId: string): Promise<void>;
  removeAllSavedGuides(): Promise<void>;
  unblockPerson(personId: string): Promise<void>;
}

function localDateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateOffsetFrom(value: string, days: number): string {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function makeInitialSnapshot(): UserWorkspaceSnapshot {
  const farmId = 'farm-hillview';
  const batchId = 'batch-a';
  const placedOn = localDateOffset(-24);
  const targetSale = localDateOffset(18);
  return {
    farmer: {
      id: 'farmer-sample',
      email: 'sample@example.com',
      name: 'Sample Farmer',
      farmName: 'Hillview Farm',
      district: 'Wakiso',
      phone: '',
      about: 'Broiler farm supplying Wakiso and nearby districts.',
    },
    farm: {
      id: farmId,
      name: 'Hillview Farm',
      district: 'Wakiso',
      region: 'Central Region',
      houses: [
        { id: 'house-1', name: 'House 1', capacity: 600, batchId },
        { id: 'house-2', name: 'House 2', capacity: 400, batchId: null },
      ],
    },
    batches: [{
      id: batchId,
      name: 'Batch A',
      houseId: 'house-1',
      status: 'active',
      placedOn,
      targetSale,
      placementCount: 500,
      birdsAlive: 482,
      losses: 18,
      feedUsedKg: 540,
      averageWeightKg: 1.12,
      cycleDays: 42,
    }],
    records: [
      { id: 'record-feed-1', batchId, date: localDateOffset(-2), type: 'feed', detail: 'Morning and evening', quantity: 54, unit: 'kg', status: 'sample' },
      { id: 'record-loss-1', batchId, date: localDateOffset(-2), type: 'losses', detail: 'Found in House 1', quantity: 1, unit: 'bird', status: 'sample' },
      { id: 'record-weight-1', batchId, date: localDateOffset(-3), type: 'weight', detail: 'Sample average', quantity: 1.12, unit: 'kg', sampleCount: 20, status: 'sample' },
      { id: 'record-feed-2', batchId, date: localDateOffset(-3), type: 'feed', detail: 'Grower feed', quantity: 52, unit: 'kg', status: 'sample' },
      { id: 'record-water-1', batchId, date: localDateOffset(-1), type: 'water', detail: 'Daily water check', quantity: 160, unit: 'l', status: 'local' },
    ],
    expenses: [
      { id: 'expense-feed-1', date: localDateOffset(-16), category: 'feed', amount: 1_200_000, description: 'Starter feed' },
      { id: 'expense-feed-2', date: localDateOffset(-8), category: 'feed', amount: 1_050_000, description: 'Grower feed' },
      { id: 'expense-chicks', date: localDateOffset(-24), category: 'other', amount: 700_000, description: 'Day-old chicks' },
      { id: 'expense-health', date: localDateOffset(-18), category: 'other', amount: 200_000, description: 'Vaccination and supplies' },
    ],
    sales: [],
    listings: [
      { id: 'listing-hillview-1', ownerFarmId: farmId, sellerName: 'Hillview Farm', title: 'Broilers, ready to sell', price: 18_000, priceBasis: 'bird', quantity: 120, averageWeightKg: 1.8, place: 'Wakiso', availableOn: localDateOffset(12), status: 'active' },
      { id: 'listing-sample-b', ownerFarmId: 'farm-sample-b', sellerName: 'Sample Farm B', title: 'Broilers, mixed sizes', price: 9_500, priceBasis: 'kg-live', quantity: 300, averageWeightKg: 1.6, place: 'Kabale', availableOn: localDateOffset(14), status: 'active' },
      { id: 'listing-sample-c', ownerFarmId: 'farm-sample-c', sellerName: 'Sample Farm C', title: 'Broilers for the festive season', price: 20_000, priceBasis: 'bird', quantity: 60, averageWeightKg: 2, place: 'Kampala', availableOn: localDateOffset(10), status: 'active' },
      { id: 'listing-sample-d', ownerFarmId: 'farm-sample-d', sellerName: 'Sample Farm D', title: 'Broilers, large batch', price: 17_500, priceBasis: 'bird', quantity: 500, averageWeightKg: null, place: 'Mbarara', availableOn: localDateOffset(20), status: 'active' },
      { id: 'listing-sample-e', ownerFarmId: 'farm-sample-e', sellerName: 'Sample Farm E', title: 'Dressed broilers', price: 14_000, priceBasis: 'kg-dressed', quantity: 80, averageWeightKg: 1.4, place: 'Entebbe', availableOn: localDateOffset(11), status: 'active' },
      { id: 'listing-sample-f', ownerFarmId: 'farm-sample-f', sellerName: 'Sample Farm F', title: 'Broilers, small order welcome', price: 18_500, priceBasis: 'bird', quantity: 40, averageWeightKg: null, place: 'Kabale', availableOn: localDateOffset(0), status: 'active' },
    ],
    enquiries: [],
    guides: [],
    savedGuideIds: [],
    blockedPeople: [],
    preferences: {
      theme: 'light',
      weightUnit: 'kg',
      dailyReminder: true,
      reminderTime: '18:00',
      enquiryReplies: true,
      phoneSharing: 'ask',
    },
    tasks: [
      { id: 'task-weigh', kind: 'weigh', dueOn: localDateOffset(1) },
      { id: 'task-feed', kind: 'feed', dueOn: localDateOffset(3) },
      { id: 'task-review', kind: 'review', dueOn: localDateOffset(11) },
    ],
    photoCount: 0,
  };
}

function cloneSnapshot(snapshot: UserWorkspaceSnapshot): UserWorkspaceSnapshot {
  return structuredClone(snapshot);
}

function requireNumber(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be greater than zero.`);
}

function regionForDistrict(district: string): string {
  if (['Wakiso', 'Kampala', 'Entebbe'].includes(district)) return 'Central Region';
  if (['Mbarara', 'Kabale'].includes(district)) return 'Western Region';
  return 'Uganda';
}

export function createDemoUserWorkspaceDataSource(): UserWorkspaceDataSource {
  const snapshot = makeInitialSnapshot();
  const mode = 'demo';
  let nextId = 1;
  const newId = (prefix: string) => `${prefix}-preview-${nextId++}`;

  return {
    mode,
    async getSnapshot() {
      return cloneSnapshot(snapshot);
    },
    async updateProfile(profile) {
      if (!profile.name.trim() || !profile.farmName.trim() || !profile.district.trim()) {
        throw new Error('Name, farm name, and district are required.');
      }
      snapshot.farmer = { ...profile, name: profile.name.trim() };
      snapshot.farmer.farmName = profile.farmName.trim();
      snapshot.farmer.district = profile.district;
      snapshot.farm.name = profile.farmName.trim();
      snapshot.farm.district = profile.district;
      snapshot.farm.region = regionForDistrict(snapshot.farm.district);
      for (const listing of snapshot.listings.filter((item) => item.ownerFarmId === snapshot.farm.id)) {
        listing.sellerName = snapshot.farm.name;
        listing.place = snapshot.farm.district;
      }
    },
    async updatePreferences(preferences) {
      if (preferences.reminderTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(preferences.reminderTime)) {
        throw new Error('Reminder time must use a valid 24-hour time.');
      }
      snapshot.preferences = { ...snapshot.preferences, ...preferences };
    },
    async createRecord(record) {
      if (!record.date || !record.type) throw new Error('A date and record type are required.');
      if (record.quantity !== null) requireNumber(record.quantity, 'Quantity');
      const normalizedRecord = record.type === 'weight' && record.unit.toLowerCase() === 'g'
        ? { ...record, quantity: record.quantity === null ? null : record.quantity / 1000, unit: 'kg' }
        : record;
      if ((record.type === 'losses' || record.type === 'removal') && record.quantity !== null && !Number.isInteger(record.quantity)) {
        throw new Error('Bird counts must be whole numbers.');
      }
      if (record.sampleCount !== undefined) requireNumber(record.sampleCount, 'Sample count');
      if (record.sampleCount !== undefined && !Number.isInteger(record.sampleCount)) throw new Error('Sample count must be a whole number.');
      if (record.type === 'feedPurchase') {
        if (record.purchaseAmount === undefined) throw new Error('A feed purchase amount is required.');
        requireNumber(record.purchaseAmount, 'Feed purchase amount');
      }
      const batch = snapshot.batches.find((item) => item.status === 'active');
      if (batch && (record.type === 'losses' || record.type === 'removal') && record.quantity !== null && record.quantity > batch.birdsAlive) {
        throw new Error('Bird count cannot exceed the active flock.');
      }
      const { purchaseAmount, ...recordEntry } = normalizedRecord;
      snapshot.records.unshift({ ...recordEntry, batchId: batch?.id ?? null, id: newId('record'), status: 'local' });
      if (record.type === 'feedPurchase' && purchaseAmount !== undefined) {
        snapshot.expenses.unshift({
          id: newId('expense'),
          date: record.date,
          category: 'feed',
          amount: purchaseAmount,
          description: record.detail,
        });
      }
      if (!batch || record.quantity === null) return;
      if (record.type === 'losses' || record.type === 'removal') {
        batch.birdsAlive -= record.quantity;
        if (record.type === 'losses') batch.losses += record.quantity;
      } else if (record.type === 'feed' && record.unit.toLowerCase() === 'kg') {
        batch.feedUsedKg += record.quantity;
      } else if (record.type === 'weight') {
        batch.averageWeightKg = record.unit.toLowerCase() === 'g' ? record.quantity / 1000 : record.quantity;
      }
    },
    async retryRecord(recordId) {
      if (mode === 'demo') throw new Error('Record sync is not connected in this preview.');
      const record = snapshot.records.find((item) => item.id === recordId);
      if (!record) throw new Error('The record was not found.');
      record.status = 'synced';
    },
    async createBatch(input) {
      if (!input.name.trim()) throw new Error('A batch name is required.');
      requireNumber(input.placementCount, 'Initial bird count');
      if (!Number.isInteger(input.placementCount)) throw new Error('Initial bird count must be a whole number.');
      const house = snapshot.farm.houses.find((item) => item.id === input.houseId);
      if (!house) throw new Error('The selected house was not found.');
      if (house.batchId) throw new Error('The selected house already has an active batch.');
      const id = newId('batch');
      snapshot.batches.push({
        id,
        name: input.name.trim(),
        houseId: house.id,
        status: 'active',
        placedOn: input.placedOn,
        targetSale: input.targetSale || dateOffsetFrom(input.placedOn, 42),
        placementCount: Math.floor(input.placementCount),
        birdsAlive: Math.floor(input.placementCount),
        losses: 0,
        feedUsedKg: 0,
        averageWeightKg: 0,
        cycleDays: 42,
      });
      house.batchId = id;
    },
    async createExpense(expense) {
      requireNumber(expense.amount, 'Expense amount');
      snapshot.expenses.unshift({ ...expense, id: newId('expense') });
    },
    async createSale(sale) {
      requireNumber(sale.quantity, 'Sale quantity');
      if (!Number.isInteger(sale.quantity)) throw new Error('Bird counts must be whole numbers.');
      requireNumber(sale.unitPrice, 'Unit price');
      requireNumber(sale.revenue, 'Sale revenue');
      if (sale.totalWeightKg !== null) {
        requireNumber(sale.totalWeightKg, 'Total weight');
        if (!sale.weightBasis) throw new Error('Choose a weight basis for the recorded weight.');
      }
      const batch = snapshot.batches.find((item) => item.status === 'active');
      if (batch && sale.quantity > batch.birdsAlive) throw new Error('Sale quantity cannot exceed the active flock.');
      snapshot.sales.unshift({ ...sale, id: newId('sale') });
      if (batch) {
        batch.birdsAlive -= sale.quantity;
        if (batch.birdsAlive === 0) {
          batch.status = 'completed';
          const house = snapshot.farm.houses.find((item) => item.id === batch.houseId);
          if (house?.batchId === batch.id) house.batchId = null;
        }
      }
    },
    async createListing(input) {
      requireNumber(input.quantity, 'Listing quantity');
      if (!Number.isInteger(input.quantity)) throw new Error('Listing quantity must be a whole number.');
      requireNumber(input.price, 'Listing price');
      if (input.averageWeightKg !== null) requireNumber(input.averageWeightKg, 'Average weight');
      const title = input.title.trim();
      if (!title) throw new Error('A listing title is required.');
      snapshot.listings.unshift({
        id: newId('listing'),
        ownerFarmId: snapshot.farm.id,
        sellerName: snapshot.farm.name,
        title,
        price: input.price,
        priceBasis: input.priceBasis,
        quantity: Math.floor(input.quantity),
        averageWeightKg: input.averageWeightKg,
        place: input.place.trim() || snapshot.farm.district,
        availableOn: input.availableOn || localDateOffset(0),
        status: 'active',
      });
    },
    async createEnquiry(input) {
      const listing = snapshot.listings.find((item) => item.id === input.listingId);
      if (!listing) throw new Error('The listing was not found.');
      if (!input.buyerName.trim() || !input.contact.trim() || !input.message.trim()) {
        throw new Error('Name, contact details, and a message are required.');
      }
      snapshot.enquiries.unshift({
        id: newId('enquiry'),
        direction: 'outgoing',
        listingId: listing.id,
        listingTitle: listing.title,
        sellerName: listing.sellerName,
        buyerName: input.buyerName.trim(),
        contact: input.contact.trim(),
        message: input.message.trim(),
        createdAt: new Date().toISOString(),
      });
    },
    async saveGuide(guideId) {
      if (!snapshot.guides.some((guide) => guide.id === guideId)) throw new Error('The guide was not found.');
      if (!snapshot.savedGuideIds.includes(guideId)) snapshot.savedGuideIds.push(guideId);
    },
    async removeSavedGuide(guideId) {
      snapshot.savedGuideIds = snapshot.savedGuideIds.filter((id) => id !== guideId);
    },
    async removeAllSavedGuides() {
      snapshot.savedGuideIds = [];
    },
    async unblockPerson(personId) {
      snapshot.blockedPeople = snapshot.blockedPeople.filter((person) => person.id !== personId);
    },
  };
}

export const demoUserWorkspaceDataSource = createDemoUserWorkspaceDataSource();

export function getBatchAge(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  const placed = Date.UTC(year, month - 1, day);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(1, Math.floor((today - placed) / 86_400_000) + 1);
}

export function formatUgx(amount: number): string {
  return `UGX ${new Intl.NumberFormat('en-UG').format(amount)}`;
}

export function formatWorkspaceDate(value: string, language = 'en'): string {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  const locale = language === 'lg' ? 'lg-UG' : 'en-UG';
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(year, month - 1, day));
}

export function formatRecordQuantity(record: FarmRecord, weightUnit: WeightUnit): string {
  if (record.quantity === null) return '—';
  if (record.type === 'weight' && weightUnit === 'g') {
    return `${new Intl.NumberFormat().format(Math.round(record.quantity * 1000))} g`;
  }
  const quantity = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(record.quantity);
  return `${quantity}${record.unit ? ` ${record.unit}` : ''}`;
}
