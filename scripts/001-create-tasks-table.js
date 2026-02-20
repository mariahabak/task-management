import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

async function migrate() {
  console.log('Creating tasks table...');
  
  await sql`
    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT DEFAULT '',
      status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in-progress', 'completed')),
      priority VARCHAR(10) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;
  console.log('Tasks table created.');

  await sql`CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks (status)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks (priority)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_tasks_updated_at ON tasks (updated_at DESC)`;
  console.log('Indexes created.');

  // Seed some sample tasks
  const existing = await sql`SELECT COUNT(*) as count FROM tasks`;
  if (parseInt(existing[0].count) === 0) {
    console.log('Seeding sample tasks...');
    await sql`
      INSERT INTO tasks (title, description, status, priority) VALUES
      ('Set up project repository', 'Initialize the Git repo and configure CI/CD pipeline', 'completed', 'high'),
      ('Design database schema', 'Create ERD and define all table relationships', 'completed', 'high'),
      ('Implement user authentication', 'Add JWT-based auth with login and registration', 'in-progress', 'high'),
      ('Build REST API endpoints', 'Create CRUD endpoints for all resources', 'in-progress', 'medium'),
      ('Write unit tests', 'Achieve at least 80% code coverage', 'pending', 'medium'),
      ('Create frontend dashboard', 'Build the main dashboard with task overview', 'pending', 'medium'),
      ('Add real-time notifications', 'Implement WebSocket-based notifications', 'pending', 'low'),
      ('Performance optimization', 'Profile and optimize database queries', 'pending', 'low')
    `;
    console.log('Sample tasks seeded.');
  }

  console.log('Migration complete!');
}

migrate().catch(console.error);
