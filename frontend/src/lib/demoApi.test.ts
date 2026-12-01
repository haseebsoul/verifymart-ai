import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Product, PublicUser } from '@verifymart/shared';
import { DEMO_LOGIN_PASSWORD, demoApiRequest, resetDemoData } from './demoApi';

const memory = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, value); },
  removeItem: (key: string) => { memory.delete(key); },
  clear: () => memory.clear()
};

async function login(role: string, email?: string) {
  const result = await demoApiRequest<{ user: PublicUser; accessToken: string }>(
    email ? '/auth/login' : '/auth/demo-login',
    {
      method: 'POST',
      body: JSON.stringify(email
        ? { email, password: DEMO_LOGIN_PASSWORD, selectedRole: role }
        : { role })
    }
  );
  return result.user;
}

beforeEach(() => {
  memory.clear();
  vi.stubGlobal('window', { localStorage: localStorageMock });
  resetDemoData();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('VerifyMart local demo API', () => {
  it('opens each of the five preset stakeholder workspaces', async () => {
    const expected = ['shopper', 'merchant', 'inventory_manager', 'operator', 'admin'];
    for (const role of expected) {
      const user = await login(role);
      expect(user.role).toBe(role);
      expect(user.email).toContain('@verifymart.ai');
    }
  });

  it('serves sample catalogue and a simulated provenance timeline', async () => {
    await login('shopper');
    const catalogue = await demoApiRequest<{ products: Product[]; total: number }>('/products?sort=authenticity');
    expect(catalogue.total).toBeGreaterThanOrEqual(8);
    expect(catalogue.products[0]?.imageUrl).toContain('images.unsplash.com');
    const verified = await demoApiRequest<{ simulated: boolean; product: Product; timeline: unknown[] }>('/verify/AUD-001');
    expect(verified.simulated).toBe(true);
    expect(verified.timeline.length).toBeGreaterThan(0);
  });

  it('calculates a disclosed demo quote and creates a non-payment escrow record', async () => {
    const user = await login('shopper');
    expect(user.role).toBe('shopper');
    const catalogue = await demoApiRequest<{ products: Product[] }>('/products');
    const product = catalogue.products[0]!;
    const body = {
      destinationCountry: 'PK',
      originCountry: 'China',
      destinationCity: 'Karachi',
      taxProfile: 'filer',
      items: [{ productId: product.id, quantity: 1 }]
    };
    const quote = await demoApiRequest<{ total: number; pakistanDemo: { simulated: boolean; disclosure: string } }>(
      '/duty/calculate',
      { method: 'POST', body: JSON.stringify(body) }
    );
    expect(quote.pakistanDemo.simulated).toBe(true);
    expect(quote.pakistanDemo.disclosure).toContain('demo estimate');
    const order = await demoApiRequest<{ orderId: string; escrowReceiptId: string; total: number }>(
      '/orders/checkout',
      { method: 'POST', body: JSON.stringify(body) }
    );
    expect(order.total).toBeGreaterThan(0);
    const receipt = await demoApiRequest<{ simulated: boolean; order: { state: string } }>(
      '/verify/' + encodeURIComponent(order.escrowReceiptId)
    );
    expect(receipt.simulated).toBe(true);
    expect(receipt.order.state).toBe('held');
  });

  it('keeps administrator endpoints unavailable to shoppers', async () => {
    await login('shopper');
    await expect(demoApiRequest('/admin/users')).rejects.toThrow('not available for your selected role');
  });

  it('keeps pending merchant listings private until administrator approval', async () => {
    await login('merchant', 'pending@verifymart.ai');
    const created = await demoApiRequest<{ product: Product & { listingStatus: string } }>('/merchant/listings', {
      method: 'POST',
      body: JSON.stringify({
        sku: 'PENDING-001',
        batchReference: 'PENDING-BATCH-001',
        name: 'Pending Demo Product',
        brand: 'Northstar Imports',
        category: 'Audio and Studio',
        hsCode: '8518.30.20',
        priceCents: 12500,
        stock: 10,
        reorderThreshold: 2,
        originHubCode: 'HUB-KHI',
        slaHours: 48
      })
    });
    expect(created.product.listingStatus).toBe('draft');

    await login('admin');
    const pending = await demoApiRequest<{ merchants: Array<{ _id: string }> }>('/admin/merchants?status=pending');
    const application = pending.merchants.find(merchant => merchant._id === 'mrc-demo-02');
    expect(application).toBeDefined();
    await demoApiRequest('/admin/merchants/' + application!._id + '/decision', {
      method: 'POST',
      body: JSON.stringify({ decision: 'approved', reason: 'Demo supplier details reviewed.' })
    });

    await login('merchant', 'pending@verifymart.ai');
    const listings = await demoApiRequest<{ products: Array<Product & { listingStatus: string }> }>('/merchant/listings');
    expect(listings.products.find(product => product.sku === 'PENDING-001')?.listingStatus).toBe('published');
  });

  it('scopes merchant threat and restock actions to its own listings', async () => {
    await login('merchant', 'merchant@verifymart.ai');
    const visible = await demoApiRequest<{ threats: Array<{ sku: string; productId: string }> }>('/threats');
    expect(visible.threats.length).toBe(1);
    expect(visible.threats[0]?.sku).toBe('AUR-102');

    const catalogue = await demoApiRequest<{ products: Product[] }>('/products');
    await expect(demoApiRequest('/inventory/restock/' + catalogue.products[0]!.id, {
      method: 'POST',
      body: JSON.stringify({ quantity: 5, reason: 'Attempt to alter another seller stock' })
    })).rejects.toThrow('only restock their own demo listings');
  });

  it('uses administrator tariff edits in the local landed-cost calculator', async () => {
    await login('shopper');
    const product = (await demoApiRequest<{ products: Product[] }>('/products')).products[0]!;
    const input = {
      destinationCountry: 'PK',
      items: [{ productId: product.id, quantity: 1 }]
    };
    const before = await demoApiRequest<{ duty: number }>('/duty/calculate', {
      method: 'POST', body: JSON.stringify(input)
    });

    await login('admin');
    await demoApiRequest('/admin/tariff-rules/tariff_pk', {
      method: 'PATCH',
      body: JSON.stringify({ dutyRateBps: 2000, vatRateBps: 1800 })
    });

    await login('shopper');
    const after = await demoApiRequest<{ duty: number }>('/duty/calculate', {
      method: 'POST', body: JSON.stringify(input)
    });
    expect(after.duty).toBeGreaterThan(before.duty);
  });

  it('clears the session without throwing on an undefined logout response', async () => {
    await login('shopper');
    await expect(demoApiRequest('/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
    await expect(demoApiRequest('/auth/me')).rejects.toThrow('Please sign in to continue.');
  });

});
