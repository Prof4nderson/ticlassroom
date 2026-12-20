import React, { useEffect } from 'react';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const ToastListener: React.FC = () => {
  const { user, token } = useAuth();

  useEffect(() => {
    if (!user || !token) return;
    let active = true;
    const client = Stomp.over(new SockJS(`${window.location.protocol === 'https:' ? 'https' : 'http'}://${window.location.host}/ws?token=${encodeURIComponent(token)}`));
    client.debug = () => {};

    const exibir = (item: any) => {
      if (!active || !item?.mensagem) return;
      const remetente = item.remetenteNome ? `De ${item.remetenteNome}` : '';
      const assunto = item.titulo && item.titulo !== 'Mensagem de colega' ? `${item.titulo}: ` : '';
      const texto = `${remetente}${remetente ? ' — ' : ''}${assunto}${item.mensagem}`;
      const options = { duration: 9000, className: 'ux-toast ux-toast-attention' };
      if (item.tipo === 'MATRICULA') toast.error(texto, options);
      else if (item.tipo === 'PRESENCA') toast.success(texto, options);
      else toast(texto, { ...options, icon: '!' });
      if (item.id) api.patch(`/api/toasts/${item.id}/lida`).catch(() => undefined);
    };

    client.connect({ Authorization: `Bearer ${token}` }, () => {
      if (!active) return;
      client.subscribe('/user/queue/toasts', (message) => {
        if (message.body) exibir(JSON.parse(message.body));
      });
      api.get('/api/toasts/minhas', { params: { naoLidas: true } }).then(({ data }) => {
        (Array.isArray(data) ? data.slice(0, 3).reverse() : []).forEach(exibir);
      }).catch(() => undefined);
    }, () => undefined);

    return () => {
      active = false;
      try { client.disconnect(() => undefined); } catch { /* conexão já encerrada */ }
    };
  }, [user?.id, token]);

  return null;
};

export default ToastListener;
