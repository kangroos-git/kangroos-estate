'use client';

import {
  buildFlagshipCadPlots,
  SEED_LAYOUTS,
  SEED_PROJECTS,
} from '@/data/cad-layout';
import {
  createSupabaseBrowserClient,
  isSupabasePublicConfigured,
} from '@/lib/supabase/client';
import {
  cleanText,
  isValidEmail,
  isValidPhone,
  normalizePhone,
} from '@/lib/security/validation';
import { withBasePath } from '@/lib/utils';
import type {
  ActivityLog,
  AppNotification,
  BookingRequest,
  BookingStatus,
  CallbackRequest,
  CallbackStatus,
  Enquiry,
  Plot,
  PlotLayout,
  Profile,
  Project,
  ProjectStatus,
  ProjectWithStats,
  Reservation,
  UserRole,
} from '@/types/domain';

export function getClientDbMode(): 'supabase' | 'demo' {
  return isSupabasePublicConfigured() ? 'supabase' : 'demo';
}

function getHoldHours(): number {
  const raw = Number(process.env.NEXT_PUBLIC_BOOKING_HOLD_HOURS ?? '48');
  return Number.isFinite(raw) && raw >= 0 ? raw : 48;
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function makeRef(prefix: string): string {
  const d = new Date();
  const yymmdd = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${yymmdd}-${rand}`;
}

// ---------- Local Browser Demo Fallback (when Supabase env vars are not set) ----------
const DEMO_DB_KEY = 'ke_static_demo_db_v1';
const DEMO_SESSION_KEY = 'ke_static_demo_user_v1';

interface DemoUser extends Profile {
  password: string;
}

interface DemoDbState {
  users: DemoUser[];
  projects: Project[];
  layouts: PlotLayout[];
  plots: Plot[];
  booking_requests: BookingRequest[];
  reservations: Reservation[];
  enquiries: Enquiry[];
  callback_requests: CallbackRequest[];
  notifications: AppNotification[];
  activity_logs: ActivityLog[];
}

function buildInitialDemoDb(): DemoDbState {
  const now = new Date().toISOString();
  return {
    users: [
      {
        id: '00000000-0000-4000-8000-000000000001',
        role: 'admin',
        full_name: 'Kangroos Estate Admin',
        email: 'admin@kangroosestate.com',
        phone: '+91 8670290777',
        address: 'Near Changuail, Digra, Kharagpur, West Bengal 721301',
        created_at: now,
        password: process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD || 'KangrooAdmin@2026',
      },
    ],
    projects: SEED_PROJECTS.map((p) => ({ ...p })),
    layouts: SEED_LAYOUTS.map((l) => ({ ...l })),
    plots: buildFlagshipCadPlots(),
    booking_requests: [],
    reservations: [],
    enquiries: [],
    callback_requests: [],
    notifications: [],
    activity_logs: [],
  };
}

function readDemoDb(): DemoDbState {
  if (typeof window === 'undefined') return buildInitialDemoDb();
  try {
    const raw = window.localStorage.getItem(DEMO_DB_KEY);
    if (!raw) {
      const seed = buildInitialDemoDb();
      window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as DemoDbState;
  } catch {
    return buildInitialDemoDb();
  }
}

function writeDemoDb(state: DemoDbState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors in demo mode
  }
}

function stripDemoPassword(u: DemoUser): Profile {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...rest } = u;
  return rest;
}

function expireDemoHolds(db: DemoDbState): boolean {
  const now = Date.now();
  let changed = false;
  for (const r of db.reservations) {
    if (r.status === 'active' && r.expires_at && new Date(r.expires_at).getTime() < now) {
      r.status = 'expired';
      const plot = db.plots.find((p) => p.id === r.plot_id);
      if (plot && plot.status === 'reserved') {
        plot.status = 'available';
        plot.updated_at = new Date().toISOString();
      }
      changed = true;
    }
  }
  return changed;
}

function computeProjectStats(
  projects: Project[],
  plots: Pick<Plot, 'project_id' | 'status'>[],
  images: Array<{ id: string; project_id: string; image_url: string; caption: string; sort_order: number }> = []
): ProjectWithStats[] {
  return projects.map((proj) => {
    const pPlots = plots.filter((pl) => pl.project_id === proj.id);
    const projImages = images.filter((im) => im.project_id === proj.id);
    return {
      ...proj,
      images: projImages.length > 0 ? projImages : proj.images,
      total_plots: pPlots.length,
      available_plots: pPlots.filter((p) => p.status === 'available').length,
      sold_plots: pPlots.filter((p) => p.status === 'sold').length,
      reserved_plots: pPlots.filter((p) => p.status === 'reserved').length,
      blocked_plots: pPlots.filter((p) => p.status === 'blocked').length,
    };
  });
}

export function getSeedFallbackProjects(): ProjectWithStats[] {
  return computeProjectStats(
    SEED_PROJECTS.filter((p) => p.status === 'published'),
    buildFlagshipCadPlots()
  );
}

export function getSeedFallbackPlots(): Plot[] {
  return buildFlagshipCadPlots();
}

export function getSeedFallbackLayout(projectId: string): PlotLayout | null {
  return SEED_LAYOUTS.find((l) => l.project_id === projectId) || null;
}

// ---------- Unified Browser Repository ----------
export const browserRepo = {
  // ---- AUTH & PROFILES ----
  async getCurrentUser(): Promise<Profile | null> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb.auth.getUser();
      if (error || !data.user) return null;
      const { data: profile } = await sb
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profile) return profile as Profile;

      return {
        id: data.user.id,
        role: (data.user.user_metadata?.role as UserRole) || 'customer',
        full_name:
          (data.user.user_metadata?.full_name as string) ||
          data.user.email?.split('@')[0] ||
          'Customer',
        email: data.user.email || '',
        phone: (data.user.user_metadata?.phone as string) || '',
        address: (data.user.user_metadata?.address as string) || '',
        created_at: data.user.created_at || new Date().toISOString(),
      };
    }

    if (typeof window === 'undefined') return null;
    const uid = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid) return null;
    const db = readDemoDb();
    const user = db.users.find((u) => u.id === uid);
    return user ? stripDemoPassword(user) : null;
  },

  async loginUser(
    emailRaw: string,
    password: string,
    portal: 'customer' | 'admin' = 'customer'
  ): Promise<Profile> {
    const email = cleanText(emailRaw, 160).toLowerCase();
    if (!isValidEmail(email) || !password) {
      throw new Error('Email and password are required.');
    }

    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        throw new Error(error?.message || 'Invalid email or password.');
      }

      const { data: profile } = await sb
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      const resolved: Profile = profile
        ? (profile as Profile)
        : {
            id: data.user.id,
            role: 'customer',
            full_name: (data.user.user_metadata?.full_name as string) || email.split('@')[0],
            email,
            phone: (data.user.user_metadata?.phone as string) || '',
            address: (data.user.user_metadata?.address as string) || '',
            created_at: new Date().toISOString(),
          };

      if (portal === 'admin' && resolved.role !== 'admin' && resolved.role !== 'staff') {
        await sb.auth.signOut();
        throw new Error('This portal is restricted to Kangroos Estate administrators.');
      }

      return resolved;
    }

    const db = readDemoDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.password !== password) {
      throw new Error('Invalid email or password.');
    }
    if (portal === 'admin' && user.role !== 'admin' && user.role !== 'staff') {
      throw new Error('This portal is restricted to Kangroos Estate administrators.');
    }
    window.localStorage.setItem(DEMO_SESSION_KEY, user.id);
    return stripDemoPassword(user);
  },

  async registerCustomer(input: {
    full_name: string;
    email: string;
    phone: string;
    address: string;
    password: string;
  }): Promise<{ user: Profile | null; needsEmailConfirmation: boolean }> {
    const full_name = cleanText(input.full_name, 120);
    const email = cleanText(input.email, 160).toLowerCase();
    const phone = normalizePhone(cleanText(input.phone, 20));
    const address = cleanText(input.address, 300);

    if (full_name.length < 2) throw new Error('Full name is required.');
    if (!isValidEmail(email)) throw new Error('Please enter a valid email address.');
    if (!isValidPhone(phone)) throw new Error('Please enter a valid 10-digit phone number.');
    if (input.password.length < 6) throw new Error('Password must be at least 6 characters.');

    const sb = createSupabaseBrowserClient();
    if (sb) {
      const emailRedirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}${withBasePath('/login/')}`
          : undefined;

      const { data, error } = await sb.auth.signUp({
        email,
        password: input.password,
        options: {
          data: { full_name, phone, address, role: 'customer' },
          emailRedirectTo,
        },
      });

      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Registration failed.');

      if (!data.session) {
        return { user: null, needsEmailConfirmation: true };
      }

      const { data: profile } = await sb
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      return {
        user: profile
          ? (profile as Profile)
          : {
              id: data.user.id,
              role: 'customer',
              full_name,
              email,
              phone,
              address,
              created_at: new Date().toISOString(),
            },
        needsEmailConfirmation: false,
      };
    }

    const db = readDemoDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists.');
    }
    const now = new Date().toISOString();
    const newUser: DemoUser = {
      id: makeUuid(),
      role: 'customer',
      full_name,
      email,
      phone,
      address,
      created_at: now,
      password: input.password,
    };
    db.users.push(newUser);
    db.notifications.unshift({
      id: makeUuid(),
      recipient_id: null,
      recipient_role: 'admin',
      title: 'New Customer Registered',
      body: `${full_name} (${phone}) created an account.`,
      entity_type: 'customer',
      entity_id: newUser.id,
      is_read: false,
      created_at: now,
    });
    writeDemoDb(db);
    window.localStorage.setItem(DEMO_SESSION_KEY, newUser.id);
    return { user: stripDemoPassword(newUser), needsEmailConfirmation: false };
  },

  async logoutUser(): Promise<void> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      await sb.auth.signOut();
    }
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(DEMO_SESSION_KEY);
    }
  },

  async updateProfile(
    userId: string,
    patch: { full_name?: string; phone?: string; address?: string }
  ): Promise<Profile> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb
        .from('profiles')
        .update(patch)
        .eq('id', userId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as Profile;
    }

    const db = readDemoDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    if (patch.full_name !== undefined) user.full_name = patch.full_name;
    if (patch.phone !== undefined) user.phone = patch.phone;
    if (patch.address !== undefined) user.address = patch.address;
    writeDemoDb(db);
    return stripDemoPassword(user);
  },

  async sendPasswordReset(emailRaw: string): Promise<{ message: string }> {
    const email = cleanText(emailRaw, 160).toLowerCase();
    if (!isValidEmail(email)) throw new Error('Please enter a valid email address.');

    const sb = createSupabaseBrowserClient();
    if (sb) {
      const redirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}${withBasePath('/reset-password/')}`
          : undefined;
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw new Error(error.message);
      return {
        message: 'If this email is registered, a password recovery link has been sent to your inbox.',
      };
    }

    return {
      message:
        'Connect Supabase to enable email password recovery links. In local preview mode, please register a new test account or use the default admin credentials.',
    };
  },

  async updatePasswordFromRecovery(newPassword: string): Promise<void> {
    if (newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    const sb = createSupabaseBrowserClient();
    if (!sb) {
      throw new Error('Password recovery links require a live Supabase connection.');
    }
    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  },

  async changeAdminPassword(
    email: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    if (newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters.');
    }
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { error: verifyErr } = await sb.auth.signInWithPassword({
        email,
        password: currentPassword,
      });
      if (verifyErr) throw new Error('Current password is incorrect.');
      const { error } = await sb.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return;
    }

    const db = readDemoDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user || user.password !== currentPassword) {
      throw new Error('Current password is incorrect.');
    }
    user.password = newPassword;
    writeDemoDb(db);
  },

  // ---- PROJECTS, LAYOUTS & PLOTS ----
  async listProjects(includeUnpublished = false): Promise<ProjectWithStats[]> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      try {
        await sb.rpc('release_expired_reservations');
      } catch {
        // non-fatal if RPC hasn't been installed yet
      }

      let q = sb.from('projects').select('*').order('created_at', { ascending: true });
      if (!includeUnpublished) q = q.eq('status', 'published');
      const { data: projects, error } = await q;
      if (error) throw new Error(error.message);

      const { data: plots } = await sb.from('plots').select('project_id, status');
      const { data: images } = await sb.from('project_images').select('*').order('sort_order');

      return computeProjectStats(
        (projects || []) as Project[],
        (plots || []) as Pick<Plot, 'project_id' | 'status'>[],
        (images || []) as Array<{ id: string; project_id: string; image_url: string; caption: string; sort_order: number }>
      );
    }

    const db = readDemoDb();
    if (expireDemoHolds(db)) writeDemoDb(db);
    return computeProjectStats(
      db.projects.filter((p) => includeUnpublished || p.status === 'published'),
      db.plots
    );
  },

  async getProjectBySlugOrId(
    slugOrId: string,
    includeUnpublished = false
  ): Promise<ProjectWithStats | null> {
    const all = await this.listProjects(includeUnpublished);
    return all.find((p) => p.slug === slugOrId || p.id === slugOrId) || null;
  },

  async createProject(
    input: {
      name: string;
      slug?: string;
      tagline: string;
      location: string;
      total_area_label: string;
      price_range_label: string;
      description: string;
      amenities: string[];
      landmarks?: { name: string; distance: string; drive_time: string }[];
      status: ProjectStatus;
      cover_image_url?: string;
      initial_plot_count?: number;
      default_plot_price?: number;
    },
    actor: { id: string; name: string }
  ): Promise<Project> {
    const slug =
      input.slug ||
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const now = new Date().toISOString();

    const sb = createSupabaseBrowserClient();
    if (sb) {
      const id = makeUuid();
      const row = {
        id,
        slug,
        name: input.name,
        tagline: input.tagline,
        location: input.location,
        latitude: 22.3203,
        longitude: 87.3698,
        total_area_label: input.total_area_label,
        price_range_label: input.price_range_label,
        description: input.description,
        amenities: input.amenities,
        landmarks: input.landmarks || [],
        status: input.status,
        is_demo: false,
        cover_image_url: input.cover_image_url || '/images/cad-blueprint-hero.svg',
      };
      const { data, error } = await sb.from('projects').insert(row).select('*').single();
      if (error) throw new Error(error.message);

      const count = Math.min(200, Math.max(0, input.initial_plot_count || 0));
      const cols = 10;
      const rows = Math.ceil(count / cols);
      await sb.from('plot_layouts').insert({
        project_id: id,
        title: `${input.name} — Master Layout`,
        scale_label: 'Configurable',
        viewbox: `0 0 1120 ${Math.max(520, rows * 120 + 200)}`,
        static_layers: [
          {
            id: `${id}-road`,
            kind: 'road',
            label: "20' INTERNAL ROAD",
            shape: 'rect',
            x: 80,
            y: 80,
            width: 960,
            height: 26,
          },
        ],
      });

      if (count > 0) {
        const plotRows = Array.from({ length: count }, (_, idx) => {
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          const x = 90 + c * 94;
          const y = 130 + r * 116;
          return {
            project_id: id,
            block_name: 'A',
            plot_number: String(idx + 1),
            display_code: `A-${idx + 1}`,
            dimensions_ft: `40' × 54'`,
            dimensions_mm: '12190 × 16460',
            area_decimal: 5.0,
            area_sqft: 2178,
            plot_type: c === 0 || c === cols - 1 ? 'Corner' : 'Residential',
            facing: r % 2 === 0 ? 'North' : 'South',
            road_width_ft: 20,
            price_inr: input.default_plot_price || 1250000,
            is_demo_price: true,
            status: 'available',
            geometry: {
              type: 'rect',
              x,
              y,
              width: 82,
              height: 92,
              labelX: x + 41,
              labelY: y + 46,
            },
          };
        });
        await sb.from('plots').insert(plotRows);
      }

      await sb.from('activity_logs').insert({
        actor_id: actor.id,
        actor_name: actor.name,
        entity_type: 'project',
        entity_id: id,
        action: 'created',
        new_value: input.name,
      });

      return data as Project;
    }

    const db = readDemoDb();
    const id = makeUuid();
    const proj: Project = {
      id,
      slug: db.projects.some((p) => p.slug === slug) ? `${slug}-${Date.now().toString().slice(-4)}` : slug,
      name: input.name,
      tagline: input.tagline,
      location: input.location,
      latitude: 22.3203,
      longitude: 87.3698,
      total_area_label: input.total_area_label,
      price_range_label: input.price_range_label,
      description: input.description,
      amenities: input.amenities,
      landmarks: input.landmarks || [],
      status: input.status,
      is_demo: false,
      cover_image_url: input.cover_image_url || '/images/cad-blueprint-hero.svg',
      images: [],
      created_at: now,
      updated_at: now,
    };
    db.projects.push(proj);

    const count = Math.min(200, Math.max(0, input.initial_plot_count || 0));
    const cols = 10;
    const rows = Math.ceil(count / cols);
    db.layouts.push({
      id: makeUuid(),
      project_id: id,
      title: `${input.name} — Master Layout`,
      scale_label: 'Configurable',
      viewbox: `0 0 1120 ${Math.max(520, rows * 120 + 200)}`,
      background_image_url: null,
      static_layers: [
        {
          id: `${id}-road`,
          kind: 'road',
          label: "20' INTERNAL ROAD",
          shape: 'rect',
          x: 80,
          y: 80,
          width: 960,
          height: 26,
        },
      ],
      version: 1,
      updated_at: now,
    });

    for (let idx = 0; idx < count; idx++) {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = 90 + c * 94;
      const y = 130 + r * 116;
      db.plots.push({
        id: makeUuid(),
        project_id: id,
        block_name: 'A',
        plot_number: String(idx + 1),
        display_code: `A-${idx + 1}`,
        dimensions_ft: `40' × 54'`,
        dimensions_mm: '12190 × 16460',
        area_decimal: 5.0,
        area_sqft: 2178,
        plot_type: c === 0 || c === cols - 1 ? 'Corner' : 'Residential',
        facing: r % 2 === 0 ? 'North' : 'South',
        road_width_ft: 20,
        price_inr: input.default_plot_price || 1250000,
        is_demo_price: true,
        status: 'available',
        geometry: {
          type: 'rect',
          x,
          y,
          width: 82,
          height: 92,
          labelX: x + 41,
          labelY: y + 46,
        },
        notes: '',
        updated_at: now,
      });
    }

    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: actor.id,
      actor_name: actor.name,
      entity_type: 'project',
      entity_id: id,
      action: 'created',
      old_value: null,
      new_value: `${proj.name} (${count} plots, ${proj.status})`,
      created_at: now,
    });

    writeDemoDb(db);
    return proj;
  },

  async updateProject(
    projectId: string,
    patch: Partial<Project>,
    actor: { id: string; name: string }
  ): Promise<Project | null> {
    const now = new Date().toISOString();
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb
        .from('projects')
        .update({ ...patch, updated_at: now })
        .eq('id', projectId)
        .select('*')
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (data) {
        await sb.from('activity_logs').insert({
          actor_id: actor.id,
          actor_name: actor.name,
          entity_type: 'project',
          entity_id: projectId,
          action: 'updated',
          new_value: patch.status || patch.name || 'updated',
        });
      }
      return data as Project | null;
    }

    const db = readDemoDb();
    const proj = db.projects.find((p) => p.id === projectId);
    if (!proj) return null;
    Object.assign(proj, patch, { updated_at: now });
    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: actor.id,
      actor_name: actor.name,
      entity_type: 'project',
      entity_id: projectId,
      action: 'updated',
      old_value: null,
      new_value: patch.status || patch.name || 'updated',
      created_at: now,
    });
    writeDemoDb(db);
    return proj;
  },

  async getProjectLayout(projectId: string): Promise<PlotLayout | null> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data } = await sb
        .from('plot_layouts')
        .select('*')
        .eq('project_id', projectId)
        .maybeSingle();
      return (data as PlotLayout) || null;
    }

    const db = readDemoDb();
    return db.layouts.find((l) => l.project_id === projectId) || null;
  },

  async updateProjectLayout(
    projectId: string,
    patch: Partial<Pick<PlotLayout, 'background_image_url' | 'static_layers' | 'viewbox' | 'title'>>,
    actor: { id: string; name: string }
  ): Promise<PlotLayout | null> {
    const now = new Date().toISOString();
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data: current } = await sb
        .from('plot_layouts')
        .select('version')
        .eq('project_id', projectId)
        .maybeSingle();

      const { data, error } = await sb
        .from('plot_layouts')
        .update({
          ...patch,
          version: (current?.version || 1) + 1,
          updated_at: now,
        })
        .eq('project_id', projectId)
        .select('*')
        .maybeSingle();
      if (error) throw new Error(error.message);

      if (data) {
        await sb.from('activity_logs').insert({
          actor_id: actor.id,
          actor_name: actor.name,
          entity_type: 'plot_layout',
          entity_id: data.id,
          action: 'updated',
          new_value: 'layout_updated',
        });
      }
      return (data as PlotLayout) || null;
    }

    const db = readDemoDb();
    const layout = db.layouts.find((l) => l.project_id === projectId);
    if (!layout) return null;
    Object.assign(layout, patch, { version: layout.version + 1, updated_at: now });
    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: actor.id,
      actor_name: actor.name,
      entity_type: 'plot_layout',
      entity_id: layout.id,
      action: 'updated',
      old_value: null,
      new_value: `v${layout.version}`,
      created_at: now,
    });
    writeDemoDb(db);
    return layout;
  },

  async listPlots(projectId?: string): Promise<Plot[]> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      try {
        await sb.rpc('release_expired_reservations');
      } catch {
        // non-fatal
      }
      let q = sb.from('plots').select('*').order('block_name').order('plot_number');
      if (projectId) q = q.eq('project_id', projectId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data || []) as Plot[];
    }

    const db = readDemoDb();
    if (expireDemoHolds(db)) writeDemoDb(db);
    return (projectId ? db.plots.filter((p) => p.project_id === projectId) : db.plots).slice();
  },

  async createPlot(
    input: Omit<Plot, 'id' | 'updated_at'>,
    actor: { id: string; name: string }
  ): Promise<Plot> {
    const now = new Date().toISOString();
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb
        .from('plots')
        .insert({ ...input, updated_at: now })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      await sb.from('activity_logs').insert({
        actor_id: actor.id,
        actor_name: actor.name,
        entity_type: 'plot',
        entity_id: data.id,
        action: 'created',
        new_value: input.display_code,
      });
      return data as Plot;
    }

    const db = readDemoDb();
    if (
      db.plots.some(
        (p) => p.project_id === input.project_id && p.display_code === input.display_code
      )
    ) {
      throw new Error(`Plot ${input.display_code} already exists in this project.`);
    }
    const plot: Plot = { ...input, id: makeUuid(), updated_at: now };
    db.plots.push(plot);
    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: actor.id,
      actor_name: actor.name,
      entity_type: 'plot',
      entity_id: plot.id,
      action: 'created',
      old_value: null,
      new_value: plot.display_code,
      created_at: now,
    });
    writeDemoDb(db);
    return plot;
  },

  async updatePlot(
    plotId: string,
    patch: Partial<
      Pick<
        Plot,
        | 'status'
        | 'price_inr'
        | 'is_demo_price'
        | 'dimensions_ft'
        | 'dimensions_mm'
        | 'area_decimal'
        | 'area_sqft'
        | 'facing'
        | 'plot_type'
        | 'road_width_ft'
        | 'geometry'
        | 'notes'
        | 'display_code'
        | 'plot_number'
        | 'block_name'
      >
    >,
    actor: { id: string; name: string }
  ): Promise<Plot | null> {
    const now = new Date().toISOString();
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data: existing } = await sb.from('plots').select('*').eq('id', plotId).maybeSingle();
      if (!existing) return null;

      const { data, error } = await sb
        .from('plots')
        .update({ ...patch, updated_at: now })
        .eq('id', plotId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);

      if (patch.status === 'available') {
        await sb
          .from('reservations')
          .update({ status: 'released' })
          .eq('plot_id', plotId)
          .eq('status', 'active');
      }

      await sb.from('activity_logs').insert({
        actor_id: actor.id,
        actor_name: actor.name,
        entity_type: 'plot',
        entity_id: plotId,
        action: 'updated',
        old_value: existing.status,
        new_value: patch.status || 'details_updated',
      });
      return data as Plot;
    }

    const db = readDemoDb();
    const plot = db.plots.find((p) => p.id === plotId);
    if (!plot) return null;
    const oldStatus = plot.status;
    Object.assign(plot, patch, { updated_at: now });
    if (patch.status === 'available') {
      for (const r of db.reservations) {
        if (r.plot_id === plotId && r.status === 'active') r.status = 'released';
      }
    }
    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: actor.id,
      actor_name: actor.name,
      entity_type: 'plot',
      entity_id: plotId,
      action: patch.status ? 'status_changed' : 'updated',
      old_value: oldStatus,
      new_value: patch.status || 'details_updated',
      created_at: now,
    });
    writeDemoDb(db);
    return plot;
  },

  async deletePlot(plotId: string, actor: { id: string; name: string }): Promise<boolean> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { error } = await sb.from('plots').delete().eq('id', plotId);
      if (error) throw new Error(error.message);
      await sb.from('activity_logs').insert({
        actor_id: actor.id,
        actor_name: actor.name,
        entity_type: 'plot',
        entity_id: plotId,
        action: 'deleted',
      });
      return true;
    }

    const db = readDemoDb();
    const idx = db.plots.findIndex((p) => p.id === plotId);
    if (idx === -1) return false;
    const [removed] = db.plots.splice(idx, 1);
    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: actor.id,
      actor_name: actor.name,
      entity_type: 'plot',
      entity_id: plotId,
      action: 'deleted',
      old_value: removed.display_code,
      new_value: null,
      created_at: new Date().toISOString(),
    });
    writeDemoDb(db);
    return true;
  },

  // ---- BOOKINGS ----
  async submitBookingRequest(input: {
    project_id: string;
    customer_id: string | null;
    customer_name: string;
    phone: string;
    email: string;
    preferred_contact_method: 'Phone Call' | 'WhatsApp' | 'Email' | 'Site Visit';
    message: string;
    plot_ids: string[];
  }): Promise<{ reference_code: string }> {
    const customer_name = cleanText(input.customer_name, 120);
    const phone = normalizePhone(cleanText(input.phone, 20));
    const email = cleanText(input.email, 160).toLowerCase();
    const message = cleanText(input.message, 1000);
    const plot_ids = Array.from(new Set(input.plot_ids)).slice(0, 12);

    if (!input.project_id) throw new Error('Project ID is required.');
    if (customer_name.length < 2) throw new Error('Please provide your full name.');
    if (!isValidPhone(phone)) throw new Error('Please provide a valid 10-digit phone number.');
    if (!isValidEmail(email)) throw new Error('Please provide a valid email address.');
    if (plot_ids.length === 0) throw new Error('Please select at least one available plot.');

    const holdHours = getHoldHours();
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb.rpc('submit_booking_request_atomic', {
        p_project_id: input.project_id,
        p_customer_id: input.customer_id,
        p_customer_name: customer_name,
        p_phone: phone,
        p_email: email,
        p_preferred_contact_method: input.preferred_contact_method || 'Phone Call',
        p_message: message,
        p_plot_ids: plot_ids,
        p_hold_hours: holdHours,
      });
      if (error) throw new Error(error.message);
      const resObj = data as { reference_code?: string } | null;
      return { reference_code: resObj?.reference_code || makeRef('KE') };
    }

    const db = readDemoDb();
    expireDemoHolds(db);
    const proj = db.projects.find((p) => p.id === input.project_id);
    if (!proj) throw new Error('Project not found.');

    const selectedPlots: Plot[] = [];
    for (const pid of plot_ids) {
      const plot = db.plots.find((p) => p.id === pid && p.project_id === input.project_id);
      if (!plot) throw new Error('One or more selected plots do not exist.');
      if (plot.status !== 'available') {
        throw new Error(`Plot ${plot.display_code} is no longer available (status: ${plot.status}).`);
      }
      selectedPlots.push(plot);
    }

    const now = new Date().toISOString();
    const bookingId = makeUuid();
    const ref = makeRef('KE');
    const totalSqft = selectedPlots.reduce((acc, p) => acc + p.area_sqft, 0);
    const totalDec = selectedPlots.reduce((acc, p) => acc + p.area_decimal, 0);
    const totalAmt = selectedPlots.reduce((acc, p) => acc + p.price_inr, 0);

    const booking: BookingRequest = {
      id: bookingId,
      reference_code: ref,
      customer_id: input.customer_id,
      project_id: input.project_id,
      project_name: proj.name,
      customer_name,
      phone,
      email,
      preferred_contact_method: input.preferred_contact_method || 'Phone Call',
      message,
      total_area_sqft: Number(totalSqft.toFixed(2)),
      total_area_decimal: Number(totalDec.toFixed(2)),
      total_estimated_amount: totalAmt,
      status: 'pending',
      assigned_to: null,
      follow_up_date: null,
      internal_notes: '',
      plots: selectedPlots.map((p) => ({
        plot_id: p.id,
        display_code: p.display_code,
        block_name: p.block_name,
        plot_number: p.plot_number,
        area_sqft: p.area_sqft,
        area_decimal: p.area_decimal,
        snapshot_price: p.price_inr,
      })),
      created_at: now,
      updated_at: now,
    };
    db.booking_requests.unshift(booking);

    if (holdHours > 0) {
      const expiresAt = new Date(Date.now() + holdHours * 3600_000).toISOString();
      for (const p of selectedPlots) {
        p.status = 'reserved';
        p.updated_at = now;
        db.reservations.push({
          id: makeUuid(),
          plot_id: p.id,
          booking_request_id: bookingId,
          customer_id: input.customer_id,
          status: 'active',
          expires_at: expiresAt,
          created_at: now,
        });
      }
    }

    db.notifications.unshift({
      id: makeUuid(),
      recipient_id: null,
      recipient_role: 'admin',
      title: `New Plot Booking Request ${ref}`,
      body: `${customer_name} (${phone}) requested ${selectedPlots.map((p) => p.display_code).join(', ')}.`,
      entity_type: 'booking',
      entity_id: bookingId,
      is_read: false,
      created_at: now,
    });

    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: input.customer_id,
      actor_name: customer_name,
      entity_type: 'booking_request',
      entity_id: bookingId,
      action: 'created',
      old_value: null,
      new_value: `${ref} (${selectedPlots.length} plot${selectedPlots.length > 1 ? 's' : ''})`,
      created_at: now,
    });

    writeDemoDb(db);
    return { reference_code: ref };
  },

  async listBookings(filter?: {
    customer_id?: string;
    id?: string;
    status?: BookingStatus;
  }): Promise<BookingRequest[]> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      let q = sb
        .from('booking_requests')
        .select('*, projects(name), booking_request_plots(*)')
        .order('created_at', { ascending: false });
      if (filter?.customer_id) q = q.eq('customer_id', filter.customer_id);
      if (filter?.id) q = q.eq('id', filter.id);
      if (filter?.status) q = q.eq('status', filter.status);
      const { data, error } = await q;
      if (error) throw new Error(error.message);

      return (data || []).map((row: Record<string, unknown>) => ({
        ...(row as unknown as BookingRequest),
        project_name:
          ((row.projects as { name?: string } | null)?.name as string) || 'Kangroos Estate',
        plots: (row.booking_request_plots as BookingRequest['plots']) || [],
      }));
    }

    const db = readDemoDb();
    return db.booking_requests.filter((b) => {
      if (filter?.customer_id && b.customer_id !== filter.customer_id) return false;
      if (filter?.id && b.id !== filter.id) return false;
      if (filter?.status && b.status !== filter.status) return false;
      return true;
    });
  },

  async updateBookingRequest(
    bookingId: string,
    patch: {
      status?: BookingStatus;
      assigned_to?: string | null;
      follow_up_date?: string | null;
      internal_notes?: string;
    },
    actor: { id: string; name: string }
  ): Promise<BookingRequest | null> {
    const now = new Date().toISOString();
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const existingList = await this.listBookings({ id: bookingId });
      const existing = existingList[0];
      if (!existing) return null;

      const { error } = await sb
        .from('booking_requests')
        .update({ ...patch, updated_at: now })
        .eq('id', bookingId);
      if (error) throw new Error(error.message);

      const plotIds = existing.plots.map((p) => p.plot_id);
      if (patch.status === 'confirmed' && plotIds.length > 0) {
        await sb.from('plots').update({ status: 'sold', updated_at: now }).in('id', plotIds);
        await sb
          .from('reservations')
          .update({ status: 'confirmed' })
          .eq('booking_request_id', bookingId);
      } else if (
        (patch.status === 'rejected' || patch.status === 'cancelled') &&
        plotIds.length > 0
      ) {
        await sb
          .from('plots')
          .update({ status: 'available', updated_at: now })
          .in('id', plotIds)
          .eq('status', 'reserved');
        await sb
          .from('reservations')
          .update({ status: 'released' })
          .eq('booking_request_id', bookingId);
      }

      if (patch.status && patch.status !== existing.status && existing.customer_id) {
        await sb.from('notifications').insert({
          recipient_id: existing.customer_id,
          recipient_role: 'customer',
          title: `Booking ${existing.reference_code} Updated`,
          body: `Your booking request status changed from ${existing.status} to ${patch.status}.`,
          entity_type: 'booking',
          entity_id: bookingId,
        });
      }

      await sb.from('activity_logs').insert({
        actor_id: actor.id,
        actor_name: actor.name,
        entity_type: 'booking_request',
        entity_id: bookingId,
        action: 'updated',
        old_value: existing.status,
        new_value: patch.status || 'notes_updated',
      });

      return (await this.listBookings({ id: bookingId }))[0] || null;
    }

    const db = readDemoDb();
    const booking = db.booking_requests.find((b) => b.id === bookingId);
    if (!booking) return null;
    const oldStatus = booking.status;

    if (patch.status !== undefined) booking.status = patch.status;
    if (patch.assigned_to !== undefined) booking.assigned_to = patch.assigned_to;
    if (patch.follow_up_date !== undefined) booking.follow_up_date = patch.follow_up_date;
    if (patch.internal_notes !== undefined) booking.internal_notes = patch.internal_notes;
    booking.updated_at = now;

    const plotIds = new Set(booking.plots.map((p) => p.plot_id));
    if (patch.status === 'confirmed') {
      for (const p of db.plots) {
        if (plotIds.has(p.id)) {
          p.status = 'sold';
          p.updated_at = now;
        }
      }
      for (const r of db.reservations) {
        if (r.booking_request_id === bookingId) r.status = 'confirmed';
      }
    } else if (patch.status === 'rejected' || patch.status === 'cancelled') {
      for (const p of db.plots) {
        if (plotIds.has(p.id) && p.status === 'reserved') {
          p.status = 'available';
          p.updated_at = now;
        }
      }
      for (const r of db.reservations) {
        if (r.booking_request_id === bookingId && r.status === 'active') r.status = 'released';
      }
    }

    if (patch.status && patch.status !== oldStatus && booking.customer_id) {
      db.notifications.unshift({
        id: makeUuid(),
        recipient_id: booking.customer_id,
        recipient_role: 'customer',
        title: `Booking ${booking.reference_code} Updated`,
        body: `Status changed from ${oldStatus.replace('_', ' ')} to ${patch.status.replace('_', ' ')}.`,
        entity_type: 'booking',
        entity_id: bookingId,
        is_read: false,
        created_at: now,
      });
    }

    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: actor.id,
      actor_name: actor.name,
      entity_type: 'booking_request',
      entity_id: bookingId,
      action: patch.status ? 'status_changed' : 'updated',
      old_value: oldStatus,
      new_value: patch.status || 'notes_updated',
      created_at: now,
    });

    writeDemoDb(db);
    return booking;
  },

  // ---- ENQUIRIES ----
  async createEnquiry(input: {
    customer_id: string | null;
    project_id?: string | null;
    name: string;
    phone: string;
    email: string;
    subject: string;
    intent: string;
    metadata?: Record<string, string>;
    message: string;
  }): Promise<{ reference_code: string }> {
    const name = cleanText(input.name, 120);
    const phone = normalizePhone(cleanText(input.phone, 20));
    const email = cleanText(input.email, 160).toLowerCase();
    const subject = cleanText(input.subject || 'General enquiry', 160);
    const intent = cleanText(input.intent || subject, 120);
    const message = cleanText(input.message, 2000);

    if (name.length < 2) throw new Error('Please enter your name.');
    if (!isValidPhone(phone)) throw new Error('Please enter a valid 10-digit phone number.');
    if (email && !isValidEmail(email)) throw new Error('Please enter a valid email address.');

    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb.rpc('submit_enquiry_public', {
        p_project_id: input.project_id || null,
        p_name: name,
        p_phone: phone,
        p_email: email,
        p_subject: subject,
        p_intent: intent,
        p_metadata: input.metadata || {},
        p_message: message,
      });
      if (error) throw new Error(error.message);
      const resObj = data as { reference_code?: string } | null;
      return { reference_code: resObj?.reference_code || makeRef('ENQ') };
    }

    const db = readDemoDb();
    const now = new Date().toISOString();
    const ref = makeRef('ENQ');
    const proj = input.project_id ? db.projects.find((p) => p.id === input.project_id) : null;
    const enquiry: Enquiry = {
      id: makeUuid(),
      reference_code: ref,
      customer_id: input.customer_id,
      project_id: input.project_id || null,
      project_name: proj?.name || null,
      name,
      phone,
      email,
      subject,
      intent,
      metadata: input.metadata || {},
      message,
      status: 'pending',
      assigned_to: null,
      follow_up_date: null,
      internal_notes: '',
      created_at: now,
      updated_at: now,
    };
    db.enquiries.unshift(enquiry);
    db.notifications.unshift({
      id: makeUuid(),
      recipient_id: null,
      recipient_role: 'admin',
      title: `New Enquiry ${ref}`,
      body: `${name} (${phone}) — ${subject}`,
      entity_type: 'enquiry',
      entity_id: enquiry.id,
      is_read: false,
      created_at: now,
    });
    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: input.customer_id,
      actor_name: name,
      entity_type: 'enquiry',
      entity_id: enquiry.id,
      action: 'created',
      old_value: null,
      new_value: subject,
      created_at: now,
    });
    writeDemoDb(db);
    return { reference_code: ref };
  },

  async listEnquiries(customerId?: string): Promise<Enquiry[]> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      let q = sb
        .from('enquiries')
        .select('*, projects(name)')
        .order('created_at', { ascending: false });
      if (customerId) q = q.eq('customer_id', customerId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data || []).map((row: Record<string, unknown>) => ({
        ...(row as unknown as Enquiry),
        project_name: ((row.projects as { name?: string } | null)?.name as string) || null,
      }));
    }

    const db = readDemoDb();
    return customerId ? db.enquiries.filter((e) => e.customer_id === customerId) : db.enquiries;
  },

  async updateEnquiry(
    enquiryId: string,
    patch: {
      status?: BookingStatus;
      assigned_to?: string | null;
      follow_up_date?: string | null;
      internal_notes?: string;
    },
    actor: { id: string; name: string }
  ): Promise<Enquiry | null> {
    const now = new Date().toISOString();
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb
        .from('enquiries')
        .update({ ...patch, updated_at: now })
        .eq('id', enquiryId)
        .select('*')
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (data) {
        await sb.from('activity_logs').insert({
          actor_id: actor.id,
          actor_name: actor.name,
          entity_type: 'enquiry',
          entity_id: enquiryId,
          action: 'updated',
          new_value: patch.status || 'notes_updated',
        });
      }
      return data as Enquiry | null;
    }

    const db = readDemoDb();
    const enq = db.enquiries.find((e) => e.id === enquiryId);
    if (!enq) return null;
    const oldStatus = enq.status;
    Object.assign(enq, patch, { updated_at: now });
    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: actor.id,
      actor_name: actor.name,
      entity_type: 'enquiry',
      entity_id: enquiryId,
      action: 'updated',
      old_value: oldStatus,
      new_value: patch.status || 'notes_updated',
      created_at: now,
    });
    writeDemoDb(db);
    return enq;
  },

  // ---- CALLBACKS ----
  async createCallback(input: {
    customer_id: string | null;
    project_id?: string | null;
    plot_ids?: string[];
    plot_codes?: string[];
    name: string;
    phone: string;
    preferred_time: string;
    notes: string;
  }): Promise<{ reference_code: string }> {
    const name = cleanText(input.name || 'Callback Visitor', 120);
    const phone = normalizePhone(cleanText(input.phone, 20));
    const preferred_time = cleanText(
      input.preferred_time || 'Morning (10:00 AM – 1:00 PM)',
      80
    );
    const notes = cleanText(input.notes, 800);
    const plot_ids = Array.isArray(input.plot_ids) ? input.plot_ids : [];
    const plot_codes = Array.isArray(input.plot_codes) ? input.plot_codes : [];

    if (!isValidPhone(phone)) throw new Error('Please enter a valid 10-digit phone number.');

    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb.rpc('submit_callback_public', {
        p_project_id: input.project_id || null,
        p_plot_ids: plot_ids,
        p_plot_codes: plot_codes,
        p_name: name,
        p_phone: phone,
        p_preferred_time: preferred_time,
        p_notes: notes,
      });
      if (error) throw new Error(error.message);
      const resObj = data as { reference_code?: string } | null;
      return { reference_code: resObj?.reference_code || makeRef('CB') };
    }

    const db = readDemoDb();
    const now = new Date().toISOString();
    const ref = makeRef('CB');
    const cb: CallbackRequest = {
      id: makeUuid(),
      reference_code: ref,
      customer_id: input.customer_id,
      project_id: input.project_id || null,
      plot_ids,
      plot_codes,
      name,
      phone,
      preferred_time,
      status: 'pending',
      notes,
      assigned_to: null,
      created_at: now,
      updated_at: now,
    };
    db.callback_requests.unshift(cb);
    db.notifications.unshift({
      id: makeUuid(),
      recipient_id: null,
      recipient_role: 'admin',
      title: `Callback Request ${ref}`,
      body: `${name} (${phone}) requested a call at ${preferred_time}.`,
      entity_type: 'callback',
      entity_id: cb.id,
      is_read: false,
      created_at: now,
    });
    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: input.customer_id,
      actor_name: name,
      entity_type: 'callback_request',
      entity_id: cb.id,
      action: 'created',
      old_value: null,
      new_value: preferred_time,
      created_at: now,
    });
    writeDemoDb(db);
    return { reference_code: ref };
  },

  async listCallbacks(customerId?: string): Promise<CallbackRequest[]> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      let q = sb.from('callback_requests').select('*').order('created_at', { ascending: false });
      if (customerId) q = q.eq('customer_id', customerId);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data || []) as CallbackRequest[];
    }

    const db = readDemoDb();
    return customerId
      ? db.callback_requests.filter((c) => c.customer_id === customerId)
      : db.callback_requests;
  },

  async updateCallback(
    callbackId: string,
    patch: { status?: CallbackStatus; notes?: string; assigned_to?: string | null },
    actor: { id: string; name: string }
  ): Promise<CallbackRequest | null> {
    const now = new Date().toISOString();
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb
        .from('callback_requests')
        .update({ ...patch, updated_at: now })
        .eq('id', callbackId)
        .select('*')
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (data) {
        await sb.from('activity_logs').insert({
          actor_id: actor.id,
          actor_name: actor.name,
          entity_type: 'callback_request',
          entity_id: callbackId,
          action: 'updated',
          new_value: patch.status || 'updated',
        });
      }
      return data as CallbackRequest | null;
    }

    const db = readDemoDb();
    const cb = db.callback_requests.find((c) => c.id === callbackId);
    if (!cb) return null;
    Object.assign(cb, patch, { updated_at: now });
    db.activity_logs.unshift({
      id: makeUuid(),
      actor_id: actor.id,
      actor_name: actor.name,
      entity_type: 'callback_request',
      entity_id: callbackId,
      action: 'updated',
      old_value: null,
      new_value: patch.status || 'updated',
      created_at: now,
    });
    writeDemoDb(db);
    return cb;
  },

  // ---- CUSTOMERS, NOTIFICATIONS & LOGS ----
  async listCustomers(search = ''): Promise<Profile[]> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      let q = sb
        .from('profiles')
        .select('*')
        .eq('role', 'customer')
        .order('created_at', { ascending: false });
      if (search.trim()) {
        q = q.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`);
      }
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data || []) as Profile[];
    }

    const db = readDemoDb();
    const s = search.toLowerCase().trim();
    return db.users
      .filter((u) => u.role === 'customer')
      .filter(
        (u) =>
          !s ||
          u.full_name.toLowerCase().includes(s) ||
          u.email.toLowerCase().includes(s) ||
          u.phone.toLowerCase().includes(s)
      )
      .map(stripDemoPassword);
  },

  async listNotifications(role: UserRole, userId?: string): Promise<AppNotification[]> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      let q = sb
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40);
      if (role === 'admin' || role === 'staff') {
        q = q.eq('recipient_role', 'admin');
      } else if (userId) {
        q = q.eq('recipient_id', userId);
      }
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return (data || []) as AppNotification[];
    }

    const db = readDemoDb();
    return db.notifications
      .filter((n) =>
        role === 'admin' || role === 'staff'
          ? n.recipient_role === 'admin'
          : n.recipient_id === userId
      )
      .slice(0, 40);
  },

  async markNotificationsRead(role: UserRole, userId?: string): Promise<void> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      if (role === 'admin' || role === 'staff') {
        await sb.from('notifications').update({ is_read: true }).eq('recipient_role', 'admin');
      } else if (userId) {
        await sb.from('notifications').update({ is_read: true }).eq('recipient_id', userId);
      }
      return;
    }

    const db = readDemoDb();
    for (const n of db.notifications) {
      if (
        (role === 'admin' || role === 'staff') &&
        n.recipient_role === 'admin'
      ) {
        n.is_read = true;
      } else if (userId && n.recipient_id === userId) {
        n.is_read = true;
      }
    }
    writeDemoDb(db);
  },

  async listActivityLogs(limit = 60): Promise<ActivityLog[]> {
    const sb = createSupabaseBrowserClient();
    if (sb) {
      const { data, error } = await sb
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw new Error(error.message);
      return (data || []) as ActivityLog[];
    }

    const db = readDemoDb();
    return db.activity_logs.slice(0, limit);
  },
};
