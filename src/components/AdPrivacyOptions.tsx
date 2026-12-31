import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { ads } from '@/lib/ads';
import { useT } from '@/lib/i18n';

export function AdPrivacyOptions() {
  const state = useSyncExternalStore(ads.subscribe, ads.getSnapshot, ads.getSnapshot);
  const { t } = useT();
  if (!state.privacyRequired) return null;
  return <button className="mt-4 block rounded-full border px-4 py-2" onClick={() => {
    void ads.openPrivacyOptions().catch(() => toast.error(t('ad_privacy_err')));
  }}>{t('ad_privacy')}</button>;
}
