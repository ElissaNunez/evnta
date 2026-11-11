import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { LogIn, MailCheck } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { loginSchema, type LoginInput } from '@/lib/validations'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Logo } from '@/components/shared/Logo'

function dashboardFor(role: string): string {
  if (role === 'admin') return '/admin'
  if (role === 'proveedor') return '/proveedor/panel'
  return '/panel'
}

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation() as { state?: { from?: string } }
  const [serverError, setServerError] = useState<string | null>(null)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (values: LoginInput) => {
    setServerError(null)
    try {
      const role = await signIn(values.email, values.password)
      navigate(location.state?.from ?? dashboardFor(role), { replace: true })
    } catch (e) {
      setServerError((e as Error).message)
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14">
      <Logo className="mb-6 h-12" />
      <Card className="w-full bg-white/90">
        <CardHeader>
          <CardTitle className="text-2xl">Iniciar sesión</CardTitle>
          <CardDescription>Accede a tu panel de eventos o proveedor</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input id="email" type="email" autoComplete="email" placeholder="tu@correo.com" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <Input id="password" type="password" autoComplete="current-password" {...register('password')} />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            {serverError && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{serverError}</p>}
            <Button type="submit" disabled={isSubmitting} className="w-full evnta-gradient-bg border-0 text-white hover:opacity-90">
              {isSubmitting ? 'Entrando…' : <><LogIn className="mr-2 h-4 w-4" /> Entrar</>}
            </Button>
          </form>
          <div className="mt-4 flex items-center justify-between text-sm">
            <Link to="/registro" className="text-evnta-600 hover:underline">Crear cuenta</Link>
            <Link to="/registro" className="text-muted-foreground hover:text-evnta-600">
              ¿Olvidaste tu contraseña? Recupérala desde el correo de confirmación de Supabase.
            </Link>
          </div>
        </CardContent>
      </Card>
      <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
        <MailCheck className="h-4 w-4" /> Recibirás un correo de confirmación al registrarte.
      </p>
    </div>
  )
}
