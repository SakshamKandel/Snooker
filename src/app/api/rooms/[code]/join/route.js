import sql from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { NextResponse } from 'next/server';

// POST - Join a room
export async function POST(request, { params }) {
    try {
        const { code } = await params;
        const { displayName } = await request.json();

        if (!displayName || displayName.trim().length === 0) {
            return NextResponse.json({ error: 'Display name is required' }, { status: 400 });
        }

        const rooms = await sql`SELECT * FROM rooms WHERE code = ${code.toUpperCase()}`;
        if (rooms.length === 0) {
            return NextResponse.json({ error: 'Room not found. Check your room code!' }, { status: 404 });
        }

        const room = rooms[0];

        if (room.status !== 'waiting') {
            return NextResponse.json({ error: 'Game has already started!' }, { status: 400 });
        }

        // Check capacity
        const players = await sql`SELECT id FROM room_players WHERE room_id = ${room.id}`;
        if (players.length >= room.max_players) {
            return NextResponse.json({ error: 'Room is full!' }, { status: 400 });
        }

        // Check duplicate name
        const existingName = await sql`
      SELECT id FROM room_players 
      WHERE room_id = ${room.id} AND LOWER(display_name) = LOWER(${displayName.trim()})
    `;
        if (existingName.length > 0) {
            return NextResponse.json({ error: 'Someone with that name is already in the room!' }, { status: 400 });
        }

        const playerToken = uuidv4();
        await sql`
      INSERT INTO room_players (room_id, display_name, player_token)
      VALUES (${room.id}, ${displayName.trim()}, ${playerToken})
    `;

        return NextResponse.json({
            message: 'Joined room successfully!',
            playerToken,
            room: {
                code: room.code,
                name: room.name,
            }
        }, { status: 201 });
    } catch (error) {
        console.error('Join room error:', error);
        return NextResponse.json({ error: 'Failed to join room' }, { status: 500 });
    }
}
