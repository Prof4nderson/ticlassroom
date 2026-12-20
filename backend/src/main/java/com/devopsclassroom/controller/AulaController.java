package com.devopsclassroom.controller;

import com.devopsclassroom.dto.AulaRequest;
import com.devopsclassroom.dto.UsuarioResponse;
import com.devopsclassroom.entity.Aula;
import com.devopsclassroom.entity.Mensagem;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.MensagemRepository;
import com.devopsclassroom.repository.MatriculaRepository;
import com.devopsclassroom.entity.StatusMatricula;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.devopsclassroom.service.AulaService;
import com.devopsclassroom.service.MensagemService;
import com.devopsclassroom.service.PresencaService;
import com.devopsclassroom.service.ToastNotificacaoService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/aulas")
public class AulaController {
    private final MensagemRepository mensagemRepository;
    private final AulaService aulaService;
    private final PresencaService presencaService;
    private final MatriculaRepository matriculaRepository;
    private final MensagemService mensagemService;
    private final ToastNotificacaoService toastService;

    public AulaController(AulaService aulaService, PresencaService presencaService, MensagemRepository mensagemRepository,
                          MatriculaRepository matriculaRepository, MensagemService mensagemService,
                          ToastNotificacaoService toastService) {
        this.aulaService = aulaService;
        this.presencaService = presencaService;
        this.mensagemRepository = mensagemRepository;
        this.matriculaRepository = matriculaRepository;
        this.mensagemService = mensagemService;
        this.toastService = toastService;
    }

    private void exigirProfessor(Authentication auth) {
        Usuario usuario = (Usuario) auth.getPrincipal();
        if (usuario.getTipo() != com.devopsclassroom.entity.TipoUsuario.PROFESSOR && usuario.getTipo() != com.devopsclassroom.entity.TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Gestão de aulas disponível somente ao professor");
        }
    }

    private void exigirAcesso(Aula aula, Authentication auth) {
        Usuario usuario = (Usuario) auth.getPrincipal();
        if (usuario.getTipo() == com.devopsclassroom.entity.TipoUsuario.PROFESSOR || usuario.getTipo() == com.devopsclassroom.entity.TipoUsuario.ADMIN) return;
        if (aula.getTurma() != null && !matriculaRepository.existsByUsuarioIdAndTurmaIdAndStatus(usuario.getId(), aula.getTurma().getId(), StatusMatricula.ATIVA)) {
            avisarMatriculaPendente(aula, usuario);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Aula disponível somente aos alunos da turma correspondente");
        }
        if (aula.getTurma() == null && !matriculaRepository.existsByUsuarioIdAndCursoIdAndStatus(usuario.getId(), aula.getCurso().getId(), StatusMatricula.ATIVA)) {
            avisarMatriculaPendente(aula, usuario);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Aula disponível somente após a confirmação da matrícula");
        }
    }

