import sql from '@/lib/db';
import { NextResponse } from 'next/server';

// GET - Get room details with players
export async function GET(request, { params }) {
    try {
        const { code } = await params;
        const playerToken = request.headers.get('x-player-token');

        const rooms = await sql`SELECT * FROM rooms WHERE code = ${code.toUpperCase()}`;
        if (rooms.length === 0) {
            return NextResponse.json({ error: 'Room not found' }, { status: 404 });
        }

        const room = rooms[0];
        const players = await sql`
      SELECT id, display_name, is_host, has_shuffled, joined_at,
             CASE 
               WHEN player_token = ${playerToken || ''} THEN assigned_color
               WHEN ${room.status} = 'revealed' THEN assigned_color
               ELSE NULL
             END as assigned_color,
             CASE 
               WHEN player_token = ${playerToken || ''} THEN assigned_number
               WHEN ${room.status} = 'revealed' THEN assigned_number
               ELSE NULL
             END as assigned_number
      FROM room_players
      WHERE room_id = ${room.id}
      ORDER BY joined_at ASC
    `;

        // Check if the requester is the host
        const currentPlayer = playerToken
            ? players.find(p => {
                // We need a separate query to check token since we don't return it
                return true; // we'll check via a separate method
            })
            : null;

        // Check host status separately
        let isHost = false;
        let myColor = null;
        let myNumber = null;
        let hasShuffled = false;
        if (playerToken) {
            const me = await sql`
        SELECT is_host, assigned_color, assigned_number, has_shuffled
        FROM room_players
        WHERE room_id = ${room.id} AND player_token = ${playerToken}
      `;
            if (me.length > 0) {
                isHost = me[0].is_host;
                myColor = me[0].assigned_color;
                myNumber = me[0].assigned_number;
                hasShuffled = me[0].has_shuffled;
            }
        }

        return NextResponse.json({
            room,
            players: players.map(p => ({
                id: p.id,
                displayName: p.display_name,
                isHost: p.is_host,
                hasShuffled: p.has_shuffled,
                assignedColor: p.assigned_color,
                assignedNumber: p.assigned_number,
            })),
            isHost,
            myColor,
            myNumber,
            hasShuffled,
        });
    } catch (error) {
        console.error('Get room error:', error);
        return NextResponse.json({ error: 'Failed to fetch room' }, { status: 500 });
    }
}
