const express = require('express');
const prisma = require('../config/prisma');
const { authMiddleware, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/orders — un client passe une commande
router.post('/', authMiddleware, requireRole('CLIENT'), async (req, res) => {
  try {
    const { businessId, items, adresseLivraison, latitudeLivraison, longitudeLivraison } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'La commande doit contenir au moins un article.' });
    }

    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({ where: { id: { in: productIds } } });

    let total = 0;
    const orderItemsData = items.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) throw new Error(`Produit ${item.productId} introuvable.`);
      total += product.prix * item.quantite;
      return { productId: product.id, quantite: item.quantite, prixUnitaire: product.prix };
    });

    const order = await prisma.order.create({
      data: {
        clientId: req.user.id,
        businessId,
        total,
        adresseLivraison,
        latitudeLivraison,
        longitudeLivraison,
        items: { create: orderItemsData },
      },
      include: { items: true },
    });

    req.app.get('io').to(`business:${businessId}`).emit('nouvelle_commande', order);
    res.status(201).json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Erreur lors de la création de la commande.' });
  }
});

// GET /api/orders/me — historique commandes du client
router.get('/me', authMiddleware, requireRole('CLIENT'), async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { clientId: req.user.id },
    include: { items: { include: { product: true } }, delivery: true, business: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders);
});

// GET /api/orders/entreprise — l'entreprise voit ses commandes
// ⚠️ DOIT être avant /:id pour ne pas être capturée comme un paramètre
router.get('/entreprise', authMiddleware, requireRole('ENTREPRISE'), async (req, res) => {
  try {
    const business = await prisma.business.findUnique({ where: { userId: req.user.id } });
    if (!business) return res.status(404).json({ error: 'Profil entreprise non trouvé.' });

    const orders = await prisma.order.findMany({
      where: { businessId: business.id },
      include: {
        items: { include: { product: true } },
        delivery: true,
        client: { select: { nom: true, telephone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors du chargement des commandes.' });
  }
});

// PATCH /api/orders/:id/status — l'entreprise met à jour le statut
router.patch('/:id/status', authMiddleware, requireRole('ENTREPRISE'), async (req, res) => {
  try {
    const { status } = req.body;
    const order = await prisma.order.update({ where: { id: req.params.id }, data: { status } });
    req.app.get('io').to(`order:${order.id}`).emit('statut_maj', { orderId: order.id, status });
    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du statut.' });
  }
});

module.exports = router;