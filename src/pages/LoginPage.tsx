import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, LogIn, MailCheck } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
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
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [sendingReset, setSendingReset] = useState(false)
  const [isRecoveryMode, setIsRecoveryMode] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [updatingPassword, setUpdatingPassword] = useState(false)

  const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  })

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event: string) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true)
        setServerError(null)
        setInfoMessage(null)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  const onSubmit = async (values: LoginInput) => {
    setServerError(null)
    setInfoMessage(null)
    try {
      const role = await signIn(values.email, values.password)
      navigate(location.state?.from ?? dashboardFor(role), { replace: true })
    } catch (e) {
      setServerError((e as Error).message)
    }
  }

  const handleForgotPassword = async () => {
    setServerError(null)
    setInfoMessage(null)
    const email = getValues('email')?.trim()
    if (!email || !email.includes('@')) {
      setServerError('Escribe primero tu correo electrónico arriba para enviarte el enlace de recuperación.')
      return
    }
    setSendingReset(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      })
      if (error) throw error
      setInfoMessage('Te enviamos un enlace a tu correo para restablecer tu contraseña.')
    } catch (e) {
      setServerError((e as Error).message)
    } finally {
      setSendingReset(false)
    }
  }

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault()
    setServerError(null)
    if (newPassword.length < 6) {
      setServerError('La nueva contraseña debe tener al menos 6 caracteres.')
      return
    }
    setUpdatingPassword(true)
    try {
      const { data, error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      let role = (data.user?.user_metadata?.role as string) ?? 'cliente'
      if (data.user?.id) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single()
        if (profile?.role) role = profile.role
      }
      navigate(dashboardFor(role), { replace: true })
    } catch (e) {
      setServerError((e as Error).message)
    } finally {
      setUpdatingPassword(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14">
      <Logo className="mb-6 h-12" />
      <Card className="w-full bg-white/90">
        <CardHeader>
          <CardTitle className="text-2xl">
            {isRecoveryMode ? 'Nueva contraseña' : 'Iniciar sesión'}
          </CardTitle>
          <CardDescription>
            {isRecoveryMode
              ? 'Escribe tu nueva contraseña para acceder a tu panel'
              : 'Accede a tu panel de eventos o proveedor'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isRecoveryMode ? (
            <form key="recovery-form" onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-password">Nueva contraseña</Label>
                <Input
                  id="new-password"
                  name="new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Mínimo 6 caracteres"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              {serverError && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{serverError}</p>}
              <Button type="submit" disabled={updatingPassword} className="w-full evnta-gradient-bg border-0 text-white hover:opacity-90">
                {updatingPassword ? 'Guardando…' : <><KeyRound className="mr-2 h-4 w-4" /> Guardar y entrar</>}
              </Button>
            </form>
          ) : (
            <>
              <form key="login-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Correo electrónico</Label>
                  <Input id="email" type="email" autoComplete="email" placeholder="tu@correo.com" {...register('email')} />
                  {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Contraseña</Label>
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      disabled={sendingReset}
                      className="text-xs text-muted-foreground hover:text-evnta-600 hover:underline"
                    >
                      {sendingReset ? 'Enviando…' : '¿Olvidaste tu contraseña?'}
                    </button>
                  </div>
                  <Input id="password" type="password" autoComplete="current-password" {...register('password')} />
                  {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                </div>
                {serverError && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{serverError}</p>}
                {infoMessage && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{infoMessage}</p>}
                <Button type="submit" disabled={isSubmitting} className="w-full evnta-gradient-bg border-0 text-white hover:opacity-90">
                  {isSubmitting ? 'Entrando…' : <><LogIn className="mr-2 h-4 w-4" /> Entrar</>}
                </Button>
              </form>
              <div className="mt-4 text-center text-sm">
                <span className="text-muted-foreground">¿Aún no tienes cuenta? </span>
                <Link to="/registro" className="text-evnta-600 font-medium hover:underline">Crear cuenta</Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
      <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
        <MailCheck className="h-4 w-4" /> Recibirás un correo de confirmación al registrarte.
      </p>
    </div>
  )
}