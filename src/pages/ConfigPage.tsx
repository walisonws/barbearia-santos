import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useStore } from '../store/AppStore'
import { downloadText, publicBookingUrl } from '../ui/format'
import { Button, Card, Field, Input, PageTitle } from '../ui/kit'

export function ConfigPage() {
  const { state, saveShop, exportJson, importJson, resetAll } = useStore()
  const [shop, setShop] = useState(state.shop)
  const [qr, setQr] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const link = publicBookingUrl()

  useEffect(() => {
    QRCode.toDataURL(link, { margin: 1, color: { dark: '#0C0C0E', light: '#F2F2F2' } }).then(setQr).catch(() => setQr(''))
  }, [link])

  return (
    <div className="space-y-4">
      <PageTitle title="Configurações" subtitle="Dados da casa, backup e limpeza" />
      <Card className="space-y-2">
        <Field label="Nome">
          <Input value={shop.name} onChange={(e) => setShop({ ...shop, name: e.target.value })} />
        </Field>
        <Field label="WhatsApp">
          <Input value={shop.whatsapp} onChange={(e) => setShop({ ...shop, whatsapp: e.target.value })} />
        </Field>
        <Field label="Endereço">
          <Input value={shop.address} onChange={(e) => setShop({ ...shop, address: e.target.value })} />
        </Field>
        <label className="flex min-h-12 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={shop.meiMode}
            onChange={(e) => setShop({ ...shop, meiMode: e.target.checked })}
          />
          Modo 1 barbeiro (MEI)
        </label>
        <Button className="w-full" onClick={() => saveShop(shop)}>
          Salvar dados
        </Button>
      </Card>
      <Card className="space-y-2">
        <p className="font-medium">Link de agendamento</p>
        <p className="break-all text-sm text-muted">{link}</p>
        {qr ? <img src={qr} alt="QR Code do agendamento" className="mx-auto h-40 w-40 rounded-xl" /> : null}
        <Button variant="ghost" className="w-full" onClick={() => navigator.clipboard.writeText(link)}>
          Copiar link
        </Button>
      </Card>
      <Card className="space-y-2">
        <p className="font-medium">Backup JSON</p>
        <Button
          className="w-full"
          onClick={() => downloadText(`barbearia-santos-backup-${new Date().toISOString().slice(0, 10)}.json`, exportJson())}
        >
          Exportar backup
        </Button>
        <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-line bg-elevated text-sm">
          Importar backup
          <input
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const raw = await file.text()
              const result = importJson(raw)
              setMessage(result.ok ? 'Backup restaurado.' : result.error)
            }}
          />
        </label>
      </Card>
      <Card className="space-y-2">
        <p className="font-medium">Começar do zero</p>
        <p className="text-sm text-muted">Apaga clientes, horários, comandas e saídas deste aparelho. Serviços e o barbeiro Walison Santos permanecem.</p>
        <Button
          variant="danger"
          className="w-full"
          onClick={() => {
            if (confirm('Apagar todos os dados deste aparelho e começar zerado?')) resetAll()
          }}
        >
          Zerar dados deste aparelho
        </Button>
      </Card>
      {message ? <p className="text-sm text-gold">{message}</p> : null}
    </div>
  )
}
