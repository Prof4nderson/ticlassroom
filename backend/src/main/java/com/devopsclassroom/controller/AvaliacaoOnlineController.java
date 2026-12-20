package com.devopsclassroom.controller;

import com.devopsclassroom.dto.ConfirmarNotaAvaliacaoRequest;
import com.devopsclassroom.dto.ConfirmarRespostaAvaliacaoRequest;
import com.devopsclassroom.dto.CriarAvaliacaoOnlineRequest;
import com.devopsclassroom.entity.TipoUsuario;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.service.AvaliacaoOnlineService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/avaliacoes-online")
public class AvaliacaoOnlineController {
    private final AvaliacaoOnlineService service;

    public AvaliacaoOnlineController(AvaliacaoOnlineService service) {
        this.service = service;
    }

    @PostMapping
    public Map<String, Object> criar(@Valid @RequestBody CriarAvaliacaoOnlineRequest request, Authentication authentication) {
        return service.criar(request, docente(authentication));
    }

    @PutMapping("/{id}")
    public Map<String, Object> atualizar(@PathVariable Long id, @Valid @RequestBody CriarAvaliacaoOnlineRequest request,
                                          Authentication authentication) {
        return service.atualizar(id, request, docente(authentication));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id, Authentication authentication) {
        service.excluir(id, docente(authentication));
    }

    @GetMapping("/aula/{aulaId}")
    public List<Map<String, Object>> listar(@PathVariable Long aulaId, Authentication authentication) {
        return service.listarDaAula(aulaId, autenticado(authentication));
    }

    @PostMapping("/{id}/iniciar")
    public Map<String, Object> iniciar(@PathVariable Long id, Authentication authentication) {
        return service.iniciar(id, docente(authentication));
    }

    @PostMapping("/{id}/enviar-email")
    public Map<String, Object> enviarPorEmail(@PathVariable Long id, Authentication authentication) {
        return service.enviarPorEmail(id, docente(authentication));
    }

    @GetMapping("/{id}/dashboard")
    public Map<String, Object> dashboard(@PathVariable Long id, Authentication authentication) {
        return service.dashboard(id, docente(authentication));
    }

    @PostMapping("/{id}/tentativa")
    public Map<String, Object> iniciarTentativa(@PathVariable Long id, Authentication authentication) {
        return service.iniciarTentativa(id, autenticado(authentication));
    }

    @PostMapping("/tentativas/{tentativaId}/questoes/{questaoId}/confirmar")
    public Map<String, Object> confirmarResposta(@PathVariable Long tentativaId, @PathVariable String questaoId,
                                                  @Valid @RequestBody ConfirmarRespostaAvaliacaoRequest request,
                                                  Authentication authentication) {
        return service.confirmarResposta(tentativaId, questaoId, request.resposta(), autenticado(authentication));
    }

    @PostMapping("/tentativas/{tentativaId}/questoes/{questaoId}/dica")
    public Map<String, Object> dica(@PathVariable Long tentativaId, @PathVariable String questaoId,
                                    Authentication authentication) {
        return service.dica(tentativaId, questaoId, autenticado(authentication));
    }

    @PostMapping("/tentativas/{tentativaId}/entregar")
    public Map<String, Object> entregar(@PathVariable Long tentativaId, Authentication authentication) {
        return service.entregar(tentativaId, autenticado(authentication));
    }

    @PostMapping("/tentativas/{tentativaId}/confirmar-nota")
    public Map<String, Object> confirmarNota(@PathVariable Long tentativaId,
                                              @Valid @RequestBody ConfirmarNotaAvaliacaoRequest request,
                                              Authentication authentication) {
        return service.confirmarNota(tentativaId, request.senha(), autenticado(authentication));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> dadoInvalido(IllegalArgumentException exception) {
        return Map.of("message", exception.getMessage() == null ? "Dados inválidos." : exception.getMessage());
    }

    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public Map<String, String> estadoInvalido(IllegalStateException exception) {
        return Map.of("message", exception.getMessage() == null ? "A operação não pode ser concluída neste estado." : exception.getMessage());
    }

    private Usuario docente(Authentication authentication) {
        Usuario usuario = autenticado(authentication);
        if (usuario.getTipo() != TipoUsuario.PROFESSOR && usuario.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Somente o professor pode gerenciar avaliações.");
        }
        return usuario;
    }

    private Usuario autenticado(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Usuario usuario)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Não autenticado.");
        }
        return usuario;
    }
}
