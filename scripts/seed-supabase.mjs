/**
 * One-command Supabase seed script for Kangroos Estate Pvt Ltd.
 * Usage:
 *   1. Run supabase/migrations/001_schema.sql in Supabase SQL Editor.
 *   2. Fill NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY in .env.local
 *   3. Run: node --env-file=.env.local scripts/seed-supabase.mjs
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  console.log('Importing CAD data via local Next server or tsx? Using direct inline import...');
  // Note: Run with `npx tsx scripts/seed-supabase.mjs` OR compile; here we dynamically import if tsx is used
  const mod = await import('../src/data/cad-layout.ts');
  const { SEED_PROJECTS, SEED_LAYOUTS, buildFlagshipCadPlots } = mod;

  const adminEmail = (process.env.ADMIN_SEED_EMAIL || 'admin@kangroosestate.com').toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || 'KangrooAdmin@2026';

  const { data: existingUsers } = await supabase.auth.admin.listUsers();
  let adminUser = existingUsers?.users?.find((u) => u.email?.toLowerCase() === adminEmail);

  if (!adminUser) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: { full_name: 'Kangroos Estate Admin', role: 'admin' },
    });
    if (error) throw error;
    adminUser = data.user;
  }

  const { error: profErr } = await supabase.from('profiles').upsert({
    id: adminUser.id,
    role: 'admin',
    full_name: 'Kangroos Estate Admin',
    email: adminEmail,
    phone: '+91 8670290777',
    address: 'Near Changuail, Digra, Kharagpur, West Bengal 721301',
  });
  if (profErr) throw profErr;

  for (const proj of SEED_PROJECTS) {
    const { images, ...projectRow } = proj;
    const { error: projErr } = await supabase.from('projects').upsert(projectRow);
    if (projErr) throw projErr;
    if (images && images.length > 0) {
      const { error: delImgErr } = await supabase
        .from('project_images')
        .delete()
        .eq('project_id', proj.id);
      if (delImgErr) throw delImgErr;
      const { error: imgErr } = await supabase.from('project_images').insert(
        images.map((img) => ({
          project_id: proj.id,
          image_url: img.image_url,
          caption: img.caption,
          sort_order: img.sort_order,
        }))
      );
      if (imgErr) throw imgErr;
    }
  }

  for (const layout of SEED_LAYOUTS) {
    const { error: layErr } = await supabase.from('plot_layouts').upsert(layout);
    if (layErr) throw layErr;
  }

  const allPlots = buildFlagshipCadPlots();
  const chunkSize = 50;
  for (let i = 0; i < allPlots.length; i += chunkSize) {
    const chunk = allPlots.slice(i, i + chunkSize);
    const { error } = await supabase.from('plots').upsert(chunk);
    if (error) throw error;
  }

  console.log(`Seeded ${SEED_PROJECTS.length} projects, ${SEED_LAYOUTS.length} layouts, and ${allPlots.length} plots into Supabase.`);
  console.log(`Admin login: ${adminEmail}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
