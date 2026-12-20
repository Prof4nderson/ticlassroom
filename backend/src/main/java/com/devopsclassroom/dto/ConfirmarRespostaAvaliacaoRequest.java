package com.devopsclassroom.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ConfirmarRespostaAvaliacaoRequest(
        @NotBlank @Size(max = 10000) String resposta
) {}
