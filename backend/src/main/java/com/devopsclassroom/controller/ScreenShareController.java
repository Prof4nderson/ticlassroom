package com.devopsclassroom.controller;

import com.devopsclassroom.dto.ScreenShareSignalRequest;
import com.devopsclassroom.entity.Aula;
import com.devopsclassroom.entity.TipoUsuario;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.AulaRepository;
import com.devopsclassroom.repository.UsuarioRepository;
import com.devopsclassroom.service.PresencaService;
import jakarta.annotation.PreDestroy;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;

import java.security.Principal;
import java.time.Instant;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Controller
public class ScreenShareController {

    private static final Set<String> TIPOS = Set.of(
            "START", "STOP", "LIST", "VIEWER_JOIN", "VIEWER_LEAVE", "OFFER", "ANSWER", "ICE",
            "CONTROL_REQUEST", "CONTROL_GRANT", "CONTROL_DENY", "CONTROL_CANCEL", "CONTROL_REVOKE"
    );
    private static final long REQUEST_LEASE_SECONDS = 60;
    private static final long ACTIVE_LEASE_SECONDS = 300;

    private final SimpMessagingTemplate messaging;
    private final UsuarioRepository usuarioRepository;
    private final AulaRepository aulaRepository;
    private final PresencaService presencaService;
    private final ConcurrentMap<Long, Map<Long, String>> compartilhamentosAtivos = new ConcurrentHashMap<>();
    private final Object controlLock = new Object();
    private final Map<ControlKey, ControlSession> controlSessions = new HashMap<>();
    private final ScheduledExecutorService expirationScheduler = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread thread = new Thread(r, "screenshare-control-expiration");
        thread.setDaemon(true);
        return thread;
    });

    public ScreenShareController(SimpMessagingTemplate messaging, UsuarioRepository usuarioRepository,
                                 AulaRepository aulaRepository, PresencaService presencaService) {
        this.messaging = messaging;
        this.usuarioRepository = usuarioRepository;
        this.aulaRepository = aulaRepository;
        this.presencaService = presencaService;
        expirationScheduler.scheduleWithFixedDelay(this::expireControlSessions, 1, 1, TimeUnit.SECONDS);
    }

    @PreDestroy
    public void shutdownExpirationScheduler() {
        expirationScheduler.shutdownNow();
    }

    public void alunoSaiuDaAula(Long aulaId, Usuario aluno) {
        if (aluno == null || aluno.getTipo() != TipoUsuario.ALUNO || aulaId == null) return;
        String nome;
        synchronized (controlLock) {
            Map<Long, String> ativos = compartilhamentosAtivos.get(aulaId);
            nome = ativos == null ? null : ativos.remove(aluno.getId());
            revokeForLifecycle(new ControlKey(aulaId, aluno.getId()), aluno.getId(), aluno.getNome());
        }
        if (nome != null) {
            messaging.convertAndSend("/topic/screenshare/" + aulaId, Map.of(
                    "type", "STOP", "aulaId", aulaId, "userId", aluno.getId(), "userName", nome
            ));
        }
    }

    @MessageMapping("/screenshare/{aulaId}/signal")
    @Transactional(readOnly = true)
    public void sinalizar(@DestinationVariable Long aulaId, ScreenShareSignalRequest request, Principal principal) {
        Usuario emissor = principal == null ? null
                : usuarioRepository.findByLogin(principal.getName()).orElse(null);
        Aula aula = aulaRepository.findById(aulaId).orElse(null);
        if (emissor == null || aula == null || request == null || request.getType() == null) return;

        String tipo = request.getType().toUpperCase(Locale.ROOT);
        if (!TIPOS.contains(tipo)) return;
        boolean professor = ehProfessor(emissor);

        if (tipo.startsWith("CONTROL_")) {
            processControlSignal(tipo, aulaId, aula, emissor, request);
            return;
        }

        if ("LIST".equals(tipo)) {
            if (!professorResponsavel(emissor, aula)) return;
            Map<String, Object> lista = new HashMap<>();
            compartilhamentosAtivos.getOrDefault(aulaId, Map.of()).forEach((id, nome) ->
                    lista.put(String.valueOf(id), nome));
            messaging.convertAndSendToUser(emissor.getLogin(), "/queue/screenshare", Map.of(
                    "type", "ACTIVE_LIST", "aulaId", aulaId, "users", lista
            ));
            return;
        }

        if ("START".equals(tipo) || "STOP".equals(tipo)) {
            if (professor || !presencaService.verificarPresenca(emissor.getId(), aulaId)) return;
            synchronized (controlLock) {
                if ("START".equals(tipo)) {
                    compartilhamentosAtivos.computeIfAbsent(aulaId, ignored -> new ConcurrentHashMap<>())
                            .put(emissor.getId(), emissor.getNome());
                } else {
                    Map<Long, String> ativos = compartilhamentosAtivos.get(aulaId);
                    if (ativos != null) ativos.remove(emissor.getId());
                    revokeForLifecycle(new ControlKey(aulaId, emissor.getId()), emissor.getId(), emissor.getNome());
                }
            }
            messaging.convertAndSend("/topic/screenshare/" + aulaId, Map.of(
                    "type", tipo,
                    "aulaId", aulaId,
                    "userId", emissor.getId(),
                    "userName", emissor.getNome()
            ));
            return;
        }

        Long destinoId = request.getTargetUserId();
        if (destinoId == null || destinoId.equals(emissor.getId())) return;
        Usuario destino = usuarioRepository.findById(destinoId).orElse(null);
        if (destino == null) return;

        if ("VIEWER_JOIN".equals(tipo) || "VIEWER_LEAVE".equals(tipo)) {
            if (!professorResponsavel(emissor, aula) || destino.getTipo() != TipoUsuario.ALUNO
                    || !presencaService.verificarPresenca(destino.getId(), aulaId)) return;
            if ("VIEWER_JOIN".equals(tipo)
                    && !compartilhamentosAtivos.getOrDefault(aulaId, Map.of()).containsKey(destino.getId())) return;
            if ("VIEWER_LEAVE".equals(tipo)) {
                synchronized (controlLock) {
                    revokeForViewerLeave(new ControlKey(aulaId, destino.getId()), emissor);
                }
            }
        } else if ("OFFER".equals(tipo)) {
            if (professor || !presencaService.verificarPresenca(emissor.getId(), aulaId)
                    || !professorResponsavel(destino, aula)
                    || !compartilhamentosAtivos.getOrDefault(aulaId, Map.of()).containsKey(emissor.getId())) return;
        } else if ("ANSWER".equals(tipo)) {
            if (!professorResponsavel(emissor, aula) || destino.getTipo() != TipoUsuario.ALUNO
                    || !presencaService.verificarPresenca(destino.getId(), aulaId)) return;
        } else if ("ICE".equals(tipo)) {
            boolean papeisValidos = (emissor.getTipo() == TipoUsuario.ALUNO && professorResponsavel(destino, aula))
                    || (professorResponsavel(emissor, aula) && destino.getTipo() == TipoUsuario.ALUNO);
            if (!papeisValidos) return;
        }

        Map<String, Object> evento = new HashMap<>();
        evento.put("type", tipo);
        evento.put("aulaId", aulaId);
        evento.put("fromUserId", emissor.getId());
        evento.put("fromUserName", emissor.getNome());
        evento.put("payload", request.getPayload() == null ? Map.of() : request.getPayload());
        messaging.convertAndSendToUser(destino.getLogin(), "/queue/screenshare", evento);
    }

    private void processControlSignal(String tipo, Long aulaId, Aula aula, Usuario emissor,
                                     ScreenShareSignalRequest request) {
        Long targetId = request.getTargetUserId();
        Map<String, Object> payload = request.getPayload();
        String suppliedSessionId = payload == null ? null : stringValue(payload.get("sessionId"));

        if ("CONTROL_REQUEST".equals(tipo)) {
            Usuario aluno = targetId == null ? null : usuarioRepository.findById(targetId).orElse(null);
            if (!professorAutorizadoControle(emissor, aula) || aluno == null
                    || aluno.getTipo() != TipoUsuario.ALUNO || aluno.getId().equals(emissor.getId())
                    || !alunoPresenteECompartilhando(aulaId, aluno.getId())) {
                sendControlError(emissor.getLogin(), aulaId, null);
                return;
            }
            ControlKey key = new ControlKey(aulaId, aluno.getId());
            synchronized (controlLock) {
                ControlSession existing = controlSessions.get(key);
                if (existing != null) {
                    sendControlError(emissor.getLogin(), aulaId, existing.sessionId);
                    return;
                }
                if (!alunoPresenteECompartilhando(aulaId, aluno.getId())) {
                    sendControlError(emissor.getLogin(), aulaId, null);
                    return;
                }
                long expiresAt = System.currentTimeMillis() + TimeUnit.SECONDS.toMillis(REQUEST_LEASE_SECONDS);
                ControlSession session = new ControlSession(aulaId, aluno.getId(), aluno.getLogin(), aluno.getNome(),
                        emissor.getId(), emissor.getLogin(), emissor.getNome(), UUID.randomUUID().toString(),
                        ControlState.PENDING, expiresAt);
                controlSessions.put(key, session);
                sendControlEvent(aluno.getLogin(), "CONTROL_REQUEST", aulaId, session.sessionId,
                        emissor.getId(), emissor.getNome(), Map.of(
                                "expiresAt", Instant.ofEpochMilli(expiresAt).toString(),
                                "leaseSeconds", REQUEST_LEASE_SECONDS));
                sendControlEvent(emissor.getLogin(), "CONTROL_REQUEST_SENT", aulaId, session.sessionId,
                        aluno.getId(), aluno.getNome(), Map.of());
            }
            return;
        }

        ControlSession session = findSession(aulaId, suppliedSessionId);
        if (session == null || suppliedSessionId == null || !session.sessionId.equals(suppliedSessionId)) {
            sendControlError(emissor.getLogin(), aulaId, suppliedSessionId);
            return;
        }
        ControlKey key = new ControlKey(aulaId, session.studentId);
        synchronized (controlLock) {
            if (controlSessions.get(key) != session) {
                sendControlError(emissor.getLogin(), aulaId, suppliedSessionId);
                return;
            }
            if (!isMessageTargetPaired(emissor, targetId, session)
                    || !alunoPresenteECompartilhando(aulaId, session.studentId)
                    || !responsavelControleIdValido(emissor, aula, session)) {
                removeSession(key, session);
                sendSessionEventToBoth(session, "CONTROL_ERROR", emissor.getId(), emissor.getNome(), Map.of());
                return;
            }

            if ("CONTROL_GRANT".equals(tipo)) {
                if (emissor.getId().equals(session.studentId) && emissor.getTipo() == TipoUsuario.ALUNO
                        && session.state == ControlState.PENDING && System.currentTimeMillis() < session.expiresAt) {
                    session.state = ControlState.ACTIVE;
                    session.expiresAt = System.currentTimeMillis() + TimeUnit.SECONDS.toMillis(ACTIVE_LEASE_SECONDS);
                    sendSessionEventToBoth(session, "CONTROL_ACTIVE", session.studentId, session.studentName,
                            Map.of("expiresAt", Instant.ofEpochMilli(session.expiresAt).toString(),
                                    "leaseSeconds", ACTIVE_LEASE_SECONDS));
                } else {
                    sendControlError(emissor.getLogin(), aulaId, session.sessionId);
                }
                return;
            }

            if ("CONTROL_DENY".equals(tipo)) {
                if (emissor.getId().equals(session.studentId) && emissor.getTipo() == TipoUsuario.ALUNO
                        && session.state == ControlState.PENDING && System.currentTimeMillis() < session.expiresAt) {
                    removeSession(key, session);
                    sendSessionEventToBoth(session, "CONTROL_DENIED", session.studentId, session.studentName, Map.of());
                } else {
                    sendControlError(emissor.getLogin(), aulaId, session.sessionId);
                }
                return;
            }

            if ("CONTROL_CANCEL".equals(tipo)) {
                if (isSessionTeacher(emissor, session) && session.state == ControlState.PENDING
                        && System.currentTimeMillis() < session.expiresAt) {
                    removeSession(key, session);
                    sendSessionEventToBoth(session, "CONTROL_REQUEST_CANCELED", session.teacherId,
                            session.teacherName, Map.of());
                } else {
                    sendControlError(emissor.getLogin(), aulaId, session.sessionId);
                }
                return;
            }

            if ("CONTROL_REVOKE".equals(tipo)) {
                boolean studentSide = emissor.getId().equals(session.studentId)
                        && emissor.getTipo() == TipoUsuario.ALUNO;
                if (studentSide && session.state == ControlState.PENDING
                        && System.currentTimeMillis() < session.expiresAt) {
                    removeSession(key, session);
                    sendSessionEventToBoth(session, "CONTROL_DENIED", session.studentId, session.studentName, Map.of());
                } else if ((studentSide || isSessionTeacher(emissor, session)) && session.state == ControlState.ACTIVE
                        && System.currentTimeMillis() < session.expiresAt) {
                    removeSession(key, session);
                    sendSessionEventToBoth(session, "CONTROL_REVOKED", emissor.getId(), emissor.getNome(), Map.of());
                } else {
                    sendControlError(emissor.getLogin(), aulaId, session.sessionId);
                }
            }
        }
    }

    private ControlSession findSession(Long aulaId, String sessionId) {
        if (sessionId == null) return null;
        synchronized (controlLock) {
            return controlSessions.values().stream()
                    .filter(session -> session.aulaId.equals(aulaId) && session.sessionId.equals(sessionId))
                    .findFirst().orElse(null);
        }
    }

    private boolean isMessageTargetPaired(Usuario emissor, Long targetId, ControlSession session) {
        if (targetId == null) return false;
        if (emissor.getId().equals(session.studentId)) return targetId.equals(session.teacherId);
        if (emissor.getId().equals(session.teacherId)) return targetId.equals(session.studentId);
        return false;
    }

    private boolean alunoPresenteECompartilhando(Long aulaId, Long alunoId) {
        return presencaService.verificarPresenca(alunoId, aulaId)
                && compartilhamentosAtivos.getOrDefault(aulaId, Map.of()).containsKey(alunoId);
    }

    private boolean responsavelControleIdValido(Usuario emissor, Aula aula, ControlSession session) {
        if (emissor.getId().equals(session.studentId)) return emissor.getTipo() == TipoUsuario.ALUNO;
        return isSessionTeacher(emissor, session) && professorAutorizadoControle(emissor, aula);
    }

    private boolean isSessionTeacher(Usuario emissor, ControlSession session) {
        return ehProfessor(emissor) && emissor.getId().equals(session.teacherId);
    }

    private void sendSessionEventToBoth(ControlSession session, String type, Long fromUserId,
                                        String fromUserName, Map<String, Object> payload) {
        sendControlEvent(session.studentLogin, type, session.aulaId, session.sessionId,
                fromUserId, fromUserName, payload);
        sendControlEvent(session.teacherLogin, type, session.aulaId, session.sessionId,
                fromUserId, fromUserName, payload);
    }

    private void sendControlEvent(String login, String type, Long aulaId, String sessionId,
                                  Long fromUserId, String fromUserName, Map<String, Object> payload) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", type);
        event.put("aulaId", aulaId);
        if (sessionId != null) event.put("sessionId", sessionId);
        if (fromUserId != null) event.put("fromUserId", fromUserId);
        if (fromUserName != null) event.put("fromUserName", fromUserName);
        event.put("payload", payload == null ? Map.of() : payload);
        messaging.convertAndSendToUser(login, "/queue/screenshare", event);
    }

    private void sendControlError(String login, Long aulaId, String sessionId) {
        sendControlEvent(login, "CONTROL_ERROR", aulaId, sessionId, null, null, Map.of());
    }

    private void removeSession(ControlKey key, ControlSession session) {
        if (controlSessions.get(key) == session) controlSessions.remove(key);
    }

    private void revokeForLifecycle(ControlKey key, Long fromUserId, String fromUserName) {
        ControlSession session = controlSessions.remove(key);
        if (session != null) {
            sendSessionEventToBoth(session, "CONTROL_REVOKED", fromUserId, fromUserName, Map.of());
        }
    }

    private void revokeForViewerLeave(ControlKey key, Usuario professor) {
        ControlSession session = controlSessions.get(key);
        if (session != null && isSessionTeacher(professor, session)
                && professorAutorizadoControle(professor, aulaRepository.findById(key.aulaId).orElse(null))) {
            controlSessions.remove(key);
            sendSessionEventToBoth(session, "CONTROL_REVOKED", professor.getId(), professor.getNome(), Map.of());
        }
    }

    private void expireControlSessions() {
        long now = System.currentTimeMillis();
        synchronized (controlLock) {
            var iterator = controlSessions.entrySet().iterator();
            while (iterator.hasNext()) {
                ControlSession session = iterator.next().getValue();
                if (now >= session.expiresAt) {
                    iterator.remove();
                    if (session.state == ControlState.PENDING) {
                        sendSessionEventToBoth(session, "CONTROL_ERROR", null, null, Map.of());
                    } else {
                        sendSessionEventToBoth(session, "CONTROL_REVOKED", null, null,
                                Map.of("reason", "EXPIRED"));
                    }
                }
            }
        }
    }

    private String stringValue(Object value) {
        return value instanceof String ? (String) value : null;
    }

    private boolean ehProfessor(Usuario usuario) {
        return usuario.getTipo() == TipoUsuario.PROFESSOR || usuario.getTipo() == TipoUsuario.ADMIN;
    }

    private boolean professorAutorizadoControle(Usuario usuario, Aula aula) {
        if (usuario.getTipo() == TipoUsuario.ADMIN) return true;
        if (usuario.getTipo() != TipoUsuario.PROFESSOR || aula == null || aula.getCurso() == null
                || aula.getCurso().getProfessor() == null) return false;
        return usuario.getId().equals(aula.getCurso().getProfessor().getId());
    }

    private boolean professorResponsavel(Usuario usuario, Aula aula) {
        // Regra legada: qualquer professor autenticado pode assistir e sinalizar os fluxos antigos.
        return ehProfessor(usuario);
    }

    private enum ControlState { PENDING, ACTIVE }

    private record ControlKey(Long aulaId, Long studentId) { }

    private static final class ControlSession {
        private final Long aulaId;
        private final Long studentId;
        private final String studentLogin;
        private final String studentName;
        private final Long teacherId;
        private final String teacherLogin;
        private final String teacherName;
        private final String sessionId;
        private ControlState state;
        private long expiresAt;

        private ControlSession(Long aulaId, Long studentId, String studentLogin, String studentName,
                               Long teacherId, String teacherLogin, String teacherName, String sessionId,
                               ControlState state, long expiresAt) {
            this.aulaId = aulaId;
            this.studentId = studentId;
            this.studentLogin = studentLogin;
            this.studentName = studentName;
            this.teacherId = teacherId;
            this.teacherLogin = teacherLogin;
            this.teacherName = teacherName;
            this.sessionId = sessionId;
            this.state = state;
            this.expiresAt = expiresAt;
        }
    }
}
