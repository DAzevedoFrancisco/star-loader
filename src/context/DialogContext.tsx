import { type ReactNode, createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import AppDialog, { type DialogTone, type DialogView } from '../components/AppDialog';
import { useI18n } from '../i18n/useI18n';

type IconName = ComponentProps<typeof Ionicons>['name'];

type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: DialogTone;
  icon?: IconName;
};

type NotifyOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  icon?: IconName;
};

type DialogContextValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  notify: (options: NotifyOptions) => Promise<void>;
  medals: (keys: string[]) => Promise<void>;
};

type Pending = {
  view: DialogView;
  resolve: (accepted?: boolean) => void;
};

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [pending, setPending] = useState<Pending | null>(null);
  const pendingRef = useRef<Pending | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      const next: Pending = {
        resolve: (accepted) => resolve(Boolean(accepted)),
        view: {
          kind: 'confirm',
          title: options.title,
          message: options.message,
          confirmLabel: options.confirmLabel ?? t('dialog.confirm'),
          cancelLabel: options.cancelLabel ?? t('cancel'),
          tone: options.tone ?? 'primary',
          icon: options.icon,
        },
      };
      pendingRef.current = next;
      setPending(next);
    });
  }, [t]);

  const notify = useCallback((options: NotifyOptions) => {
    return new Promise<void>((resolve) => {
      const next: Pending = {
        resolve: () => resolve(),
        view: {
          kind: 'notify',
          title: options.title,
          message: options.message,
          confirmLabel: options.confirmLabel ?? t('ok'),
          icon: options.icon,
        },
      };
      pendingRef.current = next;
      setPending(next);
    });
  }, [t]);

  const medals = useCallback((keys: string[]) => {
    return new Promise<void>((resolve) => {
      if (keys.length === 0) {
        resolve();
        return;
      }
      const next: Pending = {
        resolve: () => resolve(),
        view: { kind: 'medal', keys },
      };
      pendingRef.current = next;
      setPending(next);
    });
  }, []);

  const close = useCallback((accepted: boolean) => {
    const current = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    if (!current) return;
    current.resolve(accepted);
  }, []);

  const value = useMemo(() => ({ confirm, notify, medals }), [confirm, notify, medals]);

  return (
    <DialogContext.Provider value={value}>
      {children}
      <AppDialog dialog={pending?.view ?? null} onConfirm={() => close(true)} onCancel={() => close(false)} />
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useDialog deve ser usado dentro de DialogProvider');
  return ctx;
}
