const net = require('net');

const server = net.createServer((socket) => {
    socket.on('data', (chunk) => {
        console.log("Received:\n" + chunk.toString());

        const body = "Hello, World!";
        const response = 'HTTP/1.1 200 OK\r\n' + 'Content-Length:' + body.length + '\r\n' + '\r\n' + body;
        parseAndLog(chunk);

        socket.write(response);
        socket.end();
    });
});

server.listen(8080, () => {
    console.log("Server is listening on port 8080...");
    
})