import { useNavigate, useParams } from 'react-router-dom'
import Page from '../components/Page'
import Skeleton from '../components/Skeleton'
import TransactionForm from '../components/TransactionForm'
import { secondaryButton } from '../components/ui'
import { useTransaction } from '../hooks/useTransactions'

export default function NewTransaction() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, isLoading, error } = useTransaction(id)

  return (
    <Page
      title={id ? 'Editar lançamento' : 'Novo lançamento'}
      action={id ? <button className={`${secondaryButton} !px-3 !py-1.5 text-sm`} onClick={() => navigate(-1)}>Voltar</button> : undefined}
    >
      {id ? (
        isLoading ? (
          <Skeleton rows={4} />
        ) : error || !data ? (
          <p role="alert" className="animate-fade-in rounded-lg bg-red-50 p-3 text-sm text-red-700">Lançamento não encontrado.</p>
        ) : (
          <TransactionForm key={data.id + data.created_at} initial={data} />
        )
      ) : (
        <TransactionForm />
      )}
    </Page>
  )
}
