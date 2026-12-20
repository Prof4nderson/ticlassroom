package com.devopsclassroom.controller;

import com.devopsclassroom.dto.MensagemRequest;
import com.devopsclassroom.entity.Mensagem;
import com.devopsclassroom.entity.TipoUsuario;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.service.MensagemService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import com.devopsclassroom.repository.UsuarioRepository;
import java.security.Principal;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/mensagens")
public class MensagemController {

    private final MensagemService mensagemService;
    private final SimpMessagingTemplate messagingTemplate;
    private final UsuarioRepository usuarioRepository; // 1. Declarar aqui

    // 2. Injetar no construtor
    public MensagemController(MensagemService mensagemService,
                              SimpMessagingTemplate messagingTemplate,
                              UsuarioRepository usuarioRepository) {
        this.mensagemService = mensagemService;
        this.messagingTemplate = messagingTemplate;
        this.usuarioRepository = usuarioRepository;
    }

    // ... seus métodos HTTP (enviarMensagem, listarMensagensDaAula) ...

    @MessageMapping("/chat/{aulaId}/send")
    public void receberMensagemWebSocket(@DestinationVariable Long aulaId,
                                         MensagemRequest request,
                                         Principal principal) {
        if (principal != null) {
            var usuarioOpt = usuarioRepository.findByLogin(principal.getName());

            if (usuarioOpt.isPresent()) {
                Long usuarioId = usuarioOpt.get().getId();

                String sala = request.getSala() == null ? "ALUNOS" : request.getSala().toUpperCase(Locale.ROOT);
                if ("PROFESSORES".equals(sala)
                        && usuarioOpt.get().getTipo() != TipoUsuario.PROFESSOR
                        && usuarioOpt.get().getTipo() != TipoUsuario.ADMIN) {
                    return;
                }
                request.setSala("PROFESSORES".equals(sala) ? "PROFESSORES" : "ALUNOS");

                Mensagem mensagemSalva = mensagemService.criarMensagem(request, usuarioId);
                String destino = "PROFESSORES".equals(request.getSala())
                        ? "/topic/chat/" + aulaId + "/professores"
                        : "/topic/chat/" + aulaId;
                messagingTemplate.convertAndSend(destino, mensagemService.montarResposta(mensagemSalva));

            }
        }
    }
}
