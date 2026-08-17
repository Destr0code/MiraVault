import CatalogPage from '@/components/catalog/CatalogPage'
import { useTranslation } from '@/i18n'

export default function Books() {
  const { t } = useTranslation()
  return (
    <CatalogPage
      title={t('books.title')}
      description={t('books.description')}
      initialType="book"
    />
  )
}
