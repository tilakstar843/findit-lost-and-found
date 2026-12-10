import { ReportForm } from '@/components/report-form'
import { PageHeader } from '@/components/ui-kit'

export const metadata = { title: 'Report a lost item · FindIt' }

export default function ReportLostPage() {
  return (
    <>
      <PageHeader title="Report a lost item" description="Tell us what you lost. Public details help matching; private details stay hidden and are used to verify ownership." />
      <ReportForm type="lost" />
    </>
  )
}
