import { useState } from 'react'
import { createId } from '../domain/ids'
import { formatBRL, parseBRLToCents } from '../domain/money'
import { useStore } from '../store/AppStore'
import { Button, Card, Field, Input, PageTitle } from '../ui/kit'

export function ServicosPage() {
  const { state, saveService, saveProduct } = useStore()
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [duration, setDuration] = useState('30')

  return (
    <div className="space-y-4">
      <PageTitle title="Serviços e produtos" subtitle="Catálogo da casa" />
      <Card className="space-y-2">
        <Field label="Novo serviço">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome" />
        </Field>
        <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Preço 45,00" />
        <Input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Duração min" />
        <Button
          className="w-full"
          onClick={() => {
            const cents = parseBRLToCents(price)
            const durationMin = Number(duration)
            if (!name.trim() || cents == null || !Number.isInteger(durationMin)) return
            saveService({
              id: createId('srv'),
              name: name.trim(),
              category: 'Geral',
              durationMin,
              priceCents: cents,
              active: true,
              bump: false,
            })
            setName('')
            setPrice('')
          }}
        >
          Salvar serviço
        </Button>
      </Card>
      {state.services.map((service) => (
        <Card key={service.id} className="flex items-center justify-between">
          <div>
            <p className="font-medium">{service.name}</p>
            <p className="text-sm text-muted">
              {service.durationMin} min · {formatBRL(service.priceCents)}
            </p>
          </div>
          <Button variant="ghost" onClick={() => saveService({ ...service, active: !service.active })}>
            {service.active ? 'Ativo' : 'Inativo'}
          </Button>
        </Card>
      ))}
      <h2 className="font-display font-semibold">Produtos</h2>
      {state.products.map((product) => (
        <Card key={product.id} className="flex items-center justify-between">
          <div>
            <p>{product.name}</p>
            <p className="text-sm text-muted">
              {formatBRL(product.priceCents)} · estoque {product.stock}
              {product.stock <= product.lowStock ? ' · baixo' : ''}
            </p>
          </div>
          <Button variant="ghost" onClick={() => saveProduct({ ...product, stock: product.stock + 1 })}>
            +1
          </Button>
        </Card>
      ))}
    </div>
  )
}
