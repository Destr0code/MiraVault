import CatalogPage from '@/components/catalog/CatalogPage'
import { useTranslation } from '@/i18n'

export default function Movies() {
  const { t } = useTranslation()
  return (
    <CatalogPage
      title={t('movies.title')}
      description={t('movies.description')}
      initialType="movie"
    />
  )
}
