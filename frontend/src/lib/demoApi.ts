/* eslint-disable @typescript-eslint/no-explicit-any -- flexible JSON records mirror the demo API payloads. */
import type { AtlasRole, DutyQuote, PublicUser } from '@verifymart/shared';

const DEMO_PASSWORD = 'Demo@12345';
const STATE_KEY = 'verifymart.demo.state.v1';
const SESSION_KEY = 'verifymart.demo.session.v1';
type Role = AtlasRole;
type Row = Record<string, any>;
type DemoState = {
  users: Row[];
  merchants: Row[];
  products: Row[];
  orders: Row[];
  threats: Row[];
  hubs: Row[];
  tariffRules: Row[];
  inventoryAdjustments: Row[];
  audit: Row[];
  settings: Row;
};
const now = () => new Date().toISOString();
const copy = <T,>(value: T): T => value === undefined ? value : JSON.parse(JSON.stringify(value)) as T;
const round = (value: number) => Math.round(value * 100) / 100;
const makeId = (prefix: string) => prefix + '-' + Math.random().toString(36).slice(2, 9).toUpperCase();

function digest(seed: string): string {
  let n = 2166136261;
  let out = '';
  for (let i = 0; i < 64; i += 1) {
    n ^= seed.charCodeAt(i % seed.length) + i;
    n = Math.imul(n, 16777619) >>> 0;
    out += (n % 16).toString(16);
  }
  return out;
}

