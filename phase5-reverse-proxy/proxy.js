const net = require('net');

const UPSTREAM_HOST = '127.0.0.1';
const UPSTREAM_PORT = 9090;

const proxy = net.createServer((clientSocket) => {
    let clientBuffered = '';
    let upstreamCount = 0;
    let busy = false;

    const forwardNextRequest = () => {
        if (busy) return;

        const headerEnd = clientBuffered.indexOf('\r\n\r\n');
        if (headerEnd === -1) return;

        const requestData = clientBuffered.slice(0, headerEnd + 4);
        clientBuffered = clientBuffered.slice(headerEnd + 4);

        const requestLine = requestData.split('\r\n')[0];
        upstreamCount++;
        busy = true;


        const upstreamSocket = net.connect(UPSTREAM_PORT, UPSTREAM_HOST, () => {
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
            console.error('Upstream error:', err.message);
            clientSocket.write('HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n');
            clientSocket.end();
        });
    };

    clientSocket.on('data', (chunk) => {
        clientBuffered += chunk.toString();
        forwardNextRequest();
    });

    clientSocket.on('error', (err) => {
        console.error('Client socket error:', err.message);
    });
});

proxy.listen(8080, () => console.log('Proxy listening on port 8080...'));
