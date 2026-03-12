-- Rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  code VARCHAR(6) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  host_name VARCHAR(50) NOT NULL,
  status VARCHAR(20) DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'finished', 'revealed')),
  max_players INTEGER DEFAULT 6 CHECK (max_players >= 2 AND max_players <= 6),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Room players table
CREATE TABLE IF NOT EXISTS room_players (
  id SERIAL PRIMARY KEY,
  room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
  display_name VARCHAR(50) NOT NULL,
  player_token VARCHAR(64) UNIQUE NOT NULL,
  assigned_color VARCHAR(20),
  assigned_number INTEGER CHECK (assigned_number >= 2 AND assigned_number <= 7),
  is_host BOOLEAN DEFAULT FALSE,
  has_shuffled BOOLEAN DEFAULT FALSE,
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(room_id, display_name)
);

-- Index for fast room code lookups
CREATE INDEX IF NOT EXISTS idx_rooms_code ON rooms(code);
CREATE INDEX IF NOT EXISTS idx_room_players_room_id ON room_players(room_id);
CREATE INDEX IF NOT EXISTS idx_room_players_token ON room_players(player_token);
