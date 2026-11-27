export type UserRole = 'admin' | 'dispatcher' | 'driver' | 'customer';

export type ShipmentStatus =
  | 'Booking Confirmed'
  | 'Pickup Scheduled'
  | 'Picked Up'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Delivery Failed'
  | 'Return to Sender'
  | 'Cancelled'
  | 'On Hold';

export type ServiceType =
  | 'Domestic Courier'
  | 'Express Delivery'
  | 'Business Shipping'
  | 'Bulk Delivery';

export type PaymentMethod = 'Card (Demo)' | 'UPI (Demo)' | 'Net Banking (Demo)' | 'Cash on Delivery (COD)' | 'Business Credit';
export type PaymentStatus = 'Paid' | 'Pending' | 'COD Pending' | 'COD Collected' | 'Refunded';

export interface AddressInfo {
  name: string;
  phone: string;
  email?: string;
  company?: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface TrackingEvent {
  id: string;
  status: ShipmentStatus;
  location: string;
  timestamp: string;
  actor: string;
  note: string;
}

export interface ProofOfDelivery {
  receiverName: string;
  otpVerified: boolean;
  signatureText?: string;
  photoLabel?: string;
  deliveredAt: string;
  driverId: string;
  /** ids of proof images in the on-device media store */
  selfiePhotoId?: string;
  parcelPhotoId?: string;
  signatureImageId?: string;
}

export interface PickupProof {
  selfiePhotoId: string;
  parcelPhotoId: string;
  capturedAt: string;
  driverId: string;
}

export interface Shipment {
  id: string;
  trackingNumber: string;
  customerId: string;
  sender: AddressInfo;
  receiver: AddressInfo;
  parcelDescription: string;
  quantity: number;
  weightKg: number;
  dimensionsCm: { length: number; width: number; height: number };
  serviceType: ServiceType;
  pickupDate: string;
  pickupWindow: string;
  estimatedDelivery: string;
  status: ShipmentStatus;
  originBranchId?: string;
  destinationBranchId?: string;
  currentBranchId?: string;
  assignedPickupDriverId?: string;
  assignedDeliveryDriverId?: string;
  driverAccepted?: boolean;
  driverArrivedPickup?: boolean;
  /** When the driver started driving to the pickup address (live tracking) */
  pickupLegStartedAt?: string;
  /** Driver selfie with parcel + parcel photo taken at pickup */
  pickupProof?: PickupProof;
  /** When the driver started driving to the receiver (live tracking) */
  deliveryLegStartedAt?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  amount: number;
  codAmount: number;
  deliveryOtp: string;
  proofOfDelivery?: ProofOfDelivery;
  exceptionReason?: string;
  exceptionNotes?: string;
  createdAt: string;
  updatedAt: string;
  history: TrackingEvent[];
}

export interface SavedAddress {
  id: string;
  label: string;
  name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
  accountType?: 'Individual' | 'Business';
  companyName?: string;
  branchId?: string;
  driverId?: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
  savedAddresses?: SavedAddress[];
}

export interface DeliveryPartner {
  id: string;
  name: string;
  phone: string;
  email: string;
  licenseNumber: string;
  vehicleId: string;
  vehicleNumber: string;
  vehicleType: 'Two-Wheeler' | 'Cargo Van' | 'Light Truck' | 'Heavy Freight Truck';
  branchId: string;
  city: string;
  availability: 'Available' | 'On Delivery' | 'Off Shift';
  verified: boolean;
  status: 'Active' | 'Suspended';
  rating: number;
  completedDeliveries: number;
  earningsTotal: number;
  todayEarnings: number;
  currentLocation: string;
  mapCoords: { x: number; y: number };
  /** Last real GPS fix shared from the driver app */
  liveLocation?: DriverLiveLocation;
}

export interface DriverLiveLocation {
  lat: number;
  lng: number;
  accuracyM?: number;
  speedKmh?: number | null;
  heading?: number | null;
  updatedAt: string;
}

export interface BranchHub {
  id: string;
  code: string;
  name: string;
  type: 'Branch' | 'Regional Hub' | 'Sorting Center';
  city: string;
  state: string;
  address: string;
  managerName: string;
  phone: string;
  serviceAreas: string[];
  capacity: number;
  status: 'Operational' | 'Maintenance';
}

export interface Vehicle {
  id: string;
  registrationNumber: string;
  type: 'Two-Wheeler' | 'Cargo Van' | 'Light Truck' | 'Heavy Freight Truck';
  model: string;
  capacityKg: number;
  branchId: string;
  assignedDriverId?: string;
  status: 'Available' | 'In Use' | 'Maintenance';
  lastServiceDate: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleTitle: 'Admin' | 'Dispatcher' | 'Support Agent' | 'Finance Officer';
  systemRole: UserRole;
  branchId: string;
  status: 'Active' | 'On Leave' | 'Inactive';
  joinedAt: string;
}

export interface PricingRule {
  id: string;
  serviceType: ServiceType;
  baseRate: number;
  perKgRate: number;
  codFee: number;
  estimatedDays: string;
  maxWeightKg: number;
  description: string;
  active: boolean;
}

export interface PaymentRecord {
  id: string;
  shipmentId: string;
  trackingNumber: string;
  customerId: string;
  customerName: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  createdAt: string;
  invoiceNumber: string;
}

export interface SupportTicket {
  id: string;
  customerId: string;
  customerName: string;
  trackingNumber?: string;
  subject: string;
  category: 'Delivery Delay' | 'Damaged Parcel' | 'Billing / Invoice' | 'Address Change' | 'General Inquiry';
  message: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'In Progress' | 'Resolved';
  createdAt: string;
  adminReply?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  targetRoles: UserRole[];
  targetUserId?: string;
  /** When set, only this delivery partner sees the alert in the driver app */
  targetDriverId?: string;
  trackingNumber?: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  actor: string;
  role: UserRole;
  details: string;
  timestamp: string;
}

export interface CompanySettings {
  companyName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  headquarters: string;
  currencySymbol: string;
  taxPercent: number;
  codEnabled: boolean;
  requireOtpOnDelivery: boolean;
  trackingPrefix: string;
}

export interface RolePermission {
  role: UserRole;
  label: string;
  description: string;
  permissions: {
    viewShipments: boolean;
    createShipments: boolean;
    assignDrivers: boolean;
    managePricing: boolean;
    manageUsers: boolean;
    viewReports: boolean;
    updateDeliveryStatus: boolean;
  };
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info' | 'warning';
}

export type DirectPickupReason =
  | 'Heavy / Oversized Load'
  | 'Heavy Bulk Order'
  | 'Need Help Booking';

export type DirectPickupStatus =
  | 'Pending Owner Review'
  | 'Owner Contacted'
  | 'Pickup Team Dispatched'
  | 'Converted to Shipment'
  | 'Completed';

export interface DirectPickupRequest {
  id: string;
  requestCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  companyName?: string;
  reason: DirectPickupReason;
  pickupAddress: string;
  pickupCity: string;
  destinationCity?: string;
  loadDescription: string;
  estimatedWeightRange: string;
  approxItemCount?: string;
  needsLoadingCrew: boolean;
  needsOnSiteWeighing: boolean;
  needsHeavyPackaging: boolean;
  preferredVehicle: 'Owner to Suggest' | 'Cargo Van' | 'Light Truck' | 'Heavy Freight Truck';
  preferredPickupDate: string;
  preferredTimeWindow: string;
  contactPreference: 'Direct Phone Call' | 'WhatsApp / Callback' | 'On-Site Visit';
  status: DirectPickupStatus;
  ownerNotes?: string;
  quotedAmount?: number;
  assignedDriverId?: string;
  convertedTrackingNumber?: string;
  createdAt: string;
  updatedAt: string;
}
