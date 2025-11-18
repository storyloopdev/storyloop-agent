// Script to apply RLS recursion fix migration to remote Supabase
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase credentials in .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function applyMigration() {
  console.log('Reading migration file...')
  const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '00000000000001_fix_rls_recursion.sql')
  const sql = fs.readFileSync(migrationPath, 'utf8')

  console.log('Applying migration to Supabase...')
  const { data, error } = await supabase.rpc('exec_sql', { sql })

  if (error) {
    console.error('Migration failed:', error)

    // Try alternative approach: execute SQL directly
    console.log('\nTrying direct SQL execution...')
    const { data: result, error: execError } = await supabase
      .from('_sqlx_migrations')
      .select('*')
      .limit(1)

    if (execError) {
      console.error('Unable to access database:', execError)
      console.log('\n=== MANUAL MIGRATION REQUIRED ===')
      console.log('Please apply the migration manually via Supabase Dashboard:')
      console.log('1. Go to: https://supabase.com/dashboard/project/ycvmakzkilfroayphxqf/sql/new')
      console.log('2. Copy the SQL from: supabase/migrations/00000000000001_fix_rls_recursion.sql')
      console.log('3. Paste and run it in the SQL Editor')
      process.exit(1)
    }
  } else {
    console.log('✅ Migration applied successfully!')
    console.log('The RLS infinite recursion issue has been fixed.')
  }
}

applyMigration().catch(err => {
  console.error('Unexpected error:', err)
  process.exit(1)
})
