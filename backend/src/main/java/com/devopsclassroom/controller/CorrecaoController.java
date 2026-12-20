package com.devopsclassroom.controller;

import com.devopsclassroom.entity.Aula;
import com.devopsclassroom.entity.CorrecaoAluno;
import com.devopsclassroom.entity.StatusMatricula;
import com.devopsclassroom.entity.TipoUsuario;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.MatriculaRepository;
import com.devopsclassroom.repository.CorrecaoAlunoRepository;
import com.devopsclassroom.repository.UsuarioRepository;
import com.devopsclassroom.service.AulaService;
import com.devopsclassroom.service.CorrecaoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.List;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/rag")
public class CorrecaoController {

    private static final Logger log = LoggerFactory.getLogger(CorrecaoController.class);

    private final CorrecaoService correcaoService;
    private final AulaService aulaService;
    private final MatriculaRepository matriculaRepository;
    private final CorrecaoAlunoRepository correcaoAlunoRepository;
    private final UsuarioRepository usuarioRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public CorrecaoController(CorrecaoService correcaoService, AulaService aulaService,
                              MatriculaRepository matriculaRepository, CorrecaoAlunoRepository correcaoAlunoRepository,
                              UsuarioRepository usuarioRepository,
                              SimpMessagingTemplate messagingTemplate) {
        this.correcaoService = correcaoService;
        this.aulaService = aulaService;
        this.matriculaRepository = matriculaRepository;
        this.correcaoAlunoRepository = correcaoAlunoRepository;
        this.usuarioRepository = usuarioRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @PostMapping(value = "/corrigir", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> corrigir(@RequestParam("file") MultipartFile file,
                                                         @RequestParam("aulaId") Long aulaId,
                                                         Authentication authentication) {
        Usuario aluno = obterUsuario(authentication);
        if (aluno == null || aluno.getTipo() != TipoUsuario.ALUNO) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A correção automática de envios está disponível para alunos.");
        }
        Aula aula = aulaService.buscarAula(aulaId);
        boolean matriculado = aula.getTurma() != null
                ? matriculaRepository.existsByUsuarioIdAndTurmaIdAndStatus(aluno.getId(), aula.getTurma().getId(), StatusMatricula.ATIVA)
                : matriculaRepository.existsByUsuarioIdAndCursoIdAndStatus(aluno.getId(), aula.getCurso().getId(), StatusMatricula.ATIVA);
        if (!matriculado) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "É necessário estar matriculado na turma para solicitar a correção.");
        }
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O arquivo enviado está vazio.");
        }

        final byte[] conteudo;
        try {
            conteudo = file.getBytes();
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível ler o arquivo enviado.");
        }
        String nomeArquivo = file.getOriginalFilename() == null ? "resposta" : file.getOriginalFilename();
        String mimeType = file.getContentType();
        String loginAluno = aluno.getLogin();
        Long alunoId = aluno.getId();
        String nomeAluno = aluno.getNome();
        String tituloAula = aula.getTitulo();
        String descricaoAula = aula.getDescricao();

        CompletableFuture.runAsync(() -> {
            String resultado;
            try {
                resultado = correcaoService.corrigir(conteudo, nomeArquivo, mimeType,
                        aulaId, tituloAula, descricaoAula);
            } catch (Exception e) {
                log.error("Falha ao corrigir o arquivo {} enviado para a aula {}", nomeArquivo, aulaId, e);
                resultado = "Não foi possível consultar o RAG e o modelo para corrigir esta resposta. Não vou inventar uma avaliação; tente novamente quando a base e o serviço de IA estiverem disponíveis.";
            }
            Long correcaoId = null;
            try {
                Usuario alunoPersistido = usuarioRepository.findById(alunoId).orElse(null);
                Aula aulaPersistida = aulaService.buscarAula(aulaId);
                if (alunoPersistido != null) {
                    CorrecaoAluno correcao = new CorrecaoAluno();
                    correcao.setAluno(alunoPersistido);
                    correcao.setAula(aulaPersistida);
                    correcao.setNomeArquivo(nomeArquivo);
                    correcao.setResultado(resultado);
                    correcaoId = correcaoAlunoRepository.save(correcao).getId();
                }
            } catch (Exception e) {
                log.error("Não foi possível persistir a correção privada do aluno {} na aula {}", alunoId, aulaId, e);
            }
            messagingTemplate.convertAndSendToUser(loginAluno, "/queue/corrections", Map.of(
                    "aulaId", aulaId,
                    "id", correcaoId == null ? System.currentTimeMillis() : correcaoId,
                    "arquivo", nomeArquivo,
                    "conteudo", resultado,
                    "usuarioId", 0,
                    "usuarioNome", "Correção automática",
                    "usuarioTipo", "AI",
                    "tipo", "TEXT",
                    "criadoEm", LocalDateTime.now().toString()
            ));
            log.info("Correção automática concluída para aluno {} na aula {}", nomeAluno, aulaId);
        });

        return ResponseEntity.accepted().body(Map.of(
                "status", "processing",
                "message", "A correção foi solicitada e será enviada em uma mensagem privada no chat."
        ));
    }

    @GetMapping("/corrigir/historico")
    public ResponseEntity<List<Map<String, Object>>> historico(@RequestParam("aulaId") Long aulaId,
                                                                Authentication authentication) {
        Usuario aluno = obterUsuario(authentication);
        if (aluno == null || aluno.getTipo() != TipoUsuario.ALUNO) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "O histórico de correções é privado para o aluno.");
        }
        Aula aula = aulaService.buscarAula(aulaId);
        boolean matriculado = aula.getTurma() != null
                ? matriculaRepository.existsByUsuarioIdAndTurmaIdAndStatus(aluno.getId(), aula.getTurma().getId(), StatusMatricula.ATIVA)
                : matriculaRepository.existsByUsuarioIdAndCursoIdAndStatus(aluno.getId(), aula.getCurso().getId(), StatusMatricula.ATIVA);
        if (!matriculado) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "É necessário estar matriculado na turma para consultar as correções.");
        }
        List<Map<String, Object>> correcoes = correcaoAlunoRepository
                .findTop50ByAlunoIdAndAulaIdOrderByCriadoEmDesc(aluno.getId(), aulaId)
                .stream()
                .map(correcao -> Map.<String, Object>of(
                        "id", correcao.getId(),
                        "aulaId", aulaId,
                        "arquivo", correcao.getNomeArquivo() == null ? "resposta" : correcao.getNomeArquivo(),
                        "conteudo", correcao.getResultado(),
                        "usuarioId", 0,
                        "usuarioNome", "Correção automática",
                        "usuarioTipo", "AI",
                        "tipo", "TEXT",
                        "criadoEm", correcao.getCriadoEm().toString()
                ))
                .toList();
        return ResponseEntity.ok(correcoes);
    }

    private Usuario obterUsuario(Authentication authentication) {
        if (authentication == null) return null;
        if (authentication.getPrincipal() instanceof Usuario usuario) return usuario;
        return usuarioRepository.findByLogin(authentication.getName())
                .or(() -> usuarioRepository.findByEmail(authentication.getName()))
                .orElse(null);
    }
}
