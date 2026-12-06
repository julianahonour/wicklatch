import { isAddress } from '@solana/addresses';

export function validateAddress(input: string) {
  return isAddress(input.trim());
}
