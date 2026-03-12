import sql from '@/lib/db';
import { NextResponse } from 'next/server';

// POST - Start the game (host only)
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
            return NextResponse.json({ error: 'Only the host can start the game' }, { status: 403 });
        }

        // Check at least 2 players
        const playerCount = await sql`SELECT COUNT(*) as count FROM room_players WHERE room_id = ${room.id}`;
        if (parseInt(playerCount[0].count) < 2) {
            return NextResponse.json({ error: 'Need at least 2 players to start' }, { status: 400 });
        }

        await sql`UPDATE rooms SET status = 'playing' WHERE id = ${room.id}`;

        return NextResponse.json({ message: 'Game started!' });
    } catch (error) {
        console.error('Start error:', error);
        return NextResponse.json({ error: 'Failed to start game' }, { status: 500 });
    }
}
