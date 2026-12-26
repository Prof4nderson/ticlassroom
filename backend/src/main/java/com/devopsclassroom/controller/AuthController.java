package com.devopsclassroom.controller;

import com.devopsclassroom.dto.AuthRequest;
import com.devopsclassroom.dto.AuthResponse;
import com.devopsclassroom.dto.ChangePasswordRequest;
import com.devopsclassroom.dto.EmailPinRequest;
import com.devopsclassroom.dto.ForgotPasswordRequest;
import com.devopsclassroom.dto.ResetPasswordRequest;
import com.devopsclassroom.dto.UsuarioRequest;
import com.devopsclassroom.dto.UsuarioResponse;
import com.devopsclassroom.dto.PerfilRequest;
import com.devopsclassroom.dto.PerfilResponse;
import com.devopsclassroom.dto.UsuarioResumoResponse;
import com.devopsclassroom.config.JwtConfig;
import com.devopsclassroom.service.UsuarioService;
import com.devopsclassroom.service.PasswordService;
import com.devopsclassroom.entity.TipoUsuario;
import com.devopsclassroom.entity.Usuario;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UsuarioService usuarioService;
    private final PasswordService passwordService;
    private final JwtConfig jwtConfig;

    public AuthController(UsuarioService usuarioService, PasswordService passwordService, JwtConfig jwtConfig) {
        this.usuarioService = usuarioService;
        this.passwordService = passwordService;
        this.jwtConfig = jwtConfig;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AuthRequest request) {
        AuthResponse response = usuarioService.autenticar(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(Authentication auth) {
        Usuario usuario = usuarioAutenticado(auth);
        String novoToken = jwtConfig.generateToken(usuario.getLogin(), usuario.getId(), usuario.getTipo().name());
        return ResponseEntity.ok(new AuthResponse(
                novoToken, usuario.getId(), usuario.getNome(), usuario.getLogin(), usuario.getTipo().name()));
    }

    // Extrai o usuário autenticado sem lançar NullPointerException/ClassCastException,
    // que antes eram convertidos em 400 (Bad Request) pelo handler global.
    private Usuario usuarioAutenticado(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof Usuario usuario)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão inválida ou expirada");
        }
        return usuario;
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioResponse> usuarioAtual(Authentication auth) {
        return ResponseEntity.ok(UsuarioResponse.fromEntity(usuarioAutenticado(auth)));
    }

    @GetMapping("/me/profile")
    public ResponseEntity<PerfilResponse> perfilAtual(Authentication auth) {
        return ResponseEntity.ok(PerfilResponse.fromEntity(usuarioAutenticado(auth)));
    }

    @PutMapping("/me/profile")
    public ResponseEntity<PerfilResponse> atualizarPerfil(@RequestBody PerfilRequest request, Authentication auth) {
        Usuario atual = usuarioAutenticado(auth);
        return ResponseEntity.ok(usuarioService.atualizarPerfil(atual.getId(), request));
    }

    @PostMapping("/register")
    public ResponseEntity<UsuarioResponse> register(@Valid @RequestBody UsuarioRequest request) {
        UsuarioResponse response = usuarioService.criarUsuario(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                               Authentication auth) {
        passwordService.trocarSenha(usuarioAutenticado(auth).getId(), request.getSenhaAtual(), request.getNovaSenha());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<java.util.Map<String, String>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {
        passwordService.solicitarRecuperacao(request.getIdentificador());
        return ResponseEntity.ok(java.util.Map.of(
                "message", "Se os dados informados estiverem cadastrados, enviaremos um PIN de recuperação para o e-mail associado."
        ));
    }

    @PostMapping("/activate")
    public ResponseEntity<java.util.Map<String, String>> activate(@Valid @RequestBody EmailPinRequest request) {
        passwordService.ativarConta(request.getIdentificador(), request.getPin());
        return ResponseEntity.ok(java.util.Map.of("message", "Conta ativada com sucesso. Agora você já pode entrar."));
    }

    @PostMapping("/resend-activation")
    public ResponseEntity<java.util.Map<String, String>> resendActivation(@RequestBody java.util.Map<String, String> body) {
        passwordService.reemitirAtivacao(body.get("identificador"));
        return ResponseEntity.ok(java.util.Map.of("message", "Se a conta existir e ainda não estiver ativada, enviaremos um novo PIN."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordService.redefinirSenha(request.getIdentificador(), request.getPin(), request.getNovaSenha());
        return ResponseEntity.noContent().build();
    }

    private void exigirProfessor(Authentication auth) {
        Usuario usuario = usuarioAutenticado(auth);
        if (usuario.getTipo() != TipoUsuario.PROFESSOR && usuario.getTipo() != TipoUsuario.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "CRUD disponível somente ao professor");
        }
    }

    @PostMapping("/users")
    public ResponseEntity<UsuarioResponse> criarUsuarioAdministrativo(@Valid @RequestBody UsuarioRequest request, Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(usuarioService.criarUsuarioAdministrativo(request));
    }

    @GetMapping("/users")
    public ResponseEntity<List<UsuarioResponse>> listarUsuarios(Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(usuarioService.listarUsuarios());
    }

    // Lista dedicada de alunos para o dashboard (contador + tabela de alunos).
    // Antes o frontend filtrava GET /users no cliente dentro do mesmo
    // Promise.all de aulas/cursos: qualquer falha ali zerava o contador.
    @GetMapping("/users/alunos")
    public ResponseEntity<List<UsuarioResponse>> listarAlunos(Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(usuarioService.listarAlunos());
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<UsuarioResponse> buscarUsuario(@PathVariable Long id, Authentication auth) {
        Usuario autenticado = usuarioAutenticado(auth);
        // Compatibilidade com bundles antigos: cada usuário pode consultar somente o próprio perfil.
        // A consulta de perfis de terceiros continua exclusiva do professor/administrador.
        if (!id.equals(autenticado.getId())) exigirProfessor(auth);
        return ResponseEntity.ok(usuarioService.buscarPorId(id));
    }

    @GetMapping("/users/{id}/summary")
    public ResponseEntity<UsuarioResumoResponse> resumoUsuario(@PathVariable Long id, Authentication auth) {
        usuarioAutenticado(auth);
        Usuario usuario = usuarioService.buscarEntidadePorId(id);
        return ResponseEntity.ok(UsuarioResumoResponse.fromEntity(usuario));
    }

    @GetMapping("/classmates")
    public ResponseEntity<List<UsuarioResumoResponse>> colegasDeTurma(Authentication auth) {
        Usuario autenticado = usuarioAutenticado(auth);
        // Colegas por turma/curso do aluno logado (inclui matrícula ativa
        // com tipo legado USER) — é o que alimenta o contador na tela do aluno.
        return ResponseEntity.ok(usuarioService.listarColegasResumo(autenticado.getId()));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Void> excluirUsuario(@PathVariable Long id, Authentication auth) {
        exigirProfessor(auth);
        usuarioService.excluirUsuario(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<UsuarioResponse> atualizarUsuario(@PathVariable Long id,
                                                             @Valid @RequestBody UsuarioRequest request,
                                                             Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(usuarioService.atualizarUsuario(id, request));
    }

    @GetMapping("/users/alunos/search")
    public ResponseEntity<List<UsuarioResponse>> buscarAlunos(@RequestParam String nome, Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(usuarioService.buscarAlunos(nome));
    }

    @GetMapping("/users/professores")
    public ResponseEntity<List<UsuarioResponse>> buscarProfessores(Authentication auth) {
        exigirProfessor(auth);
        return ResponseEntity.ok(usuarioService.buscarProfessores());
    }
}
