import type { Metadata } from 'next';
import { ProfileView } from './ProfileView';

export const metadata: Metadata = {
  title: 'Profil Saya',
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return <ProfileView />;
}
