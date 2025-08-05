const express = require('express');
const fs = require('fs');
const path = require('path');
const generateShortCode = require('../utils/generateShortCode');

const router = express.Router();
const DB_PATH = path.join(__dirname, '../data/db.json');

// Helper to load & save DB
const loadDB = () => JSON.parse(fs.readFileSync(DB_PATH));
const saveDB = (data) => fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));

// POST /shorturls -> Create shortened URL
router.post('/', (req, res) => {
  const { url, validity = 30, shortcode } = req.body;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Invalid or missing URL.' });
  }

  const db = loadDB();
  let finalCode = shortcode || generateShortCode();

  // If custom code is provided, check uniqueness
  if (shortcode) {
    if (db.urls[shortcode]) {
      return res.status(400).json({ error: 'Shortcode already in use.' });
    }
  } else {
    while (db.urls[finalCode]) {
      finalCode = generateShortCode();
    }
  }

  const expiry = new Date(Date.now() + validity * 60000).toISOString();

  db.urls[finalCode] = {
    url,
    createdAt: new Date().toISOString(),
    expiry,
    clicks: 0
  };

  saveDB(db);

  res.status(201).json({
    shortLink: `http://localhost:3000/shorturls/${finalCode}`,
    expiry
  });
});

// GET /shorturls/:code -> Retrieve stats
router.get('/:code', (req, res) => {
  const { code } = req.params;
  const db = loadDB();

  const entry = db.urls[code];
  if (!entry) {
    return res.status(404).json({ error: 'Shortcode not found.' });
  }

  const clickStats = db.clicks[code] || [];

  res.json({
    totalClicks: entry.clicks,
    originalURL: entry.url,
    createdAt: entry.createdAt,
    expiry: entry.expiry,
    clickStats
  });
});

// GET /:code -> Redirect with logging
router.get('/:code', (req, res) => {
  const { code } = req.params;
  const db = loadDB();

  const entry = db.urls[code];
  if (!entry) {
    return res.status(404).json({ error: 'Shortcode not found.' });
  }

  const now = new Date();
  if (new Date(entry.expiry) < now) {
    return res.status(410).json({ error: 'Shortened URL has expired.' });
  }

  // Log click
  entry.clicks += 1;
  db.clicks[code] = db.clicks[code] || [];
  db.clicks[code].push({
    timestamp: now.toISOString(),
    referer: req.get('Referer') || 'direct',
    geo: req.ip
  });

  saveDB(db);
  res.redirect(entry.url);
});

module.exports = router;
