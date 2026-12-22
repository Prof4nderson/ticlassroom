package com.devopsclassroom.controller;

import com.devopsclassroom.entity.*;
import com.devopsclassroom.repository.*;
import com.devopsclassroom.service.AulaService;
import com.devopsclassroom.service.PresencaService;
import com.devopsclassroom.service.RelatorioDiarioPdfService;
import com.devopsclassroom.service.CicloLetivoService;
import jakarta.transaction.Transactional;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Diário de classe do professor: presença, conteúdo ministrado,
 * avaliações e média por aluno. O aluno enxerga apenas o próprio boletim.
 */
@RestController
@RequestMapping("/api/diario")
@Transactional
public class DiarioController {

    private final TurmaRepository turmas;
    private final AulaRepository aulas;
    private final MatriculaRepository matriculas;
    private final PresencaRepository presencas;
    private final AvaliacaoRepository avaliacoes;
    private final UsuarioRepository usuarios;
    private final PresencaService presencaService;
    private final AulaService aulaService;
    private final RelatorioDiarioPdfService relatorioPdf;
    private final CicloLetivoRepository ciclos;
    private final CicloLetivoService cicloService;
    private final TrabalhoRepository trabalhos;
    private final EntregaTrabalhoRepository entregas;

    public DiarioController(TurmaRepository turmas, AulaRepository aulas, MatriculaRepository matriculas,
                            PresencaRepository presencas, AvaliacaoRepository avaliacoes,
                            UsuarioRepository usuarios, PresencaService presencaService, AulaService aulaService,
                            RelatorioDiarioPdfService relatorioPdf, CicloLetivoRepository ciclos,
                            CicloLetivoService cicloService, TrabalhoRepository trabalhos,
                            EntregaTrabalhoRepository entregas) {
        this.turmas = turmas;
        this.aulas = aulas;
        this.matriculas = matriculas;
        this.presencas = presencas;
        this.avaliacoes = avaliacoes;
        this.usuarios = usuarios;
        this.presencaService = presencaService;
        this.aulaService = aulaService;
        this.relatorioPdf = relatorioPdf;
        this.ciclos = ciclos;
        this.cicloService = cicloService;
        this.trabalhos = trabalhos;
        this.entregas = entregas;
    }

    // ------------------------------------------------------------- helpers

