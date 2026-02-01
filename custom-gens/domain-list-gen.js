// @ts-check

export function stringGenerator() {
    // generate cutom domain-like strings
    const length = Math.floor(Math.random() * 10) + 5;
    const chars = 'abcdefghijklmnopqrstuvwxyz';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    let randomTLDs = ['.com', '.net', '.org', '.io', '.tech', '.dev', '.ai', '.co', '.us', '.uk'];
    result += randomTLDs[Math.floor(Math.random() * randomTLDs.length)];

    return result;
}