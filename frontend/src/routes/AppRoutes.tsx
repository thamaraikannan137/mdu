import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { AttendancePage } from '@/features/attendance/pages/AttendancePage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { AddCustomerPage } from '@/features/customers/pages/AddCustomerPage'
import { CustomerPage } from '@/features/customers/pages/CustomerPage'
import { CustomersPage } from '@/features/customers/pages/CustomersPage'
import { AddLeadPage } from '@/features/leads/pages/AddLeadPage'
import { LeadPage } from '@/features/leads/pages/LeadPage'
import { LeadsPage } from '@/features/leads/pages/LeadsPage'
import { CompanyPage } from '@/features/company/pages/CompanyPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { AddEmployeePage } from '@/features/employees/pages/AddEmployeePage'
import { EmployeePage } from '@/features/employees/pages/EmployeePage'
import { EmployeesPage } from '@/features/employees/pages/EmployeesPage'
import { ProfilePage } from '@/features/employees/pages/ProfilePage'
import { MoneyPage } from '@/features/money/pages/MoneyPage'
import { PortalNotesPage } from '@/features/portal/pages/PortalNotesPage'
import { PortalPaymentsPage } from '@/features/portal/pages/PortalPaymentsPage'
import { PortalProgressPage } from '@/features/portal/pages/PortalProgressPage'
import { getAccessToken } from '@/services/token'
import { GuestOnly, HomeRedirect, RequirePermission, RequirePortal, RequireStaff } from '@/routes/guards'

function RequireAuth() {
  if (!getAccessToken()) return <Navigate to="/login" replace />
  return <AppShell />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        }
      />
      <Route element={<RequireAuth />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route
          path="/notes"
          element={
            <RequirePortal>
              <PortalNotesPage />
            </RequirePortal>
          }
        />
        <Route
          path="/progress"
          element={
            <RequirePortal>
              <PortalProgressPage />
            </RequirePortal>
          }
        />
        <Route
          path="/payments"
          element={
            <RequirePortal>
              <PortalPaymentsPage />
            </RequirePortal>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireStaff>
              <ProfilePage />
            </RequireStaff>
          }
        />
        <Route
          path="/employees"
          element={
            <RequirePermission permission="employees.read">
              <EmployeesPage />
            </RequirePermission>
          }
        />
        <Route
          path="/employees/new"
          element={
            <RequirePermission permission="employees.write">
              <AddEmployeePage />
            </RequirePermission>
          }
        />
        <Route
          path="/employees/:employeeId"
          element={
            <RequirePermission permission="employees.read">
              <EmployeePage />
            </RequirePermission>
          }
        />
        <Route
          path="/customers"
          element={
            <RequirePermission permission="customers.read">
              <CustomersPage />
            </RequirePermission>
          }
        />
        <Route
          path="/customers/new"
          element={
            <RequirePermission permission="customers.write">
              <AddCustomerPage />
            </RequirePermission>
          }
        />
        <Route
          path="/customers/:customerId"
          element={
            <RequirePermission permission="customers.read">
              <CustomerPage />
            </RequirePermission>
          }
        />
        <Route
          path="/leads"
          element={
            <RequirePermission permission="leads.read">
              <LeadsPage />
            </RequirePermission>
          }
        />
        <Route
          path="/leads/new"
          element={
            <RequirePermission permission="leads.write">
              <AddLeadPage />
            </RequirePermission>
          }
        />
        <Route
          path="/leads/:leadId"
          element={
            <RequirePermission permission="leads.read">
              <LeadPage />
            </RequirePermission>
          }
        />
        <Route
          path="/money"
          element={
            <RequirePermission permission="money.read">
              <MoneyPage />
            </RequirePermission>
          }
        />
        <Route
          path="/company"
          element={
            <RequirePermission permission="company.read">
              <CompanyPage />
            </RequirePermission>
          }
        />
        <Route path="/attendance/calendar" element={<Navigate to="/attendance?view=week" replace />} />
        <Route
          path="/attendance"
          element={
            <RequireStaff>
              <AttendancePage />
            </RequireStaff>
          }
        />
      </Route>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  )
}
