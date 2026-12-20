package com.devopsclassroom.dto;

import com.devopsclassroom.entity.Usuario;

/** Dados não sensíveis usados pelo card Info do chat. */
public class UsuarioResumoResponse {
    private Long id;
    private String nome;
    private String avatar;
    private String tipo;
    private String instituicao;
    private String bio;

    public static UsuarioResumoResponse fromEntity(Usuario usuario) {
        UsuarioResumoResponse response = new UsuarioResumoResponse();
        response.id = usuario.getId();
        response.nome = usuario.getNome() != null ? usuario.getNome() : usuario.getLogin();
        response.avatar = usuario.getAvatar();
        response.tipo = usuario.getTipo() == null ? null : usuario.getTipo().name();
        response.instituicao = usuario.getInstituicao();
        response.bio = usuario.getBio();
        return response;
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public String getAvatar() { return avatar; }
    public String getTipo() { return tipo; }
    public String getInstituicao() { return instituicao; }
    public String getBio() { return bio; }
}
