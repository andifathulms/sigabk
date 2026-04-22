import { useCallback, useRef, useState } from 'react';

export function useAutoSave(saveFn, delay = 500) {
  const timer = useRef(null);
  const [status, setStatus] = useState('idle');

  const save = useCallback(async (...args) => {
    setStatus('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        await saveFn(...args);
        setStatus('saved');
        setTimeout(() => setStatus('idle'), 2000);
      } catch {
        setStatus('error');
      }
    }, delay);
  }, [saveFn, delay]);

  return { save, status };
}
