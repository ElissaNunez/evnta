import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export function LegalPage({ title, updatedAt, sections }: {
  title: string
  updatedAt: string
  sections: { heading: string; body: string[] }[]
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Badge variant="secondary" className="mb-3">Documento sujeto a revisión jurídica profesional antes de su publicación oficial</Badge>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Última actualización: {updatedAt}</p>
      <Card className="mt-8 bg-white/90">
        <CardContent className="space-y-8 p-8">
          {sections.map(s => (
            <section key={s.heading}>
              <h2 className="mb-3 text-lg font-semibold">{s.heading}</h2>
              {s.body.map((p, i) => <p key={i} className="mb-2 text-sm leading-relaxed text-muted-foreground">{p}</p>)}
            </section>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
