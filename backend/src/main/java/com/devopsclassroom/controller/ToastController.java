package com.devopsclassroom.controller;

import com.devopsclassroom.entity.*;
import com.devopsclassroom.repository.AulaRepository;
import com.devopsclassroom.repository.MatriculaRepository;
import com.devopsclassroom.repository.UsuarioRepository;
import com.devopsclassroom.service.PresencaService;
import com.devopsclassroom.service.ToastNotificacaoService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/toasts")
public class ToastController {
    private final ToastNotificacaoService toasts;
    private final UsuarioRepository usuarios;
    private final AulaRepository aulas;
    private final MatriculaRepository matriculas;
    private final PresencaService presencas;

    public ToastController(ToastNotificacaoService toasts, UsuarioRepository usuarios, AulaRepository aulas,
                           MatriculaRepository matriculas, PresencaService presencas) {
        this.toasts = toasts;
        this.usuarios = usuarios;
        this.aulas = aulas;
        this.matriculas = matriculas;
        this.presencas = presencas;
    }

    private Usuario autenticado(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof Usuario user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Não autenticado");
        }
        return user;
    }

    private Usuario professor(Authentication auth) {
        Usuario user = autenticado(auth);
        if (user.getTipo() != TipoUsuario.PROFESSOR && user.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso permitido somente ao professor");
        }
        return user;
    }

    @GetMapping("/minhas")
    public List<Map<String, Object>> minhas(Authentication auth,
                                             @RequestParam(defaultValue = "false") boolean naoLidas) {
        Usuario user = autenticado(auth);
        return toasts.minhas(user.getId()).stream()
                .filter(item -> !naoLidas || !item.isLida())
                .map(toasts::mapear)
                .toList();
    }

    @GetMapping("/professor")
    public List<Map<String, Object>> historicoProfessor(Authentication auth,
                                                         @RequestParam(required = false) String search,
                                                         @RequestParam(defaultValue = "criadoEm") String sort,
                                                         @RequestParam(defaultValue = "desc") String direction) {
        professor(auth);
        String termo = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        Comparator<ToastNotificacao> comparator = switch (sort) {
            case "destinatarioNome" -> Comparator.comparing(item -> nome(item.getDestinatario()), String.CASE_INSENSITIVE_ORDER);
            case "remetenteNome" -> Comparator.comparing(item -> nome(item.getRemetente()), String.CASE_INSENSITIVE_ORDER);
            case "tipo" -> Comparator.comparing(ToastNotificacao::getTipo, String.CASE_INSENSITIVE_ORDER);
            case "lida" -> Comparator.comparing(ToastNotificacao::isLida);
            case "mensagem" -> Comparator.comparing(ToastNotificacao::getMensagem, String.CASE_INSENSITIVE_ORDER);
            default -> Comparator.comparing(ToastNotificacao::getCriadoEm);
        };
        if ("desc".equalsIgnoreCase(direction)) comparator = comparator.reversed();
        return toasts.todas().stream()
                .filter(item -> termo.isBlank() || (item.getMensagem() + " " + item.getTitulo() + " "
                        + nome(item.getDestinatario()) + " " + nome(item.getRemetente()) + " " + item.getTipo())
                        .toLowerCase(Locale.ROOT).contains(termo))
                .sorted(comparator)
                .map(toasts::mapear)
                .toList();
    }

    @PatchMapping("/{id}/lida")
    public Map<String, Object> marcarComoLida(@PathVariable Long id, Authentication auth) {
        Usuario user = autenticado(auth);
        ToastNotificacao item = toasts.todas().stream().filter(x -> x.getId().equals(id)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Toast não encontrado"));
        boolean docente = user.getTipo() == TipoUsuario.PROFESSOR || user.getTipo() == TipoUsuario.ADMIN;
        if (!docente && !item.getDestinatario().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Toast não pertence ao usuário");
        }
        return toasts.mapear(toasts.marcarComoLida(item.getId()));
    }

    @PostMapping("/aula/{aulaId}")
    public Map<String, Object> enviarNaAula(@PathVariable Long aulaId, @RequestBody Map<String, Object> body,
                                            Authentication auth) {
        Usuario remetente = autenticado(auth);
        Aula aula = aulas.findById(aulaId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aula não encontrada"));
        Long destinatarioId = parseId(body.get("destinatarioId"));
        if (destinatarioId == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o destinatário");
        Usuario destinatario = usuarios.findById(destinatarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Destinatário não encontrado"));
        if (destinatario.getTipo() != TipoUsuario.ALUNO) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O destinatário precisa ser aluno");
        }
        if (!presencas.verificarPresenca(destinatarioId, aulaId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O aluno não está presente nesta aula");
        }
        if (remetente.getTipo() == TipoUsuario.ALUNO) {
            if (remetente.getId().equals(destinatarioId)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escolha outro aluno");
            if (aula.getTurma() == null || !matriculas.existsByUsuarioIdAndTurmaIdAndStatus(remetente.getId(), aula.getTurma().getId(), StatusMatricula.ATIVA)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Você não está matriculado nesta turma");
            }
        } else if (remetente.getTipo() != TipoUsuario.PROFESSOR && remetente.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Perfil sem permissão para enviar toast");
        }
        String mensagem = String.valueOf(body.getOrDefault("mensagem", "")).trim();
        if (mensagem.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escreva a mensagem");
        String tipo = String.valueOf(body.getOrDefault("tipo", remetente.getTipo() == TipoUsuario.ALUNO ? "ALUNO" : "RECADO"));
        String titulo = String.valueOf(body.getOrDefault("titulo", "Mensagem rápida"));
        ToastNotificacao salvo = toasts.criarEEnviar(destinatario, remetente, tipo, titulo, mensagem, aulaId);
        return toasts.mapear(salvo);
    }

    private static Long parseId(Object value) {
        if (value == null) return null;
        try { return Long.valueOf(String.valueOf(value)); } catch (NumberFormatException e) { return null; }
    }

    private static String nome(Usuario usuario) {
        return usuario == null ? "Sistema" : (usuario.getNome() == null || usuario.getNome().isBlank() ? usuario.getLogin() : usuario.getNome());
    }
}
