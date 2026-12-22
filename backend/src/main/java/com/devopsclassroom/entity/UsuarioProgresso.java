package com.devopsclassroom.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "usuarios_progresso")
public class UsuarioProgresso {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false, unique = true)
    private Usuario usuario;

    @Column(name = "trainer_pontuacao", nullable = false)
    private int trainerPontuacao = 0;

    @Lob
    @Column(name = "trilha_concluidas_json", nullable = false)
    private String trilhaConcluidasJson = "[]";

    @Lob
    @Column(name = "trilha_checklist_json", nullable = false)
    private String trilhaChecklistJson = "{}";

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    @PrePersist
    void onCreate() { atualizadoEm = LocalDateTime.now(); }
    @PreUpdate
    void onUpdate() { atualizadoEm = LocalDateTime.now(); }

    public Long getId() { return id; }
    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }
    public int getTrainerPontuacao() { return trainerPontuacao; }
    public void setTrainerPontuacao(int trainerPontuacao) { this.trainerPontuacao = Math.max(0, trainerPontuacao); }
    public String getTrilhaConcluidasJson() { return trilhaConcluidasJson; }
    public void setTrilhaConcluidasJson(String valor) { this.trilhaConcluidasJson = valor == null || valor.isBlank() ? "[]" : valor; }
    public String getTrilhaChecklistJson() { return trilhaChecklistJson; }
    public void setTrilhaChecklistJson(String valor) { this.trilhaChecklistJson = valor == null || valor.isBlank() ? "{}" : valor; }
    public LocalDateTime getAtualizadoEm() { return atualizadoEm; }
}
