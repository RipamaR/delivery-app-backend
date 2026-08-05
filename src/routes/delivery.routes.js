const express = require('express');
const prisma = require('../config/prisma');
const { authMiddleware, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/deliveries/commandes-pretes
router.get('/commandes-pretes', authMiddleware, requireRole('LIVREUR'), async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { status: 'PRETE', delivery: null },
    include: { business: true },
  });
  res.json(orders);
});

// Ajoute cette route dans delivery.routes.js
// AVANT la route /:orderId/accepter

// GET /api/deliveries/mes-livraisons — livraisons en cours du livreur connecté
router.get('/mes-livraisons', authMiddleware, requireRole('LIVREUR'), async (req, res) => {
  try {
    const livreurProfil = await prisma.livreurProfil.findUnique({ where: { userId: req.user.id } });
    if (!livreurProfil) return res.status(404).json({ error: 'Profil livreur introuvable.' });

    const deliveries = await prisma.delivery.findMany({
      where: {
        livreurId: livreurProfil.id,
        deliveredAt: null, // pas encore livrées
      },
      include: {
        order: {
          include: { business: true },
        },
      },
    });

    // Retourner les commandes associées
    const orders = deliveries.map(d => d.order);
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors du chargement des livraisons.' });
  }
});
// POST /api/deliveries/:orderId/accepter
router.post('/:orderId/accepter', authMiddleware, requireRole('LIVREUR'), async (req, res) => {
  try {
    const livreurProfil = await prisma.livreurProfil.findUnique({ where: { userId: req.user.id } });
    if (!livreurProfil) return res.status(400).json({ error: 'Profil livreur introuvable.' });

    const delivery = await prisma.delivery.create({
      data: { orderId: req.params.orderId, livreurId: livreurProfil.id, assignedAt: new Date() },
    });

    await prisma.order.update({ where: { id: req.params.orderId }, data: { status: 'ASSIGNEE' } });
    req.app.get('io').to(`order:${req.params.orderId}`).emit('livreur_assigne', delivery);
    res.status(201).json(delivery);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur lors de l'acceptation." });
  }
});

// PATCH /api/deliveries/:orderId/position
router.patch('/:orderId/position', authMiddleware, requireRole('LIVREUR'), async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    const delivery = await prisma.delivery.update({
      where: { orderId: req.params.orderId },
      data: { latitudeLivreur: latitude, longitudeLivreur: longitude },
    });
    req.app.get('io').to(`order:${req.params.orderId}`).emit('position_livreur', {
      orderId: req.params.orderId,
      latitude,
      longitude,
    });
    res.json(delivery);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la mise à jour de la position.' });
  }
});

// PATCH /api/deliveries/:orderId/livree
router.patch('/:orderId/livree', authMiddleware, requireRole('LIVREUR'), async (req, res) => {
  try {
    await prisma.delivery.update({
      where: { orderId: req.params.orderId },
      data: { deliveredAt: new Date() },
    });
    const order = await prisma.order.update({
      where: { id: req.params.orderId },
      data: { status: 'LIVREE' },
    });
    req.app.get('io').to(`order:${req.params.orderId}`).emit('statut_maj', {
      orderId: order.id,
      status: 'LIVREE',
    });
    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la finalisation.' });
  }
});

module.exports = router;