function createSeed(): DemoState {
  const createdAt = new Date(Date.now() - 12 * 86400000).toISOString();
  const roles: Array<{ id: string; name: string; email: string; role: Role }> = [
    { id: 'usr-demo-admin', name: 'Demo Administrator', email: 'admin@verifymart.ai', role: 'admin' },
    { id: 'usr-demo-merchant', name: 'Auralis Supply Team', email: 'merchant@verifymart.ai', role: 'merchant' },
    { id: 'usr-demo-inventory', name: 'Warehouse Manager', email: 'inventory@verifymart.ai', role: 'inventory_manager' },
    { id: 'usr-demo-operator', name: 'Operations Auditor', email: 'auditor@verifymart.ai', role: 'operator' },
    { id: 'usr-demo-shopper', name: 'Demo Shopper', email: 'shopper@verifymart.ai', role: 'shopper' },
    { id: 'usr-demo-pending', name: 'Pending Supplier', email: 'pending@verifymart.ai', role: 'merchant' }
  ];
  const users = roles.map((user, index) => ({
    ...user, password: DEMO_PASSWORD, createdAt, lastLogin: index === 4 ? now() : null, disabledAt: null
  }));
  const merchants = [
    { _id: 'mrc-demo-01', userId: 'usr-demo-merchant', businessName: 'Auralis Supply Co.', country: 'PK', status: 'approved', trustScore: 842, createdAt, updatedAt: now() },
    { _id: 'mrc-demo-02', userId: 'usr-demo-pending', businessName: 'Northstar Imports', country: 'PK', status: 'pending', trustScore: 0, createdAt, updatedAt: now() }
  ];
  const catalogue: Array<[string,string,string,string,string,number,number,number,number,string,string]> = [
    ['AUD-001','Studio Monitor Headphones','Auralis','Audio and Studio','8518.30.20',349,5,42,96,'HUB-ZRH','1505740420928-5e560c06d30e'],
    ['AUD-002','Reference Studio DAC','Auralis','Audio and Studio','8518.40.20',429,5,8,98,'HUB-ZRH','1511379938547-c1f69419868d'],
    ['AUD-003','Wireless Master Headphones','Northstar Audio','Audio and Studio','8518.30.20',279,5,26,95,'HUB-NYC','1518441902117-f0a3a4a9d4d8'],
    ['HOR-004','Automatic Dress Watch','Meridian','Precision Horology','9102.11.00',1280,4,9,99,'HUB-ZRH','1523275335684-37898b6baf30'],
    ['HOR-005','GMT Explorer Watch','Meridian','Precision Horology','9102.21.00',1890,4,3,97,'HUB-DXB','1524592094714-0f0654e20314'],
    ['EDG-009','Edge Inference Module','Nexora','Edge Computing','8471.50.00',612,0,25,98,'HUB-SIN','1498050108023-c5249f4df085'],
    ['EDG-010','Compact AI Accelerator','Nexora','Edge Computing','8471.50.00',845,0,7,97,'HUB-SIN','1516575150278-77136aed6920'],
    ['OPT-013','Mirrorless Prime Lens','Lumina Optics','Optics and Gear','9002.11.00',890,3,13,99,'HUB-ZRH','1516035069371-29a1b244cc32']
  ];
  const products: Row[] = catalogue.map((row, index) => {
    const [sku, name, brand, category, hsCode, priceUsd, dutyRatePct, stock, authenticityScore, originHubId, photo] = row;
    const id = 'p_' + sku.toLowerCase().replace('-', '_');
    const batchHash = digest(sku + ':' + name + ':' + brand);
    const stages = ['Factory record submitted', 'Quality inspection recorded', 'Hub custody scan', 'Dispatch checkpoint'];
    const provenanceEvents = stages.map((stage, step) => ({
      id: 'evt-' + sku.toLowerCase() + '-' + (step + 1),
      stage, hubId: step === 0 ? originHubId : ['HUB-ZRH','HUB-DXB','HUB-KHI','HUB-SIN'][step],
      occurredAt: new Date(Date.now() - (4 - step) * 86400000 - index * 60000).toISOString(),
      hash: digest(batchHash + ':' + stage), simulated: true
    }));
    return {
      id, _id: id, sku, batchReference: 'BATCH-' + sku, batchHash, hsCode, name, brand, category,
      priceUsd, dutyRatePct, stock, reorderThreshold: 5, originHubId, authenticityScore,
      slaHours: 24 + index, imageUrl: 'https://images.unsplash.com/photo-' + photo + '?auto=format&fit=crop&w=900&q=80',
      status: stock <= 5 ? 'low_stock' : 'verified', listingStatus: 'published', merchantId: null,
      provenanceEvents, managedBy: 'platform', createdAt, updatedAt: now()
    };
  });
  const merchantProducts: Row[] = [
    {
      id: 'p_merchant_aud_01', _id: 'p_merchant_aud_01', sku: 'AUR-101', batchReference: 'AUR-BATCH-101',
      batchHash: digest('AUR-101-Auralis-Supply'), hsCode: '8518.30.20', name: 'Reference Studio Headset',
      brand: 'Auralis', category: 'Audio and Studio', priceUsd: 389, dutyRatePct: 5, stock: 18,
      reorderThreshold: 5, originHubId: 'HUB-ZRH', authenticityScore: 98, slaHours: 36,
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
      status: 'verified', listingStatus: 'published', merchantId: 'mrc-demo-01',
      provenanceEvents: [], managedBy: 'merchant', createdAt, updatedAt: now()
    },
    {
      id: 'p_merchant_aud_02', _id: 'p_merchant_aud_02', sku: 'AUR-102', batchReference: 'AUR-BATCH-102',
      batchHash: digest('AUR-102-Auralis-Supply'), hsCode: '8518.40.20', name: 'Compact Reference Amplifier',
      brand: 'Auralis', category: 'Audio and Studio', priceUsd: 249, dutyRatePct: 5, stock: 4,
      reorderThreshold: 5, originHubId: 'HUB-ZRH', authenticityScore: 94, slaHours: 48,
      imageUrl: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=900&q=80',
      status: 'verified', listingStatus: 'draft', merchantId: 'mrc-demo-01',
      provenanceEvents: [], managedBy: 'merchant', createdAt, updatedAt: now()
    }
  ];
  products.push(...merchantProducts);
  const hubs = [
    { _id: 'HUB-NYC', id: 'HUB-NYC', code: 'HUB-NYC', name: 'New York', x: 0.18, y: 0.31, latencyMs: 42, status: 'online', queueDepth: 8 },
    { _id: 'HUB-ZRH', id: 'HUB-ZRH', code: 'HUB-ZRH', name: 'Zurich', x: 0.42, y: 0.24, latencyMs: 34, status: 'online', queueDepth: 12 },
    { _id: 'HUB-DXB', id: 'HUB-DXB', code: 'HUB-DXB', name: 'Dubai', x: 0.61, y: 0.46, latencyMs: 51, status: 'online', queueDepth: 19 },
    { _id: 'HUB-SIN', id: 'HUB-SIN', code: 'HUB-SIN', name: 'Singapore', x: 0.82, y: 0.67, latencyMs: 39, status: 'online', queueDepth: 7 },
    { _id: 'HUB-KHI', id: 'HUB-KHI', code: 'HUB-KHI', name: 'Karachi', x: 0.69, y: 0.72, latencyMs: 146, status: 'warning', queueDepth: 31 }
  ];
  const tariffBases: Row[] = [
    ['US',400,800],['UK',450,2000],['EU',500,1900],['AE',500,500],['PK',1000,1800],['SG',300,900]
  ].map(([country,dutyRateBps,vatRateBps]) => ({
    _id: 'tariff_' + String(country).toLowerCase(), hsPrefix: '', country, dutyRateBps, vatRateBps,
    vatIncludesCarrier: true, source: 'DEMO FIXTURE'
  }));
  const orders = [
    {
      id: 'ord-demo-2048', receiptId: 'VM-DEMO-2048', shopperName: 'Demo Shopper', userId: 'usr-demo-shopper',
      destination: 'PK', total: 425.76, totalUsd: 425.76, state: 'held', createdAt: now(),
      items: [{ productId: products[0]!.id, sku: products[0]!.sku, name: products[0]!.name, quantity: 1 }]
    },
    {
      id: 'ord-demo-2019', receiptId: 'VM-DEMO-2019', shopperName: 'Demo Shopper', userId: 'usr-demo-shopper',
      destination: 'PK', total: 914.2, totalUsd: 914.2, state: 'released', createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      items: [{ productId: 'p_merchant_aud_01', sku: 'AUR-101', name: 'Reference Studio Headset', quantity: 2 }]
    }
  ];
  return {
    users, merchants, products, orders, hubs, tariffRules: tariffBases,
    threats: [
      { id: 'threat-low-stock', type: 'Low stock', severity: 'WARN', detectedAt: now(), productId: products[4]!.id, sku: products[4]!.sku, name: products[4]!.name, stock: products[4]!.stock, reorderThreshold: 5, authenticityScore: products[4]!.authenticityScore },
      { id: 'threat-auth-review', type: 'Counterfeit signal', severity: 'CRITICAL', detectedAt: now(), productId: products[2]!.id, sku: products[2]!.sku, name: products[2]!.name, stock: products[2]!.stock, reorderThreshold: 5, authenticityScore: 91 },
      { id: 'threat-merchant-low-stock', type: 'Low stock', severity: 'WARN', detectedAt: now(), productId: merchantProducts[1]!.id, sku: merchantProducts[1]!.sku, name: merchantProducts[1]!.name, stock: merchantProducts[1]!.stock, reorderThreshold: 5, authenticityScore: merchantProducts[1]!.authenticityScore }
    ],
    inventoryAdjustments: [
      { id: 'adj-demo-01', sku: 'AUD-001', productId: products[0]!.id, delta: 12, reason: 'Opening demo stock reconciliation', actor: 'Inventory Manager', createdAt },
      { id: 'adj-demo-02', sku: 'HOR-005', productId: products[4]!.id, delta: -2, reason: 'Sample pick-pack activity', actor: 'Inventory Manager', createdAt }
    ],
    audit: [
      { id: 'audit-01', actor: 'System', action: 'DEMO_DATASET_INITIALIZED', target: 'catalogue', details: 'Sample supplier, product and provenance records loaded.', createdAt },
      { id: 'audit-02', actor: 'Auralis Supply Team', action: 'LISTING_PUBLISHED', target: 'AUR-101', details: 'A demo product listing was published.', createdAt },
      { id: 'audit-03', actor: 'Demo Shopper', action: 'ORDER_CREATED', target: 'ord-demo-2048', details: 'Simulated escrow order created.', createdAt }
    ],
    settings: { authenticityConfidenceFloor: 92, customsSurgeBuffer: 15, maxEscrowHoldHours: 72 }
  };
}

