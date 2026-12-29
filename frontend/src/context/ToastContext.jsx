import { createContext, useCallback, useContext, useState } from 'react';
import { X } from 'lucide-react';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const remove = (id) => setItems((list) => list.filter((t) => t.id !== id));
  const toast = useCallback((message, type = 'success') => {
    const id = crypto.randomUUID();
    setItems((list) => [...list, { id, message, type }]);
    setTimeout(() => remove(id), 6000);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>{t.message}</span>
            <button className="icon-btn" onClick={() => remove(t.id)} aria-label="Fechar aviso">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}