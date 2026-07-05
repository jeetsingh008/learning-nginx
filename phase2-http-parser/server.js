const net = require('net');
const { parseRequest } = require('./parser');

const server = net.createServer((socket) => {
    let buffered = '';

    socket.on('data', (chunk) => {
        buffered += chunk.toString();

        if(!buffered.includes('\r\n\r\n')){
            return;
        }

        const request = parseRequest(buffered);
        console.log(request);

        const body = 'Parsed OK!';
        const response = 'HTTP/1.1 200 Ok\r\n' + 'Content-Length:' + body.length + '\r\n' + '\r\n' + body;

        socket.write(response);
        socket.end();
    })
})


server.listen(8080, () => {
    console.log("Server is listening on port 8080...");
})