package com.devopsclassroom.controller;

import com.devopsclassroom.dto.AIChatRequest;
import com.devopsclassroom.dto.CodeReviewRequest;
import com.devopsclassroom.dto.MensagemRequest;
import com.devopsclassroom.entity.Aula;
import com.devopsclassroom.entity.StatusMatricula;
import com.devopsclassroom.entity.TipoUsuario;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.MatriculaRepository;
import com.devopsclassroom.repository.UsuarioRepository;
import com.devopsclassroom.service.AIAgentService;
import com.devopsclassroom.service.AulaService;
import com.devopsclassroom.service.DocumentoRagService;
import com.devopsclassroom.service.GroqAgentService;
import com.devopsclassroom.service.MensagemService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.beans.factory.annotation.Qualifier;

import java.security.Principal;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;

@RestController
@RequestMapping("/api/rag")
public class AIController {

    private static final Logger log = LoggerFactory.getLogger(AIController.class);

    private final AIAgentService aiAgentService;
    private final DocumentoRagService documentoRagService;
    private final GroqAgentService groqAgentService;
    private final MensagemService mensagemService;
    private final UsuarioRepository usuarioRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final AulaService aulaService;
    private final MatriculaRepository matriculaRepository;
    private final Executor aiTaskExecutor;

    public AIController(AIAgentService aiAgentService,
                        DocumentoRagService documentoRagService,
                        GroqAgentService groqAgentService,
                        MensagemService mensagemService,
                        UsuarioRepository usuarioRepository,
                        SimpMessagingTemplate messagingTemplate,
                        AulaService aulaService,
                        MatriculaRepository matriculaRepository,
                        @Qualifier("aiTaskExecutor") Executor aiTaskExecutor) {
        this.aiAgentService = aiAgentService;
        this.documentoRagService = documentoRagService;
        this.groqAgentService = groqAgentService;
        this.mensagemService = mensagemService;
        this.usuarioRepository = usuarioRepository;
        this.messagingTemplate = messagingTemplate;
        this.aulaService = aulaService;
        this.matriculaRepository = matriculaRepository;
        this.aiTaskExecutor = aiTaskExecutor;
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, String>> chamarCoder(
            @Valid @RequestBody AIChatRequest request,
            Principal principal) {
        Usuario solicitante = resolverSolicitante(principal);
        String sala = normalizarSala(request.getSala(), solicitante);

        // O modelo local pode levar vários minutos. O resultado será salvo e
        // publicado no tópico STOMP quando estiver pronto, sem prender o HTTP.
        CompletableFuture.runAsync(() -> gerarEPublicarResposta(
                request.getAulaId(), request.getMensagem(), sala), aiTaskExecutor);

        return ResponseEntity.accepted().body(Map.of(
                "status", "processing",
                "assistente", "Coder",
                "message", "O @Coder está processando a pergunta e responderá nesta sala."
        ));
    }

    private void gerarEPublicarResposta(Long aulaId, String pergunta, String sala) {
        try {
            String resposta = aiAgentService.responder(pergunta);
            Usuario coder = usuarioRepository.findByLogin("coder").orElseGet(() -> {
                Usuario novoBot = new Usuario();
                novoBot.setLogin("coder");
                novoBot.setSenha("coder");
                novoBot.setNome("Coder");
                novoBot.setTipo(TipoUsuario.AI);
                return usuarioRepository.save(novoBot);
            });

            MensagemRequest mensagemBot = new MensagemRequest();
            mensagemBot.setAulaId(aulaId);
            mensagemBot.setConteudo(resposta);
            mensagemBot.setTipo("TEXT");
            mensagemBot.setSala(sala);
            var mensagemSalva = mensagemService.criarMensagem(mensagemBot, coder.getId());

            String destino = "PROFESSORES".equals(sala)
                    ? "/topic/chat/" + aulaId + "/professores"
                    : "/topic/chat/" + aulaId;
            messagingTemplate.convertAndSend(destino, mensagemService.montarResposta(mensagemSalva));
        } catch (Exception e) {
            log.error("Falha ao processar/publicar resposta do @Coder na aula {}", aulaId, e);
        }
    }

    @PostMapping("/groq-chat")
    public ResponseEntity<Map<String, String>> chamarGroq(
            @Valid @RequestBody AIChatRequest request,
            Principal principal) {
        Usuario solicitante = resolverSolicitante(principal);
        String sala = normalizarSala(request.getSala(), solicitante);
        CompletableFuture.runAsync(() -> gerarEPublicarRespostaGroq(
                request.getAulaId(), request.getMensagem(), sala), aiTaskExecutor);
        return ResponseEntity.accepted().body(Map.of(
                "status", "processing",
                "assistente", "Groq",
                "message", "O @Groq está processando a pergunta e responderá nesta sala."
        ));
    }

    private void gerarEPublicarRespostaGroq(Long aulaId, String pergunta, String sala) {
        try {
            String resposta = groqAgentService.responder(pergunta);
            Usuario groq = usuarioRepository.findByLogin("groq").orElseGet(() -> {
                Usuario novoBot = new Usuario();
                novoBot.setLogin("groq");
                novoBot.setSenha("groq");
                novoBot.setNome("Groq");
                novoBot.setTipo(TipoUsuario.AI);
                return usuarioRepository.save(novoBot);
            });
            MensagemRequest mensagemBot = new MensagemRequest();
            mensagemBot.setAulaId(aulaId);
            mensagemBot.setConteudo(resposta);
            mensagemBot.setTipo("TEXT");
            mensagemBot.setSala(sala);
            var mensagemSalva = mensagemService.criarMensagem(mensagemBot, groq.getId());
            String destino = "PROFESSORES".equals(sala)
                    ? "/topic/chat/" + aulaId + "/professores"
                    : "/topic/chat/" + aulaId;
            messagingTemplate.convertAndSend(destino, mensagemService.montarResposta(mensagemSalva));
        } catch (Exception e) {
            log.error("Falha ao processar/publicar resposta do @Groq na aula {}", aulaId, e);
            // Antes a exceção era só logada no servidor: nenhuma mensagem
            // chegava à sala e o frontend ficava preso em "@Groq está
            // pensando..." para sempre. Publica o erro como mensagem do
            // próprio @Groq para destravar a tela e mostrar o motivo.
            publicarErroAgente(aulaId, sala, "Groq",
                    "Não consegui responder agora. Verifique se GROQ_API_KEY/GROQ_MODEL estão configurados no backend e tente novamente em instantes. Detalhe: "
                            + detalheSeguro(e));
        }
    }

    private void publicarErroAgente(Long aulaId, String sala, String loginAgente, String conteudo) {
        try {
            Usuario bot = usuarioRepository.findByLogin(loginAgente).orElseGet(() -> {
                Usuario novoBot = new Usuario();
                novoBot.setLogin(loginAgente);
                novoBot.setSenha(loginAgente);
                novoBot.setNome("Groq".equals(loginAgente) ? "Groq" : "Coder");
                novoBot.setTipo(TipoUsuario.AI);
                return usuarioRepository.save(novoBot);
            });
            MensagemRequest mensagemBot = new MensagemRequest();
            mensagemBot.setAulaId(aulaId);
            mensagemBot.setConteudo(conteudo);
            mensagemBot.setTipo("TEXT");
            mensagemBot.setSala(sala);
            var mensagemSalva = mensagemService.criarMensagem(mensagemBot, bot.getId());
            String destino = "PROFESSORES".equals(sala)
                    ? "/topic/chat/" + aulaId + "/professores"
                    : "/topic/chat/" + aulaId;
            messagingTemplate.convertAndSend(destino, mensagemService.montarResposta(mensagemSalva));
        } catch (Exception erroAoPublicar) {
            log.error("Falha também ao publicar o erro do agente {} na aula {}", loginAgente, aulaId, erroAoPublicar);
        }
    }

    private String detalheSeguro(Throwable erro) {
        Throwable atual = erro;
        while (atual.getCause() != null && (atual.getMessage() == null || atual.getMessage().isBlank())) {
            atual = atual.getCause();
        }
        String mensagem = atual.getMessage();
        if (mensagem == null || mensagem.isBlank()) return "erro interno; consulte os logs do backend.";
        String limpa = mensagem.replaceAll("[\\p{Cntrl}&&[^\\n\\t]]", " ").replaceAll("\\s+", " ").trim();
        return limpa.length() > 300 ? limpa.substring(0, 300) : limpa;
    }

    @PostMapping("/avaliar-codigo")
    public ResponseEntity<Map<String, String>> avaliarCodigo(@Valid @RequestBody CodeReviewRequest request,
                                                              Principal principal) {
        Usuario solicitante = resolverSolicitante(principal);
        if (solicitante == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Autenticação necessária.");
        Aula aula = aulaService.buscarAula(request.getAulaId());
        exigirAcessoAula(aula, solicitante);
        String sala = normalizarSala(request.getSala(), solicitante);
        CompletableFuture.runAsync(() -> gerarEPublicarRevisaoCodigo(
                request.getAulaId(), request.getLinguagem(), request.getCodigo(), sala), aiTaskExecutor);
        return ResponseEntity.accepted().body(Map.of(
                "status", "processing",
                "assistente", "Groq",
                "message", "O Groq está avaliando o snippet e publicará o feedback nesta sala."
        ));
    }

    private void gerarEPublicarRevisaoCodigo(Long aulaId, String linguagem, String codigo, String sala) {
        try {
            String resposta = "Revisão automática de código (" + linguagem + "):\n\n"
                    + groqAgentService.avaliarCorrigirCodigo(linguagem, codigo);
            Usuario groq = usuarioRepository.findByLogin("groq").orElseGet(() -> {
                Usuario novoBot = new Usuario();
                novoBot.setLogin("groq");
                novoBot.setSenha("groq");
                novoBot.setNome("Groq");
                novoBot.setTipo(TipoUsuario.AI);
                return usuarioRepository.save(novoBot);
            });
            MensagemRequest mensagemBot = new MensagemRequest();
            mensagemBot.setAulaId(aulaId);
            mensagemBot.setConteudo(resposta);
            mensagemBot.setTipo("TEXT");
            mensagemBot.setSala(sala);
            var mensagemSalva = mensagemService.criarMensagem(mensagemBot, groq.getId());
            String destino = "PROFESSORES".equals(sala)
                    ? "/topic/chat/" + aulaId + "/professores"
                    : "/topic/chat/" + aulaId;
            messagingTemplate.convertAndSend(destino, mensagemService.montarResposta(mensagemSalva));
        } catch (Exception e) {
            log.error("Falha ao avaliar código com Groq na aula {}", aulaId, e);
        }
    }

    private void exigirAcessoAula(Aula aula, Usuario usuario) {
        if (usuario.getTipo() == TipoUsuario.PROFESSOR || usuario.getTipo() == TipoUsuario.ADMIN) return;
        if (usuario.getTipo() != TipoUsuario.ALUNO) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A ferramenta está disponível somente a participantes da aula.");
        }
        boolean matriculado = aula.getTurma() != null
                ? matriculaRepository.existsByUsuarioIdAndTurmaIdAndStatus(
                        usuario.getId(), aula.getTurma().getId(), StatusMatricula.ATIVA)
                : matriculaRepository.existsByUsuarioIdAndCursoIdAndStatus(
                        usuario.getId(), aula.getCurso().getId(), StatusMatricula.ATIVA);
        if (!matriculado) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "É necessário estar matriculado para usar a ferramenta nesta aula.");
        }
    }

    @PostMapping("/upload")
    public ResponseEntity<Map<String, String>> uploadDocumento(
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file,
            @RequestParam(value = "sessionId", required = false) Long sessionId,
            Principal principal) {
        Usuario solicitante = resolverSolicitante(principal);
        if (solicitante == null || (solicitante.getTipo() != TipoUsuario.PROFESSOR
                && solicitante.getTipo() != TipoUsuario.ADMIN)) {
            return ResponseEntity.status(403).body(Map.of("message", "Somente professores podem indexar PDFs no RAG."));
        }
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "O arquivo enviado está vazio."));
        }
        String nomeArquivo = file.getOriginalFilename() == null ? "documento" : file.getOriginalFilename();
        try {
            var documento = documentoRagService.criar(file, sessionId, solicitante.getId());
            return ResponseEntity.ok(Map.of(
                    "message", "Arquivo convertido para PDF quando necessário e indexado no PGVector com sucesso!",
                    "filename", nomeArquivo,
                    "id", documento.id()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    private String normalizarSala(String sala, Usuario solicitante) {
        String desejada = sala == null ? "ALUNOS" : sala.toUpperCase(Locale.ROOT);
        boolean podeVerProfessores = solicitante != null
                && (solicitante.getTipo() == TipoUsuario.PROFESSOR || solicitante.getTipo() == TipoUsuario.ADMIN);
        return "PROFESSORES".equals(desejada) && podeVerProfessores ? "PROFESSORES" : "ALUNOS";
    }

    private Usuario resolverSolicitante(Principal principal) {
        if (principal instanceof Authentication authentication
                && authentication.getPrincipal() instanceof Usuario usuario) {
            return usuario;
        }
        if (principal == null) return null;
        String nome = principal.getName();
        return usuarioRepository.findByLogin(nome)
                .or(() -> usuarioRepository.findByEmail(nome))
                .orElse(null);
    }
}
