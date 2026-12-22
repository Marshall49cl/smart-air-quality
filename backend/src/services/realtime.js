import { Server } from 'socket.io';
import { utilisateurDepuisJeton } from './auth.js';

// Socket.IO garde une ligne ouverte avec le site pour lui pousser les nouveautés en direct.
let io = null;

export function demarrerTempsReel(serveurHttp, origines) {
  io = new Server(serveurHttp, { cors: { origin: origines } });

  // Même contrôle que pour l'API : pas de jeton valide, pas de connexion
  io.use(async (socket, next) => {
    try {
      const user = await utilisateurDepuisJeton(socket.handshake.auth?.token);
      if (!user) return next(new Error('INVALID_TOKEN'));
      socket.data.user = user;
      next();
    } catch (e) {
      next(e);
    }
  });

  // Chaque utilisateur entre seulement dans les « salons » de ses zones
  io.on('connection', (socket) => {
    const { user } = socket.data;
    socket.join(`user:${user.id}`);
    if (user.role === 'ADMIN') socket.join('admin');
    else for (const zone of user.zones) socket.join(`zone:${zone}`);
  });
  return io;
}

export function diffuser(zoneId, evenement, donnees) {
  io?.to([`zone:${zoneId}`, 'admin']).emit(evenement, donnees);
}

// Droits modifiés : on coupe ses connexions, le site se reconnecte avec les nouveaux droits
export function deconnecterUtilisateur(userId) {
  io?.in(`user:${userId}`).disconnectSockets(true);
}
