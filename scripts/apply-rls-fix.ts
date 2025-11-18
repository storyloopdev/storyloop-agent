// Script to apply RLS recursion fix migration to remote Supabase
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase credentials. Please set environment variables.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

async function applyMigration() {
  console.log('Reading migration file...')
  const migrationPath = join(process.cwd(), 'supabase', 'migrations', '00000000000001_fix_rls_recursion.sql')
  const sql = readFileSync(migrationPath, 'utf8')

  console.log('Applying migration to Supabase...')

  // Split SQL by semicolons and execute each statement
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'))

  for (const statement of statements) {
    if (statement.trim().length === 0) continue

    console.log(`Executing: ${statement.substring(0, 60)}...`)
    const { error } = await supabase.rpc('exec', { sql: statement })

    if (error) {
      console.error('Statement failed:', error)
      console.log('\n=== MANUAL MIGRATION REQUIRED ===')
      console.log('Please apply the migration manually via Supabase Dashboard:')
      console.log(`1. Go to: ${supabaseUrl.replace('https://', 'https://supabase.com/dashboard/project/')}/sql/new`)
      console.log('2. Copy the SQL from: supabase/migrations/00000000000001_fix_rls_recursion.sql')
      console.log('3. Paste and run it in the SQL Editor')
      process.exit(1)
    }
  }

  console.log('✅ Migration applied successfully!')
  console.log('The RLS infinite recursion issue has been fixed.')
}

applyMigration().catch(err => {
  console.error('Unexpected error:', err)
  console.log('\n=== MANUAL MIGRATION REQUIRED ===')
  console.log('Please apply the migration manually via Supabase Dashboard:')
  console.log('1. Go to: https://supabase.com/dashboard/project/ycvmakzkilfroayphxqf/sql/new')
  console.log('2. Copy the SQL from: supabase/migrations/00000000000001_fix_rls_recursion.sql')
  console.log('3. Paste and run it in the SQL Editor')
  process.exit(1)
})
