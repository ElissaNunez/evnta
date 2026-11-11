export function Logo({ className = 'h-10' }: { className?: string }) {
  // Logotipo oficial EVNTA como recurso gráfico (sin reconstrucción CSS).
  return (
    <img src="/logo-evnta-new.png" alt="EVNTA" className={className} />
  )
}
