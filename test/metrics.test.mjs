import assert from 'node:assert/strict';
import test from 'node:test';

// metrics.ts reads the server list from the environment at import time.
process.env.TECHNITIUM_API_TEST_BASE_URL = 'http://127.0.0.1:5380/';
process.env.TECHNITIUM_API_TEST_TOKEN = 'test-token';

await import('../build/types/map.extension.js');
const { convert_points } = await import('../build/server/api/routes/metrics.js');
const { ApiStatus } = await import('../build/technitium-dns/server.js');

function point(status) {
    return {
        status,
        update_available: -1,
        nb_clients: 7,
        cached_entries: 11,
        nb_zones: 3,
        allowed_zones: 1,
        blocked_zones: 2,
        allow_list_zones: 4,
        block_list_zones: 5,
        hits: {
            no_error: 42, server_failure: 0, nx_domain: 0, refused: 0,
            authoritative: 0, recursive: 0, cached: 0, blocked: 0, dropped: 0,
        },
        protocols: { udp: 5, tcp: 0, tls: 0, https: 0, quic: 0 },
        records: new Map([['A', 6]]),
    };
}

function serverPoint(label, status) {
    return {
        server: { label, base_url: `http://${label}.example/` },
        point: point(status),
    };
}

function linesFor(text, label) {
    return text.split('\n').filter((line) => line.includes(`server="${label}"`));
}

test('a failed server exports only its url and status, no fake zero metrics', () => {
    const text = convert_points([
        serverPoint('okdns', ApiStatus.OK),
        serverPoint('downdns', ApiStatus.HTTP_ERROR),
    ]).format();

    assert.deepEqual(linesFor(text, 'downdns'), [
        'technitium_dns_server_urls{server="downdns", base_url="http://downdns.example/"} 1',
        `technitium_dns_status{server="downdns"} ${ApiStatus.HTTP_ERROR}`,
    ]);
    // The healthy server still exports its detailed metrics.
    assert.ok(linesFor(text, 'okdns').includes('technitium_dns_client_count{server="okdns"} 7'));
    assert.ok(linesFor(text, 'okdns').includes('technitium_dns_record_type_count{server="okdns", record_type="A"} 6'));
});

test('when every server fails, only url and status groups are exported', () => {
    const text = convert_points([
        serverPoint('downdns', ApiStatus.UNREACHABLE),
    ]).format();

    assert.deepEqual(linesFor(text, 'downdns'), [
        'technitium_dns_server_urls{server="downdns", base_url="http://downdns.example/"} 1',
        `technitium_dns_status{server="downdns"} ${ApiStatus.UNREACHABLE}`,
    ]);
    assert.ok(!text.includes('technitium_dns_client_count'));
});
