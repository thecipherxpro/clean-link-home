
-- Function to credit provider wallet when booking is completed
CREATE OR REPLACE FUNCTION public.credit_provider_on_completion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_wallet_id uuid;
  v_provider_earnings numeric;
  v_platform_fee_pct numeric := 0.15;
BEGIN
  -- Only fire when status changes TO 'completed'
  IF NEW.status = 'completed' AND OLD.status <> 'completed' AND NEW.provider_id IS NOT NULL THEN
    -- Calculate provider earnings (85% of total)
    v_provider_earnings := ROUND(NEW.total_price * (1 - v_platform_fee_pct), 2);
    
    -- Get provider wallet
    SELECT id INTO v_wallet_id FROM public.wallets WHERE user_id = NEW.provider_id;
    
    IF v_wallet_id IS NOT NULL THEN
      -- Credit the wallet
      UPDATE public.wallets SET balance = balance + v_provider_earnings, updated_at = now() WHERE id = v_wallet_id;
      
      -- Insert earning transaction
      INSERT INTO public.transactions (wallet_id, booking_id, amount, type, description)
      VALUES (v_wallet_id, NEW.id, v_provider_earnings, 'earning', 'Job completed - earning');
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on bookings table
DROP TRIGGER IF EXISTS trg_credit_provider_on_completion ON public.bookings;
CREATE TRIGGER trg_credit_provider_on_completion
  AFTER UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.credit_provider_on_completion();
