const express = require('express');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// POST /api/upload — upload une image en base64 vers ImgBB
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { image } = req.body; // base64 string
    if (!image) return res.status(400).json({ error: 'Image manquante.' });

    // Retire le préfixe data:image/jpeg;base64, si présent
    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');

    const formData = new URLSearchParams();
    formData.append('key', process.env.IMGBB_API_KEY);
    formData.append('image', base64Data);

    const response = await fetch('https://api.imgbb.com/1/upload', {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();

    if (!data.success) {
      return res.status(500).json({ error: 'Erreur upload ImgBB.' });
    }

    res.json({ url: data.data.url });
  } catch (err) {
    console.error('Erreur upload:', err);
    res.status(500).json({ error: 'Erreur lors de l\'upload de l\'image.' });
  }
});

module.exports = router;