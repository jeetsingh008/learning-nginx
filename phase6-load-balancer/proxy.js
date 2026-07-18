const net = require('net');

const UPSTREAMS = [
    { host: '127.0.0.1', port: 9090 },
    { host: '127.0.0.1', port: 9091 },
    { host: '127.0.0.1', port: 9092 },
]

let nextIndex = 0;

function pickUpstream() {
    const upstream = UPSTREAMS[nextIndex];
    nextIndex = (nextIndex + 1) % UPSTREAMS.length;
    return upstream;
}

const proxy = net.createServer((clientSocket) => {
    let clientBuffered = '';
    let busy = false;

    const forwardNextRequest = () => {
        if (busy) return;

        const headerEnd = clientBuffered.indexOf('\r\n\r\n');
        if (headerEnd === -1) return;

        const requestData = clientBuffered.slice(0, headerEnd + 4);
        clientBuffered = clientBuffered.slice(headerEnd + 4);
        busy = true;

        const target = pickUpstream();

        const upstreamSocket = net.connect(target.port, target.host, () => {
            upstreamSocket.write(requestData);
        });

        upstreamSocket.on('data', (backendChunk) => {
            clientSocket.write(backendChunk);
        });

        upstreamSocket.on('close', () => {
            busy = false;
            forwardNextRequest();
        });

        upstreamSocket.on('error', (err) => {
            console.log(`Upstream ${target.host}:${target.port} error:`, err.message);
            clientSocket.write('HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n');
            clientSocket.end();
        });
    }

    clientSocket.on('data', (chunk) => {
        clientBuffered += chunk.toString();
        forwardNextRequest();
    });

    clientSocket.on('error', (err) => {
        console.error('Client Socket Error: ', err);
    });
});

proxy.listen(8080, () => console.log('Load balancer listening on port 8080...'));