import sql from '@/lib/db';
import { NextResponse } from 'next/server';

// POST - Reset room for a new round
export async function POST(request, { params }) {
    try {
        const { code } = await params;
        const playerToken = request.headers.get('x-player-token');

        if (!playerToken) {
            return NextResponse.json({ error: 'Player token required' }, { status: 401 });
        }

        const rooms = await sql`SELECT * FROM rooms WHERE code = ${code.toUpperCase()}`;
        if (rooms.length === 0) {
            return NextResponse.json({ error: 'Room not found' }, { status: 404 });
        }

        const room = rooms[0];

        // Check if requester is host
        const hostCheck = await sql`
      SELECT * FROM room_players
      WHERE room_id = ${room.id} AND player_token = ${playerToken} AND is_host = TRUE
    `;
        if (hostCheck.length === 0) {
            return NextResponse.json({ error: 'Only the host can reset the room' }, { status: 403 });
        }

        // Reset all players' colors and shuffle status
        await sql`
      UPDATE room_players
      SET assigned_color = NULL, assigned_number = NULL, has_shuffled = FALSE
      WHERE room_id = ${room.id}
    `;

        // Reset room status
        await sql`UPDATE rooms SET status = 'waiting' WHERE id = ${room.id}`;

        return NextResponse.json({ message: 'Room reset! Everyone can shuffle again.' });
    } catch (error) {
        console.error('Reset error:', error);
        return NextResponse.json({ error: 'Failed to reset room' }, { status: 500 });
    }
}
