import { Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { Navbar } from '@/components/shared/Navbar'
import { Footer } from '@/components/shared/Footer'
import { RequireAuth, RequireRole, RedirectByRole } from '@/components/shared/guards'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterClientPage } from '@/pages/RegisterClientPage'
import { RegisterProviderPage } from '@/pages/RegisterProviderPage'
import { OnboardingClientPage } from '@/pages/OnboardingClientPage'
import { OnboardingProviderPage } from '@/pages/OnboardingProviderPage'
import { ClientDashboardPage } from '@/pages/ClientDashboardPage'
import { CreateEventPage } from '@/pages/CreateEventPage'
import { EditEventPage } from '@/pages/EditEventPage'
import { ExplorePage } from '@/pages/ExplorePage'
import { ProviderProfilePage } from '@/pages/ProviderProfilePage'
import { ProviderDashboardPage } from '@/pages/ProviderDashboardPage'
import { ProviderProfileEditPage } from '@/pages/ProviderProfileEditPage'
import { AdminDashboardPage } from '@/pages/AdminDashboardPage'
import { MyProfilePage } from '@/pages/MyProfilePage'
import { EventQuotesPage } from '@/pages/EventQuotesPage'
import { ProviderQuoteRequestsPage } from '@/pages/ProviderQuoteRequestsPage'
import { QuoteCreatePage } from '@/pages/QuoteCreatePage'
import { ContractsPage } from '@/pages/ContractsPage'
import { ContractDetailPage } from '@/pages/ContractDetailPage'
import { AvailabilityPage } from '@/pages/AvailabilityPage'
import { MessagesPage } from '@/pages/MessagesPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { PaymentPage } from '@/pages/PaymentPage'
import { ProviderPlansPage } from '@/pages/ProviderPlansPage'
import { MyPaymentsPage } from '@/pages/MyPaymentsPage'
import { ProvidersLandingPage } from '@/pages/ProvidersLandingPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { TerminosPage } from '@/pages/TerminosPage'
import { PrivacidadPage } from '@/pages/PrivacidadPage'
import { CookiesPage } from '@/pages/CookiesPage'
import { AvisoLegalPage } from '@/pages/AvisoLegalPage'
import { CancelacionPage } from '@/pages/CancelacionPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          {/* Públicas */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterClientPage />} />
          <Route path="/registro-cliente" element={<RegisterClientPage />} />
          <Route path="/registro-proveedor" element={<RegisterProviderPage />} />
          <Route path="/explorar" element={<ExplorePage />} />
          <Route path="/proveedores" element={<ProvidersLandingPage />} />
          <Route path="/proveedor/:id" element={<ProviderProfilePage />} />
          <Route path="/terminos" element={<TerminosPage />} />
          <Route path="/privacidad" element={<PrivacidadPage />} />
          <Route path="/cookies" element={<CookiesPage />} />
          <Route path="/aviso-legal" element={<AvisoLegalPage />} />
          <Route path="/cancelacion" element={<CancelacionPage />} />

          {/* Autenticadas (cualquier rol) */}
          <Route path="/bienvenida" element={<RequireAuth><RedirectByRole /></RequireAuth>} />
          <Route path="/perfil" element={<RequireAuth><MyProfilePage /></RequireAuth>} />
          <Route path="/onboarding-cliente" element={<RequireAuth><RequireRole roles={['cliente']}><OnboardingClientPage /></RequireRole></RequireAuth>} />
          <Route path="/onboarding-proveedor" element={<RequireAuth><RequireRole roles={['proveedor']}><OnboardingProviderPage /></RequireRole></RequireAuth>} />

          {/* Cliente */}
          <Route path="/panel" element={<RequireAuth><RequireRole roles={['cliente']}><ClientDashboardPage /></RequireRole></RequireAuth>} />
          <Route path="/crear-evento" element={<RequireAuth><RequireRole roles={['cliente']}><CreateEventPage /></RequireRole></RequireAuth>} />
          <Route path="/evento/:id/editar" element={<RequireAuth><RequireRole roles={['cliente']}><EditEventPage /></RequireRole></RequireAuth>} />

          {/* Cliente: cotizaciones */}
          <Route path="/evento/:id/cotizaciones" element={<RequireAuth><RequireRole roles={['cliente']}><EventQuotesPage /></RequireRole></RequireAuth>} />
          <Route path="/contratos" element={<RequireAuth><ContractsPage /></RequireAuth>} />
          <Route path="/contrato/:id" element={<RequireAuth><ContractDetailPage /></RequireAuth>} />
          <Route path="/pago/:contractId" element={<RequireAuth><PaymentPage /></RequireAuth>} />
          <Route path="/pagos" element={<RequireAuth><MyPaymentsPage /></RequireAuth>} />
          <Route path="/mensajes" element={<RequireAuth><MessagesPage /></RequireAuth>} />
          <Route path="/notificaciones" element={<RequireAuth><NotificationsPage /></RequireAuth>} />

          {/* Proveedor */}
          <Route path="/proveedor/panel" element={<RequireAuth><RequireRole roles={['proveedor']}><ProviderDashboardPage /></RequireRole></RequireAuth>} />
          <Route path="/proveedor/perfil" element={<RequireAuth><RequireRole roles={['proveedor']}><ProviderProfileEditPage /></RequireRole></RequireAuth>} />
          <Route path="/proveedor/solicitudes" element={<RequireAuth><RequireRole roles={['proveedor']}><ProviderQuoteRequestsPage /></RequireRole></RequireAuth>} />
          <Route path="/proveedor/solicitud/:id/cotizar" element={<RequireAuth><RequireRole roles={['proveedor']}><QuoteCreatePage /></RequireRole></RequireAuth>} />
          <Route path="/proveedor/agenda" element={<RequireAuth><RequireRole roles={['proveedor']}><AvailabilityPage /></RequireRole></RequireAuth>} />
          <Route path="/proveedor/planes" element={<RequireAuth><RequireRole roles={['proveedor']}><ProviderPlansPage /></RequireRole></RequireAuth>} />

          {/* Admin */}
          <Route path="/admin" element={<RequireAuth><RequireRole roles={['admin']}><AdminDashboardPage /></RequireRole></RequireAuth>} />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
