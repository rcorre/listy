import { liveQuery } from 'dexie';
import { useEffect, useState } from 'preact/hooks';
import type { Item } from '../domain/list';
import { listStore } from '../storage/list-store';

export function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const subscription = liveQuery(() => listStore.items.orderBy('createdAt').toArray()).subscribe({
      next: (items) => {
        setItems(items);
        setReady(true);
      },
      error: () => setError('Could not read local storage. Check your browser storage settings.'),
    });
    return () => subscription.unsubscribe();
  }, []);

  async function addItem(event: SubmitEvent) {
    event.preventDefault();
    if (adding || !name.trim()) return;
    setAdding(true);
    setError('');
    const submittedName = name;
    try {
      await listStore.addItem(submittedName);
      setName((current) => current === submittedName ? '' : current);
    } catch {
      setError('Could not save the item on this device.');
    } finally {
      setAdding(false);
    }
  }

  async function setChecked(item: Item, checked: boolean) {
    setError('');
    try {
      await listStore.setChecked(item.id, checked);
    } catch {
      setError('Could not update the item on this device.');
    }
  }

  return (
    <main>
      <h1>Listy</h1>
      <p>Shopping list</p>
      <p class="note">Saved on this device only. Sharing and offline opening are not available yet.</p>
      <form onSubmit={addItem}>
        <label class="visually-hidden" for="item-name">Item name</label>
        <input id="item-name" value={name} onInput={(event) => setName(event.currentTarget.value)} placeholder="Add an item" disabled={!ready} />
        <button type="submit" disabled={!ready || adding || !name.trim()}>Add</button>
      </form>
      {error && <p role="alert" class="error">{error}</p>}
      {!ready && !error && <p>Loading list…</p>}
      {ready && items.length === 0 && <p>Your list is empty.</p>}
      {items.length > 0 && (
        <ul class="items">
          {items.map((item) => (
            <li key={item.id}>
              <label>
                <input type="checkbox" checked={item.checked} onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  // Keep the displayed value aligned with the committed local transaction.
                  event.currentTarget.checked = item.checked;
                  void setChecked(item, checked);
                }} />
                <span class={item.checked ? 'checked' : ''}>{item.text}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
