package com.devopsclassroom.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Nota lançada pelo professor no diário de classe. */
@Entity
@Table(name = "avaliacoes")
public class Avaliacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "aluno_id")
    @JsonIgnore
    private Usuario aluno;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "turma_id")
    @JsonIgnore
    private Turma turma;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "aula_id")
    @JsonIgnore
    private Aula aula;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ciclo_id")
    @JsonIgnore
    private CicloLetivo ciclo;

    /** Vínculo idempotente usado quando a nota de uma prova online é aceita pelo aluno. */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tentativa_online_id", unique = true)
    @JsonIgnore
    private TentativaAvaliacaoOnline tentativaOnline;

    @Column(nullable = false, length = 160)
    private String titulo;

    @Column(length = 60)
    private String tipo; // PROVA, TRABALHO, PARTICIPACAO...

    @Column(nullable = false)
    private Double nota;

    private Double peso;

    @Column(name = "criado_em")
    private LocalDateTime criadoEm;

    @PrePersist
    protected void onCreate() {
        criadoEm = LocalDateTime.now();
        if (peso == null) peso = 1.0;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Usuario getAluno() { return aluno; }
    public void setAluno(Usuario aluno) { this.aluno = aluno; }
    public Turma getTurma() { return turma; }
    public void setTurma(Turma turma) { this.turma = turma; }
    public Aula getAula() { return aula; }
    public void setAula(Aula aula) { this.aula = aula; }
    public CicloLetivo getCiclo() { return ciclo; }
    public void setCiclo(CicloLetivo ciclo) { this.ciclo = ciclo; }
    public TentativaAvaliacaoOnline getTentativaOnline() { return tentativaOnline; }
    public void setTentativaOnline(TentativaAvaliacaoOnline tentativaOnline) { this.tentativaOnline = tentativaOnline; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public Double getNota() { return nota; }
    public void setNota(Double nota) { this.nota = nota; }
    public Double getPeso() { return peso; }
    public void setPeso(Double peso) { this.peso = peso; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
    public void setCriadoEm(LocalDateTime criadoEm) { this.criadoEm = criadoEm; }
}
