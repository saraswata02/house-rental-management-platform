const isGoogleMapsUrl = (value) => {
    if (typeof value !== 'string' || !value.trim()) return false;

    try {
        const url = new URL(value.trim());
        if (url.protocol !== 'https:') return false;

        const hostname = url.hostname.toLowerCase();
        if (hostname === 'maps.app.goo.gl') return true;
        if (hostname === 'goo.gl') return url.pathname.startsWith('/maps');

        const isGoogleDomain = /(^|\.)google\.(com|[a-z]{2}\.[a-z]{2})$/i.test(hostname);
        return isGoogleDomain && /\/maps(?:\/|$)/i.test(url.pathname);
    } catch {
        return false;
    }
};

const extractGoogleMapsCoordinates = (value) => {
    if (!isGoogleMapsUrl(value)) return null;

    const url = new URL(value.trim());
    const candidates = [
        url.pathname,
        url.searchParams.get('q'),
        url.searchParams.get('query'),
        url.searchParams.get('ll'),
        url.searchParams.get('center'),
        url.searchParams.get('destination'),
    ].filter(Boolean);

    const coordinatePatterns = [
        /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
        /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
        /(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/,
    ];

    for (const candidate of candidates) {
        for (const pattern of coordinatePatterns) {
            const match = candidate.match(pattern);
            if (!match) continue;

            const lat = Number(match[1]);
            const lng = Number(match[2]);
            if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                return { lat, lng };
            }
        }
    }

    return null;
};

module.exports = { isGoogleMapsUrl, extractGoogleMapsCoordinates };
