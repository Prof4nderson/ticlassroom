package com.devopsclassroom.controller;

import com.devopsclassroom.entity.Aula;
import com.devopsclassroom.repository.AulaRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Dados mínimos e não sensíveis para a tela pública de login. */
@RestController
@RequestMapping("/api/publico/aulas")
public class PublicoAulaController {
    private final AulaRepository aulas;

    public PublicoAulaController(AulaRepository aulas) {
        this.aulas = aulas;
    }

    @GetMapping("/em-andamento")
    public List<Map<String, Object>> emAndamento() {
        return aulas.findByStatus(com.devopsclassroom.entity.StatusAula.EM_ANDAMENTO).stream()
                .map(this::mapear)
                .toList();
    }

    @GetMapping("/cursos-disponiveis")
    public List<Map<String, Object>> cursosDisponiveis() {
        Map<Long, Map<String, Object>> agrupados = new LinkedHashMap<>();
        for (Aula aula : aulas.findByStatus(com.devopsclassroom.entity.StatusAula.EM_ANDAMENTO)) {
            if (aula.getCurso() == null) continue;
            Long cursoId = aula.getCurso().getId();
            Map<String, Object> curso = agrupados.computeIfAbsent(cursoId, id -> {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("id", id);
                item.put("nome", aula.getCurso().getNome());
                item.put("codigo", aula.getCurso().getCodigo());
                item.put("turmas", new java.util.ArrayList<Map<String, Object>>());
                return item;
            });
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> turmas = (List<Map<String, Object>>) curso.get("turmas");
            Map<String, Object> turma = new LinkedHashMap<>();
            turma.put("id", aula.getTurma() == null ? null : aula.getTurma().getId());
            turma.put("nome", aula.getTurma() == null ? "Turma em andamento" :
                    (aula.getTurma().getNome() == null ? aula.getTurma().getCodigo() : aula.getTurma().getNome()));
            turma.put("aula", aula.getTitulo());
            turma.put("duracao", aula.getDuracao());
            turmas.add(turma);
        }
        return new java.util.ArrayList<>(agrupados.values());
    }

    private Map<String, Object> mapear(Aula aula) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", aula.getId());
        item.put("titulo", aula.getTitulo());
        item.put("descricao", aula.getDescricao());
        item.put("duracao", aula.getDuracao());
        item.put("dataAula", aula.getDataAula());
        item.put("iniciadaEm", aula.getIniciadaEm());
        item.put("cursoNome", aula.getCurso() != null ? aula.getCurso().getNome() : null);
        item.put("turmaNome", aula.getTurma() != null ? aula.getTurma().getNome() : null);
        return item;
    }
}
