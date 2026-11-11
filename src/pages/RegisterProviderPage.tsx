import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Store } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { registerProviderSchema, type RegisterProviderInput } from '@/lib/validations'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Logo } from '@/components/shared/Logo'

export function RegisterProviderPage() {
  const { signUp } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const [registered, setRegistered] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterProviderInput>({
    resolver: zodResolver(registerProviderSchema),
  })

  const onSubmit = async (values: RegisterProviderInput) => {
    setServerError(null)
    try {
      // El stub de proveedor lo crea el trigger handle_new_user con el nombre comercial.
      await signUp({ email: values.email, password: values.password, name: values.business_name, role: 'proveedor' })
      setRegistered(true)
    } catch (e) { setServerError((e as Error).message) }
  }

  if (registered) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <Store className="mx-auto mb-4 h-12 w-12 text-evnta-500" />
        <h1 className="text-2xl font-bold">¡Casi listo!</h1>
        <p className="mt-3 text-muted-foreground">
          Confirma tu correo con el enlace que te enviamos. Después completa tu perfil comercial para aparecer en el directorio.
        </p>
        <Button asChild className="mt-6 evnta-gradient-bg border-0 text-white hover:opacity-90"><Link to="/login">Ir a iniciar sesión</Link></Button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14">
      <Logo className="mb-6 h-12" />
      <Card className="w-full bg-white/90">
        <CardHeader>
          <CardTitle className="text-2xl">Regístrate como proveedor</CardTitle>
          <CardDescription>Llega a clientes que están organizando eventos ahora</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="business_name">Nombre comercial</Label>
              <Input id="business_name" placeholder="DJ Carlos Events" {...register('business_name')} />
              {errors.business_name && <p className="text-xs text-destructive">{errors.business_name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">Tu nombre</Label>
              <Input id="name" autoComplete="name" placeholder="Carlos Rodríguez" {...register('name')} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input id="email" type="email" autoComplete="email" placeholder="tu@correo.com" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            {serverError && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{serverError}</p>}
            <Button type="submit" disabled={isSubmitting} className="w-full evnta-gradient-bg border-0 text-white hover:opacity-90">
              {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta de proveedor'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            ¿Organizas eventos?{' '}
            <Link to="/registro-cliente" className="font-medium text-evnta-600 hover:underline">Crea una cuenta de cliente</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
