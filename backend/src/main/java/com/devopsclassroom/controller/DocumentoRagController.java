package com.devopsclassroom.controller;

import com.devopsclassroom.dto.DocumentoRagResponse;
import com.devopsclassroom.entity.TipoUsuario;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.UsuarioRepository;
import com.devopsclassroom.service.DocumentoRagService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rag/documents")
public class DocumentoRagController {

    private final DocumentoRagService documentoRagService;
    private final UsuarioRepository usuarioRepository;

    public DocumentoRagController(DocumentoRagService documentoRagService, UsuarioRepository usuarioRepository) {
        this.documentoRagService = documentoRagService;
        this.usuarioRepository = usuarioRepository;
    }

    @GetMapping
    public List<DocumentoRagResponse> listar(@RequestParam(value = "aulaId", required = false) Long aulaId,
                                             @RequestParam(value = "q", required = false) String consulta,
                                             Authentication authentication) {
        professor(authentication);
        return documentoRagService.listar(aulaId, consulta);
    }

    @GetMapping("/{id}")
    public DocumentoRagResponse buscar(@PathVariable @NotBlank String id, Authentication authentication) {
        professor(authentication);
        DocumentoRagResponse documento = documentoRagService.buscar(id);
        if (documento == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Documento RAG não encontrado.");
        return documento;
    }

    @PostMapping
    public DocumentoRagResponse criar(@RequestParam("file") MultipartFile file,
                                      @RequestParam(value = "aulaId", required = false) Long aulaId,
                                      Authentication authentication) {
        Usuario docente = professor(authentication);
        return documentoRagService.criar(file, aulaId, docente.getId());
    }

    @PutMapping("/{id}")
    public DocumentoRagResponse substituir(@PathVariable @NotBlank String id,
                                           @RequestParam("file") MultipartFile file,
                                           Authentication authentication) {
        Usuario docente = professor(authentication);
        return documentoRagService.substituir(id, file, docente.getId());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable @NotBlank String id, Authentication authentication) {
        professor(authentication);
        documentoRagService.excluir(id);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(DocumentoRagService.DocumentoRagNaoEncontradoException.class)
    public ResponseEntity<Map<String, String>> naoEncontrado(RuntimeException exception) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", exception.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> arquivoInvalido(IllegalArgumentException exception) {
        return ResponseEntity.badRequest().body(Map.of("message", exception.getMessage()));
    }

    private Usuario professor(Authentication authentication) {
        if (authentication == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Autenticação necessária.");
        }
        Usuario usuario = authentication.getPrincipal() instanceof Usuario autenticado
                ? autenticado
                : usuarioRepository.findByLogin(authentication.getName())
                    .or(() -> usuarioRepository.findByEmail(authentication.getName()))
                    .orElse(null);
        if (usuario == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário autenticado não encontrado.");
        }
        if (usuario.getTipo() != TipoUsuario.PROFESSOR && usuario.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Somente professores podem gerenciar documentos do RAG.");
        }
        return usuario;
    }
}
