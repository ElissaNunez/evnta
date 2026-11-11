import { Lightbulb, Wine, Palette, Camera, Sparkles, Baby, Truck, Church, Building2, Crown, PartyPopper, type LucideIcon } from 'lucide-react'

const MAP: Record<string, LucideIcon> = {
  Lightbulb, Wine, Palette, Camera, Sparkles, Baby, Truck, Church, Building2, Crown,
}

export function CategoryIcon({ icon, className }: { icon: string | null; className?: string }) {
  const Icon = (icon && MAP[icon]) || PartyPopper
  return <Icon className={className} />
}
