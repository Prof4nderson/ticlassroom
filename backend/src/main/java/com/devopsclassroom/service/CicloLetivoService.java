package com.devopsclassroom.service;

import com.devopsclassroom.entity.*;
import com.devopsclassroom.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

@Service
public class CicloLetivoService {
    private final CicloLetivoRepository ciclos;
    private final TurmaRepository turmas;
    private final AulaRepository aulas;
    private final AvaliacaoRepository avaliacoes;
    private final TrabalhoRepository trabalhos;

    public CicloLetivoService(CicloLetivoRepository ciclos, TurmaRepository turmas, AulaRepository aulas,
                              AvaliacaoRepository avaliacoes, TrabalhoRepository trabalhos) {
        this.ciclos = ciclos;
        this.turmas = turmas;
        this.aulas = aulas;
        this.avaliacoes = avaliacoes;
        this.trabalhos = trabalhos;
    }

    @Transactional(readOnly = true)
    public void autorizarTurma(Long turmaId, Usuario usuario) {
        Turma turma = turmas.findById(turmaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Turma não encontrada."));
        if (usuario.getTipo() == TipoUsuario.ADMIN) return;
        Long professorId = turma.getProfessor() != null ? turma.getProfessor().getId() : null;
        Long cursoProfessorId = turma.getCurso() != null && turma.getCurso().getProfessor() != null
                ? turma.getCurso().getProfessor().getId() : null;
        if (usuario.getTipo() != TipoUsuario.PROFESSOR
                || (!Objects.equals(usuario.getId(), professorId) && !Objects.equals(usuario.getId(), cursoProfessorId))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Esta turma não pertence ao professor autenticado.");
        }
    }

    @Transactional
    public CicloLetivo criar(Long turmaId, String nome, LocalDate inicio, LocalDate fim, Usuario professor) {
        autorizarTurma(turmaId, professor);
        if (nome == null || nome.isBlank() || nome.trim().length() > 100 || inicio == null || fim == null || fim.isBefore(inicio)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe nome e intervalo válido para o ciclo.");
        }
        if (ciclos.existsByTurmaIdAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(turmaId, fim, inicio)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "As datas deste ciclo se sobrepõem a outro ciclo da turma.");
        }
        CicloLetivo ciclo = new CicloLetivo();
        ciclo.setTurma(turmas.findById(turmaId).orElseThrow());
        ciclo.setNome(nome.trim());
        ciclo.setDataInicio(inicio);
        ciclo.setDataFim(fim);
        ciclo = ciclos.save(ciclo);
        for (Aula aula : aulas.findByTurmaIdOrderByDataAulaAsc(turmaId)) {
            if (aula.getCiclo() == null && aula.getDataAula() != null
                    && !aula.getDataAula().toLocalDate().isBefore(inicio)
                    && !aula.getDataAula().toLocalDate().isAfter(fim)) aula.setCiclo(ciclo);
        }
        for (Avaliacao avaliacao : avaliacoes.findByTurmaId(turmaId)) {
            boolean naData = avaliacao.getCriadoEm() != null
                    && !avaliacao.getCriadoEm().toLocalDate().isBefore(inicio)
                    && !avaliacao.getCriadoEm().toLocalDate().isAfter(fim);
            boolean aulaNoCiclo = avaliacao.getAula() != null && avaliacao.getAula().getCiclo() != null
                    && Objects.equals(avaliacao.getAula().getCiclo().getId(), ciclo.getId());
            if (avaliacao.getCiclo() == null && (naData || aulaNoCiclo)) avaliacao.setCiclo(ciclo);
        }
        for (Trabalho trabalho : trabalhos.findByTurmaId(turmaId)) {
            boolean noPrazo = trabalho.getPrazoEntrega() != null
                    && !trabalho.getPrazoEntrega().toLocalDate().isBefore(inicio)
                    && !trabalho.getPrazoEntrega().toLocalDate().isAfter(fim);
            if (trabalho.getCiclo() == null && noPrazo) trabalho.setCiclo(ciclo);
        }
        return ciclo;
    }

    @Transactional
    public CicloLetivo fechar(Long cicloId, Usuario professor) {
        CicloLetivo ciclo = obter(cicloId);
        autorizarTurma(ciclo.getTurma().getId(), professor);
        if (aulas.findByTurmaIdOrderByDataAulaAsc(ciclo.getTurma().getId()).stream()
                .anyMatch(a -> a.getCiclo() != null && Objects.equals(a.getCiclo().getId(), cicloId)
                        && a.getStatus() == StatusAula.EM_ANDAMENTO)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Finalize a aula em andamento antes de fechar este ciclo.");
        }
        if (!ciclo.isFechado()) {
            ciclo.setFechado(true);
            ciclo.setFechadoEm(LocalDateTime.now());
            ciclo.setFechadoPor(professor);
        }
        return ciclos.save(ciclo);
    }

    @Transactional(readOnly = true)
    public CicloLetivo obter(Long id) {
        return ciclos.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ciclo não encontrado."));
    }

    @Transactional(readOnly = true)
    public CicloLetivo cicloAbertoNaData(Long turmaId, LocalDate data) {
        if (turmaId == null || data == null) return null;
        return ciclos.findByTurmaIdAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(turmaId, data, data).stream()
                .filter(c -> !c.isFechado()).findFirst().orElse(null);
    }

    @Transactional(readOnly = true)
    public CicloLetivo cicloAbertoAtual(Long turmaId) {
        return ciclos.findFirstByTurmaIdAndFechadoFalseOrderByDataInicioDesc(turmaId).orElse(null);
    }

    public void exigirAberto(CicloLetivo ciclo) {
        if (ciclo != null && ciclo.isFechado()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "O ciclo está fechado; não é possível alterar seus registros.");
        }
    }

    public Map<String, Object> mapear(CicloLetivo ciclo) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", ciclo.getId());
        result.put("turmaId", ciclo.getTurma().getId());
        result.put("nome", ciclo.getNome());
        result.put("dataInicio", ciclo.getDataInicio().toString());
        result.put("dataFim", ciclo.getDataFim().toString());
        result.put("fechado", ciclo.isFechado());
        result.put("fechadoEm", ciclo.getFechadoEm() == null ? null : ciclo.getFechadoEm().toString());
        result.put("fechadoPor", ciclo.getFechadoPor() == null ? null : ciclo.getFechadoPor().getNome());
        return result;
    }
}
