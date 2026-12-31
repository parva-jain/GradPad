import type { Metadata } from 'next'
import { ProfileView } from '@/components/profile/ProfileView'

export const metadata: Metadata = { title: 'Profile' }

export default function ProfilePage() {
  return <div className="shell py-10 sm:py-14"><h1 className="mb-9 font-serif text-5xl">Profile</h1><ProfileView /></div>
}
