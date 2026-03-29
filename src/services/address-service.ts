/**
 * ─── ADDRESS SERVICE ───
 * All address CRUD operations live here.
 * Pages call these instead of using supabase directly.
 */
import { supabase } from '@/integrations/supabase/client';

export interface AddressPayload {
  user_id: string;
  label: string;
  street: string;
  city: string;
  postal_code: string;
  state_province: string | null;
  country: 'PT' | 'CA';
  property_type: 'apartment' | 'house';
  num_bedrooms: number;
  has_pets: boolean;
  pet_type: string | null;
  pet_caged: boolean;
  instructions: string | null;
  is_self: boolean;
  contact_name: string | null;
  contact_phone: string | null;
}

/** Create a new address */
export async function createAddress(payload: AddressPayload) {
  return supabase.from('addresses').insert(payload);
}

/** Update an existing address */
export async function updateAddress(addressId: string, payload: Partial<AddressPayload>) {
  return supabase.from('addresses').update(payload).eq('id', addressId);
}

/** Delete an address */
export async function deleteAddress(addressId: string) {
  return supabase.from('addresses').delete().eq('id', addressId);
}
