import type { Metadata } from 'next';
import { BankInfoView } from './BankInfoView';

export const metadata: Metadata = {
  title: 'Info Bank',
  robots: { index: false, follow: false },
};

export default function BankInfoPage() {
  return <BankInfoView />;
}
