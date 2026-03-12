import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(request, context) {
    try {
        const { code } = await context.params;

        // We expect the token either in headers (button click) or in body (sendBeacon)
        let playerToken;
        const contentType = request.headers.get('content-type') || '';

        if (contentType.includes('application/json')) {
            const body = await request.json();
            playerToken = body.playerToken || request.headers.get('x-player-token');
        } else if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded')) {
            const formData = await request.formData();
            playerToken = formData.get('playerToken');
        } else {
            // Fallback for direct header calls
            playerToken = request.headers.get('x-player-token');
        }

        if (!playerToken) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Attempt to delete the player
        const result = await db.query(
            `DELETE FROM room_players 
       WHERE room_id = (SELECT id FROM rooms WHERE code = $1) 
       AND token = $2 
       RETURNING id, display_name`,
            [code, playerToken]
        );

        if (result.rowCount === 0) {
            // Player already gone or invalid token
            return NextResponse.json({ success: true, message: 'Already left' });
        }

        return NextResponse.json({ success: true, message: 'Left room successfully' });

    } catch (error) {
        console.error('Leave room error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
