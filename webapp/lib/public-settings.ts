import type { Settings } from './catalog';
import { businessSettings, defaultBusinessSettings } from './business-settings';
export function publicSettings(settings: Settings): Settings {
  const business = businessSettings(settings);
  return { ...settings, business: { ...business, promotions: [], payments: { ...business.payments, stripeConnect: defaultBusinessSettings().payments.stripeConnect } } };
}
