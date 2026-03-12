import sql from '@/lib/db';
import { getRandomColor } from '@/lib/colors';
import { NextResponse } from 'next/server';

// POST - Shuffle and get a random color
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

        // Check player is in the room
        const players = await sql`
      SELECT * FROM room_players
      WHERE room_id = ${room.id} AND player_token = ${playerToken}
    `;
        if (players.length === 0) {
            return NextResponse.json({ error: 'You are not in this room' }, { status: 403 });
        }

        const player = players[0];

        if (player.has_shuffled) {
            return NextResponse.json({
                error: 'You have already shuffled!',
                color: player.assigned_color,
                number: player.assigned_number,
            }, { status: 400 });
        }

        // Get all assigned numbers in this room
        const assigned = await sql`
      SELECT assigned_number FROM room_players
      WHERE room_id = ${room.id} AND assigned_number IS NOT NULL
    `;
        const assignedNumbers = assigned.map(a => a.assigned_number);

        // Get random available color
        const ball = getRandomColor(assignedNumbers);
        if (!ball) {
            return NextResponse.json({ error: 'No colors left!' }, { status: 400 });
        }

        // Assign the color
        await sql`
      UPDATE room_players
      SET assigned_color = ${ball.color}, assigned_number = ${ball.number}, has_shuffled = TRUE
      WHERE id = ${player.id}
    `;

        return NextResponse.json({
            message: 'Color assigned!',
            color: ball.color,
            number: ball.number,
            hex: ball.hex,
        });
    } catch (error) {
        console.error('Shuffle error:', error);
        return NextResponse.json({ error: 'Failed to shuffle' }, { status: 500 });
    }
}
