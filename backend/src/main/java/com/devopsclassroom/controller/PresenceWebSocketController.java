package com.devopsclassroom.controller;

import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.UsuarioRepository;
import com.devopsclassroom.repository.AulaRepository;
import com.devopsclassroom.service.PresencaService;
import com.devopsclassroom.service.ToastNotificacaoService;
import com.devopsclassroom.entity.Aula;
import com.devopsclassroom.entity.TipoUsuario;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Controller
public class PresenceWebSocketController {
    private final SimpMessagingTemplate messaging;
    private final UsuarioRepository usuarios;
    private final AulaRepository aulas;
    private final PresencaService presencas;
    private final ToastNotificacaoService toasts;
    private final ScreenShareController screenShareController;
    private final Map<Long, Set<Long>> online = new ConcurrentHashMap<>();

    public PresenceWebSocketController(SimpMessagingTemplate messaging, UsuarioRepository usuarios, AulaRepository aulas,
                                       PresencaService presencas, ToastNotificacaoService toasts,
                                       ScreenShareController screenShareController) {
        this.messaging = messaging;
        this.usuarios = usuarios;
        this.aulas = aulas;
        this.presencas = presencas;
        this.toasts = toasts;
        this.screenShareController = screenShareController;
    }

    @MessageMapping("/presence/{aulaId}/join")
    public void entrar(@DestinationVariable Long aulaId, Principal principal) {
        Usuario usuario = usuario(principal);
        if (usuario == null) return;
        online.computeIfAbsent(aulaId, ignored -> ConcurrentHashMap.newKeySet()).add(usuario.getId());
        if (usuario.getTipo() == TipoUsuario.ALUNO && !presencas.verificarPresenca(usuario.getId(), aulaId)) {
            Aula aula = aulas.findById(aulaId).orElse(null);
            if (aula != null) {
                Usuario professor = aula.getTurma() != null && aula.getTurma().getProfessor() != null
                        ? aula.getTurma().getProfessor() : aula.getCurso().getProfessor();
                if (professor != null) {
                    toasts.criarEEnviar(professor, usuario, "PRESENCA", "Aluno entrou na sala",
                            usuario.getNome() + " entrou em " + aula.getTitulo() + " e aguarda confirmação de presença.", aulaId);
                }
            }
        }
        publicar(aulaId);
    }

    @MessageMapping("/presence/{aulaId}/leave")
    public void sair(@DestinationVariable Long aulaId, Principal principal) {
        Usuario usuario = usuario(principal);
        if (usuario == null) return;
        screenShareController.alunoSaiuDaAula(aulaId, usuario);
        Set<Long> presentes = online.get(aulaId);
        if (presentes != null) {
            presentes.remove(usuario.getId());
            if (presentes.isEmpty()) online.remove(aulaId);
        }
        publicar(aulaId);
    }

    private void publicar(Long aulaId) {
        Set<Long> ids = online.getOrDefault(aulaId, Set.of());
        Map<Long, String> nomes = new ConcurrentHashMap<>();
        usuarios.findAllById(ids).forEach(u -> nomes.put(u.getId(), u.getNome() == null ? u.getLogin() : u.getNome()));
        messaging.convertAndSend("/topic/presence/" + aulaId, Map.of(
                "tipo", "PRESENCE_UPDATE",
                "presentes", nomes,
                "totalPresentes", nomes.size()
        ));
    }

    private Usuario usuario(Principal principal) {
        if (principal == null) return null;
        return usuarios.findByLogin(principal.getName()).orElse(null);
    }
}
