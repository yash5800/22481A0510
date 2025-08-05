// server.js
const express = require('express');
const shortenerRoutes = require('./routes/shortener');
const logger = require('./middlewares/logger');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(logger); // Logs every request

app.use('/shorturls', shortenerRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
