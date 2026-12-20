package com.devopsclassroom.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "trabalhos")
public class Trabalho {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 180)
    private String titulo;
    @Column(length = 2000)
    private String descricao;
    @Column(name = "pontuacao_maxima", nullable = false)
    private Integer pontuacaoMaxima = 100;
    @Column(name = "prazo_entrega")
    private LocalDateTime prazoEntrega;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "turma_id", nullable = false)
    @JsonIgnore
    private Turma turma;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "professor_id", nullable = false)
    @JsonIgnore
    private Usuario professor;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ciclo_id")
    @JsonIgnore
    private CicloLetivo ciclo;
    @Column(name = "trabalho_equipe", nullable = false)
    private boolean trabalhoEquipe = false;
    @Column(length = 180)
    private String assunto;
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "trabalho_participantes", joinColumns = @JoinColumn(name = "trabalho_id"), inverseJoinColumns = @JoinColumn(name = "aluno_id"))
    private Set<Usuario> participantes = new LinkedHashSet<>();
    @Lob
    @Column(name = "checklist_json", nullable = false)
    private String checklistJson = "[]";

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public Integer getPontuacaoMaxima() { return pontuacaoMaxima; }
    public void setPontuacaoMaxima(Integer pontuacaoMaxima) { this.pontuacaoMaxima = pontuacaoMaxima; }
    public LocalDateTime getPrazoEntrega() { return prazoEntrega; }
    public void setPrazoEntrega(LocalDateTime prazoEntrega) { this.prazoEntrega = prazoEntrega; }
    public Turma getTurma() { return turma; }
    public void setTurma(Turma turma) { this.turma = turma; }
    public Usuario getProfessor() { return professor; }
    public void setProfessor(Usuario professor) { this.professor = professor; }
    public CicloLetivo getCiclo() { return ciclo; }
    public void setCiclo(CicloLetivo ciclo) { this.ciclo = ciclo; }
    @JsonProperty("cicloId")
    public Long getCicloId() { return ciclo == null ? null : ciclo.getId(); }
    public boolean isTrabalhoEquipe() { return trabalhoEquipe; }
    public void setTrabalhoEquipe(boolean trabalhoEquipe) { this.trabalhoEquipe = trabalhoEquipe; }
    public String getAssunto() { return assunto; }
    public void setAssunto(String assunto) { this.assunto = assunto; }
    public Set<Usuario> getParticipantes() { return participantes; }
    public void setParticipantes(Set<Usuario> participantes) { this.participantes = participantes; }
    public String getChecklistJson() { return checklistJson; }
    public void setChecklistJson(String checklistJson) { this.checklistJson = checklistJson; }
}
