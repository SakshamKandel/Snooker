// Snooker ball colors (excluding Red which is 1)
export const SNOOKER_BALLS = [
    { number: 2, color: 'Yellow', hex: '#FFD700', shadow: '#B8860B', glow: '#FFF44F' },
    { number: 3, color: 'Green', hex: '#228B22', shadow: '#145214', glow: '#32CD32' },
    { number: 4, color: 'Brown', hex: '#8B4513', shadow: '#5C2D0E', glow: '#CD853F' },
    { number: 5, color: 'Blue', hex: '#1E90FF', shadow: '#0A5EB8', glow: '#63B3ED' },
    { number: 6, color: 'Pink', hex: '#FF69B4', shadow: '#CC3388', glow: '#FFB6C1' },
    { number: 7, color: 'Black', hex: '#1a1a2e', shadow: '#000000', glow: '#4a4a6a' },
];

export function getAvailableColors(assignedNumbers) {
    return SNOOKER_BALLS.filter(ball => !assignedNumbers.includes(ball.number));
}

export function getRandomColor(assignedNumbers) {
    const available = getAvailableColors(assignedNumbers);
    if (available.length === 0) return null;
    return available[Math.floor(Math.random() * available.length)];
}

export function getBallByNumber(number) {
    return SNOOKER_BALLS.find(ball => ball.number === number);
}
