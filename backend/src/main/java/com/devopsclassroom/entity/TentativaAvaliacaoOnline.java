package com.devopsclassroom.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "tentativas_avaliacao_online",
       uniqueConstraints = @UniqueConstraint(name = "uk_tentativa_avaliacao_aluno", columnNames = {"avaliacao_id", "aluno_id"}))
public class TentativaAvaliacaoOnline {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "avaliacao_id", nullable = false)
    private AvaliacaoOnline avaliacaoOnline;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "aluno_id", nullable = false)
    private Usuario aluno;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private StatusTentativaAvaliacao status = StatusTentativaAvaliacao.EM_ANDAMENTO;

    @Column(name = "respostas_json", nullable = false, columnDefinition = "text")
    private String respostasJson = "{}";

    @Column(name = "ordem_questoes_json", columnDefinition = "text")
    private String ordemQuestoesJson;

    @Column(name = "feedback_json", columnDefinition = "text")
    private String feedbackJson;

    @Column(name = "pontuacao_obtida")
    private Double pontuacaoObtida;

    @Column(name = "pontuacao_maxima")
    private Double pontuacaoMaxima;

    @Column(name = "iniciada_em", nullable = false)
    private LocalDateTime iniciadaEm;

    @Column(name = "entregue_em")
    private LocalDateTime entregueEm;

    @Column(name = "corrigida_em")
    private LocalDateTime corrigidaEm;

    @Column(name = "confirmada_em")
    private LocalDateTime confirmadaEm;

    @Version
    private Long versao;

    @PrePersist
    protected void onCreate() {
        if (iniciadaEm == null) iniciadaEm = LocalDateTime.now();
        if (status == null) status = StatusTentativaAvaliacao.EM_ANDAMENTO;
        if (respostasJson == null) respostasJson = "{}";
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AvaliacaoOnline getAvaliacaoOnline() { return avaliacaoOnline; }
    public void setAvaliacaoOnline(AvaliacaoOnline avaliacaoOnline) { this.avaliacaoOnline = avaliacaoOnline; }
    public Usuario getAluno() { return aluno; }
    public void setAluno(Usuario aluno) { this.aluno = aluno; }
    public StatusTentativaAvaliacao getStatus() { return status; }
    public void setStatus(StatusTentativaAvaliacao status) { this.status = status; }
    public String getRespostasJson() { return respostasJson; }
    public void setRespostasJson(String respostasJson) { this.respostasJson = respostasJson; }
    public String getOrdemQuestoesJson() { return ordemQuestoesJson; }
    public void setOrdemQuestoesJson(String ordemQuestoesJson) { this.ordemQuestoesJson = ordemQuestoesJson; }
    public String getFeedbackJson() { return feedbackJson; }
    public void setFeedbackJson(String feedbackJson) { this.feedbackJson = feedbackJson; }
    public Double getPontuacaoObtida() { return pontuacaoObtida; }
    public void setPontuacaoObtida(Double pontuacaoObtida) { this.pontuacaoObtida = pontuacaoObtida; }
    public Double getPontuacaoMaxima() { return pontuacaoMaxima; }
    public void setPontuacaoMaxima(Double pontuacaoMaxima) { this.pontuacaoMaxima = pontuacaoMaxima; }
    public LocalDateTime getIniciadaEm() { return iniciadaEm; }
    public LocalDateTime getEntregueEm() { return entregueEm; }
    public void setEntregueEm(LocalDateTime entregueEm) { this.entregueEm = entregueEm; }
    public LocalDateTime getCorrigidaEm() { return corrigidaEm; }
    public void setCorrigidaEm(LocalDateTime corrigidaEm) { this.corrigidaEm = corrigidaEm; }
    public LocalDateTime getConfirmadaEm() { return confirmadaEm; }
    public void setConfirmadaEm(LocalDateTime confirmadaEm) { this.confirmadaEm = confirmadaEm; }
}
