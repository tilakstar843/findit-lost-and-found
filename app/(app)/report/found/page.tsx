import { ReportForm } from '@/components/report-form'
import { PageHeader } from '@/components/ui-kit'

export const metadata = { title: 'Report a found item · FindIt' }

export default function ReportFoundPage() {
  return (
    <>
      <PageHeader
        title="Report a found item"
        description="Thanks for helping! Describe what you found in general terms and keep identifying details private — they're used to verify the real owner."
      />
      <ReportForm type="found" />
    </>
  )
}
