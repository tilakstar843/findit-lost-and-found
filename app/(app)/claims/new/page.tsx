import { ClaimForm } from '@/components/claim-form'
import { Suspense } from 'react'

export const metadata = { title: 'Claim an item · FindIt' }

export default function NewClaimPage() {
  return (
    <Suspense>
      <ClaimForm />
    </Suspense>
  )
}
