import { indexedDB, IDBKeyRange } from 'fake-indexeddb';
import Dexie from 'dexie';
import { afterEach, describe, expect, test } from 'bun:test';
import { ListStore } from './list-store';

Dexie.dependencies.indexedDB = indexedDB;
Dexie.dependencies.IDBKeyRange = IDBKeyRange;

const stores: ListStore[] = [];
function newStore(name = `listy-test-${crypto.randomUUID()}`): ListStore {
  const store = new ListStore(name);
  stores.push(store);
  return store;
}
afterEach(async () => {
  for (const store of stores.splice(0)) await store.delete();
});

describe('local list', () => {
  test('persists items and ordered operations across reopening', async () => {
    const store = newStore();
    await store.addItem('  Milk  ');
    const [item] = await store.items.toArray();
    expect(item.text).toBe('Milk');
    await store.setChecked(item.id, true);
    await store.setChecked(item.id, true); // no redundant operation
    await store.setChecked(item.id, false);
    store.close();
    const reopened = newStore(store.name);
    expect(await reopened.items.get(item.id)).toEqual(item);
    const ops = await reopened.outbox.orderBy('sequence').toArray();
    expect(ops.map((op) => op.type)).toEqual(['add_item', 'set_checked', 'set_checked']);
    expect(ops[1]).toMatchObject({ itemId: item.id, checked: true });
    expect(ops[2]).toMatchObject({ itemId: item.id, checked: false });
    expect(new Set(ops.map((op) => op.opId)).size).toBe(3);
  });

  test('rejects blank items and unknown item updates', async () => {
    const store = newStore();
    await expect(store.addItem('  ')).rejects.toThrow();
    await expect(store.setChecked('missing', true)).rejects.toThrow();
    expect(await store.outbox.count()).toBe(0);
  });

  test('rolls back an item when queueing its operation fails', async () => {
    const store = newStore();
    store.outbox.hook('creating', () => { throw new Error('outbox failure'); });
    await expect(store.addItem('Milk')).rejects.toThrow();
    expect(await store.items.count()).toBe(0);
    expect(await store.outbox.count()).toBe(0);
  });

  test('rolls back a checkbox update when queueing fails', async () => {
    const store = newStore();
    await store.addItem('Milk');
    const [item] = await store.items.toArray();
    store.outbox.hook('creating', () => { throw new Error('outbox failure'); });
    await expect(store.setChecked(item.id, true)).rejects.toThrow();
    expect((await store.items.get(item.id))?.checked).toBe(false);
    expect(await store.outbox.count()).toBe(1);
  });
});
