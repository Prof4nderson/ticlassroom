package com.devopsclassroom.controller;

import com.devopsclassroom.dto.CursoRequest;
import com.devopsclassroom.dto.MatriculaRequest;
import com.devopsclassroom.dto.UsuarioResponse;
import com.devopsclassroom.entity.Curso;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.entity.TipoUsuario;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.devopsclassroom.service.CursoService;
import com.devopsclassroom.service.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cursos")
public class CursoController {

    private final CursoService cursoService;
    private final UsuarioService usuarioService;

    public CursoController(CursoService cursoService, UsuarioService usuarioService) {
        this.cursoService = cursoService;
        this.usuarioService = usuarioService;
    }

    private Usuario exigirProfessor(Authentication auth) {
        Usuario professor = (Usuario) auth.getPrincipal();
        if (professor.getTipo() != TipoUsuario.PROFESSOR && professor.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Operação disponível somente ao professor");
        }
        return professor;
    }

    @PostMapping
    public ResponseEntity<Curso> criarCurso(@Valid @RequestBody CursoRequest request, Authentication auth) {
        Usuario professor = exigirProfessor(auth);
        Curso curso = cursoService.criarCurso(request, professor);
        return ResponseEntity.ok(curso);
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listarCursos() {
        return ResponseEntity.ok(cursoService.listarCursos().stream().map(this::mapCurso).toList());
    }

    private Map<String, Object> mapCurso(Curso curso) {
        Map<String, Object> resposta = new LinkedHashMap<>();
        resposta.put("id", curso.getId());
        resposta.put("nome", curso.getNome());
        resposta.put("descricao", curso.getDescricao());
        resposta.put("codigo", curso.getCodigo());
        resposta.put("professorId", curso.getProfessor() != null ? curso.getProfessor().getId() : null);
        resposta.put("professorNome", curso.getProfessor() != null ? curso.getProfessor().getNome() : null);
        resposta.put("instituicaoId", curso.getInstituicao() != null ? curso.getInstituicao().getId() : null);
        resposta.put("instituicao", curso.getInstituicao() != null ? curso.getInstituicao().getNome() : null);
        return resposta;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Curso> buscarCurso(@PathVariable Long id) {
        return ResponseEntity.ok(cursoService.buscarCurso(id));
    }

    @PostMapping("/matricular")
    public ResponseEntity<Void> matricular(@Valid @RequestBody MatriculaRequest request, Authentication auth) {
        Usuario atual = (Usuario) auth.getPrincipal();
        if (atual.getTipo() == TipoUsuario.ALUNO) request.setUsuarioId(atual.getId());
        else if (atual.getTipo() != TipoUsuario.PROFESSOR && atual.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Perfil sem permissão para solicitar matrícula");
        }
        cursoService.matricularAluno(request);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}/alunos")
    public ResponseEntity<List<UsuarioResponse>> listarAlunosDoCurso(@PathVariable Long id) {
        List<Usuario> alunos = cursoService.listarAlunosDoCurso(id);
        return ResponseEntity.ok(alunos.stream()
                .map(UsuarioResponse::fromEntity)
                .toList());
    }

    @GetMapping("/professor/{professorId}")
    public ResponseEntity<List<Curso>> listarCursosDoProfessor(@PathVariable Long professorId) {
        return ResponseEntity.ok(cursoService.listarCursosDoProfessor(professorId));
    }
}
