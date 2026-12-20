package com.devopsclassroom.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "avaliacoes_online")
public class AvaliacaoOnline {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "aula_id", nullable = false)
    private Aula aula;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "professor_id", nullable = false)
    private Usuario professor;

    @Column(nullable = false, length = 160)
    private String titulo;

    @Column(name = "questoes_json", nullable = false, columnDefinition = "text")
    private String questoesJson;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private StatusAvaliacaoOnline status = StatusAvaliacaoOnline.PREPARADA;

    @Column(name = "criada_em", nullable = false)
    private LocalDateTime criadaEm;

    @Column(name = "iniciada_em")
    private LocalDateTime iniciadaEm;

    @Column(name = "encerrada_em")
    private LocalDateTime encerradaEm;

    @PrePersist
    protected void onCreate() {
        if (criadaEm == null) criadaEm = LocalDateTime.now();
        if (status == null) status = StatusAvaliacaoOnline.PREPARADA;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Aula getAula() { return aula; }
    public void setAula(Aula aula) { this.aula = aula; }
    public Usuario getProfessor() { return professor; }
    public void setProfessor(Usuario professor) { this.professor = professor; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public String getQuestoesJson() { return questoesJson; }
    public void setQuestoesJson(String questoesJson) { this.questoesJson = questoesJson; }
    public StatusAvaliacaoOnline getStatus() { return status; }
    public void setStatus(StatusAvaliacaoOnline status) { this.status = status; }
    public LocalDateTime getCriadaEm() { return criadaEm; }
    public LocalDateTime getIniciadaEm() { return iniciadaEm; }
    public void setIniciadaEm(LocalDateTime iniciadaEm) { this.iniciadaEm = iniciadaEm; }
    public LocalDateTime getEncerradaEm() { return encerradaEm; }
    public void setEncerradaEm(LocalDateTime encerradaEm) { this.encerradaEm = encerradaEm; }
}
