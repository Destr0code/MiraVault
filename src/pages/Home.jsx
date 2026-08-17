import CatalogPage from '@/components/catalog/CatalogPage'
import ContinueWatching from '@/components/catalog/ContinueWatching'
import { useTranslation } from '@/i18n'

export default function Home() {
  const { t } = useTranslation()
  return (
    <div className="space-y-8">
      <ContinueWatching />
      <CatalogPage
        title={t('home.title')}
        description={t('home.description')}
        initialType="all"
      />
    </div>
  )
}
