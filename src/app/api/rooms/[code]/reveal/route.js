import sql from '@/lib/db';
import { NextResponse } from 'next/server';

// POST - Host reveals all colors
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
            return NextResponse.json({ error: 'Only the host can reveal colors' }, { status: 403 });
        }

        // Update room status to revealed
        await sql`UPDATE rooms SET status = 'revealed' WHERE id = ${room.id}`;

        // Get all players with their colors
        const players = await sql`
      SELECT display_name, assigned_color, assigned_number, is_host
      FROM room_players
      WHERE room_id = ${room.id}
      ORDER BY joined_at ASC
    `;

        return NextResponse.json({
            message: 'All colors revealed!',
            players: players.map(p => ({
                displayName: p.display_name,
                color: p.assigned_color,
                number: p.assigned_number,
                isHost: p.is_host,
            })),
        });
    } catch (error) {
        console.error('Reveal error:', error);
        return NextResponse.json({ error: 'Failed to reveal colors' }, { status: 500 });
    }
}