function readState(): DemoState {
  try {
    const saved = window.localStorage.getItem(STATE_KEY);
    if (saved) return JSON.parse(saved) as DemoState;
  } catch {
    // A fresh in-memory copy is used when browser storage is unavailable.
  }
  const state = createSeed();
  saveState(state);
  return state;
}
function saveState(state: DemoState): void {
  try { window.localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* Demo remains usable in memory for this page session. */ }
}
function getSession(): { userId: string; token: string } | null {
  try { return JSON.parse(window.localStorage.getItem(SESSION_KEY) ?? 'null') as { userId: string; token: string } | null; }
  catch { return null; }
}
function setSession(user: Row): string {
  const token = 'demo.' + user.id + '.' + Date.now();
  try { window.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id, token })); } catch { /* Ignore disabled browser storage. */ }
  return token;
}
function clearSession(): void {
  try { window.localStorage.removeItem(SESSION_KEY); } catch { /* Ignore disabled browser storage. */ }
}
function publicUser(user: Row): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}
function findCurrentUser(state: DemoState): Row | null {
  const session = getSession();
  if (!session) return null;
  return state.users.find(user => user.id === session.userId && !user.disabledAt) ?? null;
}
function requireUser(state: DemoState): Row {
  const user = findCurrentUser(state);
  if (!user) throw new Error('Please sign in to continue.');
  return user;
}
function requireRole(state: DemoState, allowed: Role[]): Row {
  const user = requireUser(state);
  if (!allowed.includes(user.role)) throw new Error('This demo action is not available for your selected role.');
  return user;
}
function addAudit(state: DemoState, actor: string, action: string, target: string, details: string): void {
  state.audit.unshift({ id: makeId('audit'), actor, action, target, details, createdAt: now() });
  state.audit = state.audit.slice(0, 500);
}
function parseBody(options: RequestInit): Row {
  if (typeof options.body !== 'string' || !options.body) return {};
  try { return JSON.parse(options.body) as Row; } catch { return {}; }
}
function csvCell(value: unknown): string {
  const text = String(value ?? '');
  return '"' + text.replaceAll('"', '""') + '"';
}
function metrics(state: DemoState): Row {
  const liveProducts = state.products.filter(product => product.listingStatus === 'published');
  const hubAllocation = state.hubs.map(hub => {
    const stock = liveProducts.filter(product => product.originHubId === hub.code);
    return { hubId: hub.code, name: hub.name, products: stock.length, units: stock.reduce((sum, product) => sum + product.stock, 0) };
  });
  return {
    escrowGmv: round(state.orders.filter(order => order.state !== 'refunded').reduce((sum, order) => sum + order.total, 0)),
    verifiedOrders: state.orders.length,
    verifiedProducts: liveProducts.filter(product => product.status === 'verified').length,
    totalProducts: liveProducts.length,
    slaHealth: null,
    openThreats: state.threats.length,
    hubs: state.hubs,
    hubAllocation,
    velocity: Array.from({ length: 30 }, (_, index) => ({
      minute: 30 - index,
      orders: (index * 7 + 3) % 11,
      verifications: (index * 5 + 4) % 14
    }))
  };
}
function publicMetrics(state: DemoState): Row {
  const m = metrics(state);
  return {
    api: { status: 'ok', p95LatencyMs: 6, requests: 1842, errors: 3 },
    database: {
      products: m.totalProducts,
      batchProvenanceRecords: state.products.reduce((sum, product) => sum + (product.provenanceEvents?.length ?? 0), 0),
      registeredSuppliers: state.merchants.length,
      orderRecords: state.orders.length
    }
  };
}
function quoteFor(state: DemoState, input: Row): DutyQuote {
  const destination = String(input.destinationCountry ?? 'PK') as DutyQuote['destinationCountry'];
  const items = Array.isArray(input.items) ? input.items as Array<{ productId: string; quantity: number }> : [];
  if (!items.length) throw new Error('Add at least one product to calculate a demo estimate.');
  const countryRates: Record<string, { duty: number; vat: number }> = {
    US: { duty: 0.04, vat: 0.08 }, UK: { duty: 0.045, vat: 0.2 }, EU: { duty: 0.05, vat: 0.19 },
    AE: { duty: 0.05, vat: 0.05 }, PK: { duty: 0.1, vat: 0.18 }, SG: { duty: 0.03, vat: 0.09 }
  };
  const rates = countryRates[destination] ?? countryRates.PK!;
  const lines = items.map(item => {
    const product = state.products.find(candidate => candidate.id === item.productId);
    if (!product) throw new Error('A selected demo product could not be found.');
    const quantity = Math.max(1, Math.min(20, Number(item.quantity) || 1));
    const value = round(product.priceUsd * quantity);
    const hsDigits = String(product.hsCode ?? '').replace(/\D/g, '');
    const applicableRule = state.tariffRules
      .filter(rule => rule.country === destination && (!rule.hsPrefix || hsDigits.startsWith(String(rule.hsPrefix).replace(/\D/g, ''))))
      .sort((a, b) => String(b.hsPrefix ?? '').length - String(a.hsPrefix ?? '').length)[0];
    const dutyRate = applicableRule ? Number(applicableRule.dutyRateBps) / 10000 : rates.duty;
    const vatRate = applicableRule ? Number(applicableRule.vatRateBps) / 10000 : rates.vat;
    const duty = round(value * dutyRate);
    const vat = round((value + duty) * vatRate);
    const carrierFee = round(value * 0.025);
    return { productId: product.id, sku: product.sku, hsCode: product.hsCode, quantity, value, duty, vat, carrierFee };
  });
  const subtotal = round(lines.reduce((sum, line) => sum + line.value, 0));
  const duty = round(lines.reduce((sum, line) => sum + line.duty, 0));
  const vat = round(lines.reduce((sum, line) => sum + line.vat, 0));
  const carrierFee = round(lines.reduce((sum, line) => sum + line.carrierFee, 0));
  const basicTotal = round(subtotal + duty + vat + carrierFee);
  const pakistanDemo = destination === 'PK' ? (() => {
    const acd = round(subtotal * 0.03);
    const regulatory = round(subtotal * 0.02);
    const excise = round(subtotal * 0.01);
    const withholding = round(subtotal * 0.015);
    const platform = round(subtotal * 0.01);
    const exchangeRate = 278.5;
    const components = [
      { key: 'customs-duty', label: 'Customs duty', amountUsd: duty, basis: 'demo-placeholder' as const },
      { key: 'sales-tax', label: 'Sales tax / VAT', amountUsd: vat, basis: 'demo-placeholder' as const },
      { key: 'carrier-fee', label: 'Carrier estimate', amountUsd: carrierFee, basis: 'demo-placeholder' as const },
      { key: 'acd', label: 'Additional customs duty', amountUsd: acd, basis: 'demo-placeholder' as const },
      { key: 'rd', label: 'Regulatory duty', amountUsd: regulatory, basis: 'demo-placeholder' as const },
      { key: 'fed', label: 'Federal excise duty', amountUsd: excise, basis: 'demo-placeholder' as const },
      { key: 'wht', label: 'Withholding tax', amountUsd: withholding, basis: 'demo-placeholder' as const },
      { key: 'platform', label: 'Platform fee', amountUsd: platform, basis: 'demo-placeholder' as const }
    ].map(item => ({ ...item, amountPkr: round(item.amountUsd * exchangeRate) }));
    const extra = round(acd + regulatory + excise + withholding + platform);
    return {
      simulated: true as const,
      disclosure: 'Illustrative demo estimate only. Duty, tax, carrier, platform and USD/PKR values are not official customs/FBR assessments or live market rates.',
      originCountry: String(input.originCountry ?? 'China'),
      destinationCity: String(input.destinationCity ?? 'Karachi'),
      taxProfile: input.taxProfile === 'non-filer' ? 'non-filer' as const : 'filer' as const,
      exchangeRatePkrPerUsd: exchangeRate,
      exchangeRateSource: 'demo-placeholder' as const,
      components,
      totalUsd: round(basicTotal + extra),
      totalPkr: round((basicTotal + extra) * exchangeRate),
      assumptions: { acd: 3, regulatoryDuty: 2, federalExcise: 1, withholding: 1.5, platformFee: 1 }
    };
  })() : undefined;
  return {
    destinationCountry: destination,
    currency: 'USD',
    lines,
    subtotal,
    duty,
    vat,
    carrierFee,
    total: pakistanDemo?.totalUsd ?? basicTotal,
    source: 'seed-tariff-v1',
    formulaVersion: 'landed-cost-v1',
    computedAt: now(),
    ...(pakistanDemo ? { pakistanDemo } : {})
  };
}

