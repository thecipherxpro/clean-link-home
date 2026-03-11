import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { supabase } from '@/integrations/supabase/client';

let stripePromise: Promise<Stripe | null> | null = null;

export const getStripe = async (): Promise<Stripe | null> => {
  if (!stripePromise) {
    stripePromise = (async () => {
      const { data, error } = await supabase.functions.invoke('setup-payment-method', {
        body: { action: 'get-config' },
      });
      if (error || !data?.publishableKey) {
        console.error('Failed to load Stripe config', error);
        return null;
      }
      return loadStripe(data.publishableKey);
    })();
  }
  return stripePromise;
};
