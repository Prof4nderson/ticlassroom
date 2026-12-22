package com.devopsclassroom.service;

import com.devopsclassroom.dto.AulaRequest;
import com.devopsclassroom.entity.*;
import com.devopsclassroom.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AulaService {

    private final AulaRepository aulaRepository;
    private final CursoRepository cursoRepository;
    private final TurmaRepository turmaRepository;
    private final MatriculaRepository matriculaRepository;
    private final PresencaRepository presencaRepository;
    private final CicloLetivoService cicloService;

    public AulaService(AulaRepository aulaRepository, CursoRepository cursoRepository,
                       TurmaRepository turmaRepository, MatriculaRepository matriculaRepository,
                       PresencaRepository presencaRepository, CicloLetivoService cicloService) {
        this.aulaRepository = aulaRepository;
        this.cursoRepository = cursoRepository;
        this.turmaRepository = turmaRepository;
        this.matriculaRepository = matriculaRepository;
        this.presencaRepository = presencaRepository;
        this.cicloService = cicloService;
    }

    @Transactional
    public Aula criarAula(AulaRequest request) {
        Curso curso = cursoRepository.findById(request.getCursoId())
                .orElseThrow(() -> new RuntimeException("Curso não encontrado"));

        Aula aula = new Aula();
        aula.setCurso(curso);
        if (request.getTurmaId() != null) {
            aula.setTurma(turmaRepository.findById(request.getTurmaId())
                    .orElseThrow(() -> new RuntimeException("Turma não encontrada")));
        }
        aula.setTitulo(request.getTitulo());
        aula.setDescricao(request.getDescricao());
        if (request.getDataAula() != null) {
            String data = request.getDataAula();
            aula.setDataAula(LocalDateTime.parse(data.length() == 16 ? data + ":00" : data));
        }
        aula.setDuracao(request.getDuracao());
        aula.setQuantidadeTempos(request.getQuantidadeTempos());
        if (aula.getTurma() != null && aula.getDataAula() != null) {
            aula.setCiclo(cicloService.cicloAbertoNaData(aula.getTurma().getId(), aula.getDataAula().toLocalDate()));
        }
        if (request.getStatus() != null) {
            aula.setStatus(StatusAula.valueOf(request.getStatus().toUpperCase()));
        }

        return aulaRepository.save(aula);
    }

    public List<Aula> listarAulasPorCurso(Long cursoId) {
        return aulaRepository.findByCursoId(cursoId);
    }

    public List<Aula> listarAulasPorTurma(Long turmaId) {
        return aulaRepository.findByTurmaIdOrderByDataAulaAsc(turmaId);
    }

    public List<Aula> listarTodas() {
        return aulaRepository.findAll();
    }

    public Aula buscarAula(Long id) {
        return aulaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Aula não encontrada"));
    }

    /** Inicia a aula: libera o chat, a chamada e o preenchimento do diário. */
    @Transactional
    public Aula iniciarAula(Long aulaId) {
        Aula aula = buscarAula(aulaId);
        cicloService.exigirAberto(aula.getCiclo());
        aula.setStatus(StatusAula.EM_ANDAMENTO);
        if (aula.getIniciadaEm() == null) aula.setIniciadaEm(LocalDateTime.now());
        aula.setFinalizadaEm(null);
        return aulaRepository.save(aula);
    }

    /**
     * Finaliza a aula, fecha o diário e consolida a chamada: todo aluno
     * matriculado na turma que não registrou presença é marcado como AUSENTE.
     */
    @Transactional
    public Aula finalizarAula(Long aulaId) {
        Aula aula = buscarAula(aulaId);
        cicloService.exigirAberto(aula.getCiclo());
        aula.setStatus(StatusAula.FINALIZADA);
        aula.setFinalizadaEm(LocalDateTime.now());
        if (aula.getIniciadaEm() == null) aula.setIniciadaEm(aula.getDataAula() != null ? aula.getDataAula() : LocalDateTime.now());
        consolidarFaltas(aula);
        return aulaRepository.save(aula);
    }

    private void consolidarFaltas(Aula aula) {
        if (aula.getTurma() == null) return;
        Set<Long> jaRegistrados = presencaRepository.findByAulaId(aula.getId()).stream()
                .map(p -> p.getUsuario().getId())
                .collect(Collectors.toSet());

        List<Matricula> matriculas = matriculaRepository.findByTurmaIdAndStatus(
                aula.getTurma().getId(), StatusMatricula.ATIVA);

        for (Matricula matricula : matriculas) {
            Usuario aluno = matricula.getUsuario();
            if (aluno == null || jaRegistrados.contains(aluno.getId())) continue;
            if (aluno.getTipo() != TipoUsuario.ALUNO) continue;
            Presenca falta = new Presenca();
            falta.setAula(aula);
            falta.setUsuario(aluno);
            falta.setStatus(StatusPresenca.AUSENTE);
            presencaRepository.save(falta);
        }
    }

    private LocalDateTime parseData(String data) {
        if (data == null || data.isBlank()) return null;
        return LocalDateTime.parse(data.length() == 16 ? data + ":00" : data);
    }

    /** Atualiza uma aula planejada (planner do professor). */
    @Transactional
    public Aula atualizarAula(Long id, AulaRequest request) {
        Aula aula = buscarAula(id);
        cicloService.exigirAberto(aula.getCiclo());
        if (request.getCursoId() != null) {
            aula.setCurso(cursoRepository.findById(request.getCursoId())
                    .orElseThrow(() -> new RuntimeException("Curso não encontrado")));
        }
        if (request.getTurmaId() != null) {
            aula.setTurma(turmaRepository.findById(request.getTurmaId())
                    .orElseThrow(() -> new RuntimeException("Turma não encontrada")));
        }
        if (request.getTitulo() != null) aula.setTitulo(request.getTitulo());
        aula.setDescricao(request.getDescricao());
        LocalDateTime data = parseData(request.getDataAula());
        if (data != null) aula.setDataAula(data);
        if (request.getDuracao() != null) aula.setDuracao(request.getDuracao());
        if (request.getQuantidadeTempos() != null) aula.setQuantidadeTempos(request.getQuantidadeTempos());
        if (aula.getTurma() != null && aula.getDataAula() != null && aula.getCiclo() == null) {
            aula.setCiclo(cicloService.cicloAbertoNaData(aula.getTurma().getId(), aula.getDataAula().toLocalDate()));
        }
        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            aula.setStatus(StatusAula.valueOf(request.getStatus().toUpperCase()));
        }
        return aulaRepository.save(aula);
    }

    @Transactional
    public void excluirAula(Long id) {
        Aula aula = buscarAula(id);
        cicloService.exigirAberto(aula.getCiclo());
        aulaRepository.delete(aula);
    }

    /** Aulas de um intervalo (calendário). Aulas sem data não entram na agenda. */
    public List<Aula> listarAgenda(LocalDateTime inicio, LocalDateTime fim) {
        return aulaRepository.findByDataAulaBetweenOrderByDataAulaAsc(inicio, fim);
    }

    public List<Aula> listarAulasEmAndamento() {
        return aulaRepository.findByStatus(StatusAula.EM_ANDAMENTO);
    }

    /** Replica aulas agendadas de uma semana para outra, mantendo curso, turma e horários. */
    @Transactional
    public List<Aula> replicarSemana(LocalDate origemInicio, LocalDate destinoInicio) {
        LocalDateTime origemDe = origemInicio.atStartOfDay();
        LocalDateTime origemAte = origemInicio.plusDays(7).atStartOfDay().minusNanos(1);
        long deslocamento = java.time.temporal.ChronoUnit.DAYS.between(origemInicio, destinoInicio);
        List<Aula> origem = aulaRepository.findByDataAulaBetweenOrderByDataAulaAsc(origemDe, origemAte);
        return origem.stream()
                .filter(aula -> aula.getStatus() != StatusAula.CANCELADA)
                .map(aula -> {
                    Aula copia = new Aula();
                    copia.setCurso(aula.getCurso());
                    copia.setTurma(aula.getTurma());
                    copia.setTitulo(aula.getTitulo());
                    copia.setDescricao(aula.getDescricao());
                    copia.setDuracao(aula.getDuracao());
                    copia.setQuantidadeTempos(aula.getQuantidadeTempos());
                    copia.setStatus(StatusAula.AGENDADA);
                    copia.setDataAula(aula.getDataAula() == null ? null : aula.getDataAula().plusDays(deslocamento));
                    return aulaRepository.save(copia);
                })
                .toList();
    }
}
