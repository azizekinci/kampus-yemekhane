import { io } from 'socket.io-client';
import { SUNUCU_URL } from './api';

const socket = io(SUNUCU_URL, {
  autoConnect: true,
  withCredentials: true,
});

export default socket;
