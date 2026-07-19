const express = require('express');
const prisma = require('../config/prisma');
const { authMiddleware, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/business — créer/modifier le profil commerce
router.post('/', authMiddleware, requireRole('ENTREPRISE'), async (req, res) => {
  try {
    const { nomCommerce, description, adresse, latitude, longitude, logoUrl } = req.body;
    const business = await prisma.business.upsert({
      where: { userId: req.user.id },
      update: { nomCommerce, description, adresse, latitude, longitude, logoUrl },
      create: { userId: req.user.id, nomCommerce, description, adresse, latitude, longitude, logoUrl },
    });
    res.status(201).json(business);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la création du profil entreprise.' });
  }
});

// GET /api/business — liste publique des entreprises + articles
router.get('/', async (req, res) => {
  const businesses = await prisma.business.findMany({
    where: { isActive: true },
    include: { products: { where: { isAvailable: true } } },
  });
  res.json(businesses);
});

// GET /api/business/me — profil de l'entreprise connectée
router.get('/me', authMiddleware, requireRole('ENTREPRISE'), async (req, res) => {
  const business = await prisma.business.findUnique({
    where: { userId: req.user.id },
    include: { products: true, orders: true },
  });
  if (!business) return res.status(404).json({ error: 'Profil entreprise non trouvé.' });
  res.json(business);
});

// POST /api/business/products — publier un article
router.post('/products', authMiddleware, requireRole('ENTREPRISE'), async (req, res) => {
  try {
    const business = await prisma.business.findUnique({ where: { userId: req.user.id } });
    if (!business) return res.status(400).json({ error: 'Complétez d\'abord votre profil entreprise.' });

    const { nom, description, prix, imageUrl, stock } = req.body;
    const product = await prisma.product.create({
      data: { businessId: business.id, nom, description, prix, imageUrl, stock: stock ?? 0 },
    });
    res.status(201).json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la publication de l\'article.' });
  }
});

// PUT /api/business/products/:id — modifier un article
router.put('/products/:id', authMiddleware, requireRole('ENTREPRISE'), async (req, res) => {
  try {
    const business = await prisma.business.findUnique({ where: { userId: req.user.id } });
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product || product.businessId !== business.id) {
      return res.status(404).json({ error: 'Article non trouvé ou non autorisé.' });
    }
    const updated = await prisma.product.update({ where: { id: req.params.id }, data: req.body });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la modification.' });
  }
});

// DELETE /api/business/products/:id
router.delete('/products/:id', authMiddleware, requireRole('ENTREPRISE'), async (req, res) => {
  try {
    const business = await prisma.business.findUnique({ where: { userId: req.user.id } });
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product || product.businessId !== business.id) {
      return res.status(404).json({ error: 'Article non trouvé ou non autorisé.' });
    }
    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ message: 'Article supprimé.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la suppression.' });
  }
});

module.exports = router;