package com.devopsclassroom.dto;

import com.devopsclassroom.entity.Usuario;
import java.time.LocalDateTime;

public class PerfilResponse {
    private Long id;
    private String login, nome, email, telefone, tipo, instituicao, avatar, bio, cpf, cep, logradouro, numero, complemento, bairro, cidade, uf;
    private LocalDateTime criadoEm;

    public static PerfilResponse fromEntity(Usuario u) {
        PerfilResponse r = new PerfilResponse();
        r.id=u.getId(); r.login=u.getLogin(); r.nome=u.getNome(); r.email=u.getEmail(); r.telefone=u.getTelefone();
        r.tipo=u.getTipo() == null ? null : u.getTipo().name(); r.instituicao=u.getInstituicao(); r.avatar=u.getAvatar(); r.bio=u.getBio();
        r.cpf=u.getCpf(); r.cep=u.getCep(); r.logradouro=u.getLogradouro(); r.numero=u.getNumero(); r.complemento=u.getComplemento();
        r.bairro=u.getBairro(); r.cidade=u.getCidade(); r.uf=u.getUf(); r.criadoEm=u.getCriadoEm(); return r;
    }
    public Long getId(){return id;} public String getLogin(){return login;} public String getNome(){return nome;} public String getEmail(){return email;}
    public String getTelefone(){return telefone;} public String getTipo(){return tipo;} public String getInstituicao(){return instituicao;} public String getAvatar(){return avatar;}
    public String getBio(){return bio;} public String getCpf(){return cpf;} public String getCep(){return cep;} public String getLogradouro(){return logradouro;}
    public String getNumero(){return numero;} public String getComplemento(){return complemento;} public String getBairro(){return bairro;} public String getCidade(){return cidade;}
    public String getUf(){return uf;} public LocalDateTime getCriadoEm(){return criadoEm;}
}
