import CatalogPage from '@/components/catalog/CatalogPage'
import { useTranslation } from '@/i18n'

export default function Series() {
  const { t } = useTranslation()
  return (
    <CatalogPage
      title={t('series.title')}
      description={t('series.description')}
      initialType="series"
    />
  )
}
