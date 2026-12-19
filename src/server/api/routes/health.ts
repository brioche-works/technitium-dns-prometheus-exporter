import app from '../../core.js';

app.get('/ready', async (_req, res) => {
    res.type('text/plain');
    res.send('ok');
});