    private void avisarMatriculaPendente(Aula aula, Usuario aluno) {
        boolean pendente = matriculaRepository.findByUsuarioId(aluno.getId()).stream()
                .anyMatch(m -> m.getStatus() == StatusMatricula.PENDENTE
                        && m.getCurso() != null && aula.getCurso() != null
                        && m.getCurso().getId().equals(aula.getCurso().getId()));
        if (!pendente) return;
        Usuario professor = aula.getTurma() != null && aula.getTurma().getProfessor() != null
                ? aula.getTurma().getProfessor() : aula.getCurso().getProfessor();
        toastService.criarEEnviar(aluno, professor, "MATRICULA", "Confirmação necessária",
                "Acesse somente após o professor confirmar sua matrícula nesta turma.", aula.getId());
        if (professor != null) {
            toastService.criarEEnviar(professor, aluno, "MATRICULA", "Aluno aguardando confirmação",
                    aluno.getNome() + " tentou acessar a aula e ainda aguarda confirmação de matrícula.", aula.getId());
        }
    }
    @PostMapping
    public ResponseEntity<Aula> criarAula(@Valid @RequestBody AulaRequest request, Authentication auth) {
        exigirProfessor(auth);
        Aula aula = aulaService.criarAula(request);
        return ResponseEntity.ok(aula);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Aula> atualizarAula(@PathVariable Long id, @RequestBody AulaRequest request, Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(aulaService.atualizarAula(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluirAula(@PathVariable Long id, Authentication auth) {
        exigirProfessor(auth);
        aulaService.excluirAula(id);
        return ResponseEntity.noContent().build();
    }

    /** Agenda do planner: professor vê tudo; aluno vê apenas as turmas em que está matriculado. */
    @GetMapping("/agenda")
    public ResponseEntity<List<Aula>> agenda(@RequestParam String inicio, @RequestParam String fim, Authentication auth) {
        java.time.LocalDateTime de = java.time.LocalDateTime.parse(inicio.length() == 10 ? inicio + "T00:00:00" : inicio);
        java.time.LocalDateTime ate = java.time.LocalDateTime.parse(fim.length() == 10 ? fim + "T23:59:59" : fim);
        List<Aula> aulas = aulaService.listarAgenda(de, ate);

        Usuario usuario = (Usuario) auth.getPrincipal();
        if (usuario.getTipo() == com.devopsclassroom.entity.TipoUsuario.ALUNO) {
            aulas = aulas.stream()
                    .filter(a -> a.getTurma() != null
                            ? matriculaRepository.existsByUsuarioIdAndTurmaIdAndStatus(usuario.getId(), a.getTurma().getId(), StatusMatricula.ATIVA)
                            : matriculaRepository.existsByUsuarioIdAndCursoIdAndStatus(usuario.getId(), a.getCurso().getId(), StatusMatricula.ATIVA))
                    .toList();
        }
        return ResponseEntity.ok(aulas);
    }

    @PostMapping("/replicar-semana")
    public ResponseEntity<List<Aula>> replicarSemana(@RequestBody Map<String, String> body, Authentication auth) {
        exigirProfessor(auth);
        String origem = body.get("origemInicio");
        String destino = body.get("destinoInicio");
        if (origem == null || destino == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe origemInicio e destinoInicio");
        }
        return ResponseEntity.ok(aulaService.replicarSemana(java.time.LocalDate.parse(origem), java.time.LocalDate.parse(destino)));
    }

    @GetMapping("/curso/{cursoId}")
    public ResponseEntity<List<Aula>> listarAulasDoCurso(@PathVariable Long cursoId) {
        return ResponseEntity.ok(aulaService.listarAulasPorCurso(cursoId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Aula> buscarAula(@PathVariable Long id, Authentication auth) {
        Aula aula = aulaService.buscarAula(id);
        exigirAcesso(aula, auth);
        return ResponseEntity.ok(aula);
    }

    @PostMapping("/{id}/iniciar")
    public ResponseEntity<Aula> iniciarAula(@PathVariable Long id, Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(aulaService.iniciarAula(id));
    }

    @PostMapping("/{id}/finalizar")
    public ResponseEntity<Aula> finalizarAula(@PathVariable Long id, Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(aulaService.finalizarAula(id));
    }

    @GetMapping("/todas")
    public ResponseEntity<List<Aula>> listarTodas(Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(aulaService.listarTodas());
    }

    @GetMapping("/turma/{turmaId}")
    public ResponseEntity<List<Aula>> listarAulasDaTurma(@PathVariable Long turmaId) {
        return ResponseEntity.ok(aulaService.listarAulasPorTurma(turmaId));
    }

    @GetMapping("/em-andamento")
    public ResponseEntity<List<Aula>> listarAulasEmAndamento(Authentication auth) {
        Usuario usuario = (Usuario) auth.getPrincipal();
        List<Aula> lista = aulaService.listarAulasEmAndamento();
        if (usuario.getTipo() == com.devopsclassroom.entity.TipoUsuario.ALUNO) {
            lista = lista.stream()
                    .filter(a -> a.getTurma() != null
                            ? matriculaRepository.existsByUsuarioIdAndTurmaIdAndStatus(usuario.getId(), a.getTurma().getId(), StatusMatricula.ATIVA)
                            : matriculaRepository.existsByUsuarioIdAndCursoIdAndStatus(usuario.getId(), a.getCurso().getId(), StatusMatricula.ATIVA))
                    .toList();
        }
        return ResponseEntity.ok(lista);
    }

    // Presença
    @PostMapping("/{aulaId}/presenca")
    public ResponseEntity<Void> registrarPresenca(@PathVariable Long aulaId, Authentication auth) {
        Aula aula = aulaService.buscarAula(aulaId);
        exigirAcesso(aula, auth);
        Usuario usuario = (Usuario) auth.getPrincipal();
        boolean jáPresente = presencaService.verificarPresenca(usuario.getId(), aulaId);
        presencaService.registrarPresenca(usuario.getId(), aulaId);
        if (!jáPresente && usuario.getTipo() == com.devopsclassroom.entity.TipoUsuario.ALUNO) {
            Usuario professor = aula.getTurma() != null && aula.getTurma().getProfessor() != null
                    ? aula.getTurma().getProfessor() : aula.getCurso().getProfessor();
            if (professor != null) {
                toastService.criarEEnviar(professor, usuario, "PRESENCA", "Aluno entrou na sala",
                        usuario.getNome() + " entrou na aula " + aula.getTitulo() + ".", aulaId);
            }
        }
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{aulaId}/presentes")
    public ResponseEntity<List<UsuarioResponse>> listarPresentes(@PathVariable Long aulaId) {
        List<Usuario> presentes = presencaService.listarPresentes(aulaId);
        return ResponseEntity.ok(presentes.stream()
                .map(UsuarioResponse::fromEntity)
                .toList());
    }
    @GetMapping("/{aulaId}/mensagens")
    public ResponseEntity<List<com.devopsclassroom.dto.MensagemResponse>> listarMensagensDaAula(@PathVariable Long aulaId,
                                                                                                  @RequestParam(defaultValue = "ALUNOS") String sala,
                                                                                                  Authentication auth) {
        Aula aula = aulaService.buscarAula(aulaId);
        exigirAcesso(aula, auth);
        Usuario usuario = (Usuario) auth.getPrincipal();
        if ("PROFESSORES".equalsIgnoreCase(sala) && usuario.getTipo() != com.devopsclassroom.entity.TipoUsuario.PROFESSOR
                && usuario.getTipo() != com.devopsclassroom.entity.TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Sala exclusiva para professores");
        }
        return ResponseEntity.ok(mensagemService.listarRespostasDaAula(aulaId, sala));
    }
    @GetMapping("/{aulaId}/presenca-verificar")
    public ResponseEntity<Boolean> verificarPresenca(@PathVariable Long aulaId, Authentication auth) {
        Usuario usuario = (Usuario) auth.getPrincipal();
        boolean presente = presencaService.verificarPresenca(usuario.getId(), aulaId);
        return ResponseEntity.ok(presente);
    }
}
