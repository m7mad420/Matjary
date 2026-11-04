import { DashboardProvider, useDashboard } from './state/DashboardContext';
import { DashboardShell } from './components/DashboardShell';
import { PlanGateModal } from './components/PlanGateModal';
import { AuthAndWizardView } from './views/AuthAndWizardView';
import { HomeOverview } from './views/HomeOverview';
import { OrdersView } from './views/OrdersView';
import { ProductsView } from './views/ProductsView';
import { InventoryView } from './views/InventoryView';
import { CustomersView } from './views/CustomersView';
import { ShippingView } from './views/ShippingView';
import { WhatsAppView } from './views/WhatsAppView';
import { MarketingView } from './views/MarketingView';
import { AnalyticsView } from './views/AnalyticsView';
import { StoreBuilderView } from './views/StoreBuilderView';
import { StaffAndSettingsView } from './views/StaffAndSettingsView';
import { BillingView } from './views/BillingView';

function DashboardRouter() {
  const { activeSection } = useDashboard();

  return (
    <DashboardShell>
      {activeSection === 'auth_wizard' && <AuthAndWizardView />}
      {activeSection === 'home' && <HomeOverview />}
      {activeSection === 'orders' && <OrdersView />}
      {activeSection === 'products' && <ProductsView />}
      {activeSection === 'inventory' && <InventoryView />}
      {activeSection === 'customers' && <CustomersView />}
      {activeSection === 'shipping' && <ShippingView />}
      {activeSection === 'whatsapp' && <WhatsAppView />}
      {activeSection === 'marketing' && <MarketingView />}
      {activeSection === 'analytics' && <AnalyticsView />}
      {activeSection === 'storefront' && <StoreBuilderView />}
      {activeSection === 'staff' && <StaffAndSettingsView initialFocus="staff" />}
      {activeSection === 'settings' && <StaffAndSettingsView initialFocus="settings" />}
      {activeSection === 'billing' && <BillingView />}
      <PlanGateModal />
    </DashboardShell>
  );
}

export default function App() {
  return (
    <DashboardProvider>
      <DashboardRouter />
    </DashboardProvider>
  );
}
