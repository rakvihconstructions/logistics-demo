'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AddressInfo,
  AppNotification,
  AuditLog,
  BranchHub,
  CompanySettings,
  DeliveryPartner,
  DriverLiveLocation,
  DirectPickupRequest,
  Employee,
  PaymentMethod,
  PaymentRecord,
  PricingRule,
  RolePermission,
  SavedAddress,
  ServiceType,
  Shipment,
  ShipmentStatus,
  SupportTicket,
  ToastMessage,
  UserAccount,
  UserRole,
  Vehicle,
} from '@/types/logistics';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BRANCHES,
  INITIAL_COMPANY_SETTINGS,
  INITIAL_DIRECT_PICKUP_REQUESTS,
  INITIAL_DRIVERS,
  INITIAL_EMPLOYEES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_PRICING_RULES,
  INITIAL_ROLE_PERMISSIONS,
  INITIAL_SHIPMENTS,
  INITIAL_TICKETS,
  INITIAL_USERS,
  INITIAL_VEHICLES,
} from '@/data/mockData';
import { clearAllMedia } from '@/lib/mediaStore';
import { calculateShippingPrice, generateId, generateOtp, generateTrackingNumber } from '@/lib/pricing';

const STORAGE_KEY = 'swiftlogix_demo_state_v1';
// Login is kept PER TAB (sessionStorage) so one browser can run e.g. the Driver app
// and the Dispatcher panel side by side. New tabs start as the last account used.
const TAB_SESSION_KEY = 'swiftlogix_tab_user';
const LAST_USER_KEY = 'swiftlogix_last_user';

function readTabUser(fallback: string | null | undefined): string | null {
  try {
    const tab = sessionStorage.getItem(TAB_SESSION_KEY);
    if (tab !== null) return tab || null; // '' = explicitly signed out in this tab
    const last = localStorage.getItem(LAST_USER_KEY);
    if (last !== null) return last || null;
  } catch {
    // storage unavailable
  }
  return fallback ?? null;
}

/** This tab's user; an admin is only restored from this tab's own session, never inherited by a new tab. */
function resolveTabUser(fallback: string | null | undefined, users: UserAccount[]): string | null {
  const id = readTabUser(fallback);
  let ownTab = false;
  try {
    ownTab = sessionStorage.getItem(TAB_SESSION_KEY) !== null;
  } catch {
    // ignore
  }
  if (id && !ownTab && users.find((u) => u.id === id)?.role === 'admin') return null;
  return id;
}

function writeTabUser(id: string | null, rememberForNewTabs = true) {
  try {
    sessionStorage.setItem(TAB_SESSION_KEY, id || '');
    if (!rememberForNewTabs) return;
    localStorage.setItem(LAST_USER_KEY, id || '');
  } catch {
    // ignore
  }
}

