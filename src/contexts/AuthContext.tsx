import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Profile, Role } from '@/types'

interface AuthContextValue {
  user: Profile | null
  sessionUser: SupabaseUser | null
  role: Role | null
  isLoading: boolean
  isAuthenticated: boolean
  signUp: (input: { email: string; password: string; name: string; role: 'cliente' | 'proveedor' }) => Promise<{ needsEmailConfirmation: boolean }>
  signIn: (email: string, password: string) => Promise<Role>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const profileSelect = 'id, email, name, phone, city, state, avatar_url, role, created_at, updated_at'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null)
  const [sessionUser, setSessionUser] = useState<SupabaseUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Carga el perfil; si aún no existe (registro reciente), lo crea UNA vez.
  // El trigger de BD sigue siendo la fuente principal; esto es solo resiliencia.
  const loadProfile = useCallback(async (authUser: SupabaseUser): Promise<Profile | null> => {
    const { data: profile } = await supabase
      .from('profiles')
      .select(profileSelect)
      .eq('id', authUser.id)
      .maybeSingle()

    if (profile) return profile as Profile

    const meta = authUser.user_metadata ?? {}
    const role: Role = meta.role === 'proveedor' ? 'proveedor' : 'cliente'
    const name: string = meta.name ?? authUser.email?.split('@')[0] ?? 'Usuario'
    const { data: created } = await supabase
      .from('profiles')
      .insert({ id: authUser.id, email: authUser.email ?? '', name, role })
      .select(profileSelect)
      .maybeSingle()
    return (created as Profile | null) ?? null
  }, [])

  const refreshProfile = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user) {
      const profile = await loadProfile(session.user)
      setUser(profile)
      setSessionUser(session.user)
    }
  }, [loadProfile])

  useEffect(() => {
    let mounted = true
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!mounted) return
      if (session?.user) {
        const profile = await loadProfile(session.user)
        if (!mounted) return
        setUser(profile)
        setSessionUser(session.user)
      }
      setIsLoading(false)
    }
    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionUser(session?.user ?? null)
      if (session?.user) {
        // Carga asíncrona sin bloquear el cambio de estado de sesión
        loadProfile(session.user).then(profile => { if (mounted) setUser(profile) })
      } else {
        setUser(null)
        setIsLoading(false)
      }
    })
    return () => { mounted = false; subscription.unsubscribe() }
  }, [loadProfile])

  const signUp: AuthContextValue['signUp'] = async ({ email, password, name, role }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, role },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })
    if (error) throw error
    // El perfil y el stub de proveedor los crea el trigger handle_new_user (002_auth_core.sql).
    // El frontend NO inserta perfiles: evita duplicados y errores por RLS con confirmación de correo.
    const needsEmailConfirmation = !data.session
    return { needsEmailConfirmation }
  }

  const signIn: AuthContextValue['signIn'] = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    if (!data.user) throw new Error('No se pudo iniciar sesión')
    const profile = await loadProfile(data.user)
    if (!profile) throw new Error('Perfil no disponible. Intenta de nuevo en unos segundos.')
    setUser(profile)
    setSessionUser(data.user)
    return profile.role
  }

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null)
    setSessionUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{
      user, sessionUser, role: user?.role ?? null,
      isLoading, isAuthenticated: !!user,
      signUp, signIn, signOut, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
