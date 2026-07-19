function setupSocket(io) {
  io.on('connection', (socket) => {
    console.log(`Connexion socket : ${socket.id}`);

    // Le client rejoint la room de sa commande pour écouter le GPS du livreur
    socket.on('rejoindre_commande', (orderId) => {
      socket.join(`order:${orderId}`);
    });

    // L'entreprise rejoint sa room pour recevoir les nouvelles commandes
    socket.on('rejoindre_business', (businessId) => {
      socket.join(`business:${businessId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Déconnexion socket : ${socket.id}`);
    });
  });
}

module.exports = setupSocket;