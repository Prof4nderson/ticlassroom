package com.devopsclassroom.dto;

import jakarta.validation.constraints.NotBlank;

public class EmailPinRequest {
    @NotBlank(message = "Login ou e-mail é obrigatório")
    private String identificador;

    @NotBlank(message = "PIN é obrigatório")
    private String pin;

    public String getIdentificador() { return identificador; }
    public void setIdentificador(String identificador) { this.identificador = identificador; }
    public String getPin() { return pin; }
    public void setPin(String pin) { this.pin = pin; }
}
