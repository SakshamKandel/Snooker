import sql from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { NextResponse } from 'next/server';

function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// POST - Create a new room
export async function POST(request) {
    try {
        const { hostName, roomName, maxPlayers = 6 } = await request.json();

        if (!hostName || hostName.trim().length === 0) {
            return NextResponse.json({ error: 'Host name is required' }, { status: 400 });
        }

        const name = roomName || `${hostName}'s Room`;
        const clampedMax = Math.min(6, Math.max(2, maxPlayers));

        // Generate unique room code
        let code;
        let attempts = 0;
        while (attempts < 10) {
            code = generateRoomCode();
            const existing = await sql`SELECT id FROM rooms WHERE code = ${code}`;
            if (existing.length === 0) break;
            attempts++;
        }

        if (attempts >= 10) {
            return NextResponse.json({ error: 'Failed to generate unique room code' }, { status: 500 });
        }

        // Create room
        const [room] = await sql`
      INSERT INTO rooms (code, name, host_name, max_players)
      VALUES (${code}, ${name}, ${hostName.trim()}, ${clampedMax})
      RETURNING id, code, name, host_name, status, max_players, created_at
    `;

        // Add host as first player
        const playerToken = uuidv4();
        await sql`
      INSERT INTO room_players (room_id, display_name, player_token, is_host)
      VALUES (${room.id}, ${hostName.trim()}, ${playerToken}, TRUE)
    `;

        return NextResponse.json({
            room,
            playerToken,
            message: 'Room created successfully!'
        }, { status: 201 });
    } catch (error) {
        console.error('Create room error:', error);
        return NextResponse.json({ error: 'Failed to create room' }, { status: 500 });
    }
}