export async function demoApiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const state = readState();
  const method = (options.method ?? 'GET').toUpperCase();
  const body = parseBody(options);
  const url = new URL(path, 'http://verifymart.demo');
  const route = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
  const actor = () => findCurrentUser(state)?.name ?? 'Public visitor';
  let result: unknown;

  if (route === 'auth/mode' && method === 'GET') {
    result = { demoMode: true };
  } else if (route === 'auth/refresh' && method === 'POST') {
    const user = findCurrentUser(state);
    if (!user) { clearSession(); throw new Error('No active demo session.'); }
    result = { user: publicUser(user), accessToken: getSession()?.token };
  } else if (route === 'auth/demo-login' && method === 'POST') {
    const role = body.role as Role;
    const user = state.users.find(item => item.role === role && !item.disabledAt);
    if (!user) throw new Error('No demo account is configured for this role.');
    const accessToken = setSession(user);
    user.lastLogin = now();
    addAudit(state, user.name, 'DEMO_LOGIN', user.email, 'Local demo workspace opened.');
    result = { user: publicUser(user), accessToken };
  } else if (route === 'auth/login' && method === 'POST') {
    const user = state.users.find(item => item.email.toLowerCase() === String(body.email ?? '').toLowerCase() && !item.disabledAt);
    if (!user || body.password !== user.password) throw new Error('Use one of the demo emails and the shared demo password.');
    if (body.selectedRole && body.selectedRole !== user.role) throw new Error('The selected role does not match this demo account.');
    user.lastLogin = now();
    result = { user: publicUser(user), accessToken: setSession(user) };
    addAudit(state, user.name, 'LOGIN', user.email, 'Local demo sign-in.');
  } else if (route === 'auth/register' && method === 'POST') {
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!email.includes('@') || state.users.some(user => user.email === email)) throw new Error('Enter a valid, unused email address.');
    if (String(body.password ?? '').length < 10) throw new Error('Use a password with at least 10 characters.');
    const role = (body.role ?? 'shopper') as Role;
    if (!['shopper','merchant','inventory_manager','operator','admin'].includes(role)) throw new Error('Choose a supported demo role.');
    const user = { id: makeId('usr'), name: String(body.name ?? 'Demo User'), email, role, password: String(body.password), createdAt: now(), lastLogin: now(), disabledAt: null };
    state.users.push(user);
    if (role === 'merchant') state.merchants.push({ _id: makeId('mrc'), userId: user.id, businessName: String(body.businessName ?? 'Demo supplier'), country: String(body.country ?? 'PK'), status: 'pending', trustScore: 0, createdAt: now(), updatedAt: now() });
    addAudit(state, user.name, 'ACCOUNT_REGISTERED', user.id, 'Created within local demo browser storage.');
    result = { user: publicUser(user), accessToken: setSession(user) };
  } else if (route === 'auth/logout' && method === 'POST') {
    clearSession(); result = undefined;
  } else if (route === 'auth/me' && method === 'GET') {
    result = { user: publicUser(requireUser(state)) };
  } else if (route === 'auth/me' && method === 'PATCH') {
    const user = requireUser(state);
    user.name = String(body.name ?? user.name);
    user.email = String(body.email ?? user.email).toLowerCase();
    result = { user: publicUser(user) };
    addAudit(state, user.name, 'PROFILE_UPDATED', user.id, 'Updated local demo profile.');
  } else if (route === 'auth/password' && method === 'POST') {
    const user = requireUser(state);
    if (body.currentPassword !== user.password) throw new Error('The current demo password is incorrect.');
    if (String(body.newPassword ?? '').length < 10) throw new Error('The new password must contain at least 10 characters.');
    user.password = String(body.newPassword);
    result = { success: true };
    addAudit(state, user.name, 'PASSWORD_CHANGED', user.id, 'Changed local demo password.');
  } else if (route === 'health' && method === 'GET') {
    result = { status: 'ok', database: 'ok', persistence: 'browser-local-demo', demo: true, p95LatencyMs: 6 };
  } else if (route === 'public/metrics' && method === 'GET') {
    result = publicMetrics(state);
  } else if (route === 'metrics' && method === 'GET') {
    requireRole(state, ['operator','admin']);
    result = metrics(state);
  } else if (route === 'products' && method === 'GET') {
    const params = url.searchParams;
    let products = state.products.filter(product => product.listingStatus === 'published');
    const category = params.get('category');
    const search = (params.get('search') ?? '').toLowerCase();
    if (category) products = products.filter(product => product.category === category);
    if (search) products = products.filter(product => [product.name,product.brand,product.sku].some(value => String(value).toLowerCase().includes(search)));
    if (params.get('verifiedOnly') === 'true') products = products.filter(product => product.status === 'verified');
    if (params.get('sort') === 'price_asc') products.sort((a,b) => a.priceUsd - b.priceUsd);
    else if (params.get('sort') === 'price_desc') products.sort((a,b) => b.priceUsd - a.priceUsd);
    else products.sort((a,b) => b.authenticityScore - a.authenticityScore);
    result = { products: copy(products), total: products.length };
  } else if (route.startsWith('verify/') && method === 'GET') {
    const query = route.slice('verify/'.length);
    const product = state.products.find(item => item.id === query || item.sku.toLowerCase() === query.toLowerCase() || item.batchHash.toLowerCase() === query.toLowerCase());
    const order = state.orders.find(item => item.id.toLowerCase() === query.toLowerCase() || item.receiptId.toLowerCase() === query.toLowerCase());
    if (product) {
      result = {
        query, found: true, simulated: true, recordType: 'product',
        authenticityNote: 'Demo application record only. The hash and custody events are sample data, not manufacturer-signed proof.',
        authenticityScore: product.authenticityScore,
        product: copy(product),
        certificate: { factory: product.brand + ' demo supplier record', batchHash: product.batchHash, hsCode: product.hsCode, issuedAt: product.createdAt },
        timeline: copy(product.provenanceEvents ?? [])
      };
    } else if (order) {
      result = {
        query, found: true, simulated: true, recordType: 'order',
        authenticityNote: 'Demo order and escrow record only.',
        order: copy(order)
      };
    } else {
      throw new Error('No demo product, batch or order matched that identifier.');
    }
  } else if (route === 'duty/calculate' && method === 'POST') {
    result = quoteFor(state, body);
  } else if (route === 'orders' && method === 'GET') {
    const user = requireUser(state);
    const orders = user.role === 'shopper'
      ? state.orders.filter(order => order.userId === user.id)
      : user.role === 'merchant'
        ? state.orders.filter(order => order.items.some((item: Row) => state.products.some(product => product.id === item.productId && product.merchantId === state.merchants.find(m => m.userId === user.id)?._id)))
        : state.orders;
    result = { orders: copy(orders) };
  } else if (route === 'orders/checkout' && method === 'POST') {
    const user = requireRole(state, ['shopper']);
    const quote = quoteFor(state, body);
    const orderId = makeId('ord-demo');
    const receiptId = makeId('VM-DEMO');
    const items = (body.items as Array<{ productId: string; quantity: number }>).map(item => {
      const product = state.products.find(candidate => candidate.id === item.productId)!;
      return { productId: product.id, sku: product.sku, name: product.name, quantity: Number(item.quantity) };
    });
    const order = {
      id: orderId, receiptId, shopperName: user.name, userId: user.id,
      destination: quote.destinationCountry, total: quote.total, totalUsd: quote.total,
      state: 'held', createdAt: now(), items
    };
    state.orders.unshift(order);
    addAudit(state, user.name, 'ORDER_CREATED', orderId, 'Simulated checkout; no funds were collected.');
    result = { orderId, escrowReceiptId: receiptId, total: quote.total };
  } else if (/^orders\/[^/]+\/(release|hold|restore|refund)$/.test(route) && method === 'POST') {
    const user = requireRole(state, ['operator','admin']);
    const parts = route.split('/');
    const order = state.orders.find(item => item.id === parts[1]);
    if (!order) throw new Error('The demo order was not found.');
    const action = parts[2] ?? '';
    if (action === 'release' && order.state !== 'held') throw new Error('Only held orders can be released.');
    if (action === 'hold' && order.state !== 'held') throw new Error('Only held orders can be placed on hold.');
    if (action === 'restore' && order.state !== 'on_hold') throw new Error('Only orders on hold can be returned to held.');
    if (action === 'refund' && order.state === 'released') throw new Error('A released demo order cannot be refunded in this scenario.');
    order.state = action === 'release' ? 'released' : action === 'restore' ? 'held' : action === 'refund' ? 'refunded' : 'on_hold';
    if (action === 'hold' || action === 'restore' || action === 'refund') order.holdReason = String(body.reason ?? 'Demo state transition');
    if (action === 'restore') order.holdReason = null;
    addAudit(state, user.name, 'ESCROW_' + action.toUpperCase(), order.id, 'Simulated escrow state changed; no payment was moved.');
    result = { order: copy(order), success: true };
  } else if (route === 'merchant/me' && method === 'GET') {
    const user = requireRole(state, ['merchant']);
    result = { merchant: copy(state.merchants.find(item => item.userId === user.id) ?? null) };
  } else if (route === 'merchant/listings' && method === 'GET') {
    const user = requireRole(state, ['merchant']);
    const merchant = state.merchants.find(item => item.userId === user.id);
    result = { products: copy(state.products.filter(product => product.merchantId === merchant?._id)) };
  } else if (route === 'merchant/listings' && method === 'POST') {
    const user = requireRole(state, ['merchant']);
    const merchant = state.merchants.find(item => item.userId === user.id);
    if (!merchant) throw new Error('Submit a merchant profile before creating a listing.');
    const sku = String(body.sku ?? '').trim().toUpperCase();
    if (!sku || state.products.some(product => product.sku === sku)) throw new Error('Enter a unique product SKU.');
    const id = makeId('p-demo');
    const priceUsd = Number(body.priceCents ?? 0) / 100;
    const product = {
      id, _id: id, sku, batchReference: String(body.batchReference ?? sku), batchHash: digest(sku + ':' + now()),
      hsCode: String(body.hsCode ?? ''), name: String(body.name ?? 'Demo product'), brand: String(body.brand ?? merchant.businessName),
      category: String(body.category ?? 'Audio and Studio'), priceUsd, stock: Number(body.stock ?? 0),
      reorderThreshold: Number(body.reorderThreshold ?? 5), originHubId: String(body.originHubCode ?? 'HUB-KHI'),
      authenticityScore: 94, slaHours: Number(body.slaHours ?? 48),
      imageUrl: String(body.imageUrl ?? '') || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
      status: 'verified', listingStatus: merchant.status === 'approved' ? 'published' : 'draft',
      merchantId: merchant._id, provenanceEvents: [], managedBy: 'merchant', createdAt: now(), updatedAt: now()
    };
    state.products.push(product);
    addAudit(state, user.name, 'MERCHANT_LISTING_CREATED', sku, 'Created a simulated merchant listing.');
    result = { product: copy(product) };
  } else if (route === 'merchant/resubmit' && method === 'POST') {
    const user = requireRole(state, ['merchant']);
    const merchant = state.merchants.find(item => item.userId === user.id);
    if (!merchant) throw new Error('No merchant application was found.');
    merchant.businessName = String(body.businessName ?? merchant.businessName);
    merchant.country = String(body.country ?? merchant.country);
    merchant.status = 'pending';
    merchant.updatedAt = now();
    result = { merchant: copy(merchant) };
  } else if (route === 'merchant/apply' && method === 'POST') {
    const user = requireRole(state, ['shopper']);
    const merchant = { _id: makeId('mrc'), userId: user.id, businessName: String(body.businessName ?? 'Demo supplier'), country: String(body.country ?? 'PK'), status: 'pending', trustScore: 0, createdAt: now(), updatedAt: now() };
    state.merchants.push(merchant);
    user.role = 'merchant';
    addAudit(state, user.name, 'MERCHANT_APPLICATION_SUBMITTED', merchant._id, 'Role switched to local demo merchant workspace.');
    result = { merchant: copy(merchant) };
  } else if (route.startsWith('merchant/listings/') && method === 'PATCH') {
    const user = requireRole(state, ['merchant']);
    const id = route.split('/')[2] ?? '';
    const merchant = state.merchants.find(item => item.userId === user.id);
    const product = state.products.find(item => item.id === id && item.merchantId === merchant?._id);
    if (!product) throw new Error('This demo listing is not owned by your merchant account.');
    Object.assign(product, { name: body.name ?? product.name, brand: body.brand ?? product.brand, category: body.category ?? product.category, hsCode: body.hsCode ?? product.hsCode, priceUsd: Number(body.priceCents ?? product.priceUsd * 100) / 100, imageUrl: body.imageUrl ?? product.imageUrl, updatedAt: now() });
    result = { product: copy(product) };
  } else if (route.startsWith('merchant/listings/') && route.endsWith('/archive') && method === 'POST') {
    const user = requireRole(state, ['merchant']);
    const id = route.split('/')[2] ?? '';
    const merchant = state.merchants.find(item => item.userId === user.id);
    const product = state.products.find(item => item.id === id && item.merchantId === merchant?._id);
    if (!product) throw new Error('This demo listing is not owned by your merchant account.');
    product.listingStatus = 'archived';
    result = { success: true };
  } else if (route === 'inventory/listings' && method === 'GET') {
    requireRole(state, ['inventory_manager','operator','admin']);
    result = { products: copy(state.products.filter(product => product.listingStatus === 'published')) };
  } else if (route.startsWith('inventory/restock/') && method === 'POST') {
    const user = requireRole(state, ['merchant','inventory_manager','operator','admin']);
    const id = route.slice('inventory/restock/'.length);
    const product = state.products.find(item => item.id === id);
    if (!product) throw new Error('The demo product was not found.');
    if (user.role === 'merchant') {
      const merchant = state.merchants.find(item => item.userId === user.id);
      if (product.merchantId !== merchant?._id) throw new Error('Merchants can only restock their own demo listings.');
    }
    const delta = Math.max(1, Number(body.quantity ?? 10));
    product.stock += delta;
    product.status = product.authenticityScore < 92 ? 'audit_flag' : 'verified';
    state.inventoryAdjustments.unshift({ id: makeId('adj'), productId: id, sku: product.sku, delta, reason: String(body.reason ?? 'Demo restock'), actor: user.name, createdAt: now() });
    state.threats = state.threats.filter(threat => threat.productId !== id || threat.type !== 'Low stock');
    addAudit(state, user.name, 'INVENTORY_RESTOCKED', product.sku, 'Added ' + delta + ' demo units.');
    result = { product: copy(product) };
  } else if (route.startsWith('inventory/') && method === 'PATCH') {
    const user = requireRole(state, ['inventory_manager','admin']);
    const id = route.slice('inventory/'.length);
    const product = state.products.find(item => item.id === id);
    if (!product) throw new Error('The demo product was not found.');
    const before = product.stock;
    if (body.stock !== undefined) product.stock = Math.max(0, Number(body.stock));
    if (body.priceUsd !== undefined && user.role === 'admin') product.priceUsd = Number(body.priceUsd);
    if (body.reorderThreshold !== undefined) product.reorderThreshold = Math.max(0, Number(body.reorderThreshold));
    product.status = product.stock <= product.reorderThreshold ? 'low_stock' : 'verified';
    state.inventoryAdjustments.unshift({ id: makeId('adj'), productId: id, sku: product.sku, delta: product.stock - before, reason: String(body.reason ?? 'Demo inventory adjustment'), actor: user.name, createdAt: now() });
    addAudit(state, user.name, 'INVENTORY_ADJUSTED', product.sku, 'Updated demo stock and thresholds.');
    result = { product: copy(product) };
  } else if (route === 'inventory/adjustments' && method === 'GET') {
    const user = requireRole(state, ['merchant','inventory_manager','operator','admin']);
    const visibleAdjustments = user.role === 'merchant'
      ? state.inventoryAdjustments.filter(item => state.products.some(product => product.id === item.productId && product.merchantId === state.merchants.find(merchant => merchant.userId === user.id)?._id))
      : state.inventoryAdjustments;
    result = { adjustments: copy(visibleAdjustments.map(item => ({
      id: item.id, productId: item.productId, sku: item.sku,
      productName: state.products.find(product => product.id === item.productId)?.name ?? item.sku,
      actorId: item.actor, actorRole: 'Demo activity', delta: item.delta, reason: item.reason, at: item.createdAt
    }))) };
  } else if (route === 'threats' && method === 'GET') {
    const user = requireRole(state, ['merchant','inventory_manager','operator','admin']);
    const visibleThreats = user.role === 'merchant'
      ? state.threats.filter(threat => state.products.some(product => product.id === threat.productId && product.merchantId === state.merchants.find(item => item.userId === user.id)?._id))
      : state.threats;
    result = { threats: copy(visibleThreats) };
  } else if (/^threats\/[^/]+\/resolve$/.test(route) && method === 'POST') {
    const user = requireRole(state, ['operator','admin']);
    const id = route.split('/')[1] ?? '';
    const threat = state.threats.find(item => item.id === id);
    if (!threat) throw new Error('The demo signal was already resolved.');
    state.threats = state.threats.filter(item => item.id !== id);
    addAudit(state, user.name, 'THREAT_RESOLVED', id, String(body.reason ?? 'Reviewed in the demo console.'));
    result = { success: true };
  } else if (route === 'settings' && method === 'GET') {
    requireRole(state, ['operator','admin']);
    result = { settings: copy(state.settings) };
  } else if (route === 'settings' && method === 'PATCH') {
    const user = requireRole(state, ['admin']);
    Object.assign(state.settings, body);
    addAudit(state, user.name, 'SETTINGS_UPDATED', 'platform-settings', 'Updated local demo operating thresholds.');
    result = { settings: copy(state.settings) };
  } else if (route === 'warehouses' && method === 'GET') {
    result = {
      hubs: copy(state.hubs.map(hub => ({ id: hub.code, name: hub.name, x: hub.x, y: hub.y, latencyMs: hub.latencyMs, status: hub.status, queueDepth: hub.queueDepth }))),
      stock: state.hubs.map(hub => ({ hubId: hub.code, products: state.products.filter(product => product.originHubId === hub.code).length, units: state.products.filter(product => product.originHubId === hub.code).reduce((sum, product) => sum + product.stock, 0) }))
    };
  } else if (route === 'simulation/trigger' && method === 'POST') {
    const user = requireRole(state, ['operator','admin']);
    const type = String(body.type ?? '');
    if (type === 'customs_hold') {
      const order = state.orders.find(item => item.state === 'held');
      if (order) order.state = 'on_hold';
      state.hubs.find(hub => hub.code === 'HUB-KHI')!.status = 'warning';
    } else if (type === 'counterfeit_surge') {
      const product = state.products.find(item => item.sku === 'AUD-003');
      if (product) {
        product.status = 'audit_flag';
        state.threats.unshift({ id: makeId('threat'), type: 'Counterfeit signal', severity: 'CRITICAL', detectedAt: now(), productId: product.id, sku: product.sku, name: product.name, stock: product.stock, reorderThreshold: product.reorderThreshold, authenticityScore: 81 });
      }
    } else if (type === 'auto_rebalance') {
      const low = state.products.find(item => item.status === 'low_stock');
      if (low) { low.stock += 12; low.status = 'verified'; }
      state.hubs.find(hub => hub.code === 'HUB-KHI')!.queueDepth = 14;
    } else {
      throw new Error('Choose one of the available demo scenarios.');
    }
    addAudit(state, user.name, 'SIMULATION_TRIGGERED', type, 'Injected a controlled scenario into local demo data.');
    result = { message: 'Scenario ' + type.replaceAll('_',' ') + ' applied to the local demo dataset.' };
  } else if (route === 'rewards' && method === 'GET') {
    const user = requireRole(state, ['merchant']);
    const merchant = state.merchants.find(item => item.userId === user.id);
    result = {
      merchant: merchant?.businessName ?? null, score: merchant?.trustScore ?? null, outOf: 1000,
      perks: merchant?.status === 'approved' ? ['Verified supplier profile','Priority catalogue review'] : [],
      notice: 'Demo trust points do not issue real rewards.',
      ledger: [
        { id: 'trust-demo-01', delta: 120, reason: 'Supplier profile approved', at: createdAtFallback(), runningTotal: 842 },
        { id: 'trust-demo-02', delta: 80, reason: 'Product provenance records submitted', at: createdAtFallback(), runningTotal: 722 }
      ]
    };
  } else if (route === 'admin/users' && method === 'GET') {
    requireRole(state, ['admin']);
    result = { users: copy(state.users.map(({ password, ...user }) => user)) };
  } else if (route === 'admin/merchants' && method === 'GET') {
    requireRole(state, ['admin']);
    const status = url.searchParams.get('status');
    result = { merchants: copy(state.merchants.filter(merchant => !status || merchant.status === status)) };
  } else if (route === 'admin/products' && method === 'GET') {
    requireRole(state, ['admin']);
    result = { products: copy(state.products) };
  } else if (/^admin\/merchants\/[^/]+\/decision$/.test(route) && method === 'POST') {
    const user = requireRole(state, ['admin']);
    const id = route.split('/')[2] ?? '';
    const merchant = state.merchants.find(item => item._id === id);
    if (!merchant) throw new Error('The demo merchant application was not found.');
    merchant.status = body.decision === 'approved' ? 'approved' : 'rejected';
    merchant.rejectionReason = body.decision === 'rejected' ? String(body.reason ?? 'Needs more documentation') : undefined;
    merchant.updatedAt = now();
    if (merchant.status === 'approved') state.products.filter(product => product.merchantId === id && product.listingStatus === 'draft').forEach(product => { product.listingStatus = 'published'; });
    addAudit(state, user.name, 'MERCHANT_' + merchant.status.toUpperCase(), id, String(body.reason ?? 'Demo administrator decision.'));
    result = { merchant: copy(merchant) };
  } else if (/^admin\/products\/[^/]+\/listing$/.test(route) && method === 'PATCH') {
    const user = requireRole(state, ['admin']);
    const id = route.split('/')[2] ?? '';
    const product = state.products.find(item => item.id === id);
    if (!product) throw new Error('The demo listing was not found.');
    product.listingStatus = body.listingStatus === 'published' ? 'published' : 'archived';
    addAudit(state, user.name, 'LISTING_MODERATED', id, String(body.reason ?? 'Demo moderation decision.'));
    result = { product: copy(product) };
  } else if (/^admin\/users\/[^/]+\/role$/.test(route) && method === 'PATCH') {
    const user = requireRole(state, ['admin']);
    const id = route.split('/')[2] ?? '';
    const target = state.users.find(item => item.id === id);
    if (!target || target.id === user.id) throw new Error('This account cannot be changed in the demo.');
    target.role = body.role as Role;
    addAudit(state, user.name, 'USER_ROLE_CHANGED', id, 'Changed the demo role to ' + target.role + '.');
    result = { user: publicUser(target) };
  } else if (/^admin\/users\/[^/]+$/.test(route) && method === 'DELETE') {
    const user = requireRole(state, ['admin']);
    const id = route.split('/')[2] ?? '';
    const target = state.users.find(item => item.id === id);
    if (!target || target.id === user.id || String(body.email ?? '').toLowerCase() !== target.email.toLowerCase()) throw new Error('Type the matching email and choose another account.');
    target.disabledAt = now();
    addAudit(state, user.name, 'USER_DISABLED', id, 'Disabled local demo account; sample history was preserved.');
    result = { success: true };
  } else if (route === 'admin/hubs' && method === 'GET') {
    requireRole(state, ['admin']);
    result = { hubs: copy(state.hubs) };
  } else if (route === 'admin/hubs' && method === 'POST') {
    const user = requireRole(state, ['admin']);
    const code = String(body.code ?? '').toUpperCase();
    if (!code.startsWith('HUB-') || state.hubs.some(hub => hub.code === code)) throw new Error('Enter a unique HUB- code.');
    const hub = { ...body, _id: code, id: code, code, status: body.status ?? 'online', x: Number(body.x), y: Number(body.y), latencyMs: Number(body.latencyMs), queueDepth: Number(body.queueDepth) };
    state.hubs.push(hub);
    addAudit(state, user.name, 'HUB_CREATED', code, 'Added demo hub reference data.');
    result = { hub: copy(hub) };
  } else if (/^admin\/hubs\/[^/]+$/.test(route) && method === 'PATCH') {
    const user = requireRole(state, ['admin']);
    const id = route.split('/')[2] ?? '';
    const hub = state.hubs.find(item => item._id === id);
    if (!hub) throw new Error('The demo hub was not found.');
    Object.assign(hub, body);
    addAudit(state, user.name, 'HUB_UPDATED', id, 'Updated demo hub reference data.');
    result = { hub: copy(hub) };
  } else if (route === 'admin/tariff-rules' && method === 'GET') {
    requireRole(state, ['admin']);
    result = { rules: copy(state.tariffRules) };
  } else if (route === 'admin/tariff-rules' && method === 'POST') {
    const user = requireRole(state, ['admin']);
    const rule = { ...body, _id: makeId('tariff'), source: 'DEMO FIXTURE' };
    state.tariffRules.push(rule);
    addAudit(state, user.name, 'TARIFF_RULE_CREATED', rule._id, 'Added a demo tariff record.');
    result = { rule: copy(rule) };
  } else if (/^admin\/tariff-rules\/[^/]+$/.test(route) && method === 'PATCH') {
    const user = requireRole(state, ['admin']);
    const id = route.split('/')[2] ?? '';
    const rule = state.tariffRules.find(item => item._id === id);
    if (!rule) throw new Error('The demo tariff rule was not found.');
    Object.assign(rule, body);
    addAudit(state, user.name, 'TARIFF_RULE_UPDATED', id, 'Updated a demo tariff record.');
    result = { rule: copy(rule) };
  } else if (/^admin\/tariff-rules\/[^/]+$/.test(route) && method === 'DELETE') {
    const user = requireRole(state, ['admin']);
    const id = route.split('/')[2] ?? '';
    const rule = state.tariffRules.find(item => item._id === id);
    if (!rule || !rule.hsPrefix) throw new Error('Base tariff rules cannot be deleted.');
    state.tariffRules = state.tariffRules.filter(item => item._id !== id);
    addAudit(state, user.name, 'TARIFF_RULE_DELETED', id, 'Deleted a demo tariff record.');
    result = { success: true };
  } else if (route.startsWith('reports/audit.csv') && method === 'GET') {
    requireRole(state, ['operator','admin']);
    const from = url.searchParams.get('from') ?? '';
    const to = url.searchParams.get('to') ?? '';
    const rows = state.audit.filter(item => (!from || item.createdAt.slice(0,10) >= from) && (!to || item.createdAt.slice(0,10) <= to));
    result = '\uFEFF' + ['actor,action,target,details,createdAt', ...rows.map(item => [item.actor,item.action,item.target,item.details,item.createdAt].map(csvCell).join(','))].join('\r\n');
  } else if (route === 'inventory/adjustments' && method === 'GET') {
    const user = requireRole(state, ['merchant','inventory_manager','operator','admin']);
    const visibleAdjustments = user.role === 'merchant'
      ? state.inventoryAdjustments.filter(item => state.products.some(product => product.id === item.productId && product.merchantId === state.merchants.find(merchant => merchant.userId === user.id)?._id))
      : state.inventoryAdjustments;
    result = { adjustments: copy(visibleAdjustments.map(item => ({
      id: item.id, productId: item.productId, sku: item.sku,
      productName: state.products.find(product => product.id === item.productId)?.name ?? item.sku,
      actorId: item.actor, actorRole: 'Demo activity', delta: item.delta, reason: item.reason, at: item.createdAt
    }))) };
  } else {
    throw new Error('This action is not available in the local demo yet: ' + method + ' /api/' + route);
  }

  saveState(state);
  return copy(result) as T;
}

function createdAtFallback(): string {
  return new Date(Date.now() - 5 * 86400000).toISOString();
}

export function resetDemoData(): void {
  clearSession();
  saveState(createSeed());
}

export const DEMO_LOGIN_PASSWORD = DEMO_PASSWORD;
