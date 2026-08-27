import type { Metadata } from 'next';
import { AddressesView } from './AddressesView';

export const metadata: Metadata = {
  title: 'Alamat Saya',
  robots: { index: false, follow: false },
};

export default function AddressesPage() {
  return <AddressesView />;
}
