export type UserRole = 'customer' | 'admin' | 'staff';

export type ProjectStatus = 'draft' | 'published' | 'archived';

export type PlotStatus = 'available' | 'sold' | 'reserved' | 'blocked';

export type PlotType = 'Residential' | 'Corner' | 'Commercial';

export type BookingStatus =
  | 'pending'
  | 'under_review'
  | 'contacted'
  | 'negotiation'
  | 'approved'
  | 'confirmed'
  | 'rejected'
  | 'cancelled';

export type CallbackStatus = 'pending' | 'completed' | 'cancelled';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  created_at: string;
}

export interface ProjectLandmark {
  name: string;
  distance: string;
  drive_time: string;
}

export interface ProjectImage {
  id: string;
  project_id: string;
  image_url: string;
  caption: string;
  sort_order: number;
}

export interface Project {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  total_area_label: string;
  price_range_label: string;
  description: string;
  amenities: string[];
  landmarks: ProjectLandmark[];
  status: ProjectStatus;
  is_demo: boolean;
  cover_image_url: string;
  images?: ProjectImage[];
  created_at: string;
  updated_at: string;
}

export interface PlotGeometry {
  type: 'rect' | 'polygon';
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  points?: string;
  labelX: number;
  labelY: number;
  rotation?: number;
}

export interface Plot {
  id: string;
  project_id: string;
  block_name: string;
  plot_number: string;
  display_code: string;
  dimensions_ft: string;
  dimensions_mm: string;
  area_decimal: number;
  area_sqft: number;
  plot_type: PlotType;
  facing: string;
  road_width_ft: number;
  price_inr: number;
  is_demo_price: boolean;
  status: PlotStatus;
  geometry: PlotGeometry;
  notes: string;
  updated_at: string;
}

export interface StaticLayoutLayer {
  id: string;
  kind:
    | 'road'
    | 'drain'
    | 'landmark'
    | 'market'
    | 'expansion'
    | 'gate'
    | 'boundary'
    | 'green'
    | 'label';
  label?: string;
  sublabel?: string;
  shape: 'rect' | 'polygon' | 'circle' | 'line' | 'text';
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  cx?: number;
  cy?: number;
  r?: number;
  points?: string;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  rotation?: number;
}

export interface PlotLayout {
  id: string;
  project_id: string;
  title: string;
  scale_label: string;
  viewbox: string;
  background_image_url: string | null;
  static_layers: StaticLayoutLayer[];
  version: number;
  updated_at: string;
}

export interface BookingRequestPlotItem {
  plot_id: string;
  display_code: string;
  block_name: string;
  plot_number: string;
  area_sqft: number;
  area_decimal: number;
  snapshot_price: number;
}

export interface BookingRequest {
  id: string;
  reference_code: string;
  customer_id: string | null;
  project_id: string;
  project_name: string;
  customer_name: string;
  phone: string;
  email: string;
  preferred_contact_method: 'Phone Call' | 'WhatsApp' | 'Email' | 'Site Visit';
  message: string;
  total_area_sqft: number;
  total_area_decimal: number;
  total_estimated_amount: number;
  status: BookingStatus;
  assigned_to: string | null;
  follow_up_date: string | null;
  internal_notes: string;
  plots: BookingRequestPlotItem[];
  created_at: string;
  updated_at: string;
}

export interface Reservation {
  id: string;
  plot_id: string;
  booking_request_id: string | null;
  customer_id: string | null;
  status: 'active' | 'expired' | 'confirmed' | 'released';
  expires_at: string | null;
  created_at: string;
}

export interface Enquiry {
  id: string;
  reference_code: string;
  customer_id: string | null;
  project_id: string | null;
  project_name?: string | null;
  name: string;
  phone: string;
  email: string;
  subject: string;
  intent: string;
  metadata: Record<string, string>;
  message: string;
  status: BookingStatus;
  assigned_to: string | null;
  follow_up_date: string | null;
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface CallbackRequest {
  id: string;
  reference_code: string;
  customer_id: string | null;
  project_id: string | null;
  project_name?: string | null;
  plot_ids: string[];
  plot_codes: string[];
  name: string;
  phone: string;
  preferred_time: string;
  status: CallbackStatus;
  notes: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppNotification {
  id: string;
  recipient_id: string | null;
  recipient_role: UserRole;
  title: string;
  body: string;
  entity_type: 'booking' | 'enquiry' | 'callback' | 'plot' | 'customer';
  entity_id: string;
  is_read: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  actor_name: string;
  entity_type: string;
  entity_id: string;
  action: string;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}

export interface ProjectWithStats extends Project {
  total_plots: number;
  available_plots: number;
  sold_plots: number;
  reserved_plots: number;
  blocked_plots: number;
}
