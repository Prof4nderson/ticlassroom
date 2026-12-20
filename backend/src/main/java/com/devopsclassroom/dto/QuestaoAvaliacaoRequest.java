package com.devopsclassroom.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record QuestaoAvaliacaoRequest(
        @Size(max = 64) String id,
        @NotBlank @Size(max = 2000) String enunciado,
        @NotBlank @Size(max = 32) String tipo,
        @Size(max = 20) List<@Size(max = 300) String> opcoes,
        @Size(max = 3000) String respostaEsperada,
        @Size(max = 3000) String criterioCorrecao,
        @NotNull @DecimalMin("0.01") Double pontos
) {}
