package com.devopsclassroom.controller;

import com.devopsclassroom.entity.*;
import com.devopsclassroom.repository.*;
import com.devopsclassroom.service.CicloLetivoService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/aprendizado")
public class LearningController {
    private final TrilhaRepository trilhas;
    private final TrabalhoRepository trabalhos;
    private final EntregaTrabalhoRepository entregas;
    private final EquipeRepository equipes;
    private final TurmaRepository turmas;
    private final UsuarioRepository usuarios;
    private final MatriculaRepository matriculas;
    private final CicloLetivoService cicloService;
    public LearningController(TrilhaRepository trilhas, TrabalhoRepository trabalhos, EntregaTrabalhoRepository entregas,
                              EquipeRepository equipes, TurmaRepository turmas, UsuarioRepository usuarios,
                              MatriculaRepository matriculas, CicloLetivoService cicloService) {
        this.trilhas=trilhas; this.trabalhos=trabalhos; this.entregas=entregas; this.equipes=equipes; this.turmas=turmas; this.usuarios=usuarios;
        this.matriculas=matriculas; this.cicloService=cicloService;
    }
    private Usuario user(Authentication auth) { return (Usuario) auth.getPrincipal(); }
    private void professor(Authentication auth) { if (user(auth).getTipo()!=TipoUsuario.PROFESSOR && user(auth).getTipo()!=TipoUsuario.ADMIN) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Acesso permitido somente ao professor"); }
    private void autorizarTrabalho(Trabalho trabalho, Authentication auth) {
        Usuario usuario=user(auth);
        if (usuario.getTipo()==TipoUsuario.ADMIN) return;
        if (usuario.getTipo()==TipoUsuario.PROFESSOR) { cicloService.autorizarTurma(trabalho.getTurma().getId(), usuario); return; }
        if (!matriculas.existsByUsuarioIdAndTurmaIdAndStatus(usuario.getId(),trabalho.getTurma().getId(),StatusMatricula.ATIVA))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Trabalho disponível somente aos alunos matriculados na turma.");
    }
    @GetMapping("/trilhas") public List<Trilha> trilhas() { return trilhas.findAll().stream().filter(Trilha::isAtiva).toList(); }
    @PostMapping("/trilhas") public Trilha criarTrilha(@RequestBody Trilha item, Authentication auth) { professor(auth); item.setId(null); item.setProfessor(user(auth)); return trilhas.save(item); }
    @PutMapping("/trilhas/{id}") public ResponseEntity<Trilha> editarTrilha(@PathVariable Long id,@RequestBody Trilha item,Authentication auth){ professor(auth); return trilhas.findById(id).map(old->{old.setTitulo(item.getTitulo());old.setDescricao(item.getDescricao());old.setConteudoJson(item.getConteudoJson());old.setAtiva(item.isAtiva());return ResponseEntity.ok(trilhas.save(old));}).orElse(ResponseEntity.notFound().build()); }
    @DeleteMapping("/trilhas/{id}") public ResponseEntity<Void> excluirTrilha(@PathVariable Long id,Authentication auth){ professor(auth); if(!trilhas.existsById(id))return ResponseEntity.notFound().build();trilhas.deleteById(id);return ResponseEntity.noContent().build(); }
    @GetMapping("/turmas/{turmaId}/trabalhos") public List<Trabalho> trabalhos(@PathVariable Long turmaId,Authentication auth){
        Usuario usuario=user(auth);
        if(usuario.getTipo()==TipoUsuario.PROFESSOR||usuario.getTipo()==TipoUsuario.ADMIN) cicloService.autorizarTurma(turmaId,usuario);
        else if(!matriculas.existsByUsuarioIdAndTurmaIdAndStatus(usuario.getId(),turmaId,StatusMatricula.ATIVA)) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Turma não autorizada.");
        return trabalhos.findByTurmaId(turmaId);
    }
    @PostMapping("/turmas/{turmaId}/trabalhos") public Trabalho criarTrabalho(@PathVariable Long turmaId,@RequestBody Trabalho item,Authentication auth){
        professor(auth); Usuario professor=user(auth); cicloService.autorizarTurma(turmaId,professor);
        item.setId(null); item.setTurma(turmas.findById(turmaId).orElseThrow(()->new RuntimeException("Turma não encontrada"))); item.setProfessor(professor);
        CicloLetivo ciclo=item.getPrazoEntrega()==null?cicloService.cicloAbertoAtual(turmaId):cicloService.cicloAbertoNaData(turmaId,item.getPrazoEntrega().toLocalDate());
        if(ciclo==null) ciclo=cicloService.cicloAbertoAtual(turmaId);
        cicloService.exigirAberto(ciclo); item.setCiclo(ciclo); return trabalhos.save(item);
    }
    @PutMapping("/trabalhos/{id}") public ResponseEntity<Trabalho> editarTrabalho(@PathVariable Long id,@RequestBody Trabalho item,Authentication auth){
        professor(auth); Trabalho old=trabalhos.findById(id).orElseThrow(()->new RuntimeException("Trabalho não encontrado")); cicloService.autorizarTurma(old.getTurma().getId(),user(auth)); cicloService.exigirAberto(old.getCiclo());
        old.setTitulo(item.getTitulo()); old.setDescricao(item.getDescricao()); old.setPontuacaoMaxima(item.getPontuacaoMaxima()); old.setPrazoEntrega(item.getPrazoEntrega()); old.setTrabalhoEquipe(item.isTrabalhoEquipe()); old.setChecklistJson(item.getChecklistJson());
        return ResponseEntity.ok(trabalhos.save(old));
    }
    @DeleteMapping("/trabalhos/{id}") public ResponseEntity<Void> excluirTrabalho(@PathVariable Long id,Authentication auth){
        professor(auth); Trabalho trabalho=trabalhos.findById(id).orElseThrow(()->new RuntimeException("Trabalho não encontrado")); cicloService.autorizarTurma(trabalho.getTurma().getId(),user(auth)); cicloService.exigirAberto(trabalho.getCiclo()); trabalhos.delete(trabalho); return ResponseEntity.noContent().build();
    }
    @GetMapping("/trabalhos/{id}/entregas") public List<EntregaTrabalho> entregas(@PathVariable Long id,Authentication auth){
        professor(auth); Trabalho trabalho=trabalhos.findById(id).orElseThrow(()->new RuntimeException("Trabalho não encontrado")); cicloService.autorizarTurma(trabalho.getTurma().getId(),user(auth)); return entregas.findByTrabalhoId(id);
    }
    @PostMapping("/trabalhos/{id}/entregas") public EntregaTrabalho entregar(@PathVariable Long id,@RequestBody Map<String,String> body,Authentication auth){
        Trabalho trabalho=trabalhos.findById(id).orElseThrow(()->new RuntimeException("Trabalho não encontrado")); Usuario aluno=user(auth);
        if(aluno.getTipo()!=TipoUsuario.ALUNO) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Somente alunos podem entregar trabalhos.");
        autorizarTrabalho(trabalho,auth); cicloService.exigirAberto(trabalho.getCiclo());
        EntregaTrabalho item=entregas.findFirstByTrabalhoIdAndAlunoIdOrderByEnviadoEmDesc(id,aluno.getId()).orElseGet(EntregaTrabalho::new);
        item.setTrabalho(trabalho); item.setAluno(aluno); item.setConteudo(body.getOrDefault("conteudo", "")); return entregas.save(item);
    }
    private int trabalhoMaximo(Trabalho trabalho) { return trabalho.getPontuacaoMaxima() == null ? 100 : trabalho.getPontuacaoMaxima(); }
    @PatchMapping("/entregas/{id}/avaliar") public EntregaTrabalho avaliar(@PathVariable Long id,@RequestBody Map<String,Object> body,Authentication auth){
        professor(auth); EntregaTrabalho item=entregas.findById(id).orElseThrow(()->new RuntimeException("Entrega não encontrada")); autorizarTrabalho(item.getTrabalho(),auth); cicloService.exigirAberto(item.getTrabalho().getCiclo());
        int nota = Integer.parseInt(String.valueOf(body.getOrDefault("pontuacao", 0)));
        if (nota < 0 || nota > trabalhoMaximo(item.getTrabalho())) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, "A pontuação deve estar entre zero e o máximo do trabalho.");
        item.setPontuacao(nota); item.setFeedback(String.valueOf(body.getOrDefault("feedback", ""))); return entregas.save(item);
    }
    @GetMapping("/turmas/{turmaId}/equipes") public List<Equipe> equipes(@PathVariable Long turmaId,Authentication auth){return equipes.findByTurmaId(turmaId);}
    @PostMapping("/turmas/{turmaId}/equipes") public Equipe criarEquipe(@PathVariable Long turmaId,@RequestBody Equipe item,Authentication auth){item.setId(null);item.setTurma(turmas.findById(turmaId).orElseThrow(()->new RuntimeException("Turma não encontrada")));if(item.getAlunos()!=null&&!item.getAlunos().stream().allMatch(a->a.getTipo()==TipoUsuario.ALUNO))throw new RuntimeException("Equipes aceitam somente alunos");return equipes.save(item);}
    @PatchMapping("/equipes/{id}/checklist") public Equipe atualizarChecklist(@PathVariable Long id,@RequestBody Map<String,String> body,Authentication auth){Equipe item=equipes.findById(id).orElseThrow(()->new RuntimeException("Equipe não encontrada"));item.setChecklistJson(body.getOrDefault("checklistJson", "[]"));return equipes.save(item);}
}