interface PersistedState {
  currentUserId: string | null;
  users: UserAccount[];
  shipments: Shipment[];
  drivers: DeliveryPartner[];
  branches: BranchHub[];
  vehicles: Vehicle[];
  employees: Employee[];
  pricingRules: PricingRule[];
  payments: PaymentRecord[];
  tickets: SupportTicket[];
  directPickupRequests: DirectPickupRequest[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  settings: CompanySettings;
  rolePermissions: RolePermission[];
  /** When this browser's demo data started — anchors the simulated fleet movement */
  demoEpoch?: number;
}

export interface CreateShipmentInput {
  sender: AddressInfo;
  receiver: AddressInfo;
  parcelDescription: string;
  quantity: number;
  weightKg: number;
  dimensionsCm: { length: number; width: number; height: number };
  serviceType: ServiceType;
  pickupDate: string;
  pickupWindow: string;
  paymentMethod: PaymentMethod;
  codAmount?: number;
  customerId?: string;
}

interface LogisticsContextValue extends PersistedState {
  hydrated: boolean;
  currentUser: UserAccount | null;
  toasts: ToastMessage[];
  addToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
  // Auth
  /** allowedRoles: accounts of other roles are rejected with a generic error (not signed in) */
  login: (email: string, password: string, allowedRoles?: UserRole[]) => { ok: boolean; error?: string; user?: UserAccount };
  loginAsRole: (role: UserRole) => UserAccount;
  registerCustomer: (data: {
    name: string;
    email: string;
    password: string;
    phone: string;
    accountType: 'Individual' | 'Business';
    companyName?: string;
  }) => { ok: boolean; error?: string; user?: UserAccount };
  logout: () => void;
  updateProfile: (updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'companyName' | 'savedAddresses'>>) => void;
  addSavedAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  deleteSavedAddress: (id: string) => void;
  // Shipments & End-to-End Workflow
  createShipment: (input: CreateShipmentInput) => Shipment;
  updateShipmentStatus: (
    shipmentId: string,
    status: ShipmentStatus,
    note: string,
    location?: string,
    extra?: Partial<Shipment>
  ) => void;
  updateShipment: (shipmentId: string, updates: Partial<Shipment>) => void;
  deleteShipment: (shipmentId: string) => void;
  assignDriverToShipment: (
    shipmentId: string,
    driverId: string,
    assignmentType: 'pickup' | 'delivery'
  ) => void;
  bulkAssignDriver: (shipmentIds: string[], driverId: string, assignmentType: 'pickup' | 'delivery') => void;
  // Driver Actions
  toggleDriverAvailability: (driverId: string, availability: DeliveryPartner['availability']) => void;
  driverAcceptJob: (shipmentId: string, driverId: string) => void;
  driverRejectJob: (shipmentId: string, driverId: string, reason: string) => void;
  driverMarkArrivedPickup: (shipmentId: string, driverId: string) => void;
  driverConfirmPickup: (
    shipmentId: string,
    driverId: string,
    scanCode: string,
    proof: { selfiePhotoId: string; parcelPhotoId: string }
  ) => { ok: boolean; error?: string };
  driverLogTrackingCheckpoint: (shipmentId: string, driverId: string, location: string, note: string) => void;
  driverMarkOutForDelivery: (shipmentId: string, driverId: string) => void;
  driverConfirmDelivery: (
    shipmentId: string,
    driverId: string,
    pod: {
      receiverName: string;
      otpEntered: string;
      signatureText: string;
      photoLabel?: string;
      selfiePhotoId?: string;
      parcelPhotoId?: string;
      signatureImageId?: string;
    }
  ) => { ok: boolean; error?: string };
  driverReportFailure: (shipmentId: string, driverId: string, reason: string, notes: string) => void;
  // CRUD for Admin entities
  saveDriver: (driver: Omit<DeliveryPartner, 'id'> & { id?: string }) => void;
  deleteDriver: (id: string) => void;
  saveBranch: (branch: Omit<BranchHub, 'id'> & { id?: string }) => void;
  deleteBranch: (id: string) => void;
  saveVehicle: (vehicle: Omit<Vehicle, 'id'> & { id?: string }) => void;
  deleteVehicle: (id: string) => void;
  saveEmployee: (employee: Omit<Employee, 'id'> & { id?: string }) => void;
  deleteEmployee: (id: string) => void;
  updateCustomerStatus: (userId: string, status: 'Active' | 'Inactive') => void;
  savePricingRule: (rule: PricingRule) => void;
  markPaymentCollected: (paymentId: string) => void;
  createSupportTicket: (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => void;
  updateSupportTicket: (id: string, updates: Partial<SupportTicket>) => void;
  createDirectPickupRequest: (
    req: Omit<DirectPickupRequest, 'id' | 'requestCode' | 'status' | 'createdAt' | 'updatedAt'>
  ) => DirectPickupRequest;
  updateDirectPickupRequest: (id: string, updates: Partial<DirectPickupRequest>) => void;
  convertDirectPickupToShipment: (requestId: string) => Shipment | null;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (settings: Partial<CompanySettings>) => void;
  updateRolePermission: (role: UserRole, key: keyof RolePermission['permissions'], value: boolean) => void;
  // Live GPS from the driver app
  updateDriverLiveLocation: (driverId: string, loc: DriverLiveLocation) => void;
  clearDriverLiveLocation: (driverId: string) => void;
  resetDemoData: () => void;
}

const DEFAULT_STATE: PersistedState = {
  currentUserId: null,
  users: INITIAL_USERS,
  shipments: INITIAL_SHIPMENTS,
  drivers: INITIAL_DRIVERS,
  branches: INITIAL_BRANCHES,
  vehicles: INITIAL_VEHICLES,
  employees: INITIAL_EMPLOYEES,
  pricingRules: INITIAL_PRICING_RULES,
  payments: INITIAL_PAYMENTS,
  tickets: INITIAL_TICKETS,
  directPickupRequests: INITIAL_DIRECT_PICKUP_REQUESTS,
  notifications: INITIAL_NOTIFICATIONS,
  auditLogs: INITIAL_AUDIT_LOGS,
  settings: INITIAL_COMPANY_SETTINGS,
  rolePermissions: INITIAL_ROLE_PERMISSIONS,
};

const LogisticsContext = createContext<LogisticsContextValue | null>(null);

export function LogisticsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        const migratedSettings = parsed.settings
          ? {
              ...parsed.settings,
              companyName:
                !parsed.settings.companyName || parsed.settings.companyName === 'SwiftLogix'
                  ? INITIAL_COMPANY_SETTINGS.companyName
                  : parsed.settings.companyName,
              headquarters:
                parsed.settings.headquarters?.includes('Guindy Industrial Estate, Chennai')
                  ? INITIAL_COMPANY_SETTINGS.headquarters
                  : parsed.settings.headquarters,
              supportEmail:
                parsed.settings.supportEmail === 'support@swiftlogix-demo.com'
                  ? INITIAL_COMPANY_SETTINGS.supportEmail
                  : parsed.settings.supportEmail,
            }
          : INITIAL_COMPANY_SETTINGS;
        setState((prev) => ({
          ...prev,
          ...parsed,
          settings: migratedSettings,
          // Demo accounts were renamed from @swiftlogix.demo to @demologistics.demo
          ...(parsed.users && {
            users: parsed.users.map((u) => ({ ...u, email: u.email.replace('@swiftlogix.demo', '@demologistics.demo') })),
          }),
          ...(parsed.drivers && {
            drivers: parsed.drivers.map((d) => ({ ...d, email: d.email.replace('@swiftlogix.demo', '@demologistics.demo') })),
          }),
          directPickupRequests: parsed.directPickupRequests ?? INITIAL_DIRECT_PICKUP_REQUESTS,
          demoEpoch: parsed.demoEpoch ?? Date.now(),
          currentUserId: resolveTabUser(parsed.currentUserId, parsed.users ?? INITIAL_USERS),
        }));
      } else {
        setState((prev) => ({ ...prev, demoEpoch: Date.now(), currentUserId: resolveTabUser(null, INITIAL_USERS) }));
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist this tab's login (and remember it as the default for new tabs)
  useEffect(() => {
    if (!hydrated) return;
    // An admin session stays in its own tab only — new tabs never open signed in as admin
    const isAdmin = state.users.find((u) => u.id === state.currentUserId)?.role === 'admin';
    writeTabUser(state.currentUserId, !isAdmin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentUserId, hydrated]);

  // Live cross-tab sync: when another tab (e.g. Driver / Dispatcher portal) updates
  // the demo state, pull it in so open tracking pages refresh instantly.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as Partial<PersistedState>;
        // Shared data syncs across tabs; this tab's login stays its own
        setState((prev) => ({ ...prev, ...parsed, currentUserId: prev.currentUserId }));
      } catch {
        // ignore malformed payloads
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      // The login lives per tab, so it is not part of the shared data
      const serialized = JSON.stringify({ ...state, currentUserId: null });
      // Skip redundant writes (e.g. right after receiving a sync from another tab)
      if (localStorage.getItem(STORAGE_KEY) === serialized) return;
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  const addToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) || null;

  const pushAudit = (
    prev: PersistedState,
    action: string,
    details: string,
    actorOverride?: { name: string; role: UserRole }
  ): AuditLog[] => {
    const actor = actorOverride?.name || currentUser?.name || 'System Demo';
    const role = actorOverride?.role || currentUser?.role || 'admin';
    return [
      {
        id: generateId('aud'),
        action,
        actor,
        role,
        details,
        timestamp: new Date().toISOString(),
      },
      ...prev.auditLogs.slice(0, 49),
    ];
  };

  const login = (email: string, password: string, allowedRoles?: UserRole[]) => {
    const user = state.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    // Same message for "wrong password" and "role not allowed here" so the admin account can't be discovered
    if (!user || (allowedRoles && !allowedRoles.includes(user.role))) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    if (user.status !== 'Active') {
      return { ok: false, error: 'This demo account is currently inactive.' };
    }
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    addToast(`Signed in as ${user.name}`, `Demo role: ${user.role.replace('_', ' ')}`, 'success');
    return { ok: true, user };
  };

  const loginAsRole = (role: UserRole) => {
    // One-click demo login never opens the admin portal (admin must type credentials at /admin-login)
    const safeRole: UserRole = role === 'admin' ? 'customer' : role;
    const user = state.users.find((u) => u.role === safeRole) || state.users[0];
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    addToast(`Switched to ${user.name}`, `Active demo portal: ${safeRole.replace('_', ' ')}`, 'info');
    return user;
  };

  const registerCustomer = (data: {
    name: string;
    email: string;
    password: string;
    phone: string;
    accountType: 'Individual' | 'Business';
    companyName?: string;
  }) => {
    const exists = state.users.some((u) => u.email.toLowerCase() === data.email.trim().toLowerCase());
    if (exists) {
      return { ok: false, error: 'An account with this email already exists in the demo.' };
    }
    const newUser: UserAccount = {
      id: generateId('usr'),
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      password: data.password,
      phone: data.phone.trim(),
      role: 'customer',
      accountType: data.accountType,
      companyName: data.companyName?.trim() || undefined,
      status: 'Active',
      createdAt: new Date().toISOString(),
      savedAddresses: [],
    };
    setState((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
      currentUserId: newUser.id,
      auditLogs: pushAudit(prev, 'Customer Registered', `${newUser.name} (${newUser.accountType}) registered`, {
        name: newUser.name,
        role: 'customer',
      }),
    }));
    addToast('Demo account created!', `Welcome to Demo Logistics, ${newUser.name}.`, 'success');
    return { ok: true, user: newUser };
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentUserId: null }));
    addToast('Signed out', 'You have logged out of the demo session.', 'info');
  };

  const updateProfile = (updates: Partial<Pick<UserAccount, 'name' | 'phone' | 'companyName' | 'savedAddresses'>>) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u)),
    }));
    addToast('Profile updated', 'Your changes have been saved to demo storage.', 'success');
  };

  const addSavedAddress = (addr: Omit<SavedAddress, 'id'>) => {
    if (!currentUser) return;
    const newAddr: SavedAddress = { ...addr, id: generateId('addr') };
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? { ...u, savedAddresses: [...(u.savedAddresses || []), newAddr] }
          : u
      ),
    }));
    addToast('Address saved', `${addr.label} added to your address book.`, 'success');
  };

  const deleteSavedAddress = (id: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? { ...u, savedAddresses: (u.savedAddresses || []).filter((a) => a.id !== id) }
          : u
      ),
    }));
    addToast('Address removed', undefined, 'info');
  };

  const createShipment = (input: CreateShipmentInput): Shipment => {
    const isInterstate =
      input.sender.state.trim().toLowerCase() !== input.receiver.state.trim().toLowerCase();
    const isCod = input.paymentMethod === 'Cash on Delivery (COD)';
    const price = calculateShippingPrice({
      serviceType: input.serviceType,
      weightKg: input.weightKg,
      lengthCm: input.dimensionsCm.length,
      widthCm: input.dimensionsCm.width,
      heightCm: input.dimensionsCm.height,
      isInterstate,
      isCod,
      rules: state.pricingRules,
      taxPercent: state.settings.taxPercent,
    });

    const trackingNumber = generateTrackingNumber(state.settings.trackingPrefix);
    const now = new Date().toISOString();
    const estDate = new Date();
    estDate.setDate(estDate.getDate() + (input.serviceType === 'Express Delivery' ? 2 : 4));

    const customerId = input.customerId || currentUser?.id || 'usr-cust-1';
    const customerName =
      state.users.find((u) => u.id === customerId)?.name || input.sender.name;

    const newShipment: Shipment = {
      id: generateId('shp'),
      trackingNumber,
      customerId,
      sender: input.sender,
      receiver: input.receiver,
      parcelDescription: input.parcelDescription,
      quantity: input.quantity,
      weightKg: input.weightKg,
      dimensionsCm: input.dimensionsCm,
      serviceType: input.serviceType,
      pickupDate: input.pickupDate,
      pickupWindow: input.pickupWindow,
      estimatedDelivery: estDate.toISOString().split('T')[0],
      status: 'Booking Confirmed',
      paymentMethod: input.paymentMethod,
      paymentStatus: isCod ? 'COD Pending' : 'Paid',
      amount: price.total,
      codAmount: isCod ? input.codAmount || price.total : 0,
      deliveryOtp: generateOtp(),
      createdAt: now,
      updatedAt: now,
      history: [
        {
          id: generateId('ev'),
          status: 'Booking Confirmed',
          location: `${input.sender.city}, ${input.sender.state}`,
          timestamp: now,
          actor: `${customerName} (Customer)`,
          note: `Shipment booked (${input.serviceType}). Payment: ${input.paymentMethod} (${isCod ? 'COD Pending' : 'Demo Paid'}).`,
        },
      ],
    };

    const newPayment: PaymentRecord = {
      id: generateId('pay'),
      shipmentId: newShipment.id,
      trackingNumber,
      customerId,
      customerName,
      amount: price.total,
      method: input.paymentMethod,
      status: isCod ? 'COD Pending' : 'Paid',
      createdAt: now,
      invoiceNumber: `INV-${trackingNumber}`,
    };

    const newNotif: AppNotification = {
      id: generateId('ntf'),
      title: 'New Shipment Booked',
      message: `${trackingNumber} (${input.sender.city} → ${input.receiver.city}) is ready for pickup dispatch.`,
      type: 'info',
      targetRoles: ['admin', 'dispatcher', 'customer'],
      targetUserId: customerId,
      trackingNumber,
      read: false,
      createdAt: now,
    };

    // Customer action: pack the parcel & paste the label before pickup
    const labelNotif: AppNotification = {
      id: generateId('ntf'),
      title: 'Action needed: Pack & label your parcel',
      message: `Print the shipping label for ${trackingNumber} and paste it on the box before pickup on ${input.pickupDate} (${input.pickupWindow}).`,
      type: 'warning',
      targetRoles: ['customer'],
      targetUserId: customerId,
      trackingNumber,
      read: false,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      shipments: [newShipment, ...prev.shipments],
      payments: [newPayment, ...prev.payments],
      notifications: [labelNotif, newNotif, ...prev.notifications],
      auditLogs: pushAudit(
        prev,
        'Shipment Created',
        `${trackingNumber} created by ${customerName} (${input.sender.city} → ${input.receiver.city})`
      ),
    }));

    addToast('Shipment Booked (Demo)', `Tracking ID ${trackingNumber} generated.`, 'success');
    return newShipment;
  };

  const updateShipmentStatus = (
    shipmentId: string,
    status: ShipmentStatus,
    note: string,
    location?: string,
    extra?: Partial<Shipment>
  ) => {
    const now = new Date().toISOString();
    const actor = currentUser ? `${currentUser.name} (${currentUser.role.replace('_', ' ')})` : 'Operations System';
    setState((prev) => {
      const target = prev.shipments.find((s) => s.id === shipmentId);
      if (!target) return prev;
      const loc = location || `${target.receiver.city}, ${target.receiver.state}`;
      const updatedShipments = prev.shipments.map((s) =>
        s.id === shipmentId
          ? {
              ...s,
              ...extra,
              status,
              updatedAt: now,
              history: [
                ...s.history,
                {
                  id: generateId('ev'),
                  status,
                  location: loc,
                  timestamp: now,
                  actor,
                  note,
                },
              ],
            }
          : s
      );
      const notif: AppNotification = {
        id: generateId('ntf'),
        title: `Status Updated: ${status}`,
        message: `${target.trackingNumber} is now ${status}. ${note}`,
        type: status === 'Delivered' ? 'success' : status === 'Delivery Failed' ? 'warning' : 'info',
        targetRoles: ['admin', 'dispatcher', 'customer'],
        targetUserId: target.customerId,
        trackingNumber: target.trackingNumber,
        read: false,
        createdAt: now,
      };
      return {
        ...prev,
        shipments: updatedShipments,
        notifications: [notif, ...prev.notifications],
        auditLogs: pushAudit(prev, `Status -> ${status}`, `${target.trackingNumber}: ${note}`),
      };
    });
    addToast(`Updated to ${status}`, note, 'success');
  };

  const updateShipment = (shipmentId: string, updates: Partial<Shipment>) => {
    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) =>
        s.id === shipmentId ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
      ),
    }));
    addToast('Shipment updated', undefined, 'success');
  };

  const deleteShipment = (shipmentId: string) => {
    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.filter((s) => s.id !== shipmentId),
      payments: prev.payments.filter((p) => p.shipmentId !== shipmentId),
      auditLogs: pushAudit(prev, 'Shipment Deleted', `Removed shipment ID ${shipmentId}`),
    }));
    addToast('Shipment removed', 'Deleted from demo records.', 'info');
  };

  const assignDriverToShipment = (
    shipmentId: string,
    driverId: string,
    assignmentType: 'pickup' | 'delivery'
  ) => {
    const driver = state.drivers.find((d) => d.id === driverId);
    const shipment = state.shipments.find((s) => s.id === shipmentId);
    if (!driver || !shipment) return;

    const now = new Date().toISOString();
    const nextStatus: ShipmentStatus =
      assignmentType === 'pickup' ? 'Pickup Scheduled' : 'Out for Delivery';
    const note =
      assignmentType === 'pickup'
        ? `Pickup assigned to ${driver.name} (${driver.vehicleNumber}).`
        : `Last-mile delivery assigned to ${driver.name} (${driver.vehicleNumber}).`;

    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) =>
        s.id === shipmentId
          ? {
              ...s,
              status: nextStatus,
              assignedPickupDriverId: assignmentType === 'pickup' ? driverId : s.assignedPickupDriverId,
              assignedDeliveryDriverId: assignmentType === 'delivery' ? driverId : s.assignedDeliveryDriverId,
              driverAccepted: false,
              ...(assignmentType === 'pickup'
                ? { pickupLegStartedAt: undefined, driverArrivedPickup: false }
                : { deliveryLegStartedAt: now }),
              exceptionReason: undefined,
              exceptionNotes: undefined,
              updatedAt: now,
              history: [
                ...s.history,
                {
                  id: generateId('ev'),
                  status: nextStatus,
                  location: driver.city,
                  timestamp: now,
                  actor: `${currentUser?.name || 'Dispatcher'} (Dispatcher)`,
                  note,
                },
              ],
            }
          : s
      ),
      drivers: prev.drivers.map((d) =>
        d.id === driverId ? { ...d, availability: 'On Delivery' } : d
      ),
      notifications: [
        ...(assignmentType === 'pickup'
          ? [
              {
                id: generateId('ntf'),
                title: 'Pickup partner assigned',
                message: `${driver.name} will collect ${shipment.trackingNumber} on ${shipment.pickupDate} (${shipment.pickupWindow}). Keep the parcel packed with the label pasted.`,
                type: 'info' as const,
                targetRoles: ['customer' as const],
                targetUserId: shipment.customerId,
                trackingNumber: shipment.trackingNumber,
                read: false,
                createdAt: now,
              },
            ]
          : []),
        {
          id: generateId('ntf'),
          title: assignmentType === 'pickup' ? 'Pickup Job Assigned' : 'Delivery Job Assigned',
          message: `${shipment.trackingNumber} assigned to ${driver.name}.`,
          type: 'info',
          // customers get the friendlier "Pickup partner assigned" reminder instead
          targetRoles: assignmentType === 'pickup' ? ['driver', 'admin'] : ['driver', 'admin', 'customer'],
          targetUserId: shipment.customerId,
          targetDriverId: driverId,
          trackingNumber: shipment.trackingNumber,
          read: false,
          createdAt: now,
        },
        ...prev.notifications,
      ],
      auditLogs: pushAudit(prev, 'Driver Assigned', `${shipment.trackingNumber} → ${driver.name} (${assignmentType})`),
    }));

    addToast('Driver Assigned', `${driver.name} assigned for ${assignmentType} on ${shipment.trackingNumber}.`, 'success');
  };

  const bulkAssignDriver = (
    shipmentIds: string[],
    driverId: string,
    assignmentType: 'pickup' | 'delivery'
  ) => {
    shipmentIds.forEach((id) => assignDriverToShipment(id, driverId, assignmentType));
  };

  const toggleDriverAvailability = (driverId: string, availability: DeliveryPartner['availability']) => {
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) => (d.id === driverId ? { ...d, availability } : d)),
    }));
    addToast('Shift Status Updated', `Driver status is now ${availability}.`, 'info');
  };

  const driverAcceptJob = (shipmentId: string, driverId: string) => {
    const driver = state.drivers.find((d) => d.id === driverId);
    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) =>
        s.id === shipmentId
          ? {
              ...s,
              driverAccepted: true,
              pickupLegStartedAt: s.pickupLegStartedAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          : s
      ),
      auditLogs: pushAudit(prev, 'Job Accepted', `${driver?.name || 'Driver'} accepted job ${shipmentId}`),
    }));
    addToast('Job Accepted', 'Navigate to location to proceed.', 'success');
  };

  const driverRejectJob = (shipmentId: string, driverId: string, reason: string) => {
    const driver = state.drivers.find((d) => d.id === driverId);
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) => {
        if (s.id !== shipmentId) return s;
        const isPickup = s.assignedPickupDriverId === driverId && s.status === 'Pickup Scheduled';
        return {
          ...s,
          assignedPickupDriverId: isPickup ? undefined : s.assignedPickupDriverId,
          assignedDeliveryDriverId: !isPickup ? undefined : s.assignedDeliveryDriverId,
          driverAccepted: false,
          status: isPickup ? 'Booking Confirmed' : 'Out for Delivery',
          updatedAt: now,
          history: [
            ...s.history,
            {
              id: generateId('ev'),
              status: isPickup ? 'Booking Confirmed' : 'Out for Delivery',
              location: driver?.city || 'Operations',
              timestamp: now,
              actor: `${driver?.name || 'Driver'} (Driver)`,
              note: `Job returned to dispatch queue. Reason: ${reason}`,
            },
          ],
        };
      }),
      notifications: [
        {
          id: generateId('ntf'),
          title: 'Driver Rejected Assignment',
          message: `${driver?.name || 'Driver'} rejected job (${reason}). Reassignment needed.`,
          type: 'warning',
          targetRoles: ['dispatcher', 'admin'],
          read: false,
          createdAt: now,
        },
        ...prev.notifications,
      ],
    }));
    addToast('Job Rejected', 'Returned to dispatcher queue for reassignment.', 'warning');
  };

  const driverMarkArrivedPickup = (shipmentId: string, driverId: string) => {
    const driver = state.drivers.find((d) => d.id === driverId);
    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) =>
        s.id === shipmentId ? { ...s, driverArrivedPickup: true, driverAccepted: true } : s
      ),
      auditLogs: pushAudit(prev, 'Driver Arrived at Pickup', `${driver?.name || 'Driver'} arrived at pickup for ${shipmentId}`),
    }));
    addToast('Arrived at Pickup', 'Scan the parcel barcode to confirm collection.', 'info');
  };

  const driverConfirmPickup = (
    shipmentId: string,
    driverId: string,
    scanCode: string,
    proof: { selfiePhotoId: string; parcelPhotoId: string }
  ) => {
    const driver = state.drivers.find((d) => d.id === driverId);
    const shipment = state.shipments.find((s) => s.id === shipmentId);
    if (!shipment) return { ok: false, error: 'Shipment not found' };
    if (shipment.status !== 'Pickup Scheduled') {
      const error = `${shipment.trackingNumber} is "${shipment.status}" — only scheduled pickups can be collected.`;
      addToast('Pickup Not Allowed', error, 'error');
      return { ok: false, error };
    }
    if (!proof?.selfiePhotoId || !proof?.parcelPhotoId) {
      const error = 'Take both pickup photos (selfie with parcel + parcel photo) before confirming pickup.';
      addToast('Pickup Photos Required', error, 'error');
      return { ok: false, error };
    }
    updateShipmentStatus(
      shipmentId,
      'Picked Up',
      `Parcel scanned (${scanCode}) and collected by ${driver?.name || 'Driver'}. Pickup selfie & parcel photo captured.`,
      `${shipment.sender.city}, ${shipment.sender.state}`,
      {
        driverAccepted: true,
        driverArrivedPickup: true,
        pickupProof: { ...proof, capturedAt: new Date().toISOString(), driverId },
      }
    );
    return { ok: true };
  };

  const driverLogTrackingCheckpoint = (
    shipmentId: string,
    driverId: string,
    location: string,
    note: string
  ) => {
    const driver = state.drivers.find((d) => d.id === driverId);
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.shipments.find((s) => s.id === shipmentId);
      if (!target) return prev;
      return {
        ...prev,
        shipments: prev.shipments.map((s) =>
          s.id === shipmentId
            ? {
                ...s,
                updatedAt: now,
                history: [
                  ...s.history,
                  {
                    id: generateId('ev'),
                    status: s.status,
                    location: location.trim() || driver?.currentLocation || s.receiver.city,
                    timestamp: now,
                    actor: `${driver?.name || 'Driver'} (Live Checkpoint)`,
                    note: note.trim(),
                  },
                ],
              }
            : s
        ),
        drivers: prev.drivers.map((d) =>
          d.id === driverId && location.trim()
            ? { ...d, currentLocation: location.trim() }
            : d
        ),
        auditLogs: pushAudit(
          prev,
          'Driver Checkpoint Logged',
          `${target.trackingNumber}: ${note} (${location})`
        ),
      };
    });
    addToast('Tracking Checkpoint Recorded', `${location} — ${note}`, 'info');
  };

  const driverMarkOutForDelivery = (shipmentId: string, driverId: string) => {
    const driver = state.drivers.find((d) => d.id === driverId);
    const shipment = state.shipments.find((s) => s.id === shipmentId);
    if (!shipment) return;
    if (shipment.status !== 'Picked Up') {
      addToast('Action Not Allowed', `${shipment.trackingNumber} must be picked up before starting delivery.`, 'error');
      return;
    }
    updateShipmentStatus(
      shipmentId,
      'Out for Delivery',
      `Last-mile delivery started by ${driver?.name || 'Driver'} (${driver?.vehicleNumber || ''}).`,
      `${shipment.receiver.city}, ${shipment.receiver.state}`,
      { assignedDeliveryDriverId: driverId, driverAccepted: true, deliveryLegStartedAt: new Date().toISOString() }
    );
  };

  const driverConfirmDelivery = (
    shipmentId: string,
    driverId: string,
    pod: {
      receiverName: string;
      otpEntered: string;
      signatureText: string;
      photoLabel?: string;
      selfiePhotoId?: string;
      parcelPhotoId?: string;
      signatureImageId?: string;
    }
  ) => {
    const shipment = state.shipments.find((s) => s.id === shipmentId);
    const driver = state.drivers.find((d) => d.id === driverId);
    if (!shipment) return { ok: false, error: 'Shipment not found' };
    if (shipment.status !== 'Out for Delivery') {
      return { ok: false, error: `This parcel is "${shipment.status}" and cannot be marked delivered.` };
    }
    if (!pod.selfiePhotoId || !pod.parcelPhotoId) {
      return { ok: false, error: 'Take both delivery photos (selfie with parcel + parcel photo) first.' };
    }
    if (!pod.signatureImageId) {
      return { ok: false, error: 'Capture the receiver signature before completing delivery.' };
    }

    if (state.settings.requireOtpOnDelivery && pod.otpEntered.trim() !== shipment.deliveryOtp) {
      return {
        ok: false,
        error: `Invalid OTP. For this demo shipment, the receiver OTP is ${shipment.deliveryOtp}.`,
      };
    }

    const now = new Date().toISOString();
    const isCod = shipment.paymentMethod === 'Cash on Delivery (COD)';

    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) =>
        s.id === shipmentId
          ? {
              ...s,
              status: 'Delivered',
              paymentStatus: isCod ? 'COD Collected' : s.paymentStatus,
              proofOfDelivery: {
                receiverName: pod.receiverName.trim() || s.receiver.name,
                otpVerified: true,
                signatureText: pod.signatureText.trim() || pod.receiverName,
                photoLabel: pod.photoLabel || `POD-${s.trackingNumber}.jpg`,
                deliveredAt: now,
                driverId,
                selfiePhotoId: pod.selfiePhotoId,
                parcelPhotoId: pod.parcelPhotoId,
                signatureImageId: pod.signatureImageId,
              },
              updatedAt: now,
              history: [
                ...s.history,
                {
                  id: generateId('ev'),
                  status: 'Delivered',
                  location: `${s.receiver.city}, ${s.receiver.state}`,
                  timestamp: now,
                  actor: `${driver?.name || 'Driver'} (Driver)`,
                  note: `Delivered to ${pod.receiverName}. Photos, signature & OTP verified.${isCod ? ` COD ₹${s.codAmount} collected.` : ''}`,
                },
              ],
            }
          : s
      ),
      payments: prev.payments.map((p) =>
        p.shipmentId === shipmentId && p.status === 'COD Pending'
          ? { ...p, status: 'COD Collected' }
          : p
      ),
      drivers: prev.drivers.map((d) =>
        d.id === driverId
          ? {
              ...d,
              completedDeliveries: d.completedDeliveries + 1,
              todayEarnings: d.todayEarnings + 180,
              earningsTotal: d.earningsTotal + 180,
              availability: 'Available',
            }
          : d
      ),
      notifications: [
        {
          id: generateId('ntf'),
          title: 'Parcel Delivered!',
          message: `${shipment.trackingNumber} was delivered to ${pod.receiverName}.`,
          type: 'success',
          targetRoles: ['customer', 'admin', 'dispatcher'],
          targetUserId: shipment.customerId,
          trackingNumber: shipment.trackingNumber,
          read: false,
          createdAt: now,
        },
        ...prev.notifications,
      ],
      auditLogs: pushAudit(
        prev,
        'Delivery Confirmed',
        `${shipment.trackingNumber} delivered by ${driver?.name || 'Driver'} with OTP & POD`
      ),
    }));

    addToast('Delivery Confirmed!', `${shipment.trackingNumber} marked as Delivered.`, 'success');
    return { ok: true };
  };

  const driverReportFailure = (shipmentId: string, driverId: string, reason: string, notes: string) => {
    const driver = state.drivers.find((d) => d.id === driverId);
    const shipment = state.shipments.find((s) => s.id === shipmentId);
    if (!shipment) return;
    updateShipmentStatus(
      shipmentId,
      'Delivery Failed',
      `Failed attempt by ${driver?.name || 'Driver'}: ${reason}. ${notes}`,
      `${shipment.receiver.city}, ${shipment.receiver.state}`,
      { exceptionReason: reason, exceptionNotes: notes }
    );
  };

  const saveDriver = (driver: Omit<DeliveryPartner, 'id'> & { id?: string }) => {
    setState((prev) => {
      if (driver.id) {
        return {
          ...prev,
          drivers: prev.drivers.map((d) => (d.id === driver.id ? { ...d, ...driver } as DeliveryPartner : d)),
        };
      }
      const created: DeliveryPartner = { ...driver, id: generateId('drv') };
      return { ...prev, drivers: [created, ...prev.drivers] };
    });
    addToast(driver.id ? 'Delivery Partner Updated' : 'Delivery Partner Added', driver.name, 'success');
  };

  const saveBranch = (branch: Omit<BranchHub, 'id'> & { id?: string }) => {
    setState((prev) => ({
      ...prev,
      branches: branch.id
        ? prev.branches.map((item) => item.id === branch.id ? { ...item, ...branch } as BranchHub : item)
        : [{ ...branch, id: generateId('br') }, ...prev.branches],
    }));
  };

  const deleteBranch = (id: string) => {
    setState((prev) => ({ ...prev, branches: prev.branches.filter((item) => item.id !== id) }));
  };

  const deleteDriver = (id: string) => {
    setState((prev) => ({ ...prev, drivers: prev.drivers.filter((d) => d.id !== id) }));
    addToast('Delivery Partner Removed', undefined, 'info');
  };

  const saveVehicle = (vehicle: Omit<Vehicle, 'id'> & { id?: string }) => {
    setState((prev) => {
      if (vehicle.id) {
        return {
          ...prev,
          vehicles: prev.vehicles.map((v) => (v.id === vehicle.id ? { ...v, ...vehicle } as Vehicle : v)),
        };
      }
      return { ...prev, vehicles: [{ ...vehicle, id: generateId('veh') }, ...prev.vehicles] };
    });
    addToast(vehicle.id ? 'Vehicle Updated' : 'Vehicle Added', vehicle.registrationNumber, 'success');
  };

  const deleteVehicle = (id: string) => {
    setState((prev) => ({ ...prev, vehicles: prev.vehicles.filter((v) => v.id !== id) }));
    addToast('Vehicle Removed', undefined, 'info');
  };

  const saveEmployee = (employee: Omit<Employee, 'id'> & { id?: string }) => {
    setState((prev) => {
      if (employee.id) {
        return {
          ...prev,
          employees: prev.employees.map((e) => (e.id === employee.id ? { ...e, ...employee } as Employee : e)),
        };
      }
      return { ...prev, employees: [{ ...employee, id: generateId('emp') }, ...prev.employees] };
    });
    addToast(employee.id ? 'Staff Updated' : 'Staff Member Added', employee.name, 'success');
  };

  const deleteEmployee = (id: string) => {
    setState((prev) => ({ ...prev, employees: prev.employees.filter((e) => e.id !== id) }));
    addToast('Staff Member Removed', undefined, 'info');
  };

  const updateCustomerStatus = (userId: string, status: 'Active' | 'Inactive') => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, status } : u)),
    }));
    addToast('Customer Account Updated', `Status set to ${status}.`, 'info');
  };

  const savePricingRule = (rule: PricingRule) => {
    setState((prev) => ({
      ...prev,
      pricingRules: prev.pricingRules.map((r) => (r.id === rule.id ? rule : r)),
    }));
    addToast('Pricing Rule Saved', `${rule.serviceType} rates updated.`, 'success');
  };

  const markPaymentCollected = (paymentId: string) => {
    setState((prev) => {
      const target = prev.payments.find((p) => p.id === paymentId);
      if (!target) return prev;
      return {
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId ? { ...p, status: p.method.includes('COD') ? 'COD Collected' : 'Paid' } : p
        ),
        shipments: prev.shipments.map((s) =>
          s.id === target.shipmentId
            ? { ...s, paymentStatus: target.method.includes('COD') ? 'COD Collected' : 'Paid' }
            : s
        ),
      };
    });
    addToast('Payment Reconciled', 'Marked as collected in demo finance ledger.', 'success');
  };

  const createSupportTicket = (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => {
    const newTicket: SupportTicket = {
      ...ticket,
      id: generateId('tkt'),
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      tickets: [newTicket, ...prev.tickets],
      notifications: [
        {
          id: generateId('ntf'),
          title: 'New Support Ticket',
          message: `${ticket.customerName}: ${ticket.subject}`,
          type: 'info',
          targetRoles: ['admin'],
          read: false,
          createdAt: newTicket.createdAt,
        },
        ...prev.notifications,
      ],
    }));
    addToast('Support Request Submitted', 'Our support team will respond shortly (demo).', 'success');
  };

  const updateSupportTicket = (id: string, updates: Partial<SupportTicket>) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
    addToast('Ticket Updated', undefined, 'success');
  };

  const createDirectPickupRequest = (
    req: Omit<DirectPickupRequest, 'id' | 'requestCode' | 'status' | 'createdAt' | 'updatedAt'>
  ): DirectPickupRequest => {
    const now = new Date().toISOString();
    const code = `DPR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newReq: DirectPickupRequest = {
      ...req,
      id: generateId('dpr'),
      requestCode: code,
      status: 'Pending Owner Review',
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      directPickupRequests: [newReq, ...prev.directPickupRequests],
      notifications: [
        {
          id: generateId('ntf'),
          title: `Direct Pickup Request (${req.reason})`,
          message: `${req.customerName} requested owner contact & direct pickup in ${req.pickupCity} (${code}).`,
          type: 'warning',
          targetRoles: ['admin', 'dispatcher'],
          read: false,
          createdAt: now,
        },
        ...prev.notifications,
      ],
      auditLogs: pushAudit(
        prev,
        'Direct Pickup Requested',
        `${code} by ${req.customerName} (${req.reason} • ${req.pickupCity})`,
        { name: req.customerName, role: 'customer' }
      ),
    }));
    addToast(
      'Direct Pickup Request Sent to Owner',
      `Reference ${code} created. The owner desk will reach out via ${req.contactPreference}.`,
      'success'
    );
    return newReq;
  };

  const updateDirectPickupRequest = (id: string, updates: Partial<DirectPickupRequest>) => {
    const now = new Date().toISOString();
    const target = state.directPickupRequests.find((r) => r.id === id);
    setState((prev) => ({
      ...prev,
      directPickupRequests: prev.directPickupRequests.map((r) =>
        r.id === id ? { ...r, ...updates, updatedAt: now } : r
      ),
      notifications: target
        ? [
            {
              id: generateId('ntf'),
              title: `Direct Pickup Update: ${updates.status || target.status}`,
              message: `${target.requestCode}: ${updates.ownerNotes || 'Your direct pickup request has been updated by the owner desk.'}`,
              type: 'success',
              targetRoles: ['customer', 'admin', 'dispatcher'],
              targetUserId: target.customerId,
              read: false,
              createdAt: now,
            },
            ...prev.notifications,
          ]
        : prev.notifications,
      auditLogs: target
        ? pushAudit(prev, 'Direct Pickup Updated', `${target.requestCode} → ${updates.status || target.status}`)
        : prev.auditLogs,
    }));
    addToast('Direct Pickup Updated', target ? `${target.requestCode} saved.` : undefined, 'success');
  };

  const convertDirectPickupToShipment = (requestId: string): Shipment | null => {
    const req = state.directPickupRequests.find((r) => r.id === requestId);
    if (!req) return null;
    const estimatedWeight = req.estimatedWeightRange.includes('500+')
      ? 550
      : req.estimatedWeightRange.includes('100–500')
      ? 180
      : req.estimatedWeightRange.includes('25–100')
      ? 55
      : 35;
    const destCity = req.destinationCity?.trim() || 'Bengaluru';
    const destState = destCity.toLowerCase() === 'chennai' ? 'Tamil Nadu' : 'Karnataka';
    const serviceType: ServiceType = req.reason === 'Heavy Bulk Order' ? 'Bulk Delivery' : 'Business Shipping';
    const price = calculateShippingPrice({
      serviceType,
      weightKg: estimatedWeight,
      lengthCm: 80,
      widthCm: 60,
      heightCm: 55,
      isInterstate: destState !== 'Tamil Nadu',
      isCod: false,
      rules: state.pricingRules,
      taxPercent: state.settings.taxPercent,
    });
    const finalAmount = req.quotedAmount && req.quotedAmount > 0 ? req.quotedAmount : price.total;
    const trackingNumber = generateTrackingNumber(state.settings.trackingPrefix);
    const now = new Date().toISOString();
    const estDate = new Date();
    estDate.setDate(estDate.getDate() + 4);
    const assignedDriver = req.assignedDriverId
      ? state.drivers.find((d) => d.id === req.assignedDriverId)
      : undefined;

    const history = [
      {
        id: generateId('ev'),
        status: 'Booking Confirmed' as ShipmentStatus,
        location: `${req.pickupCity}, Tamil Nadu`,
        timestamp: now,
        actor: `${currentUser?.name || 'Owner Desk'} (Owner Assisted)`,
        note: `Converted from Direct Pickup ${req.requestCode} (${req.reason}).`,
      },
      ...(assignedDriver
        ? [
            {
              id: generateId('ev'),
              status: 'Pickup Scheduled' as ShipmentStatus,
              location: assignedDriver.city,
              timestamp: now,
              actor: `${currentUser?.name || 'Owner Desk'} (Owner Assisted)`,
              note: `Pickup assigned to ${assignedDriver.name} (${assignedDriver.vehicleNumber}).`,
            },
          ]
        : []),
    ];

    const newShipment: Shipment = {
      id: generateId('shp'),
      trackingNumber,
      customerId: req.customerId,
      sender: {
        name: req.customerName,
        phone: req.customerPhone,
        company: req.companyName,
        street: req.pickupAddress,
        city: req.pickupCity,
        state: 'Tamil Nadu',
        postalCode: '600032',
      },
      receiver: {
        name: `${req.customerName} (Bulk Consignee)`,
        phone: req.customerPhone,
        company: req.companyName,
        street: `Destination Hub / Address (${destCity})`,
        city: destCity,
        state: destState,
        postalCode: '560038',
      },
      parcelDescription: `[Direct Owner Pickup • ${req.reason}] ${req.loadDescription}`,
      quantity: Number.parseInt(req.approxItemCount || '1', 10) || 1,
      weightKg: estimatedWeight,
      dimensionsCm: { length: 80, width: 60, height: 55 },
      serviceType,
      pickupDate: req.preferredPickupDate,
      pickupWindow: req.preferredTimeWindow,
      estimatedDelivery: estDate.toISOString().split('T')[0],
      status: assignedDriver ? 'Pickup Scheduled' : 'Booking Confirmed',
      assignedPickupDriverId: assignedDriver?.id,
      driverAccepted: assignedDriver ? false : undefined,
      paymentMethod: 'Business Credit',
      paymentStatus: 'Paid',
      amount: finalAmount,
      codAmount: 0,
      deliveryOtp: generateOtp(),
      createdAt: now,
      updatedAt: now,
      history,
    };

    const newPayment: PaymentRecord = {
      id: generateId('pay'),
      shipmentId: newShipment.id,
      trackingNumber,
      customerId: req.customerId,
      customerName: req.customerName,
      amount: finalAmount,
      method: 'Business Credit',
      status: 'Paid',
      createdAt: now,
      invoiceNumber: `INV-${trackingNumber}`,
    };

    setState((prev) => ({
      ...prev,
      shipments: [newShipment, ...prev.shipments],
      payments: [newPayment, ...prev.payments],
      drivers: assignedDriver
        ? prev.drivers.map((d) =>
            d.id === assignedDriver.id ? { ...d, availability: 'On Delivery' } : d
          )
        : prev.drivers,
      directPickupRequests: prev.directPickupRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'Converted to Shipment',
              convertedTrackingNumber: trackingNumber,
              ownerNotes:
                r.ownerNotes || `Converted to live shipment ${trackingNumber} by owner desk.`,
              updatedAt: now,
            }
          : r
      ),
      notifications: [
        {
          id: generateId('ntf'),
          title: 'Direct Pickup Converted to Shipment',
          message: `${req.requestCode} is now live shipment ${trackingNumber}${assignedDriver ? ` (assigned to ${assignedDriver.name})` : ''}.`,
          type: 'success',
          targetRoles: ['customer', 'admin', 'dispatcher', 'driver'],
          targetUserId: req.customerId,
          targetDriverId: assignedDriver?.id,
          trackingNumber,
          read: false,
          createdAt: now,
        },
        ...prev.notifications,
      ],
      auditLogs: pushAudit(
        prev,
        'Direct Pickup Converted',
        `${req.requestCode} → ${trackingNumber} (${req.pickupCity} → ${destCity})`
      ),
    }));

    addToast(
      'Converted to Live Shipment',
      `Tracking ID ${trackingNumber} created${assignedDriver ? ` and assigned to ${assignedDriver.name}` : ''}.`,
      'success'
    );
    return newShipment;
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const updateSettings = (settings: Partial<CompanySettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...settings } }));
    addToast('Company Settings Saved', 'Changes applied across all demo portals.', 'success');
  };

  const updateRolePermission = (
    role: UserRole,
    key: keyof RolePermission['permissions'],
    value: boolean
  ) => {
    setState((prev) => ({
      ...prev,
      rolePermissions: prev.rolePermissions.map((rp) =>
        rp.role === role ? { ...rp, permissions: { ...rp.permissions, [key]: value } } : rp
      ),
    }));
    addToast('Permissions Updated', `${role.replace('_', ' ')} permissions modified.`, 'info');
  };

  const updateDriverLiveLocation = (driverId: string, loc: DriverLiveLocation) => {
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) => (d.id === driverId ? { ...d, liveLocation: loc } : d)),
    }));
  };

  const clearDriverLiveLocation = (driverId: string) => {
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) => (d.id === driverId ? { ...d, liveLocation: undefined } : d)),
    }));
  };

  const resetDemoData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({ ...DEFAULT_STATE, demoEpoch: Date.now() });
    clearAllMedia();
    addToast('Demo Data Reset', 'All shipments, users, and records restored to default sample data.', 'info');
  };

  return (
    <LogisticsContext.Provider
      value={{
        ...state,
        hydrated,
        currentUser,
        toasts,
        addToast,
        dismissToast,
        login,
        loginAsRole,
        registerCustomer,
        logout,
        updateProfile,
        addSavedAddress,
        deleteSavedAddress,
        createShipment,
        updateShipmentStatus,
        updateShipment,
        deleteShipment,
        assignDriverToShipment,
        bulkAssignDriver,
        toggleDriverAvailability,
        driverAcceptJob,
        driverRejectJob,
        driverMarkArrivedPickup,
        driverConfirmPickup,
        driverLogTrackingCheckpoint,
        driverMarkOutForDelivery,
        driverConfirmDelivery,
        driverReportFailure,
        saveDriver,
        deleteDriver,
        saveBranch,
        deleteBranch,
        saveVehicle,
        deleteVehicle,
        saveEmployee,
        deleteEmployee,
        updateCustomerStatus,
        savePricingRule,
        markPaymentCollected,
        createSupportTicket,
        updateSupportTicket,
        createDirectPickupRequest,
        updateDirectPickupRequest,
        convertDirectPickupToShipment,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
        updateRolePermission,
        resetDemoData,
        updateDriverLiveLocation,
        clearDriverLiveLocation,
      }}
    >
      {children}
    </LogisticsContext.Provider>
  );
}

export function useLogistics() {
  const ctx = useContext(LogisticsContext);
  if (!ctx) throw new Error('useLogistics must be used inside LogisticsProvider');
  return ctx;
}
