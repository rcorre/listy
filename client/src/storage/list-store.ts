import Dexie, { type Table } from 'dexie';
import type { Item, PendingOperation } from '../domain/list';

export class ListStore extends Dexie {
  items!: Table<Item, string>;
  outbox!: Table<PendingOperation, number>;

  constructor(name = 'listy') {
    super(name);
    this.version(1).stores({
      items: 'id, createdAt',
      outbox: '++sequence, &opId',
    });
  }

  async addItem(text: string): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) throw new Error('Item name cannot be empty');
    const item: Item = {
      id: crypto.randomUUID(),
      text: trimmed,
      checked: false,
      createdAt: Date.now(),
    };
    await this.transaction('rw', this.items, this.outbox, async () => {
      await this.items.add(item);
      await this.outbox.add({ opId: crypto.randomUUID(), type: 'add_item', item });
    });
  }

  async setChecked(itemId: string, checked: boolean): Promise<void> {
    await this.transaction('rw', this.items, this.outbox, async () => {
      const item = await this.items.get(itemId);
      if (!item) throw new Error('Item not found');
      if (item.checked === checked) return;
      await this.items.update(itemId, { checked });
      await this.outbox.add({
        opId: crypto.randomUUID(),
        type: 'set_checked',
        itemId,
        checked,
      });
    });
  }
}

export const listStore = new ListStore();