    private Usuario autenticado(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof Usuario user)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Não autenticado");
        }
        return user;
    }

    private Usuario professor(Authentication auth) {
        Usuario user = autenticado(auth);
        if (user.getTipo() != TipoUsuario.PROFESSOR && user.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Diário disponível somente ao professor");
        }
        return user;
    }

    private Aula aulaAutorizada(Long aulaId, Usuario user) {
        Aula aula = aulas.findById(aulaId).orElseThrow(() -> naoEncontrado("Aula"));
        if (aula.getTurma() != null) cicloService.autorizarTurma(aula.getTurma().getId(), user);
        else if (user.getTipo() != TipoUsuario.ADMIN && (aula.getCurso() == null || aula.getCurso().getProfessor() == null
                || !Objects.equals(aula.getCurso().getProfessor().getId(), user.getId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Esta aula não pertence ao professor autenticado.");
        }
        cicloService.exigirAberto(aula.getCiclo());
        return aula;
    }

    private CicloLetivo validarCicloDaTurma(Long cicloId, Long turmaId) {
        if (cicloId == null) return null;
        CicloLetivo ciclo = cicloService.obter(cicloId);
        if (!Objects.equals(ciclo.getTurma().getId(), turmaId)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O ciclo não pertence à turma selecionada.");
        cicloService.exigirAberto(ciclo);
        return ciclo;
    }

    private static ResponseStatusException naoEncontrado(String recurso) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, recurso + " não encontrado");
    }

    private static String str(Map<String, Object> body, String chave) {
        Object v = body.get(chave);
        return v == null || String.valueOf(v).isBlank() ? null : String.valueOf(v).trim();
    }

    private static Long id(Map<String, Object> body, String chave) {
        Object v = body.get(chave);
        if (v == null || String.valueOf(v).isBlank()) return null;
        return Long.valueOf(String.valueOf(v).trim());
    }

    private static Double num(Map<String, Object> body, String chave) {
        Object v = body.get(chave);
        if (v == null || String.valueOf(v).isBlank()) return null;
        return Double.valueOf(String.valueOf(v).replace(",", "."));
    }

    private Map<String, Object> mapAula(Aula a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("titulo", a.getTitulo());
        m.put("descricao", a.getDescricao());
        m.put("dataAula", a.getDataAula() != null ? a.getDataAula().toString() : null);
        m.put("duracao", a.getDuracao());
        m.put("quantidadeTempos", a.getQuantidadeTempos());
        m.put("status", a.getStatus() != null ? a.getStatus().name() : null);
        m.put("iniciadaEm", a.getIniciadaEm() != null ? a.getIniciadaEm().toString() : null);
        m.put("finalizadaEm", a.getFinalizadaEm() != null ? a.getFinalizadaEm().toString() : null);
        m.put("conteudoMinistrado", a.getConteudoMinistrado());
        m.put("observacoes", a.getObservacoes());
        m.put("cursoId", a.getCurso() != null ? a.getCurso().getId() : null);
        m.put("turmaId", a.getTurma() != null ? a.getTurma().getId() : null);
        m.put("cicloId", a.getCiclo() != null ? a.getCiclo().getId() : null);
        return m;
    }

    private Map<String, Object> mapTurma(Turma t) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", t.getId());
        m.put("codigo", t.getCodigo());
        m.put("nome", t.getNome());
        m.put("curso", t.getCurso() != null ? t.getCurso().getNome() : null);
        m.put("cursoId", t.getCurso() != null ? t.getCurso().getId() : null);
        m.put("periodo", t.getPeriodo() != null ? t.getPeriodo().getNome() : null);
        m.put("professor", t.getProfessor() != null ? t.getProfessor().getNome() : null);
        return m;
    }

    private Map<String, Object> mapAvaliacao(Avaliacao a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("alunoId", a.getAluno() != null ? a.getAluno().getId() : null);
        m.put("alunoNome", a.getAluno() != null ? a.getAluno().getNome() : null);
        m.put("turmaId", a.getTurma() != null ? a.getTurma().getId() : null);
        m.put("aulaId", a.getAula() != null ? a.getAula().getId() : null);
        m.put("titulo", a.getTitulo());
        m.put("tipo", a.getTipo());
        m.put("nota", a.getNota());
        m.put("peso", a.getPeso());
        m.put("criadoEm", a.getCriadoEm() != null ? a.getCriadoEm().toString() : null);
        m.put("cicloId", a.getCiclo() != null ? a.getCiclo().getId() : null);
        return m;
    }

    private static double media(List<Avaliacao> notas) {
        double somaPesos = 0, soma = 0;
        for (Avaliacao a : notas) {
            double peso = a.getPeso() != null ? a.getPeso() : 1.0;
            soma += a.getNota() * peso;
            somaPesos += peso;
        }
        return somaPesos == 0 ? 0 : Math.round((soma / somaPesos) * 100) / 100.0;
    }

    // -------------------------------------------------------------- turmas

    @GetMapping("/turmas")
    public List<Map<String, Object>> listarTurmas(Authentication auth) {
        Usuario user = professor(auth);
        List<Turma> lista = user.getTipo() == TipoUsuario.ADMIN
                ? turmas.findAll()
                : turmas.findAll().stream()
                    .filter(t -> (t.getProfessor() != null && Objects.equals(t.getProfessor().getId(), user.getId()))
                            || (t.getCurso() != null && t.getCurso().getProfessor() != null
                                && Objects.equals(t.getCurso().getProfessor().getId(), user.getId())))
                    .toList();
        return lista.stream().map(this::mapTurma).toList();
    }

    // --------------------------------------------------------- ciclos acadêmicos

    @GetMapping("/turma/{turmaId}/ciclos")
    public List<Map<String, Object>> listarCiclos(@PathVariable Long turmaId, Authentication auth) {
        Usuario user = professor(auth);
        cicloService.autorizarTurma(turmaId, user);
        return ciclos.findByTurmaIdOrderByDataInicioDesc(turmaId).stream().map(cicloService::mapear).toList();
    }

    @PostMapping("/turma/{turmaId}/ciclos")
    public Map<String, Object> criarCiclo(@PathVariable Long turmaId, @RequestBody Map<String, Object> body, Authentication auth) {
        Usuario user = professor(auth);
        try {
            CicloLetivo ciclo = cicloService.criar(turmaId, str(body, "nome"),
                    java.time.LocalDate.parse(str(body, "dataInicio")),
                    java.time.LocalDate.parse(str(body, "dataFim")), user);
            return cicloService.mapear(ciclo);
        } catch (java.time.format.DateTimeParseException | NullPointerException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use datas válidas no formato AAAA-MM-DD.");
        }
    }

    @PostMapping("/ciclos/{cicloId}/fechar")
    public Map<String, Object> fecharCiclo(@PathVariable Long cicloId, Authentication auth) {
        return cicloService.mapear(cicloService.fechar(cicloId, professor(auth)));
    }

    private boolean pertenceAoCiclo(Long registroCicloId, Long cicloId, boolean semCiclo) {
        if (cicloId == null && !semCiclo) return true;
        return semCiclo ? registroCicloId == null : Objects.equals(registroCicloId, cicloId);
    }

    private Map<String, Object> mapEntrega(EntregaTrabalho entrega) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", entrega.getId());
        item.put("alunoId", entrega.getAluno() == null ? null : entrega.getAluno().getId());
        item.put("alunoNome", entrega.getAluno() == null ? "" : entrega.getAluno().getNome());
        item.put("enviadoEm", entrega.getEnviadoEm() == null ? null : entrega.getEnviadoEm().toString());
        item.put("pontuacao", entrega.getPontuacao());
        item.put("feedback", entrega.getFeedback());
        item.put("corrigida", entrega.getPontuacao() != null);
        return item;
    }

    /** Diário e dashboard acadêmico segregados pelo ciclo escolhido (ou todos/legados). */
    @GetMapping("/turma/{turmaId}")
    public Map<String, Object> diarioDaTurma(@PathVariable Long turmaId,
            @RequestParam(required = false) Long cicloId,
            @RequestParam(defaultValue = "false") boolean semCiclo,
            @RequestParam(required = false) String busca,
            @RequestParam(defaultValue = "nome") String ordenar,
            @RequestParam(defaultValue = "asc") String direcao,
            Authentication auth) {
        Usuario user = professor(auth);
        cicloService.autorizarTurma(turmaId, user);
        if (semCiclo && cicloId != null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecione um ciclo ou os registros sem ciclo.");
        if (cicloId != null) {
            CicloLetivo ciclo = cicloService.obter(cicloId);
            if (!Objects.equals(ciclo.getTurma().getId(), turmaId)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O ciclo não pertence à turma selecionada.");
        }

        List<Aula> todasAulas = aulas.findByTurmaIdOrderByDataAulaAsc(turmaId);
        List<Aula> aulasTurma = todasAulas.stream().filter(a -> pertenceAoCiclo(a.getCiclo() == null ? null : a.getCiclo().getId(), cicloId, semCiclo)).toList();
        List<Long> aulaIds = aulasTurma.stream().map(Aula::getId).toList();
        List<Usuario> todosAlunos = matriculas.findByTurmaIdAndStatus(turmaId, StatusMatricula.ATIVA).stream()
                .map(Matricula::getUsuario).filter(Objects::nonNull).filter(u -> u.getTipo() == TipoUsuario.ALUNO).distinct().toList();
        List<Presenca> registros = aulaIds.isEmpty() ? List.of() : presencas.findByAulaIdIn(aulaIds);
        List<Avaliacao> todasNotas = avaliacoes.findByTurmaId(turmaId);
        List<Avaliacao> notas = todasNotas.stream().filter(n -> pertenceAoCiclo(n.getCiclo() == null ? null : n.getCiclo().getId(), cicloId, semCiclo)).toList();
        List<Trabalho> trabalhosCiclo = trabalhos.findByTurmaId(turmaId).stream()
                .filter(t -> pertenceAoCiclo(t.getCiclo() == null ? null : t.getCiclo().getId(), cicloId, semCiclo)).toList();

        Map<Long, Map<Long, String>> chamada = new LinkedHashMap<>();
        for (Long aulaId : aulaIds) chamada.put(aulaId, new LinkedHashMap<>());
        for (Presenca p : registros) {
            if (p.getAula() == null || p.getUsuario() == null) continue;
            chamada.computeIfAbsent(p.getAula().getId(), k -> new LinkedHashMap<>())
                    .put(p.getUsuario().getId(), p.getStatus() != null ? p.getStatus().name() : "PRESENTE");
        }

        int totalAulasRealizadas = (int) aulasTurma.stream().filter(a -> a.getStatus() == StatusAula.FINALIZADA || a.getStatus() == StatusAula.EM_ANDAMENTO).count();
        int totalTemposRealizados = aulasTurma.stream()
                .filter(a -> a.getStatus() == StatusAula.FINALIZADA || a.getStatus() == StatusAula.EM_ANDAMENTO)
                .mapToInt(Aula::getQuantidadeTempos).sum();
        List<Map<String, Object>> entregasPorTrabalho = new ArrayList<>();
        Map<Long, Map<Long, Map<String, Object>>> entregaAlunoTrabalho = new HashMap<>();
        int entregasRecebidas = 0;
        for (Trabalho trabalho : trabalhosCiclo) {
            List<EntregaTrabalho> listaEntregas = entregas.findByTrabalhoId(trabalho.getId());
            List<Map<String, Object>> mapped = listaEntregas.stream().map(this::mapEntrega).toList();
            for (EntregaTrabalho entrega : listaEntregas) {
                if (entrega.getAluno() != null) entregaAlunoTrabalho.computeIfAbsent(entrega.getAluno().getId(), k -> new HashMap<>()).put(trabalho.getId(), mapEntrega(entrega));
            }
            entregasRecebidas += listaEntregas.size();
            Map<String, Object> trabalhoMap = new LinkedHashMap<>();
            trabalhoMap.put("id", trabalho.getId());
            trabalhoMap.put("titulo", trabalho.getTitulo());
            trabalhoMap.put("descricao", trabalho.getDescricao());
            trabalhoMap.put("pontuacaoMaxima", trabalho.getPontuacaoMaxima());
            trabalhoMap.put("prazoEntrega", trabalho.getPrazoEntrega() == null ? null : trabalho.getPrazoEntrega().toString());
            trabalhoMap.put("cicloId", trabalho.getCiclo() == null ? null : trabalho.getCiclo().getId());
            trabalhoMap.put("trabalhoEquipe", trabalho.isTrabalhoEquipe());
            trabalhoMap.put("entregas", mapped);
            trabalhoMap.put("entregasRecebidas", listaEntregas.size());
            trabalhoMap.put("pendentes", Math.max(0, todosAlunos.size() - listaEntregas.size()));
            entregasPorTrabalho.add(trabalhoMap);
        }

        List<Usuario> alunos = todosAlunos.stream()
                .filter(a -> busca == null || busca.isBlank() || (a.getNome() != null && a.getNome().toLowerCase(Locale.ROOT).contains(busca.trim().toLowerCase(Locale.ROOT))))
                .sorted(Comparator.comparing(a -> a.getNome() == null ? "" : a.getNome(), String.CASE_INSENSITIVE_ORDER)).toList();
        List<Map<String, Object>> resumo = new ArrayList<>();
        for (Usuario aluno : alunos) {
            int presentes = 0, faltas = 0;
            for (Aula aula : aulasTurma) {
                if (aula.getStatus() != StatusAula.FINALIZADA && aula.getStatus() != StatusAula.EM_ANDAMENTO) continue;
                String status = chamada.getOrDefault(aula.getId(), Map.of()).get(aluno.getId());
                if (status == null || "AUSENTE".equals(status)) faltas += aula.getQuantidadeTempos(); else presentes += aula.getQuantidadeTempos();
            }
            List<Avaliacao> doAluno = notas.stream().filter(n -> n.getAluno() != null && Objects.equals(n.getAluno().getId(), aluno.getId())).toList();
            long entregues = trabalhosCiclo.stream().filter(t -> entregaAlunoTrabalho.getOrDefault(aluno.getId(), Map.of()).containsKey(t.getId())).count();
            Map<String, Object> linha = new LinkedHashMap<>();
            linha.put("alunoId", aluno.getId());
            linha.put("nome", aluno.getNome());
            linha.put("email", aluno.getEmail());
            linha.put("presencas", presentes);
            linha.put("faltas", faltas);
            linha.put("frequencia", totalTemposRealizados == 0 ? 0 : Math.round((presentes * 1000.0) / totalTemposRealizados) / 10.0);
            linha.put("presencasTempos", presentes);
            linha.put("faltasTempos", faltas);
            linha.put("totalAvaliacoes", doAluno.size());
            linha.put("media", media(doAluno));
            linha.put("trabalhosEntregues", entregues);
            linha.put("trabalhosPendentes", Math.max(0, trabalhosCiclo.size() - entregues));
            linha.put("situacao", doAluno.isEmpty() ? "SEM NOTAS" : (media(doAluno) >= 6 ? "APROVADO" : "EM RECUPERAÇÃO"));
            resumo.add(linha);
        }
        Comparator<Map<String, Object>> comparator = switch (ordenar == null ? "nome" : ordenar.toLowerCase(Locale.ROOT)) {
            case "media" -> Comparator.comparingDouble(r -> ((Number) r.get("media")).doubleValue());
            case "frequencia" -> Comparator.comparingDouble(r -> ((Number) r.get("frequencia")).doubleValue());
            default -> Comparator.comparing(r -> Objects.toString(r.get("nome"), ""), String.CASE_INSENSITIVE_ORDER);
        };
        if ("desc".equalsIgnoreCase(direcao)) comparator = comparator.reversed();
        resumo.sort(comparator);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("turma", mapTurma(turmas.findById(turmaId).orElseThrow(() -> naoEncontrado("Turma"))));
        out.put("cicloId", cicloId);
        out.put("semCiclo", semCiclo);
        out.put("cicloNome", semCiclo ? "Sem ciclo" : cicloId == null ? "Todos os ciclos" : cicloService.mapear(cicloService.obter(cicloId)).get("nome"));
        out.put("ciclos", ciclos.findByTurmaIdOrderByDataInicioDesc(turmaId).stream().map(cicloService::mapear).toList());
        out.put("aulas", aulasTurma.stream().map(this::mapAula).toList());
        out.put("alunos", todosAlunos.stream().map(a -> Map.of("id", a.getId(), "nome", a.getNome() != null ? a.getNome() : "")).toList());
        out.put("chamada", chamada);
        out.put("avaliacoes", notas.stream().map(this::mapAvaliacao).toList());
        out.put("trabalhos", entregasPorTrabalho);
        out.put("resumo", resumo);
        out.put("totalAulasRealizadas", totalAulasRealizadas);
        out.put("totalTemposRealizados", totalTemposRealizados);
        out.put("mediaTurma", resumo.isEmpty() ? 0 : Math.round(resumo.stream().mapToDouble(r -> ((Number) r.get("media")).doubleValue()).average().orElse(0) * 100) / 100.0);
        out.put("frequenciaMediaTurma", resumo.isEmpty() ? 0 : Math.round(resumo.stream().mapToDouble(r -> ((Number) r.get("frequencia")).doubleValue()).average().orElse(0) * 10) / 10.0);
        out.put("entregasRecebidas", entregasRecebidas);
        out.put("entregasEsperadas", todosAlunos.size() * trabalhosCiclo.size());
        out.put("totalTrabalhos", trabalhosCiclo.size());
        return out;
    }

    @GetMapping("/turma/{turmaId}/aluno/{alunoId}")
    public Map<String, Object> perfilAluno(@PathVariable Long turmaId, @PathVariable Long alunoId,
            @RequestParam(required = false) Long cicloId, @RequestParam(defaultValue = "false") boolean semCiclo, Authentication auth) {
        professor(auth);
        Map<String, Object> diario = diarioDaTurma(turmaId, cicloId, semCiclo, null, "nome", "asc", auth);
        Map<String, Object> resumo = ((List<Map<String, Object>>) diario.get("resumo")).stream()
                .filter(row -> Objects.equals(((Number) row.get("alunoId")).longValue(), alunoId)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aluno não encontrado nesta turma."));
        List<Map<String, Object>> notas = ((List<Map<String, Object>>) diario.get("avaliacoes")).stream()
                .filter(item -> Objects.equals(((Number) item.get("alunoId")).longValue(), alunoId)).toList();
        List<Map<String, Object>> aulasTurma = (List<Map<String, Object>>) diario.get("aulas");
        Map<?, ?> chamada = (Map<?, ?>) diario.get("chamada");
        List<Map<String, Object>> frequencias = aulasTurma.stream().map(aula -> {
            Map<String, Object> item = new LinkedHashMap<>(aula);
            Object porAula = chamada.get(((Number) aula.get("id")).longValue());
            Object status = porAula instanceof Map<?, ?> m ? m.get(alunoId) : null;
            item.put("statusPresenca", status == null ? "AUSENTE" : status);
            return item;
        }).toList();
        List<Map<String, Object>> trabalhosAluno = ((List<Map<String, Object>>) diario.get("trabalhos")).stream().map(t -> {
            Map<String, Object> item = new LinkedHashMap<>(t);
            List<Map<String, Object>> lista = (List<Map<String, Object>>) t.get("entregas");
            item.put("minhaEntrega", lista.stream().filter(e -> Objects.equals(((Number) e.get("alunoId")).longValue(), alunoId)).findFirst().orElse(null));
            item.remove("entregas");
            return item;
        }).toList();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("aluno", resumo);
        out.put("frequencias", frequencias);
        out.put("avaliacoes", notas);
        out.put("trabalhos", trabalhosAluno);
        out.put("cicloId", cicloId);
        return out;
    }

    // ---------------------------------------------------------- registro da aula

    /** Início da aula pelo professor — abre o diário. */
    @PostMapping("/aula/{aulaId}/iniciar")
    public Map<String, Object> iniciar(@PathVariable Long aulaId, Authentication auth) {
        Usuario user = professor(auth);
        aulaAutorizada(aulaId, user);
        return mapAula(aulaService.iniciarAula(aulaId));
    }

    /** Fim da aula — consolida faltas e fecha o diário. */
    @PostMapping("/aula/{aulaId}/finalizar")
    public Map<String, Object> finalizar(@PathVariable Long aulaId, @RequestBody(required = false) Map<String, Object> body,
                                         Authentication auth) {
        Usuario user = professor(auth);
        Aula aula = aulaAutorizada(aulaId, user);
        if (body != null) {
            if (body.containsKey("conteudoMinistrado")) aula.setConteudoMinistrado(str(body, "conteudoMinistrado"));
            if (body.containsKey("observacoes")) aula.setObservacoes(str(body, "observacoes"));
            aulas.save(aula);
        }
        return mapAula(aulaService.finalizarAula(aulaId));
    }

    /** Conteúdo ministrado e observações da aula. */
    @PutMapping("/aula/{aulaId}")
    public Map<String, Object> registrarConteudo(@PathVariable Long aulaId, @RequestBody Map<String, Object> body,
                                                 Authentication auth) {
        Usuario user = professor(auth);
        Aula aula = aulaAutorizada(aulaId, user);
        if (body.containsKey("conteudoMinistrado")) aula.setConteudoMinistrado(str(body, "conteudoMinistrado"));
        if (body.containsKey("observacoes")) aula.setObservacoes(str(body, "observacoes"));
        if (body.containsKey("duracao")) aula.setDuracao(str(body, "duracao"));
        String iniciada = str(body, "iniciadaEm");
        if (iniciada != null) aula.setIniciadaEm(LocalDateTime.parse(iniciada.length() == 16 ? iniciada + ":00" : iniciada));
        String finalizada = str(body, "finalizadaEm");
        if (finalizada != null) aula.setFinalizadaEm(LocalDateTime.parse(finalizada.length() == 16 ? finalizada + ":00" : finalizada));
        return mapAula(aulas.save(aula));
    }

    // -------------------------------------------------------------- chamada

    @PostMapping("/aula/{aulaId}/presenca")
    public Map<String, Object> marcarPresenca(@PathVariable Long aulaId, @RequestBody Map<String, Object> body,
                                              Authentication auth) {
        Usuario user = professor(auth);
        aulaAutorizada(aulaId, user);
        Long alunoId = id(body, "alunoId");
        if (alunoId == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "alunoId é obrigatório");
        String status = str(body, "status");
        StatusPresenca sp = status != null ? StatusPresenca.valueOf(status.toUpperCase()) : StatusPresenca.PRESENTE;
        Presenca p = presencaService.definirStatus(alunoId, aulaId, sp, str(body, "observacao"));
        return Map.of("alunoId", alunoId, "aulaId", aulaId, "status", p.getStatus().name());
    }

    /** Chamada em lote: [{alunoId, status}] */
    @SuppressWarnings("unchecked")
    @PostMapping("/aula/{aulaId}/chamada")
    public Map<String, Object> chamada(@PathVariable Long aulaId, @RequestBody Map<String, Object> body,
                                       Authentication auth) {
        Usuario user = professor(auth);
        aulaAutorizada(aulaId, user);
        Object lista = body.get("registros");
        int total = 0;
        if (lista instanceof List<?> registros) {
            for (Object item : registros) {
                if (!(item instanceof Map)) continue;
                Map<String, Object> reg = (Map<String, Object>) item;
                Long alunoId = id(reg, "alunoId");
                if (alunoId == null) continue;
                String status = str(reg, "status");
                presencaService.definirStatus(alunoId, aulaId,
                        status != null ? StatusPresenca.valueOf(status.toUpperCase()) : StatusPresenca.PRESENTE,
                        str(reg, "observacao"));
                total++;
            }
        }
        return Map.of("aulaId", aulaId, "registros", total);
    }

    // ----------------------------------------------------------- avaliações

    @PostMapping("/avaliacoes")
    public Map<String, Object> criarAvaliacao(@RequestBody Map<String, Object> body, Authentication auth) {
        Usuario user = professor(auth);
        Long alunoId = id(body, "alunoId");
        Long turmaId = id(body, "turmaId");
        Double nota = num(body, "nota");
        if (alunoId == null || turmaId == null || nota == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "alunoId, turmaId e nota são obrigatórios");
        }
        cicloService.autorizarTurma(turmaId, user);
        if (!matriculas.existsByUsuarioIdAndTurmaIdAndStatus(alunoId, turmaId, StatusMatricula.ATIVA))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O aluno não está matriculado nesta turma.");
        Avaliacao a = new Avaliacao();
        a.setAluno(usuarios.findById(alunoId).orElseThrow(() -> naoEncontrado("Aluno")));
        a.setTurma(turmas.findById(turmaId).orElseThrow(() -> naoEncontrado("Turma")));
        Long aulaId = id(body, "aulaId");
        Aula aula = aulaId == null ? null : aulaAutorizada(aulaId, user);
        if (aula != null && (aula.getTurma() == null || !Objects.equals(aula.getTurma().getId(), turmaId))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A aula não pertence à turma selecionada.");
        if (aula != null) a.setAula(aula);
        Long cicloId = id(body, "cicloId");
        boolean semCiclo = Boolean.parseBoolean(str(body, "semCiclo"));
        CicloLetivo ciclo = validarCicloDaTurma(cicloId, turmaId);
        if (ciclo == null && aula != null && aula.getCiclo() != null) ciclo = aula.getCiclo();
        if (ciclo == null && !semCiclo) ciclo = cicloService.cicloAbertoAtual(turmaId);
        if (ciclo == null && !semCiclo && !ciclos.findByTurmaIdOrderByDataInicioDesc(turmaId).isEmpty())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Não há ciclo aberto para receber esta nota.");
        a.setCiclo(ciclo);
        a.setTitulo(Objects.requireNonNullElse(str(body, "titulo"), "Avaliação"));
        a.setTipo(Objects.requireNonNullElse(str(body, "tipo"), "PROVA"));
        a.setNota(nota);
        a.setPeso(Objects.requireNonNullElse(num(body, "peso"), 1.0));
        return mapAvaliacao(avaliacoes.save(a));
    }

    @PutMapping("/avaliacoes/{id}")
    public Map<String, Object> atualizarAvaliacao(@PathVariable Long id, @RequestBody Map<String, Object> body,
                                                  Authentication auth) {
        Usuario user = professor(auth);
        Avaliacao a = avaliacoes.findById(id).orElseThrow(() -> naoEncontrado("Avaliação"));
        cicloService.autorizarTurma(a.getTurma().getId(), user);
        cicloService.exigirAberto(a.getCiclo());
        if (body.containsKey("titulo")) a.setTitulo(str(body, "titulo"));
        if (body.containsKey("tipo")) a.setTipo(str(body, "tipo"));
        if (body.containsKey("nota")) a.setNota(num(body, "nota"));
        if (body.containsKey("peso")) a.setPeso(num(body, "peso"));
        return mapAvaliacao(avaliacoes.save(a));
    }

    @DeleteMapping("/avaliacoes/{id}")
    public ResponseEntity<Void> excluirAvaliacao(@PathVariable Long id, Authentication auth) {
        Usuario user = professor(auth);
        Avaliacao avaliacao = avaliacoes.findById(id).orElseThrow(() -> naoEncontrado("Avaliação"));
        cicloService.autorizarTurma(avaliacao.getTurma().getId(), user);
        cicloService.exigirAberto(avaliacao.getCiclo());
        avaliacoes.delete(avaliacao);
        return ResponseEntity.noContent().build();
    }

    // -------------------------------------------------------------- aluno

    /** Boletim do próprio aluno: frequência, notas e média. */
    @GetMapping("/meu")
    public Map<String, Object> meuBoletim(Authentication auth) {
        Usuario user = autenticado(auth);
        List<Matricula> minhas = matriculas.findByUsuarioId(user.getId()).stream()
                .filter(m -> m.getStatus() == StatusMatricula.ATIVA)
                .toList();
        List<Map<String, Object>> turmasResumo = new ArrayList<>();

        for (Matricula m : minhas) {
            if (m.getTurma() == null) continue;
            Long turmaId = m.getTurma().getId();
            List<Aula> aulasTurma = aulas.findByTurmaIdOrderByDataAulaAsc(turmaId).stream()
                    .filter(a -> a.getStatus() == StatusAula.FINALIZADA || a.getStatus() == StatusAula.EM_ANDAMENTO)
                    .toList();
            List<Long> ids = aulasTurma.stream().map(Aula::getId).toList();
            List<Presenca> registrosAluno = ids.isEmpty() ? List.of() : presencas.findByAulaIdIn(ids).stream()
                    .filter(p -> p.getUsuario() != null && Objects.equals(p.getUsuario().getId(), user.getId()))
                    .toList();
            Set<Long> presentes = new HashSet<>();
            registrosAluno.stream().filter(p -> p.getStatus() != StatusPresenca.AUSENTE)
                    .forEach(p -> presentes.add(p.getAula().getId()));
            List<Avaliacao> notas = avaliacoes.findByAlunoIdAndTurmaId(user.getId(), turmaId);
            List<Map<String, Object>> frequencias = aulasTurma.stream().map(aula -> {
                String status = chamadaDaAula(registrosAluno, aula.getId());
                Map<String, Object> registro = new LinkedHashMap<>();
                registro.put("aulaId", aula.getId());
                registro.put("titulo", aula.getTitulo());
                registro.put("dataAula", aula.getDataAula() != null ? aula.getDataAula().toString() : null);
                registro.put("quantidadeTempos", aula.getQuantidadeTempos());
                registro.put("status", status);
                return registro;
            }).toList();

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("turma", mapTurma(m.getTurma()));
            int totalTempos = aulasTurma.stream().mapToInt(Aula::getQuantidadeTempos).sum();
            int presencasTempos = registrosAluno.stream().filter(p -> p.getStatus() != StatusPresenca.AUSENTE)
                    .mapToInt(p -> p.getAula() == null ? 0 : p.getAula().getQuantidadeTempos()).sum();
            item.put("aulasRealizadas", aulasTurma.size());
            item.put("temposRealizados", totalTempos);
            item.put("presencas", presencasTempos);
            item.put("faltas", Math.max(0, totalTempos - presencasTempos));
            item.put("frequencia", totalTempos == 0 ? 0 : Math.round((presencasTempos * 1000.0) / totalTempos) / 10.0);
            item.put("avaliacoes", notas.stream().map(this::mapAvaliacao).toList());
            item.put("frequencias", frequencias);
            item.put("media", media(notas));
            item.put("ciclos", ciclosDoBoletimAluno(turmaId, user));
            item.put("trabalhos", trabalhos.findByTurmaId(turmaId).stream().map(trabalho -> {
                Map<String, Object> trabalhoMap = new LinkedHashMap<>();
                trabalhoMap.put("id", trabalho.getId()); trabalhoMap.put("titulo", trabalho.getTitulo());
                trabalhoMap.put("cicloId", trabalho.getCiclo() == null ? null : trabalho.getCiclo().getId());
                trabalhoMap.put("pontuacaoMaxima", trabalho.getPontuacaoMaxima());
                EntregaTrabalho entrega = entregas.findFirstByTrabalhoIdAndAlunoIdOrderByEnviadoEmDesc(trabalho.getId(), user.getId()).orElse(null);
                trabalhoMap.put("minhaEntrega", entrega == null ? null : mapEntrega(entrega));
                return trabalhoMap;
            }).toList());
            turmasResumo.add(item);
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("aluno", Map.of("id", user.getId(), "nome", user.getNome() != null ? user.getNome() : ""));
        out.put("turmas", turmasResumo);
        return out;
    }

    private List<Map<String, Object>> ciclosDoBoletimAluno(Long turmaId, Usuario aluno) {
        List<CicloLetivo> listaCiclos = new ArrayList<>(ciclos.findByTurmaIdOrderByDataInicioDesc(turmaId));
        List<Aula> todasAulas = aulas.findByTurmaIdOrderByDataAulaAsc(turmaId).stream()
                .filter(a -> a.getStatus() == StatusAula.FINALIZADA || a.getStatus() == StatusAula.EM_ANDAMENTO).toList();
        List<Avaliacao> todasNotas = avaliacoes.findByAlunoIdAndTurmaId(aluno.getId(), turmaId);
        List<Trabalho> todosTrabalhos = trabalhos.findByTurmaId(turmaId);
        boolean temSemCiclo = todasAulas.stream().anyMatch(a -> a.getCiclo() == null)
                || todasNotas.stream().anyMatch(n -> n.getCiclo() == null)
                || todosTrabalhos.stream().anyMatch(t -> t.getCiclo() == null);
        List<Map<String, Object>> resultado = new ArrayList<>();
        List<CicloLetivo> fontes = listaCiclos;
        for (CicloLetivo ciclo : fontes) {
            resultado.add(resumoAlunoNoCiclo(ciclo, ciclo.getId(), ciclo.getNome(), todasAulas.stream()
                    .filter(a -> a.getCiclo() != null && Objects.equals(a.getCiclo().getId(), ciclo.getId())).toList(),
                    todasNotas.stream().filter(n -> n.getCiclo() != null && Objects.equals(n.getCiclo().getId(), ciclo.getId())).toList(),
                    todosTrabalhos.stream().filter(t -> t.getCiclo() != null && Objects.equals(t.getCiclo().getId(), ciclo.getId())).toList(), aluno));
        }
        if (temSemCiclo) {
            resultado.add(resumoAlunoNoCiclo(null, null, "Sem ciclo", todasAulas.stream().filter(a -> a.getCiclo() == null).toList(),
                    todasNotas.stream().filter(n -> n.getCiclo() == null).toList(),
                    todosTrabalhos.stream().filter(t -> t.getCiclo() == null).toList(), aluno));
        }
        return resultado;
    }

    private Map<String, Object> resumoAlunoNoCiclo(CicloLetivo ciclo, Long cicloId, String nome,
            List<Aula> aulasCiclo, List<Avaliacao> notasCiclo, List<Trabalho> trabalhosCiclo, Usuario aluno) {
        List<Long> ids = aulasCiclo.stream().map(Aula::getId).toList();
        List<Presenca> presentes = ids.isEmpty() ? List.of() : presencas.findByAulaIdIn(ids).stream()
                .filter(p -> p.getUsuario() != null && Objects.equals(p.getUsuario().getId(), aluno.getId())).toList();
        int totalTempos = aulasCiclo.stream().mapToInt(Aula::getQuantidadeTempos).sum();
        long presencasAluno = presentes.stream().filter(p -> p.getStatus() != StatusPresenca.AUSENTE)
                .mapToInt(p -> p.getAula() == null ? 0 : p.getAula().getQuantidadeTempos()).sum();
        long faltas = Math.max(0, totalTempos - presencasAluno);
        List<Map<String, Object>> trabalhosMap = trabalhosCiclo.stream().map(trabalho -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", trabalho.getId()); item.put("titulo", trabalho.getTitulo()); item.put("pontuacaoMaxima", trabalho.getPontuacaoMaxima());
            EntregaTrabalho entrega = entregas.findFirstByTrabalhoIdAndAlunoIdOrderByEnviadoEmDesc(trabalho.getId(), aluno.getId()).orElse(null);
            if (entrega == null) item.put("minhaEntrega", null);
            else item.put("minhaEntrega", Map.of("pontuacao", entrega.getPontuacao() == null ? 0 : entrega.getPontuacao(),
                    "feedback", entrega.getFeedback() == null ? "" : entrega.getFeedback(),
                    "enviadoEm", entrega.getEnviadoEm() == null ? "" : entrega.getEnviadoEm().toString(), "corrigida", entrega.getPontuacao() != null));
            return item;
        }).toList();
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", cicloId); item.put("nome", nome); item.put("fechado", ciclo != null && ciclo.isFechado());
        item.put("aulasRealizadas", aulasCiclo.size()); item.put("temposRealizados", totalTempos); item.put("presencas", presencasAluno); item.put("faltas", faltas);
        item.put("frequencia", totalTempos == 0 ? 0 : Math.round((presencasAluno * 1000.0) / totalTempos) / 10.0);
        item.put("avaliacoes", notasCiclo.stream().map(this::mapAvaliacao).toList()); item.put("media", media(notasCiclo));
        item.put("trabalhos", trabalhosMap); return item;
    }

    private String chamadaDaAula(List<Presenca> registros, Long aulaId) {
        return registros.stream()
                .filter(p -> p.getAula() != null && p.getAula().getId().equals(aulaId))
                .map(p -> p.getStatus() == null ? "PRESENTE" : p.getStatus().name())
                .findFirst()
                .orElse("AUSENTE");
    }

    @GetMapping("/turma/{turmaId}/relatorio.pdf")
    public ResponseEntity<byte[]> relatorioPdf(@PathVariable Long turmaId,
            @RequestParam(required = false) Long cicloId, @RequestParam(defaultValue = "false") boolean semCiclo,
            Authentication auth) {
        professor(auth);
        Map<String, Object> dados = diarioDaTurma(turmaId, cicloId, semCiclo, null, "nome", "asc", auth);
        byte[] pdf = relatorioPdf.gerar(dados);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=diario-turma-" + turmaId + ".pdf")
                .body(pdf);
    }
}
