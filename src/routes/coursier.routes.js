const express = require('express');
const prisma = require('../config/prisma');
const { authMiddleware, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/coursier/demandes — client crée une demande de coursier
router.post('/demandes', authMiddleware, requireRole('CLIENT'), async (req, res) => {
  try {
    const {
      description, adresseRamassage, latitudeRamassage, longitudeRamassage,
      adresseLivraison, latitudeLivraison, longitudeLivraison,
      telephoneContact, nomContact,
    } = req.body;

    if (!description || !adresseRamassage || !adresseLivraison || !telephoneContact) {
      return res.status(400).json({ error: 'Tous les champs obligatoires doivent être remplis.' });
    }

    const demande = await prisma.demandeCoursier.create({
      data: {
        clientId: req.user.id,
        description,
        adresseRamassage,
        latitudeRamassage,
        longitudeRamassage,
        adresseLivraison,
        latitudeLivraison,
        longitudeLivraison,
        telephoneContact,
        nomContact,
      },
    });

    // Notifier les livreurs en temps réel
    req.app.get('io').emit('nouvelle_demande_coursier', demande);

    res.status(201).json(demande);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la création de la demande.' });
  }
});

// GET /api/coursier/mes-demandes — client voit ses demandes
router.get('/mes-demandes', authMiddleware, requireRole('CLIENT'), async (req, res) => {
  try {
    const demandes = await prisma.demandeCoursier.findMany({
      where: { clientId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json(demandes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors du chargement.' });
  }
});

// GET /api/coursier/disponibles — livreur voit les demandes disponibles
router.get('/disponibles', authMiddleware, requireRole('LIVREUR'), async (req, res) => {
  try {
    const demandes = await prisma.demandeCoursier.findMany({
      where: { statut: 'EN_ATTENTE' },
      orderBy: { createdAt: 'desc' },
    });
    res.json(demandes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors du chargement.' });
  }
});

// POST /api/coursier/demandes/:id/accepter — livreur accepte une demande
router.post('/demandes/:id/accepter', authMiddleware, requireRole('LIVREUR'), async (req, res) => {
  try {
    const demande = await prisma.demandeCoursier.update({
      where: { id: req.params.id },
      data: {
        livreurId: req.user.id,
        statut: 'ACCEPTEE',
      },
    });

    // Notifier le client
    req.app.get('io').to(`coursier:${demande.id}`).emit('demande_acceptee', demande);

    res.json(demande);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de l\'acceptation.' });
  }
});

// PATCH /api/coursier/demandes/:id/statut — mettre à jour le statut
router.patch('/demandes/:id/statut', authMiddleware, requireRole('LIVREUR'), async (req, res) => {
  try {
    const { statut } = req.body;
    const demande = await prisma.demandeCoursier.update({
      where: { id: req.params.id },
      data: { statut },
    });
    res.json(demande);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la mise à jour.' });
  }
});

module.exports = router;