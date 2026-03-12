import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

async function initDatabase() {
    try {
        // Create rooms table
        await sql`
      CREATE TABLE IF NOT EXISTS rooms (
        id SERIAL PRIMARY KEY,
        code VARCHAR(6) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        host_name VARCHAR(50) NOT NULL,
        status VARCHAR(20) DEFAULT 'waiting',
        max_players INTEGER DEFAULT 6,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `;

        // Create room_players table
        await sql`
      CREATE TABLE IF NOT EXISTS room_players (
        id SERIAL PRIMARY KEY,
        room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
        display_name VARCHAR(50) NOT NULL,
        player_token VARCHAR(64) UNIQUE NOT NULL,
        assigned_color VARCHAR(20),
        assigned_number INTEGER,
        is_host BOOLEAN DEFAULT FALSE,
        has_shuffled BOOLEAN DEFAULT FALSE,
        joined_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(room_id, display_name)
      )
    `;

        // Create indexes
        await sql`CREATE INDEX IF NOT EXISTS idx_rooms_code ON rooms(code)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_room_players_room_id ON room_players(room_id)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_room_players_token ON room_players(player_token)`;

        console.log('✅ Database initialized successfully!');
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1);
    }
}

initDatabase();
