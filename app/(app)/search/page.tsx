import { SearchView } from '@/components/search-view'
import { Suspense } from 'react'

export const metadata = { title: 'Search · FindIt' }

export default function SearchPage() {
  return (
    <Suspense>
      <SearchView />
    </Suspense>
  )
}
