import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';

const icons = {
  success: <CheckCircle2 size={20} />,
  info: <Info size={20} />,
  error: <XCircle size={20} />,
};

const styles = {
  success: 'bg-[#1f4e3b] text-white',
  info: 'bg-[#3a5a40] text-white',
  error: 'bg-red-700 text-white',
};

export default function ToastHost() {
  const { toast } = useCart();

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] px-4 w-full max-w-sm pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.key}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className={`${styles[toast.type] ?? styles.success} pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 shadow-lg text-sm font-medium`}
            role="status"
          >
            {icons[toast.type] ?? icons.success}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
