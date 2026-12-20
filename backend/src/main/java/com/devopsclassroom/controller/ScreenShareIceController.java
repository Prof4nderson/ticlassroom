package com.devopsclassroom.controller;

import com.devopsclassroom.entity.Aula;
import com.devopsclassroom.entity.StatusMatricula;
import com.devopsclassroom.entity.TipoUsuario;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.AulaRepository;
import com.devopsclassroom.repository.MatriculaRepository;
import com.devopsclassroom.repository.UsuarioRepository;
import com.devopsclassroom.service.PresencaService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/aulas")
public class ScreenShareIceController {

    private final AulaRepository aulaRepository;
    private final UsuarioRepository usuarioRepository;
    private final MatriculaRepository matriculaRepository;
    private final PresencaService presencaService;

    @Value("${screenshare.stun-urls:stun:stun.l.google.com:19302}")
    private String stunUrls;

    @Value("${screenshare.turn-urls:}")
    private String turnUrls;

    @Value("${screenshare.turn-shared-secret:}")
    private String turnSharedSecret;

    @Value("${screenshare.turn-credential-ttl-seconds:3600}")
    private long credentialTtlSeconds;

    public ScreenShareIceController(AulaRepository aulaRepository,
                                    UsuarioRepository usuarioRepository,
                                    MatriculaRepository matriculaRepository,
                                    PresencaService presencaService) {
        this.aulaRepository = aulaRepository;
        this.usuarioRepository = usuarioRepository;
        this.matriculaRepository = matriculaRepository;
        this.presencaService = presencaService;
    }

    @GetMapping("/{aulaId}/screenshare/ice-servers")
    @Transactional(readOnly = true)
    public Map<String, Object> servidores(@PathVariable Long aulaId, Authentication authentication) {
        Usuario solicitante = resolverUsuario(authentication);
        Aula aula = aulaRepository.findById(aulaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aula não encontrada."));
        if (solicitante == null || !podeAcessar(solicitante, aula)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Você não tem acesso ao compartilhamento desta aula.");
        }

        List<Map<String, Object>> iceServers = new ArrayList<>();
        for (String url : dividir(stunUrls)) {
            iceServers.add(Map.of("urls", url));
        }

        boolean turnConfigurado = turnUrls != null && !turnUrls.isBlank()
                && turnSharedSecret != null && !turnSharedSecret.isBlank();
        if (turnConfigurado) {
            long expiracao = Instant.now().getEpochSecond() + Math.max(300, Math.min(credentialTtlSeconds, 86_400));
            String username = expiracao + ":aula-" + aulaId + "-usuario-" + solicitante.getId();
            String credential = gerarCredencial(username, turnSharedSecret);
            Map<String, Object> turn = new LinkedHashMap<>();
            turn.put("urls", dividir(turnUrls));
            turn.put("username", username);
            turn.put("credential", credential);
            turn.put("credentialType", "password");
            iceServers.add(turn);
        }

        return Map.of("iceServers", iceServers, "relayConfigured", turnConfigurado);
    }

    private Usuario resolverUsuario(Authentication authentication) {
        if (authentication == null) return null;
        if (authentication.getPrincipal() instanceof Usuario usuario) return usuario;
        String nome = authentication.getName();
        return usuarioRepository.findByLogin(nome)
                .or(() -> usuarioRepository.findByEmail(nome))
                .orElse(null);
    }

    private boolean podeAcessar(Usuario usuario, Aula aula) {
        // A API de aulas já permite a qualquer professor autenticado acessar uma aula;
        // a sinalização WebSocket continua validando o papel para cada ação.
        if (usuario.getTipo() == TipoUsuario.ADMIN || usuario.getTipo() == TipoUsuario.PROFESSOR) return true;
        if (usuario.getTipo() != TipoUsuario.ALUNO) return false;
        if (presencaService.verificarPresenca(usuario.getId(), aula.getId())) return true;
        if (aula.getTurma() != null) {
            return matriculaRepository.existsByUsuarioIdAndTurmaIdAndStatus(
                    usuario.getId(), aula.getTurma().getId(), StatusMatricula.ATIVA);
        }
        return aula.getCurso() != null && matriculaRepository.existsByUsuarioIdAndCursoIdAndStatus(
                usuario.getId(), aula.getCurso().getId(), StatusMatricula.ATIVA);
    }

    private List<String> dividir(String valores) {
        if (valores == null || valores.isBlank()) return List.of();
        return java.util.Arrays.stream(valores.split(","))
                .map(String::trim)
                .filter(valor -> !valor.isBlank())
                .toList();
    }

    private String gerarCredencial(String username, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA1"));
            return Base64.getEncoder().encodeToString(mac.doFinal(username.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível gerar credenciais TURN temporárias.", e);
        }
    }
}
