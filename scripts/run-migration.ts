import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

async function runMigration() {
  const migrationPath = join(process.cwd(), 'supabase', 'migrations', '20250111000005_fix_auth_users.sql')
  const sql = readFileSync(migrationPath, 'utf-8')

  console.log('Running migration: 20250111000005_fix_auth_users.sql')

  const { data, error } = await supabase.rpc('exec_sql', { sql_string: sql })

  if (error) {
    console.error('Migration failed:', error)
    process.exit(1)
  }

  console.log('Migration completed successfully')
  process.exit(0)
}

runMigration()
