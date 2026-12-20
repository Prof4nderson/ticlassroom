package com.devopsclassroom.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ConfirmarNotaAvaliacaoRequest(
        @NotBlank @Size(max = 200) String senha
) {}
