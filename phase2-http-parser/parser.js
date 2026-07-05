const parseRequest = (raw) => {

    const headerEndIndex = raw.indexOf('\r\n\r\n');
    const headerSection = raw.slice(0, headerEndIndex);
    const body = raw.slice(headerEndIndex + 4);  // Skip the '\r\n\r\n'

    const lines = headerSection.split('\r\n');

    const [method, path, httpVersion] = lines[0].split(' ');
    const headers = {};

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i];

        const colonIndex = line.indexOf(":");
        if(colonIndex === -1) continue;

        const key = line.slice(0, colonIndex).trim().toLowerCase();
        const value = line.slice(colonIndex + 1).trim();

        headers[key] = value;
    }
    return {method, path, httpVersion, headers, body}
 }


 module.exports = {parseRequest};