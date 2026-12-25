import { useState } from 'react'
import { createId } from '../domain/ids'
import { useStore } from '../store/AppStore'
import { Button, Card, Field, Input, PageTitle } from '../ui/kit'

export function BarbeirosPage() {
  const { state, saveBarber } = useStore()
  const [name, setName] = useState('')
  const [commission, setCommission] = useState('50')

  return (
    <div className="space-y-4">
      <PageTitle title="Barbeiros" subtitle="Comissão e expediente" />
      <Card className="space-y-2">
        <Field label="Novo barbeiro">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Input value={commission} onChange={(e) => setCommission(e.target.value)} placeholder="% comissão" />
        <Button
          className="w-full"
          onClick={() => {
            const percent = Number(commission)
            if (!name.trim() || !Number.isInteger(percent)) return
            const base = state.barbers[0]
            saveBarber({
              id: createId('bar'),
              name: name.trim(),
              phone: '',
              color: '#C9A227',
              commissionPercent: percent,
              productCommissionPercent: 10,
              active: true,
              schedule: base?.schedule ?? [],
            })
            setName('')
          }}
        >
          Adicionar
        </Button>
      </Card>
      {state.barbers.map((barber) => (
        <Card key={barber.id} className="space-y-2">
          <p className="font-medium">{barber.name}</p>
          <Field label="Comissão serviço %">
            <Input
              defaultValue={String(barber.commissionPercent)}
              onBlur={(e) => {
                const percent = Number(e.target.value)
                if (Number.isInteger(percent)) saveBarber({ ...barber, commissionPercent: percent })
              }}
            />
          </Field>
          <p className="text-sm text-muted">
            Expediente padrão {barber.schedule.find((d) => d.weekday === 1)?.start}–
            {barber.schedule.find((d) => d.weekday === 1)?.end}, almoço 12:00–13:00, domingo folga.
          </p>
        </Card>
      ))}
    </div>
  )
}
