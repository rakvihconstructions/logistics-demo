'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Menu,
  X,
  RotateCcw,
  LogOut,
  ExternalLink,
  ChevronDown,
  Shield,
  User,
  LayoutDashboard,
  Smartphone,
} from 'lucide-react';
import { Logo } from './Logo';
import { ConfirmModal } from './ConfirmModal';
import { useLogistics } from '@/context/LogisticsContext';
import { UserRole } from '@/types/logistics';
import { formatDateTime } from '@/lib/utils';

export interface PortalNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  group?: string;
}

interface PortalShellProps {
  portalTitle: string;
  portalSubtitle: string;
  role: UserRole;
  navItems: PortalNavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: React.ReactNode;
}

const ROLE_SWITCH_OPTIONS: { role: UserRole; label: string; href: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { role: 'customer', label: 'Customer Portal', href: '/customer', icon: User },
  { role: 'dispatcher', label: 'Dispatcher Panel', href: '/dispatcher', icon: LayoutDashboard },
  { role: 'driver', label: 'Delivery Partner App', href: '/driver', icon: Smartphone },
];

export function PortalShell({
  portalTitle,
  portalSubtitle,
  role,
  navItems,
  activeTab,
  onTabChange,
  children,
}: PortalShellProps) {
  const router = useRouter();
  const {
    currentUser,
    loginAsRole,
    logout,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  } = useLogistics();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const roleNotifications = notifications.filter(
    (n) =>
      n.targetRoles.includes(role) &&
      (!n.targetUserId || !currentUser || n.targetUserId === currentUser.id || role !== 'customer')
  );
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  const groupedItems = navItems.reduce<Record<string, PortalNavItem[]>>((acc, item) => {
    const grp = item.group || 'Navigation';
    if (!acc[grp]) acc[grp] = [];
    acc[grp].push(item);
    return acc;
  }, {});

  const handleRoleSwitch = (targetRole: UserRole, href: string) => {
    loginAsRole(targetRole);
    setRoleMenuOpen(false);
    router.push(href);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-navy text-white">
      <div className="px-5 h-[68px] flex items-center justify-between border-b border-white/10 shrink-0">
        <Link href="/" className="shrink-0">
          <Logo variant="light" compact />
        </Link>
        <button
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10 bg-navy-900/40 shrink-0">
        <p className="text-[11px] uppercase tracking-wider font-bold text-brand-orange">{portalTitle}</p>
        <p className="text-xs text-slate-300 truncate mt-0.5">{currentUser?.name || portalSubtitle}</p>
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-4 space-y-5">
        {Object.entries(groupedItems).map(([group, items]) => (
          <div key={group}>
            {Object.keys(groupedItems).length > 1 && (
              <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {group}
              </p>
            )}
            <div className="space-y-1">
              {items.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onTabChange(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                      active
                        ? 'bg-brand-orange text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                          active ? 'bg-white/20 text-white' : 'bg-brand-orange/20 text-brand-orange'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1.5 shrink-0">
        <button
          onClick={() => setResetConfirmOpen(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition"
        >
          <RotateCcw className="w-4 h-4 text-brand-orange" />
          Reset Demo Data
        </button>
        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition"
        >
          <ExternalLink className="w-4 h-4" />
          Public Website
        </Link>
        <button
          onClick={() => {
            logout();
            router.push(role === 'admin' ? '/admin-login' : '/login');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-brand-bg flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-navy-950/60" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-[68px] bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg text-navy hover:bg-slate-100 transition"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-navy truncate">
                {navItems.find((i) => i.id === activeTab)?.label || portalTitle}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block truncate">{portalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Quick Role / Portal Switcher (not offered inside the admin portal) */}
            {role !== 'admin' && (
            <div className="relative">
              <button
                onClick={() => {
                  setRoleMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-brand-surface hover:bg-slate-100 text-xs font-semibold text-navy transition"
              >
                <span className="hidden sm:inline">Switch Portal</span>
                <span className="sm:hidden">Portals</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>
              {roleMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-card-hover border border-slate-200 p-1.5 z-50">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Test Workflow Across Portals
                  </div>
                  {ROLE_SWITCH_OPTIONS.map((opt) => (
                    <button
                      key={opt.role}
                      onClick={() => handleRoleSwitch(opt.role, opt.href)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                        opt.role === role
                          ? 'bg-brand-orange-light text-brand-orange font-semibold'
                          : 'text-navy hover:bg-brand-surface'
                      }`}
                    >
                      <opt.icon className="w-4 h-4 shrink-0" />
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setRoleMenuOpen(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-navy transition"
                aria-label="View notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand-orange text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] bg-white rounded-2xl shadow-card-hover border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                    <span className="text-xs font-bold text-navy">Notifications ({unreadCount} unread)</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="text-xs font-semibold text-brand-orange hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {roleNotifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                    ) : (
                      roleNotifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => markNotificationRead(n.id)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition ${
                            !n.read ? 'bg-brand-orange-light/30' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-navy">{n.title}</span>
                            {!n.read && <span className="w-2 h-2 rounded-full bg-brand-orange shrink-0" />}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-5 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      <ConfirmModal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Reset Demo Data?"
        message="This will restore all sample shipments, drivers, payments, and accounts back to the initial demo dataset."
        confirmLabel="Reset Data"
        destructive
      />
    </div>
  );
}
