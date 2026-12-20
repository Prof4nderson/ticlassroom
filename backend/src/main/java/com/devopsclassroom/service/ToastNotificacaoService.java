package com.devopsclassroom.service;

import com.devopsclassroom.entity.ToastNotificacao;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.ToastNotificacaoRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ToastNotificacaoService {
    private final ToastNotificacaoRepository repository;
    private final SimpMessagingTemplate messaging;

    public ToastNotificacaoService(ToastNotificacaoRepository repository, SimpMessagingTemplate messaging) {
        this.repository = repository;
        this.messaging = messaging;
    }

    @Transactional
    public ToastNotificacao criarEEnviar(Usuario destinatario, Usuario remetente, String tipo,
                                         String titulo, String mensagem, Long aulaId) {
        if (destinatario == null || mensagem == null || mensagem.isBlank()) return null;
        ToastNotificacao item = new ToastNotificacao();
        item.setDestinatario(destinatario);
        item.setRemetente(remetente);
        item.setTipo(tipo == null || tipo.isBlank() ? "INFO" : tipo.toUpperCase());
        item.setTitulo(titulo == null || titulo.isBlank() ? "Notificação" : titulo);
        item.setMensagem(mensagem.trim().substring(0, Math.min(mensagem.trim().length(), 1000)));
        item.setAulaId(aulaId);
        ToastNotificacao salvo = repository.save(item);
        messaging.convertAndSendToUser(destinatario.getLogin(), "/queue/toasts", mapear(salvo));
        return salvo;
    }

    @Transactional(readOnly = true)
    public List<ToastNotificacao> minhas(Long usuarioId) {
        return repository.findByDestinatarioIdOrderByCriadoEmDesc(usuarioId);
    }

    @Transactional(readOnly = true)
    public List<ToastNotificacao> todas() {
        return repository.findAllByOrderByCriadoEmDesc();
    }

    @Transactional
    public ToastNotificacao marcarComoLida(Long id) {
        ToastNotificacao item = repository.findById(id).orElseThrow(() -> new IllegalArgumentException("Toast não encontrado"));
        item.setLida(true);
        return repository.save(item);
    }

    public Map<String, Object> mapear(ToastNotificacao item) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", item.getId());
        out.put("tipo", item.getTipo());
        out.put("titulo", item.getTitulo());
        out.put("mensagem", item.getMensagem());
        out.put("aulaId", item.getAulaId());
        out.put("lida", item.isLida());
        out.put("destinatarioId", item.getDestinatario() != null ? item.getDestinatario().getId() : null);
        out.put("destinatarioNome", item.getDestinatario() != null ? nome(item.getDestinatario()) : null);
        out.put("remetenteId", item.getRemetente() != null ? item.getRemetente().getId() : null);
        out.put("remetenteNome", item.getRemetente() != null ? nome(item.getRemetente()) : null);
        out.put("criadoEm", item.getCriadoEm() != null ? item.getCriadoEm().toString() : null);
        return out;
    }

    private String nome(Usuario usuario) {
        return usuario.getNome() != null && !usuario.getNome().isBlank() ? usuario.getNome() : usuario.getLogin();
    }
}
