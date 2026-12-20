package com.devopsclassroom.service;

import com.devopsclassroom.dto.CriarAvaliacaoOnlineRequest;
import com.devopsclassroom.dto.QuestaoAvaliacaoRequest;
import com.devopsclassroom.entity.*;
import com.devopsclassroom.repository.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AvaliacaoOnlineService {
    private final AvaliacaoOnlineRepository avaliacaoRepository;
    private final TentativaAvaliacaoOnlineRepository tentativaRepository;
    private final AulaRepository aulaRepository;
    private final CursoRepository cursoRepository;
    private final UsuarioRepository usuarioRepository;
    private final MatriculaRepository matriculaRepository;
    private final PresencaRepository presencaRepository;
    private final AvaliacaoRepository notaRepository;
    private final ToastNotificacaoService toastService;
    private final GroqAgentService groqAgent;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;
    private final SimpMessagingTemplate messaging;
    private final ResendEmailService emailService;

    public AvaliacaoOnlineService(AvaliacaoOnlineRepository avaliacaoRepository,
                                  TentativaAvaliacaoOnlineRepository tentativaRepository,
                                  AulaRepository aulaRepository,
                                  CursoRepository cursoRepository,
                                  UsuarioRepository usuarioRepository,
                                  MatriculaRepository matriculaRepository,
                                  PresencaRepository presencaRepository,
                                  AvaliacaoRepository notaRepository,
                                  ToastNotificacaoService toastService,
                                  GroqAgentService groqAgent,
                                  PasswordEncoder passwordEncoder,
                                  ObjectMapper objectMapper,
                                  SimpMessagingTemplate messaging,
                                  ResendEmailService emailService) {
        this.avaliacaoRepository = avaliacaoRepository;
        this.tentativaRepository = tentativaRepository;
        this.aulaRepository = aulaRepository;
        this.cursoRepository = cursoRepository;
        this.usuarioRepository = usuarioRepository;
        this.matriculaRepository = matriculaRepository;
        this.presencaRepository = presencaRepository;
        this.notaRepository = notaRepository;
        this.toastService = toastService;
        this.groqAgent = groqAgent;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = objectMapper;
        this.messaging = messaging;
        this.emailService = emailService;
    }

    @Transactional
    public Map<String, Object> criar(CriarAvaliacaoOnlineRequest request, Usuario professor) {
        Aula aula = aulaRepository.findById(request.aulaId())
                .orElseThrow(() -> new IllegalArgumentException("Aula não encontrada."));
        autorizarProfessor(aula, professor);
        List<Questao> questoes = validarQuestao(request.questoes());
        AvaliacaoOnline avaliacao = new AvaliacaoOnline();
        avaliacao.setAula(aula);
        avaliacao.setProfessor(professor);
        avaliacao.setTitulo(request.titulo().trim());
        avaliacao.setQuestoesJson(serializar(questoes));
        avaliacao.setStatus(StatusAvaliacaoOnline.PREPARADA);
        avaliacao = avaliacaoRepository.save(avaliacao);
        Map<String, Object> payload = mapearAvaliacao(avaliacao, professor, null);
        publicar(aula.getId(), "AVALIACAO_PREPARADA", avaliacao.getId());
        return payload;
    }

    @Transactional
    public Map<String, Object> atualizar(Long avaliacaoId, CriarAvaliacaoOnlineRequest request, Usuario professor) {
        AvaliacaoOnline avaliacao = obterAvaliacao(avaliacaoId);
        autorizarProfessor(avaliacao.getAula(), professor);
        if (avaliacao.getStatus() != StatusAvaliacaoOnline.PREPARADA) {
            throw new IllegalStateException("Somente avaliações preparadas podem ser alteradas.");
        }
        if (!Objects.equals(avaliacao.getAula().getId(), request.aulaId())) {
            throw new IllegalArgumentException("A aula da avaliação não pode ser alterada.");
        }
        avaliacao.setTitulo(request.titulo().trim());
        avaliacao.setQuestoesJson(serializar(validarQuestao(request.questoes())));
        return mapearAvaliacao(avaliacaoRepository.save(avaliacao), professor, null);
    }

    @Transactional
    public void excluir(Long avaliacaoId, Usuario professor) {
        AvaliacaoOnline avaliacao = obterAvaliacao(avaliacaoId);
        autorizarProfessor(avaliacao.getAula(), professor);
        if (avaliacao.getStatus() != StatusAvaliacaoOnline.PREPARADA) {
            throw new IllegalStateException("Somente avaliações preparadas podem ser excluídas.");
        }
        avaliacaoRepository.delete(avaliacao);
        publicar(avaliacao.getAula().getId(), "AVALIACAO_EXCLUIDA", avaliacaoId);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> enviarPorEmail(Long avaliacaoId, Usuario professor) {
        AvaliacaoOnline avaliacao = obterAvaliacao(avaliacaoId);
        autorizarProfessor(avaliacao.getAula(), professor);
        if (avaliacao.getStatus() != StatusAvaliacaoOnline.EM_ANDAMENTO) {
            throw new IllegalStateException("Inicie a avaliação antes de enviá-la por e-mail.");
        }
        int enviados = 0;
        int semEmail = 0;
        for (Usuario aluno : alunosDaAula(avaliacao.getAula())) {
            if (aluno.getEmail() == null || aluno.getEmail().isBlank()) { semEmail++; continue; }
            emailService.enviarAvaliacao(aluno.getEmail(), aluno.getNome(), avaliacao.getTitulo(), avaliacaoId, avaliacao.getAula().getId());
            enviados++;
        }
        return Map.of("avaliacaoId", avaliacaoId, "enviados", enviados, "semEmail", semEmail);
    }

    @Transactional
    public Map<String, Object> iniciar(Long avaliacaoId, Usuario professor) {
        AvaliacaoOnline avaliacao = obterAvaliacao(avaliacaoId);
        autorizarProfessor(avaliacao.getAula(), professor);
        if (avaliacao.getStatus() != StatusAvaliacaoOnline.PREPARADA) {
            throw new IllegalStateException("Somente uma avaliação preparada pode ser iniciada.");
        }
        avaliacao.setStatus(StatusAvaliacaoOnline.EM_ANDAMENTO);
        avaliacao.setIniciadaEm(LocalDateTime.now());
        avaliacaoRepository.save(avaliacao);
        Long aulaId = avaliacao.getAula().getId();
        Long id = avaliacao.getId();
        String titulo = avaliacao.getTitulo();
        Set<Long> alunoIds = alunosDaAula(avaliacao.getAula()).stream().map(Usuario::getId).collect(Collectors.toSet());
        registrarDepoisDoCommit(() -> {
            for (Long alunoId : alunoIds) {
                usuarioRepository.findById(alunoId).ifPresent(aluno ->
                        toastService.criarEEnviar(aluno, professor, "AVALIACAO", "Avaliação iniciada",
                                "A avaliação “" + titulo + "” começou. Abra a sala para iniciar sua tentativa.", aulaId));
            }
            messaging.convertAndSend("/topic/avaliacao/" + aulaId,
                    Map.of("tipo", "AVALIACAO_INICIADA", "avaliacaoId", id, "aulaId", aulaId, "titulo", titulo));
        });
        return mapearAvaliacao(avaliacao, professor, null);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarDaAula(Long aulaId, Usuario usuario) {
        Aula aula = aulaRepository.findById(aulaId)
                .orElseThrow(() -> new IllegalArgumentException("Aula não encontrada."));
        boolean docente = ehDocente(usuario);
        if (docente) autorizarProfessor(aula, usuario); else autorizarAluno(aula, usuario);
        List<Map<String, Object>> lista = new ArrayList<>();
        for (AvaliacaoOnline avaliacao : avaliacaoRepository.findByAulaIdOrderByCriadaEmDesc(aulaId)) {
            TentativaAvaliacaoOnline tentativa = tentativaRepository
                    .findByAvaliacaoOnlineIdAndAlunoId(avaliacao.getId(), usuario.getId()).orElse(null);
            if (!docente && avaliacao.getStatus() != StatusAvaliacaoOnline.EM_ANDAMENTO && tentativa == null) continue;
            lista.add(mapearAvaliacao(avaliacao, usuario, tentativa));
        }
        return lista;
    }

    @Transactional
    public Map<String, Object> iniciarTentativa(Long avaliacaoId, Usuario aluno) {
        exigirAluno(aluno);
        AvaliacaoOnline avaliacao = obterAvaliacao(avaliacaoId);
        autorizarAluno(avaliacao.getAula(), aluno);
        if (avaliacao.getStatus() != StatusAvaliacaoOnline.EM_ANDAMENTO) {
            throw new IllegalStateException("A avaliação ainda não foi iniciada pelo professor.");
        }
        TentativaAvaliacaoOnline tentativa = tentativaRepository
                .findByAvaliacaoOnlineIdAndAlunoId(avaliacaoId, aluno.getId()).orElseGet(() -> {
                    TentativaAvaliacaoOnline nova = new TentativaAvaliacaoOnline();
                    nova.setAvaliacaoOnline(avaliacao);
                    nova.setAluno(aluno);
                    nova.setStatus(StatusTentativaAvaliacao.EM_ANDAMENTO);
                    nova.setRespostasJson("{}");
                    List<String> ordem = new ArrayList<>(questoes(avaliacao).stream().map(Questao::id).toList());
                    Collections.shuffle(ordem);
                    nova.setOrdemQuestoesJson(serializar(ordem));
                    return tentativaRepository.save(nova);
                });
        publicar(avaliacao.getAula().getId(), "ALUNO_INICIOU_AVALIACAO", avaliacaoId);
        return mapearAvaliacao(avaliacao, aluno, tentativa);
    }

    @Transactional
    public Map<String, Object> confirmarResposta(Long tentativaId, String questaoId, String resposta, Usuario aluno) {
        TentativaAvaliacaoOnline tentativa = obterTentativa(tentativaId);
        autorizarTentativa(tentativa, aluno);
        if (tentativa.getStatus() != StatusTentativaAvaliacao.EM_ANDAMENTO
                || tentativa.getAvaliacaoOnline().getStatus() != StatusAvaliacaoOnline.EM_ANDAMENTO) {
            throw new IllegalStateException("Esta tentativa não aceita novas respostas.");
        }
        Questao questao = questaoPorId(tentativa.getAvaliacaoOnline(), questaoId);
        Map<String, Map<String, Object>> respostas = respostas(tentativa);
        if (respostas.containsKey(questaoId) && Boolean.TRUE.equals(respostas.get(questaoId).get("confirmada"))) {
            throw new IllegalStateException("Resposta já confirmada e bloqueada. Ela não pode ser alterada.");
        }
        String limpa = resposta == null ? "" : resposta.trim();
        if (limpa.isBlank()) throw new IllegalArgumentException("Informe uma resposta antes de confirmar.");
        if ("MULTIPLA_ESCOLHA".equals(questao.tipo()) && !questao.opcoes().contains(limpa)) {
            throw new IllegalArgumentException("Selecione uma das opções disponíveis.");
        }
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("resposta", limpa);
        item.put("confirmada", true);
        item.put("confirmadaEm", LocalDateTime.now().toString());
        respostas.put(questaoId, item);
        tentativa.setRespostasJson(serializar(respostas));
        tentativaRepository.save(tentativa);
        publicar(tentativa.getAvaliacaoOnline().getAula().getId(), "RESPOSTA_CONFIRMADA", tentativa.getAvaliacaoOnline().getId());
        return Map.of("questaoId", questaoId, "confirmada", true,
                "questoesConfirmadas", quantidadeConfirmadas(respostas), "totalQuestoes", questoes(tentativa.getAvaliacaoOnline()).size());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> dica(Long tentativaId, String questaoId, Usuario aluno) {
        TentativaAvaliacaoOnline tentativa = obterTentativa(tentativaId);
        autorizarTentativa(tentativa, aluno);
        if (tentativa.getStatus() != StatusTentativaAvaliacao.EM_ANDAMENTO) {
            throw new IllegalStateException("Dicas ficam disponíveis durante a tentativa da avaliação.");
        }
        Questao questao = questaoPorId(tentativa.getAvaliacaoOnline(), questaoId);
        String dica = groqAgent.gerarDicaAvaliacao(questao.enunciado());
        return Map.of("questaoId", questaoId, "dica", dica);
    }

    @Transactional
    public Map<String, Object> entregar(Long tentativaId, Usuario aluno) {
        TentativaAvaliacaoOnline tentativa = obterTentativa(tentativaId);
        autorizarTentativa(tentativa, aluno);
        if (tentativa.getStatus() == StatusTentativaAvaliacao.CORRIGIDA
                || tentativa.getStatus() == StatusTentativaAvaliacao.CONFIRMADA) return mapearTentativa(tentativa, true);
        if (tentativa.getStatus() != StatusTentativaAvaliacao.EM_ANDAMENTO) {
            throw new IllegalStateException("A tentativa não está disponível para entrega.");
        }
        List<Questao> questoes = questoes(tentativa.getAvaliacaoOnline());
        Map<String, Map<String, Object>> respostas = respostas(tentativa);
        if (quantidadeConfirmadas(respostas) != questoes.size()) {
            throw new IllegalStateException("Confirme todas as respostas antes de entregar a avaliação.");
        }

        double total = 0;
        List<Map<String, Object>> feedbacks = new ArrayList<>();
        for (Questao questao : questoes) {
            String respostaAluno = Objects.toString(respostas.get(questao.id()).get("resposta"), "");
            double pontos;
            String feedback;
            if ("MULTIPLA_ESCOLHA".equals(questao.tipo())) {
                boolean correta = respostaAluno.equals(questao.respostaEsperada());
                pontos = correta ? questao.pontos() : 0.0;
                feedback = correta
                        ? "Resposta correta. Você recebeu " + formatar(pontos) + " de " + formatar(questao.pontos()) + " pontos."
                        : "A alternativa escolhida não corresponde ao gabarito desta questão. Revise o feedback com o professor se tiver dúvidas.";
            } else {
                Map<String, Object> resultado = groqAgent.corrigirRespostaAberta(questao.enunciado(),
                        questao.respostaEsperada(), questao.criterioCorrecao(), respostaAluno, questao.pontos());
                pontos = Math.max(0, Math.min(questao.pontos(), ((Number) resultado.get("pontos")).doubleValue()));
                feedback = Objects.toString(resultado.get("feedback"), "A resposta foi avaliada conforme os critérios da questão.");
            }
            total += pontos;
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("questaoId", questao.id());
            item.put("pontos", round(pontos));
            item.put("pontosMaximos", questao.pontos());
            item.put("feedback", feedback);
            feedbacks.add(item);
        }
        double maximo = questoes.stream().mapToDouble(Questao::pontos).sum();
        tentativa.setFeedbackJson(serializar(feedbacks));
        tentativa.setPontuacaoObtida(round(total));
        tentativa.setPontuacaoMaxima(round(maximo));
        tentativa.setEntregueEm(LocalDateTime.now());
        tentativa.setCorrigidaEm(LocalDateTime.now());
        tentativa.setStatus(StatusTentativaAvaliacao.CORRIGIDA);
        tentativaRepository.save(tentativa);
        publicar(tentativa.getAvaliacaoOnline().getAula().getId(), "AVALIACAO_CORRIGIDA", tentativa.getAvaliacaoOnline().getId());
        return mapearTentativa(tentativa, true);
    }

    @Transactional
    public Map<String, Object> confirmarNota(Long tentativaId, String senha, Usuario aluno) {
        TentativaAvaliacaoOnline tentativa = obterTentativa(tentativaId);
        autorizarTentativa(tentativa, aluno);
        if (tentativa.getStatus() == StatusTentativaAvaliacao.CONFIRMADA) return mapearTentativa(tentativa, true);
        if (tentativa.getStatus() != StatusTentativaAvaliacao.CORRIGIDA) {
            throw new IllegalStateException("A avaliação ainda não foi corrigida.");
        }
        Usuario usuario = usuarioRepository.findById(aluno.getId())
                .orElseThrow(() -> new IllegalArgumentException("Aluno não encontrado."));
        if (senha == null || !passwordEncoder.matches(senha, usuario.getSenha())) {
            throw new IllegalArgumentException("Senha incorreta. A nota ainda não foi confirmada.");
        }

        tentativa.setStatus(StatusTentativaAvaliacao.CONFIRMADA);
        tentativa.setConfirmadaEm(LocalDateTime.now());
        tentativaRepository.save(tentativa);
        registrarNotaNoDiario(tentativa);
        publicar(tentativa.getAvaliacaoOnline().getAula().getId(), "NOTA_AVALIACAO_CONFIRMADA", tentativa.getAvaliacaoOnline().getId());
        return mapearTentativa(tentativa, true);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> dashboard(Long avaliacaoId, Usuario professor) {
        AvaliacaoOnline avaliacao = obterAvaliacao(avaliacaoId);
        autorizarProfessor(avaliacao.getAula(), professor);
        List<Map<String, Object>> alunos = tentativaRepository.findByAvaliacaoOnlineIdOrderByIniciadaEmAsc(avaliacaoId)
                .stream().map(t -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("tentativaId", t.getId());
                    item.put("alunoId", t.getAluno().getId());
                    item.put("alunoNome", t.getAluno().getNome());
                    item.put("status", t.getStatus().name());
                    item.put("iniciadaEm", t.getIniciadaEm().toString());
                    item.put("iniciadaEmEpochMs", epochMillis(t.getIniciadaEm()));
                    item.put("questoesConfirmadas", quantidadeConfirmadas(respostas(t)));
                    item.put("totalQuestoes", questoes(avaliacao).size());
                    item.put("pontuacaoObtida", t.getStatus() == StatusTentativaAvaliacao.CONFIRMADA ? t.getPontuacaoObtida() : null);
                    return item;
                }).toList();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("avaliacaoId", avaliacaoId);
        out.put("status", avaliacao.getStatus().name());
        out.put("alunos", alunos);
        out.put("totalQuestoes", questoes(avaliacao).size());
        return out;
    }

    private void registrarNotaNoDiario(TentativaAvaliacaoOnline tentativa) {
        if (notaRepository.findByTentativaOnlineId(tentativa.getId()).isPresent()) return;
        AvaliacaoOnline avaliacaoOnline = tentativa.getAvaliacaoOnline();
        Aula aula = avaliacaoOnline.getAula();
        if (aula.getTurma() == null) return; // a nota permanece registrada na tentativa online quando a aula não tem turma.
        double notaEscalaDez = tentativa.getPontuacaoMaxima() == null || tentativa.getPontuacaoMaxima() == 0
                ? 0 : round(tentativa.getPontuacaoObtida() * 10.0 / tentativa.getPontuacaoMaxima());
        Avaliacao nota = new Avaliacao();
        nota.setAluno(tentativa.getAluno());
        nota.setTurma(aula.getTurma());
        nota.setAula(aula);
        nota.setCiclo(aula.getCiclo());
        nota.setTitulo(avaliacaoOnline.getTitulo());
        nota.setTipo("PROVA_ONLINE");
        nota.setNota(notaEscalaDez);
        nota.setPeso(1.0);
        nota.setTentativaOnline(tentativa);
        notaRepository.save(nota);
    }

    private List<Usuario> alunosDaAula(Aula aula) {
        Map<Long, Usuario> alunos = new LinkedHashMap<>();
        List<Matricula> matriculas = aula.getTurma() != null
                ? matriculaRepository.findByTurmaIdAndStatus(aula.getTurma().getId(), StatusMatricula.ATIVA)
                : matriculaRepository.findByCursoId(aula.getCurso().getId());
        for (Matricula matricula : matriculas) {
            Usuario usuario = matricula.getUsuario();
            if (usuario != null && usuario.getTipo() == TipoUsuario.ALUNO
                    && matricula.getStatus() == StatusMatricula.ATIVA) alunos.put(usuario.getId(), usuario);
        }
        for (Presenca presenca : presencaRepository.findByAulaId(aula.getId())) {
            Usuario usuario = presenca.getUsuario();
            boolean elegivel = presenca.getStatus() == StatusPresenca.PRESENTE
                    || presenca.getStatus() == StatusPresenca.ATRASADO;
            if (usuario != null && usuario.getTipo() == TipoUsuario.ALUNO && elegivel) alunos.put(usuario.getId(), usuario);
        }
        return new ArrayList<>(alunos.values());
    }

    @Transactional(readOnly = true)
    public void autorizarAssinaturaAvaliacao(Long aulaId, Usuario usuario) {
        Aula aula = aulaRepository.findById(aulaId)
                .orElseThrow(() -> new IllegalArgumentException("Aula não encontrada."));
        if (ehDocente(usuario)) autorizarProfessor(aula, usuario);
        else autorizarAluno(aula, usuario);
    }

    private void autorizarProfessor(Aula aula, Usuario usuario) {
        if (!ehDocente(usuario)) throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.FORBIDDEN, "Somente o professor pode gerenciar avaliações.");
        if (usuario.getTipo() == TipoUsuario.ADMIN) return;
        Long userId = usuario.getId();
        Long professorCurso = aula.getCurso() != null && aula.getCurso().getProfessor() != null
                ? aula.getCurso().getProfessor().getId() : null;
        Long professorTurma = aula.getTurma() != null && aula.getTurma().getProfessor() != null
                ? aula.getTurma().getProfessor().getId() : null;
        if (!Objects.equals(userId, professorCurso) && !Objects.equals(userId, professorTurma)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "Esta aula não pertence ao professor autenticado.");
        }
    }

    private void autorizarAluno(Aula aula, Usuario aluno) {
        exigirAluno(aluno);
        boolean presente = presencaRepository.existsByUsuarioIdAndAulaIdAndStatusIn(
                aluno.getId(), aula.getId(), List.of(StatusPresenca.PRESENTE, StatusPresenca.ATRASADO));
        boolean matriculado = aula.getTurma() != null
                ? matriculaRepository.existsByUsuarioIdAndTurmaIdAndStatus(aluno.getId(), aula.getTurma().getId(), StatusMatricula.ATIVA)
                : matriculaRepository.existsByUsuarioIdAndCursoIdAndStatus(aluno.getId(), aula.getCurso().getId(), StatusMatricula.ATIVA);
        if (!presente && !matriculado) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "Somente alunos matriculados nesta aula podem participar.");
        }
    }

    private void autorizarTentativa(TentativaAvaliacaoOnline tentativa, Usuario aluno) {
        exigirAluno(aluno);
        if (!Objects.equals(tentativa.getAluno().getId(), aluno.getId())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "Esta tentativa pertence a outro aluno.");
        }
    }

    private void exigirAluno(Usuario usuario) {
        if (usuario.getTipo() != TipoUsuario.ALUNO) throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.FORBIDDEN, "Somente alunos podem iniciar ou responder avaliações.");
    }

    private boolean ehDocente(Usuario usuario) {
        return usuario.getTipo() == TipoUsuario.PROFESSOR || usuario.getTipo() == TipoUsuario.ADMIN;
    }

    private AvaliacaoOnline obterAvaliacao(Long id) {
        return avaliacaoRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Avaliação não encontrada."));
    }

    private TentativaAvaliacaoOnline obterTentativa(Long id) {
        return tentativaRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Tentativa não encontrada."));
    }

    private List<Questao> validarQuestao(List<QuestaoAvaliacaoRequest> requests) {
        if (requests == null || requests.isEmpty() || requests.size() > 50) {
            throw new IllegalArgumentException("A avaliação deve conter entre 1 e 50 questões.");
        }
        List<Questao> questoes = new ArrayList<>();
        Set<String> ids = new HashSet<>();
        for (QuestaoAvaliacaoRequest request : requests) {
            String tipo = request.tipo() == null ? "" : request.tipo().trim().toUpperCase(Locale.ROOT);
            String id = request.id() == null || request.id().isBlank() ? UUID.randomUUID().toString() : request.id().trim();
            if (!ids.add(id)) throw new IllegalArgumentException("Cada questão precisa de um identificador diferente.");
            if (request.pontos() == null || request.pontos() <= 0 || request.pontos() > 1000) {
                throw new IllegalArgumentException("O valor de cada questão deve ser maior que zero e no máximo 1000 pontos.");
            }
            List<String> opcoes = request.opcoes() == null ? List.of() : request.opcoes().stream()
                    .filter(Objects::nonNull).map(String::trim).filter(s -> !s.isBlank()).toList();
            String respostaEsperada = request.respostaEsperada() == null ? "" : request.respostaEsperada().trim();
            String criterio = request.criterioCorrecao() == null ? "" : request.criterioCorrecao().trim();
            if (request.enunciado() == null || request.enunciado().isBlank()) {
                throw new IllegalArgumentException("Todas as questões precisam de enunciado.");
            }
            if ("MULTIPLA_ESCOLHA".equals(tipo)) {
                if (opcoes.size() < 2 || opcoes.size() > 20) {
                    throw new IllegalArgumentException("Questões de múltipla escolha precisam de 2 a 20 opções preenchidas.");
                }
                if (!opcoes.contains(respostaEsperada)) {
                    throw new IllegalArgumentException("Selecione o gabarito entre as opções da questão.");
                }
                criterio = "";
            } else if ("ABERTA".equals(tipo)) {
                if (criterio.isBlank()) throw new IllegalArgumentException("Informe os critérios de correção para cada questão aberta.");
                opcoes = List.of();
            } else {
                throw new IllegalArgumentException("Tipo de questão inválido. Use MULTIPLA_ESCOLHA ou ABERTA.");
            }
            questoes.add(new Questao(id, request.enunciado().trim(), tipo, opcoes, respostaEsperada, criterio, round(request.pontos())));
        }
        return questoes;
    }

    private List<Questao> questoes(AvaliacaoOnline avaliacao) {
        try {
            return objectMapper.readValue(avaliacao.getQuestoesJson(), new TypeReference<List<Questao>>() {});
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível ler as questões salvas da avaliação.", e);
        }
    }

    private Questao questaoPorId(AvaliacaoOnline avaliacao, String id) {
        return questoes(avaliacao).stream().filter(q -> q.id().equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Questão não encontrada nesta avaliação."));
    }

    private Map<String, Map<String, Object>> respostas(TentativaAvaliacaoOnline tentativa) {
        try {
            return objectMapper.readValue(tentativa.getRespostasJson(), new TypeReference<LinkedHashMap<String, Map<String, Object>>>() {});
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível ler as respostas salvas.", e);
        }
    }

    private List<Map<String, Object>> feedback(TentativaAvaliacaoOnline tentativa) {
        if (tentativa.getFeedbackJson() == null || tentativa.getFeedbackJson().isBlank()) return List.of();
        try {
            return objectMapper.readValue(tentativa.getFeedbackJson(), new TypeReference<List<Map<String, Object>>>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    private int quantidadeConfirmadas(Map<String, Map<String, Object>> respostas) {
        return (int) respostas.values().stream().filter(r -> Boolean.TRUE.equals(r.get("confirmada"))).count();
    }

    private Map<String, Object> mapearAvaliacao(AvaliacaoOnline avaliacao, Usuario solicitante, TentativaAvaliacaoOnline tentativa) {
        boolean docente = ehDocente(solicitante);
        List<Questao> questoes = questoes(avaliacao);
        if (!docente && tentativa != null && tentativa.getOrdemQuestoesJson() != null && !tentativa.getOrdemQuestoesJson().isBlank()) {
            try {
                List<String> ordem = objectMapper.readValue(tentativa.getOrdemQuestoesJson(), new TypeReference<List<String>>() {});
                Map<String, Questao> porId = new HashMap<>();
                questoes.forEach(q -> porId.put(q.id(), q));
                List<Questao> embaralhadas = new ArrayList<>();
                for (String id : ordem) if (porId.containsKey(id)) embaralhadas.add(porId.remove(id));
                embaralhadas.addAll(porId.values());
                questoes = embaralhadas;
            } catch (Exception e) {
                throw new IllegalStateException("Não foi possível ler a ordem de questões da tentativa.", e);
            }
        }
        List<Map<String, Object>> questoesMap = questoes.stream().map(q -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", q.id());
            item.put("enunciado", q.enunciado());
            item.put("tipo", q.tipo());
            item.put("opcoes", q.opcoes());
            item.put("pontos", q.pontos());
            if (docente) {
                item.put("respostaEsperada", q.respostaEsperada());
                item.put("criterioCorrecao", q.criterioCorrecao());
            }
            return item;
        }).toList();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", avaliacao.getId());
        out.put("aulaId", avaliacao.getAula().getId());
        out.put("titulo", avaliacao.getTitulo());
        out.put("status", avaliacao.getStatus().name());
        out.put("criadaEm", avaliacao.getCriadaEm() == null ? null : avaliacao.getCriadaEm().toString());
        out.put("iniciadaEm", avaliacao.getIniciadaEm() == null ? null : avaliacao.getIniciadaEm().toString());
        out.put("totalQuestoes", questoes.size());
        out.put("pontuacaoMaxima", round(questoes.stream().mapToDouble(Questao::pontos).sum()));
        out.put("questoes", questoesMap);
        out.put("tentativa", tentativa == null ? null : mapearTentativa(tentativa, !docente));
        if (docente) out.put("totalAlunosQueIniciaram", tentativaRepository.findByAvaliacaoOnlineIdOrderByIniciadaEmAsc(avaliacao.getId()).size());
        return out;
    }

    private Map<String, Object> mapearTentativa(TentativaAvaliacaoOnline tentativa, boolean incluirDetalhes) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", tentativa.getId());
        out.put("status", tentativa.getStatus().name());
        out.put("iniciadaEm", tentativa.getIniciadaEm() == null ? null : tentativa.getIniciadaEm().toString());
        out.put("iniciadaEmEpochMs", epochMillis(tentativa.getIniciadaEm()));
        out.put("entregueEm", tentativa.getEntregueEm() == null ? null : tentativa.getEntregueEm().toString());
        out.put("questoesConfirmadas", quantidadeConfirmadas(respostas(tentativa)));
        out.put("totalQuestoes", questoes(tentativa.getAvaliacaoOnline()).size());
        if (incluirDetalhes) {
            out.put("respostas", respostas(tentativa));
            out.put("feedback", feedback(tentativa));
            out.put("pontuacaoObtida", tentativa.getPontuacaoObtida());
            out.put("pontuacaoMaxima", tentativa.getPontuacaoMaxima());
            out.put("confirmadaEm", tentativa.getConfirmadaEm() == null ? null : tentativa.getConfirmadaEm().toString());
            out.put("pontuacaoRegistradaNoDiario", notaRepository.findByTentativaOnlineId(tentativa.getId()).isPresent());
        }
        return out;
    }

    private String serializar(Object valor) {
        try {
            return objectMapper.writeValueAsString(valor);
        } catch (Exception e) {
            throw new IllegalStateException("Não foi possível salvar os dados da avaliação.", e);
        }
    }

    private String formatar(double valor) {
        return String.format(Locale.forLanguageTag("pt-BR"), "%.2f", valor).replace('.', ',');
    }

    private double round(double valor) {
        return Math.round(valor * 100.0) / 100.0;
    }

    private Long epochMillis(LocalDateTime time) {
        return time == null ? null : time.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
    }

    private void publicar(Long aulaId, String tipo, Long avaliacaoId) {
        registrarDepoisDoCommit(() -> messaging.convertAndSend("/topic/avaliacao/" + aulaId,
                Map.of("tipo", tipo, "avaliacaoId", avaliacaoId, "aulaId", aulaId)));
    }

    private void registrarDepoisDoCommit(Runnable callback) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            callback.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() { callback.run(); }
        });
    }

    private record Questao(String id, String enunciado, String tipo, List<String> opcoes,
                           String respostaEsperada, String criterioCorrecao, double pontos) {}
}
