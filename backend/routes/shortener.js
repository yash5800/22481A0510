// routes/shortener.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const generateShortCode = require('../utils/generateShortCode');
const { Log } = require('../middlewares/logger');

const router = express.Router();
const DB_PATH = path.join(__dirname, '../data/db.json');

// Load/save DB
const loadDB = () => JSON.parse(fs.readFileSync(DB_PATH));
const saveDB = (data) => fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));

// POST /shorturls -> Create shortened URL
router.post('/', async (req, res) => {
  const { url, validity = 30, shortcode } = req.body;

  if (!url || typeof url !== 'string') {
    await Log("backend", "error", "handler", "Invalid or missing URL during creation");
    return res.status(400).json({ error: 'Invalid or missing URL.' });
  }

  const db = loadDB();
  let finalCode = shortcode || generateShortCode();

  if (shortcode && db.urls[shortcode]) {
    await Log("backend", "warn", "handler", `Shortcode conflict: ${shortcode}`);
    return res.status(400).json({ error: 'Shortcode already in use.' });
  }

  while (!shortcode && db.urls[finalCode]) {
    finalCode = generateShortCode();
  }

  const expiry = new Date(Date.now() + validity * 60000).toISOString();

  db.urls[finalCode] = {
    url,
    createdAt: new Date().toISOString(),
    expiry,
    clicks: 0
  };

  saveDB(db);

  await Log("backend", "info", "handler", `Short URL created: ${finalCode} -> ${url}`);

  res.status(201).json({
    shortLink: `http://localhost:3000/shorturls/${finalCode}`,
    expiry
  });
});

// GET /shorturls/:code -> Get stats
router.get('/:code', async (req, res) => {
  const { code } = req.params;
  const db = loadDB();

  const entry = db.urls[code];
  if (!entry) {
    await Log("backend", "warn", "handler", `Shortcode not found in stats: ${code}`);
    return res.status(404).json({ error: 'Shortcode not found.' });
  }

  const clickStats = db.clicks[code] || [];

  await Log("backend", "info", "handler", `Stats fetched for: ${code}`);

  res.json({
    totalClicks: entry.clicks,
    originalURL: entry.url,
    createdAt: entry.createdAt,
    expiry: entry.expiry,
    clickStats
  });
});

// GET /:code -> Redirect
router.get('/:code', async (req, res) => {
  const { code } = req.params;
  const db = loadDB();

  const entry = db.urls[code];
  if (!entry) {
    await Log("backend", "warn", "handler", `Redirect failed: ${code} not found`);
    return res.status(404).json({ error: 'Shortcode not found.' });
  }

  if (new Date(entry.expiry) < new Date()) {
    await Log("backend", "warn", "handler", `Redirect failed: ${code} expired`);
    return res.status(410).json({ error: 'Shortened URL has expired.' });
  }

  entry.clicks += 1;
  db.clicks[code] = db.clicks[code] || [];
  db.clicks[code].push({
    timestamp: new Date().toISOString(),
    referer: req.get('Referer') || 'direct',
    geo: req.ip
  });

  saveDB(db);

  await Log("backend", "info", "handler", `Redirected: ${code} to ${entry.url}`);

  res.redirect(entry.url);
});

module.exports = router;
