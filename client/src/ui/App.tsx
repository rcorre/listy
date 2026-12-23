import { useEffect, useState } from 'preact/hooks';
import { getHealth } from '../api/health';

export function App() {
  const [status, setStatus] = useState('Checking server…');

  useEffect(() => {
    let disposed = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    getHealth(controller.signal)
      .then(() => {
        if (!disposed) setStatus('Server connected');
      })
      .catch(() => {
        if (!disposed) setStatus('Server unavailable — check that Go is running');
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      disposed = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return (
    <main>
      <h1>Listy</h1>
      <p>Shared household lists, at home and on the go.</p>
      <p class="status" role="status">{status}</p>
      <p class="note">The app skeleton is ready. Lists and offline support are next.</p>
    </main>
  );
}
