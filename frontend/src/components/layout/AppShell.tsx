import { useEffect, useState } from 'react'
import AppBar from '@mui/material/AppBar'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined'
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined'
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import MenuIcon from '@mui/icons-material/Menu'
import NotesOutlinedIcon from '@mui/icons-material/NotesOutlined'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import PersonSearchOutlinedIcon from '@mui/icons-material/PersonSearchOutlined'
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { queryClient } from '@/app/queryClient'
import { useSession } from '@/features/auth/useSession'
import { useIsMobile } from '@/hooks/useIsMobile'
import { setAccessToken } from '@/services/token'

const staffItems = [
  { to: '/dashboard', label: 'Dashboard', icon: <DashboardOutlinedIcon />, permission: '' },
  { to: '/employees', label: 'Employees', icon: <GroupsOutlinedIcon />, permission: 'employees.read' },
  { to: '/customers', label: 'Customers', icon: <BusinessOutlinedIcon />, permission: 'customers.read' },
  { to: '/leads', label: 'Leads', icon: <PersonSearchOutlinedIcon />, permission: 'leads.read' },
  { to: '/money', label: 'Money', icon: <PaymentsOutlinedIcon />, permission: 'money.read' },
  { to: '/company', label: 'Company', icon: <ApartmentOutlinedIcon />, permission: 'company.read' },
  { to: '/attendance', label: 'Attendance', icon: <EventAvailableOutlinedIcon />, permission: '' },
]

const customerItems = [
  { to: '/dashboard', label: 'Dashboard', icon: <DashboardOutlinedIcon /> },
  { to: '/notes', label: 'Monthly notes', icon: <NotesOutlinedIcon /> },
  { to: '/progress', label: 'Progress tracker', icon: <TimelineOutlinedIcon /> },
  { to: '/payments', label: 'Payments', icon: <PaymentsOutlinedIcon /> },
]

const profileItem = { to: '/profile', label: 'Profile', icon: <AccountCircleOutlinedIcon /> }

function isSelected(path: string, to: string): boolean {
  if (to === '/attendance') return path.startsWith('/attendance')
  if (to === '/employees') return path.startsWith('/employees')
  if (to === '/customers') return path.startsWith('/customers')
  if (to === '/leads') return path.startsWith('/leads')
  if (to === '/money') return path.startsWith('/money')
  if (to === '/company') return path.startsWith('/company')
  if (to === '/profile') return path.startsWith('/profile')
  if (to === '/notes') return path.startsWith('/notes')
  if (to === '/progress') return path.startsWith('/progress')
  if (to === '/payments') return path.startsWith('/payments')
  return path === to
}

function SideNav({ onNavigate }: { onNavigate: (to: string) => void }) {
  const { pathname } = useLocation()
  const session = useSession()
  const isCustomer = Boolean(session.data?.customer_id)
  const hasProfile = Boolean(session.data?.employee_id)
  const nav = session.isPending
    ? []
    : isCustomer
      ? customerItems
      : staffItems.filter((item) => item.permission === '' || session.data?.permissions.includes(item.permission))

  return (
    <nav className="flex h-full flex-col">
      <div className="flex h-16 items-center px-4">
        <BrandMark />
      </div>
      <List>
        {nav.map((item) => (
          <ListItemButton key={item.to} selected={isSelected(pathname, item.to)} onClick={() => onNavigate(item.to)}>
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
      {hasProfile ? (
        <div className="mt-auto">
          <List>
            <ListItemButton
              selected={isSelected(pathname, profileItem.to)}
              onClick={() => onNavigate(profileItem.to)}
            >
              <ListItemIcon>{profileItem.icon}</ListItemIcon>
              <ListItemText primary={profileItem.label} />
            </ListItemButton>
          </List>
        </div>
      ) : null}
    </nav>
  )
}

export function AppShell() {
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const session = useSession()
  const [open, setOpen] = useState(false)
  const who = session.data?.customer_name ?? session.data?.employee_name ?? session.data?.user.email

  useEffect(() => {
    if (!session.isError) return
    setAccessToken(null)
    queryClient.clear()
    navigate('/login')
  }, [navigate, session.isError])

  function go(to: string) {
    navigate(to)
    setOpen(false)
  }

  function signOut() {
    setAccessToken(null)
    queryClient.clear()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {isMobile ? (
        <Drawer open={open} onClose={() => setOpen(false)} slotProps={{ paper: { className: 'h-full w-[220px]' } }}>
          <SideNav onNavigate={go} />
        </Drawer>
      ) : (
        <Drawer variant="permanent" open slotProps={{ paper: { className: 'h-full w-[220px] border-r border-slate-200' } }}>
          <SideNav onNavigate={go} />
        </Drawer>
      )}
      <div className="md:pl-[220px]">
        <AppBar position="sticky" color="inherit" elevation={0} className="border-b border-slate-200">
          <Toolbar className="gap-2">
            {isMobile ? (
              <IconButton edge="start" aria-label="Open menu" onClick={() => setOpen(true)}>
                <MenuIcon />
              </IconButton>
            ) : null}
            <div className="min-w-0 flex-1 md:hidden">
              <BrandMark />
            </div>
            <div className="hidden flex-1 md:block" />
            {who ? (
              session.data?.employee_id ? (
                <Button color="inherit" className="hidden normal-case sm:inline-flex" onClick={() => go('/profile')}>
                  {who}
                  {session.data.role ? ` · ${session.data.role}` : ''}
                </Button>
              ) : (
                <Typography variant="body2" color="text.secondary" className="hidden sm:block">
                  {who}
                  {session.data?.role ? ` · ${session.data.role}` : ''}
                </Typography>
              )
            ) : null}
            <Button color="inherit" onClick={signOut}>
              Sign out
            </Button>
          </Toolbar>
        </AppBar>
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
