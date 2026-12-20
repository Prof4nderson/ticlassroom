package com.devopsclassroom.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class CodeReviewRequest {
    @NotNull(message = "ID da aula é obrigatório")
    private Long aulaId;

    @NotBlank(message = "A linguagem do código é obrigatória")
    @Size(max = 40, message = "A linguagem é inválida")
    private String linguagem;

    @NotBlank(message = "O snippet de código é obrigatório")
    @Size(max = 12000, message = "O snippet deve ter no máximo 12.000 caracteres")
    private String codigo;

    private String sala = "ALUNOS";

    public Long getAulaId() { return aulaId; }
    public void setAulaId(Long aulaId) { this.aulaId = aulaId; }
    public String getLinguagem() { return linguagem; }
    public void setLinguagem(String linguagem) { this.linguagem = linguagem; }
    public String getCodigo() { return codigo; }
    public void setCodigo(String codigo) { this.codigo = codigo; }
    public String getSala() { return sala; }
    public void setSala(String sala) { this.sala = sala; }
}
